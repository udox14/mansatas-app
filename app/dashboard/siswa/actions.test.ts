import { DatabaseSync } from 'node:sqlite'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getUserRoles: vi.fn(),
  dbSelectOne: vi.fn(),
  dbUpdate: vi.fn(),
  deleteFromR2: vi.fn(),
  syncSiswaRiwayatKelas: vi.fn(),
  logActivity: vi.fn(),
  revalidatePath: vi.fn(),
  db: { prepare: vi.fn() } as any,
}))

vi.mock('@/utils/db', () => ({
  dbInsert: vi.fn(),
  dbUpdate: mocks.dbUpdate,
  dbDelete: vi.fn(),
  dbSelectOne: mocks.dbSelectOne,
  dbBatchInsert: vi.fn(),
  serializeValue: (v: unknown) => v ?? null,
}))
vi.mock('@/utils/db-server', () => ({ getDB: async () => mocks.db }))
vi.mock('@/utils/r2', () => ({
  uploadFotoSiswa: vi.fn(),
  validateImageFile: vi.fn(),
  deleteFromR2: mocks.deleteFromR2,
}))
vi.mock('@/utils/auth/server', () => ({ getCurrentUser: mocks.getCurrentUser }))
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }))
vi.mock('@/lib/features', () => ({ getUserRoles: mocks.getUserRoles }))
vi.mock('@/lib/riwayat-kelas', () => ({ syncSiswaRiwayatKelas: mocks.syncSiswaRiwayatKelas }))
vi.mock('@/lib/activity-log', () => ({
  createActivityDiff: vi.fn(() => ({})),
  logActivity: mocks.logActivity,
}))

import { editSiswaLengkap, hapusSiswa } from './actions'

const existingStudent = {
  id: 'siswa-1',
  nisn: '0083508503',
  nama_lengkap: 'AGNI NURUL AULIA',
  kelas_id: 'kelas-12-4',
  status: 'aktif',
  tahun_masuk: 2024,
  anak_ke: 1,
  jumlah_saudara: 2,
  alamat_lengkap: 'Kp. Lama',
  pekerjaan_ayah: 'Wiraswasta',
}

describe('editSiswaLengkap', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getCurrentUser.mockResolvedValue({ id: 'admin-1', name: 'Admin TU' })
    mocks.getUserRoles.mockResolvedValue(['admin_tu'])
    mocks.dbSelectOne.mockResolvedValue({ ...existingStudent })
    mocks.dbUpdate.mockResolvedValue({ success: true, error: null })
    mocks.logActivity.mockResolvedValue('log-1')
  })

  it('tidak mengosongkan tahun_masuk, anak_ke, atau jumlah_saudara saat formData hanya mengirim field sebagian', async () => {
    const fd = new FormData()
    fd.set('id', 'siswa-1')
    fd.set('$ACTION_ID_abc', 'internal-marker')
    fd.set('alamat_lengkap', 'Kp. Baru')
    fd.set('pekerjaan_ayah', 'Buruh Harian Lepas')

    const res = await editSiswaLengkap(null, fd)

    expect(res).toEqual({ error: null, success: 'Biodata lengkap berhasil diperbarui!' })
    expect(mocks.dbUpdate).toHaveBeenCalledTimes(1)
    const updatePayload = mocks.dbUpdate.mock.calls[0][2] as Record<string, unknown>
    expect(updatePayload).toMatchObject({
      alamat_lengkap: 'Kp. Baru',
      pekerjaan_ayah: 'Buruh Harian Lepas',
    })
    expect(updatePayload).not.toHaveProperty('tahun_masuk')
    expect(updatePayload).not.toHaveProperty('anak_ke')
    expect(updatePayload).not.toHaveProperty('jumlah_saudara')
    expect(updatePayload).not.toHaveProperty('$ACTION_ID_abc')
  })

  it('menyimpan seluruh field multi-tab dan merevalidasi view keuangan saat tahun_masuk berubah', async () => {
    const fd = new FormData()
    fd.set('id', 'siswa-1')
    fd.set('nisn', '0083508503')
    fd.set('nama_lengkap', 'AGNI NURUL AULIA')
    fd.set('tahun_masuk', '2025')
    fd.set('anak_ke', '1')
    fd.set('jumlah_saudara', '2')
    fd.set('kelas_id', 'none')
    fd.set('alamat_lengkap', 'Jl. Sukahideng')
    fd.set('nama_ayah', 'Ahmad')

    const res = await editSiswaLengkap(null, fd)

    expect(res).toEqual({ error: null, success: 'Biodata lengkap berhasil diperbarui!' })
    const updatePayload = mocks.dbUpdate.mock.calls[0][2] as Record<string, unknown>
    expect(updatePayload).toMatchObject({
      tahun_masuk: 2025,
      anak_ke: 1,
      jumlah_saudara: 2,
      kelas_id: null,
      alamat_lengkap: 'Jl. Sukahideng',
      nama_ayah: 'Ahmad',
    })
    expect(mocks.syncSiswaRiwayatKelas).toHaveBeenCalledWith(mocks.db, 'siswa-1', null)
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/dashboard/keuangan/dspt')
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/dashboard/keuangan/siswa/siswa-1')
  })

  it('menolak nilai tahun_masuk tidak valid tanpa menulis ke database', async () => {
    const fd = new FormData()
    fd.set('id', 'siswa-1')
    fd.set('nisn', '0083508503')
    fd.set('nama_lengkap', 'AGNI NURUL AULIA')
    fd.set('tahun_masuk', '1995')

    const res = await editSiswaLengkap(null, fd)

    expect(res.error).toContain('Tahun masuk')
    expect(mocks.dbUpdate).not.toHaveBeenCalled()
  })

  it('menolak nisn atau nama_lengkap kosong', async () => {
    const fd = new FormData()
    fd.set('id', 'siswa-1')
    fd.set('nisn', '   ')
    fd.set('nama_lengkap', 'AGNI NURUL AULIA')

    const res = await editSiswaLengkap(null, fd)

    expect(res.error).toContain('NISN wajib diisi')
    expect(mocks.dbUpdate).not.toHaveBeenCalled()
  })
})

function createD1Adapter(sqlite: DatabaseSync) {
  const makeStmt = (sql: string, params: unknown[] = []) => ({
    bind: (...nextParams: unknown[]) => makeStmt(sql, nextParams),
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
        const out = stmts.map(stmt => stmt._exec())
        sqlite.exec('COMMIT')
        return out
      } catch (error) {
        sqlite.exec('ROLLBACK')
        throw error
      }
    },
  }
}

function createDeleteTestDb() {
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE "user" (id TEXT PRIMARY KEY);
    CREATE TABLE siswa (
      id TEXT PRIMARY KEY,
      nisn TEXT NOT NULL UNIQUE,
      nis_lokal TEXT,
      nama_lengkap TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'aktif',
      kelas_id TEXT,
      foto_url TEXT
    );
    CREATE TABLE pmb_pendaftar (
      id TEXT PRIMARY KEY,
      siswa_id TEXT REFERENCES siswa(id)
    );
    CREATE TABLE fin_dspt (
      id TEXT PRIMARY KEY,
      siswa_id TEXT NOT NULL REFERENCES siswa(id),
      pmb_pendaftar_id TEXT REFERENCES pmb_pendaftar(id)
    );
    CREATE TABLE fin_dspt_audit_log (
      id TEXT PRIMARY KEY,
      dspt_id TEXT NOT NULL REFERENCES fin_dspt(id),
      siswa_id TEXT NOT NULL REFERENCES siswa(id)
    );
    CREATE TABLE fin_transaksi (
      id TEXT PRIMARY KEY,
      siswa_id TEXT NOT NULL REFERENCES siswa(id)
    );
    CREATE TABLE fin_transaksi_detail (
      id TEXT PRIMARY KEY,
      transaksi_id TEXT NOT NULL REFERENCES fin_transaksi(id)
    );
    CREATE TABLE fin_payment_submissions (
      id TEXT PRIMARY KEY,
      siswa_id TEXT NOT NULL REFERENCES siswa(id),
      dspt_id TEXT NOT NULL REFERENCES fin_dspt(id),
      transaksi_id TEXT REFERENCES fin_transaksi(id),
      bukti_url TEXT
    );
    CREATE TABLE fin_diskon (
      id TEXT PRIMARY KEY,
      siswa_id TEXT NOT NULL REFERENCES siswa(id)
    );
    CREATE TABLE fin_janji_bayar (
      id TEXT PRIMARY KEY,
      siswa_id TEXT NOT NULL REFERENCES siswa(id)
    );
    CREATE TABLE fin_spp_saldo_awal (
      id TEXT PRIMARY KEY,
      siswa_id TEXT NOT NULL REFERENCES siswa(id)
    );
    CREATE TABLE attendance_parent_notice_state (
      siswa_id TEXT NOT NULL REFERENCES siswa(id),
      tanggal TEXT NOT NULL,
      PRIMARY KEY (siswa_id, tanggal)
    );
  `)
  return sqlite
}

describe('hapusSiswa', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getCurrentUser.mockResolvedValue({ id: 'admin-1', name: 'Admin TU' })
    mocks.getUserRoles.mockResolvedValue(['admin_tu'])
    mocks.deleteFromR2.mockResolvedValue(undefined)
    mocks.logActivity.mockResolvedValue('log-1')
  })

  it('berhasil menghapus siswa permanen tanpa tabel fin_koperasi_* dan membersihkan relasi non-cascade', async () => {
    const sqlite = createDeleteTestDb()
    mocks.db = createD1Adapter(sqlite)

    sqlite.exec(`
      INSERT INTO siswa (id, nisn, nama_lengkap, foto_url) VALUES
        ('s-1', '100001', 'Siswa Contoh', 'siswa/s-1.jpg'),
        ('s-2', '100002', 'Siswa Lain', 'siswa/s-2.jpg');
      INSERT INTO fin_dspt (id, siswa_id) VALUES ('dspt-1', 's-1'), ('dspt-2', 's-2');
      INSERT INTO fin_dspt_audit_log (id, dspt_id, siswa_id) VALUES ('aud-1', 'dspt-1', 's-1');
      INSERT INTO fin_transaksi (id, siswa_id) VALUES ('trx-1', 's-1');
      INSERT INTO fin_transaksi_detail (id, transaksi_id) VALUES ('det-1', 'trx-1');
      INSERT INTO fin_payment_submissions (id, siswa_id, dspt_id, transaksi_id, bukti_url)
        VALUES ('sub-1', 's-1', 'dspt-1', 'trx-1', 'bukti/sub-1.jpg');
      INSERT INTO fin_diskon (id, siswa_id) VALUES ('disc-1', 's-1');
      INSERT INTO fin_janji_bayar (id, siswa_id) VALUES ('jb-1', 's-1');
      INSERT INTO fin_spp_saldo_awal (id, siswa_id) VALUES ('spp-1', 's-1');
      INSERT INTO attendance_parent_notice_state (siswa_id, tanggal) VALUES ('s-1', '2026-12-06'), ('s-2', '2026-12-06');
    `)

    const res = await hapusSiswa('s-1')

    expect(res).toEqual({ success: 'Data siswa berhasil dihapus permanen.' })
    expect(sqlite.prepare('SELECT id FROM siswa WHERE id = ?').get('s-1')).toBeUndefined()
    expect(sqlite.prepare('SELECT id FROM siswa WHERE id = ?').get('s-2')).toEqual({ id: 's-2' })
    expect(sqlite.prepare('SELECT siswa_id FROM attendance_parent_notice_state WHERE siswa_id = ?').get('s-1')).toBeUndefined()
    expect(sqlite.prepare('SELECT siswa_id FROM attendance_parent_notice_state WHERE siswa_id = ?').get('s-2')).toEqual({ siswa_id: 's-2' })
    expect(mocks.deleteFromR2).toHaveBeenCalledWith('siswa/s-1.jpg')
    expect(mocks.deleteFromR2).toHaveBeenCalledWith('bukti/sub-1.jpg')
    sqlite.close()
  })

  it('menolak penghapusan permanen jika siswa terhubung ke pmb_pendaftar meski belum punya DSPT', async () => {
    const sqlite = createDeleteTestDb()
    mocks.db = createD1Adapter(sqlite)

    sqlite.exec(`
      INSERT INTO siswa (id, nisn, nama_lengkap) VALUES ('s-pmb', '200001', 'Siswa PMB');
      INSERT INTO pmb_pendaftar (id, siswa_id) VALUES ('pmb-1', 's-pmb');
    `)

    const res = await hapusSiswa('s-pmb')

    expect(res.error).toContain('terhubung dengan data pendaftar PMB')
    expect(sqlite.prepare('SELECT id FROM siswa WHERE id = ?').get('s-pmb')).toEqual({ id: 's-pmb' })
    sqlite.close()
  })

  it('menolak penghapusan permanen jika siswa memiliki DSPT terkait PMB', async () => {
    const sqlite = createDeleteTestDb()
    mocks.db = createD1Adapter(sqlite)

    sqlite.exec(`
      INSERT INTO siswa (id, nisn, nama_lengkap) VALUES ('s-pmb-dspt', '200002', 'Siswa PMB DSPT');
      INSERT INTO pmb_pendaftar (id, siswa_id) VALUES ('pmb-2', 's-pmb-dspt');
      INSERT INTO fin_dspt (id, siswa_id, pmb_pendaftar_id) VALUES ('dspt-pmb', 's-pmb-dspt', 'pmb-2');
    `)

    const res = await hapusSiswa('s-pmb-dspt')

    expect(res.error).toContain('target DSPT terkait PMB')
    expect(sqlite.prepare('SELECT id FROM siswa WHERE id = ?').get('s-pmb-dspt')).toEqual({ id: 's-pmb-dspt' })
    sqlite.close()
  })
})
