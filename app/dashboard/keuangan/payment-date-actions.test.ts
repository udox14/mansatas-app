import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  db: null as unknown as D1Database,
  userId: 'bendahara-1',
  roles: ['bendahara_komite'],
  logActivity: vi.fn(),
  emit: vi.fn(),
  revalidatePath: vi.fn(),
}))

vi.mock('@/utils/db-server', () => ({ getDB: async () => state.db }))
vi.mock('@/utils/auth/server', () => ({ getSession: async () => ({ user: { id: state.userId, name: 'Bendahara' } }) }))
vi.mock('@/lib/features', () => ({
  checkFeatureAccess: async () => true,
  getUserRoles: async () => state.roles,
}))
vi.mock('@/lib/activity-log', () => ({ logActivity: state.logActivity }))
vi.mock('@/lib/notification-engine', () => ({
  emitConfiguredNotification: state.emit,
  getStudentNotificationContext: async () => null,
}))
vi.mock('next/cache', () => ({ revalidatePath: state.revalidatePath }))

import { bayarSaldoAwalSpp, catatTransaksi, updateTanggalBayarTransaksi } from './actions'

function createD1Adapter(sqlite: DatabaseSync): D1Database {
  const makeStmt = (sql: string, params: unknown[] = []) => ({
    bind: (...next: unknown[]) => makeStmt(sql, next),
    first: async () => sqlite.prepare(sql).get(...(params as any[])) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...(params as any[])) }),
    run: async () => {
      const info = sqlite.prepare(sql).run(...(params as any[]))
      return { meta: { changes: info.changes } }
    },
    _exec: () => sqlite.prepare(sql).run(...(params as any[])),
  })

  return {
    prepare: (sql: string) => makeStmt(sql),
    batch: async (stmts: Array<{ _exec: () => unknown }>) => {
      sqlite.exec('BEGIN')
      try {
        const res = stmts.map(stmt => stmt._exec())
        sqlite.exec('COMMIT')
        return res
      } catch (err) {
        sqlite.exec('ROLLBACK')
        throw err
      }
    },
  } as unknown as D1Database
}

describe('payment date server actions', () => {
  let sqlite: DatabaseSync

  beforeEach(() => {
    vi.clearAllMocks()
    state.userId = 'bendahara-1'
    state.roles = ['bendahara_komite']
    sqlite = new DatabaseSync(':memory:')
    for (const file of ['schema.sql', 'schema-migration-pmb.sql', 'schema-migration-keuangan.sql', '0099_add_arus_kas.sql']) {
      const migration = readFileSync(new URL(`../../../migrations/${file}`, import.meta.url), 'utf8')
      for (const statement of migration.matchAll(/CREATE TABLE IF NOT EXISTS[\s\S]*?;/g)) {
        sqlite.exec(statement[0])
      }
    }
    sqlite.exec('ALTER TABLE siswa ADD COLUMN tahun_masuk INTEGER')
    for (const file of ['0071_add_komite_pengajuan.sql', '0101_add_komite_monthly_report.sql', '0122_komite_verifier_and_activity_report.sql', '0123_add_rapbm.sql']) {
      const migration = readFileSync(new URL(`../../../migrations/${file}`, import.meta.url), 'utf8')
      if (file.startsWith('0122')) {
        sqlite.exec('ALTER TABLE komite_pengajuan_reviews ADD COLUMN workflow_version INTEGER DEFAULT 1')
        continue
      }
      if (file.startsWith('0101')) {
        sqlite.exec('ALTER TABLE fin_cashflow_entries ADD COLUMN proof_number TEXT')
        continue
      }
      sqlite.exec(migration.split(/INSERT OR IGNORE INTO (master_roles|role_features)/)[0])
    }
    sqlite.exec(readFileSync(new URL('../../../migrations/0127_komite_fund_sources.sql', import.meta.url), 'utf8'))
    sqlite.exec(readFileSync(new URL('../../../migrations/0130_fin_transaksi_tanggal_bayar.sql', import.meta.url), 'utf8'))
    sqlite.exec(`
      INSERT INTO "user" (id, name, nama_lengkap, email) VALUES ('bendahara-1', 'Bendahara', 'Bendahara Komite', 'b@test.local');
      INSERT INTO siswa (id, nisn, nama_lengkap, status, tahun_masuk) VALUES ('s1', '001', 'Budi', 'aktif', 2025);
      INSERT INTO fin_dspt (id, siswa_id, nominal_target, total_dibayar, total_diskon, status) VALUES ('d1', 's1', 2000000, 0, 0, 'belum_bayar');
      INSERT INTO fin_spp_saldo_awal (id, siswa_id, jumlah, total_dibayar, status) VALUES ('sa1', 's1', 500000, 0, 'belum_bayar');
    `)
    state.db = createD1Adapter(sqlite)
  })

  afterEach(() => sqlite.close())

  it('records backdated DSPT payment with tanggal_bayar, audits it, and allows post-entry correction', async () => {
    const res = await catatTransaksi({
      siswaId: 's1',
      kategori: 'dspt',
      metodeBayar: 'transfer',
      tanggalBayar: '2026-10-28',
      details: [{ refType: 'dspt', refId: 'd1', jumlah: 500000 }],
    }, 'active')

    expect(res.error).toBeNull()
    expect(res.data?.tanggalBayar).toBe('2026-10-28')

    const trx = sqlite.prepare('SELECT id, metode_bayar, tanggal_bayar, created_at FROM fin_transaksi WHERE id = ?').get(res.data!.transaksiId) as any
    expect(trx.metode_bayar).toBe('transfer')
    expect(trx.tanggal_bayar).toBe('2026-10-28')
    expect(state.logActivity).toHaveBeenCalledWith(expect.objectContaining({ action: 'backdate_payment' }))

    // Post-entry correction updates only tanggal_bayar and keeps created_at immutable
    const edited = await updateTanggalBayarTransaksi(trx.id, '2026-10-29', 'Koreksi sesuai mutasi rekening bank', 'active')
    expect(edited).toEqual({ error: null, success: 'Tanggal bayar berhasil diperbarui.' })
    const after = sqlite.prepare('SELECT tanggal_bayar, created_at FROM fin_transaksi WHERE id = ?').get(trx.id) as any
    expect(after.tanggal_bayar).toBe('2026-10-29')
    expect(after.created_at).toBe(trx.created_at)
    expect(state.logActivity).toHaveBeenCalledWith(expect.objectContaining({ action: 'update_payment_date' }))
  })

  it('supports transfer method and optional tanggal_bayar on bayarSaldoAwalSpp', async () => {
    const res = await bayarSaldoAwalSpp('sa1', 250000, 'active', {
      metodeBayar: 'transfer',
      tanggalBayar: '2026-11-02',
    })
    expect(res.error).toBeNull()
    const row = sqlite.prepare("SELECT kategori, metode_bayar, tanggal_bayar, jumlah_total FROM fin_transaksi WHERE kategori='spp'").get() as any
    expect(row).toEqual({ kategori: 'spp', metode_bayar: 'transfer', tanggal_bayar: '2026-11-02', jumlah_total: 250000 })
  })

  it('blocks date update for non-treasurer role and voided transactions', async () => {
    const res = await catatTransaksi({
      siswaId: 's1',
      kategori: 'dspt',
      metodeBayar: 'tunai',
      details: [{ refType: 'dspt', refId: 'd1', jumlah: 100000 }],
    }, 'active')
    const id = res.data!.transaksiId

    state.roles = ['kepsek']
    expect((await updateTanggalBayarTransaksi(id, '2026-11-01', 'Koreksi tanggal')).error).toContain('Bendahara Komite')

    state.roles = ['bendahara_komite']
    sqlite.prepare('UPDATE fin_transaksi SET is_void = 1 WHERE id = ?').run(id)
    expect((await updateTanggalBayarTransaksi(id, '2026-11-01', 'Koreksi tanggal')).error).toContain('void')
  })
})
