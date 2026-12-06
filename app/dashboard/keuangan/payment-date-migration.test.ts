import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resolvePaymentDate } from '@/lib/finance-date'

describe('resolvePaymentDate', () => {
  it('defaults to today WIB when omitted or blank', () => {
    expect(resolvePaymentDate(undefined, '2026-12-06')).toEqual({ date: '2026-12-06', isBackdated: false })
    expect(resolvePaymentDate('', '2026-12-06')).toEqual({ date: '2026-12-06', isBackdated: false })
    expect(resolvePaymentDate('   ', '2026-12-06')).toEqual({ date: '2026-12-06', isBackdated: false })
  })

  it('accepts valid backdated payment dates and marks isBackdated', () => {
    expect(resolvePaymentDate('2026-10-28', '2026-12-06')).toEqual({ date: '2026-10-28', isBackdated: true })
    expect(resolvePaymentDate('2026-12-06', '2026-12-06')).toEqual({ date: '2026-12-06', isBackdated: false })
  })

  it('rejects future dates, malformed dates, and dates before 2020', () => {
    expect(resolvePaymentDate('2026-12-07', '2026-12-06').error).toContain('melebihi hari ini')
    expect(resolvePaymentDate('2026-02-30', '2026-12-06').error).toContain('Format tanggal bayar tidak valid')
    expect(resolvePaymentDate('2019-12-31', '2026-12-06').error).toContain('minimal')
  })
})

describe('migration 0130 fin_transaksi tanggal_bayar & cash ledger view', () => {
  let db: DatabaseSync

  beforeEach(() => {
    db = new DatabaseSync(':memory:')
    for (const file of ['schema.sql', 'schema-migration-pmb.sql', 'schema-migration-keuangan.sql', '0099_add_arus_kas.sql']) {
      const migration = readFileSync(new URL(`../../../migrations/${file}`, import.meta.url), 'utf8')
      for (const statement of migration.matchAll(/CREATE TABLE IF NOT EXISTS[\s\S]*?;/g)) {
        db.exec(statement[0])
      }
    }
    db.exec('ALTER TABLE siswa ADD COLUMN tahun_masuk INTEGER')
    for (const file of ['0071_add_komite_pengajuan.sql', '0101_add_komite_monthly_report.sql', '0122_komite_verifier_and_activity_report.sql', '0123_add_rapbm.sql']) {
      const migration = readFileSync(new URL(`../../../migrations/${file}`, import.meta.url), 'utf8')
      if (file.startsWith('0122')) {
        db.exec('ALTER TABLE komite_pengajuan_reviews ADD COLUMN workflow_version INTEGER DEFAULT 1')
        continue
      }
      if (file.startsWith('0101')) {
        db.exec('ALTER TABLE fin_cashflow_entries ADD COLUMN proof_number TEXT')
        continue
      }
      db.exec(migration.split(/INSERT OR IGNORE INTO (master_roles|role_features)/)[0])
    }
    db.exec(readFileSync(new URL('../../../migrations/0127_komite_fund_sources.sql', import.meta.url), 'utf8'))
    db.exec(readFileSync(new URL('../../../migrations/0130_fin_transaksi_tanggal_bayar.sql', import.meta.url), 'utf8'))
  })

  afterEach(() => db.close())

  it('uses tanggal_bayar as transaction_date in fin_komite_cash_ledger while preserving created_at and WIB fallback', () => {
    db.exec(`
      INSERT INTO "user" (id, name, email) VALUES ('u1', 'Bendahara', 'b@test.local');
      INSERT INTO siswa (id, nisn, nama_lengkap, tahun_masuk) VALUES ('s1', '001', 'Ahmad', 2025);
      INSERT INTO fin_dspt (id, siswa_id, nominal_target, total_dibayar) VALUES ('d1', 's1', 2000000, 1500000);

      -- Backdated payment: transferred Oct 28, recorded Nov 5
      INSERT INTO fin_transaksi (id, siswa_id, kategori, metode_bayar, jumlah_total, input_oleh, nomor_kuitansi, tanggal_bayar, created_at)
        VALUES ('t-backdate', 's1', 'dspt', 'transfer', 1000000, 'u1', 'KWT-1', '2026-10-28', '2026-11-05 03:00:00');
      INSERT INTO fin_transaksi_detail (id, transaksi_id, ref_type, ref_id, jumlah)
        VALUES ('td-1', 't-backdate', 'dspt', 'd1', 1000000);

      -- Legacy payment without tanggal_bayar: 2026-10-31 18:00:00 UTC = 2026-11-01 01:00:00 WIB
      INSERT INTO fin_transaksi (id, siswa_id, kategori, metode_bayar, jumlah_total, input_oleh, nomor_kuitansi, tanggal_bayar, created_at)
        VALUES ('t-legacy', 's1', 'dspt', 'tunai', 500000, 'u1', 'KWT-2', NULL, '2026-10-31 18:00:00');
      INSERT INTO fin_transaksi_detail (id, transaksi_id, ref_type, ref_id, jumlah)
        VALUES ('td-2', 't-legacy', 'dspt', 'd1', 500000);
    `)

    const rows = db.prepare(`
      SELECT id, transaction_date, created_at, amount, method
      FROM fin_komite_cash_ledger
      WHERE origin = 'student'
      ORDER BY transaction_date ASC
    `).all()

    expect(rows).toEqual([
      {
        id: 'student-t-backdate',
        transaction_date: '2026-10-28',
        created_at: '2026-11-05 03:00:00',
        amount: 1000000,
        method: 'transfer',
      },
      {
        id: 'student-t-legacy',
        transaction_date: '2026-11-01',
        created_at: '2026-10-31 18:00:00',
        amount: 500000,
        method: 'tunai',
      },
    ])

    // Dependent views (fin_komite_fund_balances) remain intact after recreating fin_komite_cash_ledger
    const balance = db.prepare(`SELECT source, amount FROM fin_komite_fund_balances WHERE source = '2025'`).get()
    expect(balance).toEqual({ source: '2025', amount: 1500000 })
  })
})
