-- Pisahkan tanggal bayar/transfer efektif (WIB, YYYY-MM-DD) dari waktu catat sistem (created_at).
ALTER TABLE fin_transaksi ADD COLUMN tanggal_bayar TEXT;

CREATE INDEX IF NOT EXISTS idx_fin_transaksi_tanggal_bayar
  ON fin_transaksi(is_void, tanggal_bayar DESC);

DROP VIEW IF EXISTS fin_komite_cash_ledger;

CREATE VIEW fin_komite_cash_ledger AS
SELECT
      'student-' || t.id AS id, 'student' AS origin, 'income' AS direction,
      CASE WHEN t.kategori='spp' THEN 'spp' ELSE 'dspt' END AS source,
      NULL AS category_id, CASE WHEN t.kategori='spp' THEN 'SPP' ELSE 'DSPT' END AS category_name,
      COALESCE(t.tanggal_bayar, date(t.created_at, '+7 hours')) AS transaction_date, t.jumlah_total AS amount,
      t.metode_bayar AS method, s.nama_lengkap AS counterparty,
      COALESCE(t.nomor_kuitansi,'Pembayaran siswa') AS description,
      t.bukti_transfer_url AS proof_url, t.nomor_kuitansi AS proof_number, t.input_oleh AS recorder_id,
      COALESCE(u.nama_lengkap,u.name,'Sistem') AS recorder_name,
      s.id AS student_id, s.nama_lengkap AS student_name,
      trim(COALESCE(k.tingkat || '-' || k.nomor_kelas || CASE WHEN k.kelompok IS NOT NULL AND k.kelompok<>'' THEN ' ' || k.kelompok ELSE '' END,'-')) AS student_class,
      s.tahun_masuk AS angkatan,
      CASE WHEN t.is_void=1 THEN 'void' ELSE 'active' END AS status,
      t.void_alasan AS void_reason, t.created_at AS created_at,
      s.kelas_id AS kelas_id, s.status AS student_status
    FROM fin_transaksi t
    JOIN siswa s ON s.id=t.siswa_id
    LEFT JOIN kelas k ON k.id=COALESCE(s.kelas_id,s.kelas_id_sebelum_keluar)
    LEFT JOIN "user" u ON u.id=t.input_oleh
    WHERE t.kategori IN ('dspt','spp')

    UNION ALL

    SELECT
      'student-dspt-balance-' || d.id, 'student', 'income', 'dspt', NULL, 'DSPT',
      substr(COALESCE(d.updated_at,d.created_at),1,10), d.total_dibayar-COALESCE(r.total_recorded,0),
      'tunai', s.nama_lengkap, 'Saldo DSPT tanpa rincian transaksi', NULL, NULL, NULL, 'Sistem',
      s.id, s.nama_lengkap,
      trim(COALESCE(k.tingkat || '-' || k.nomor_kelas || CASE WHEN k.kelompok IS NOT NULL AND k.kelompok<>'' THEN ' ' || k.kelompok ELSE '' END,'-')),
      s.tahun_masuk, 'active', NULL, COALESCE(d.updated_at,d.created_at), s.kelas_id, s.status
    FROM fin_dspt d
    JOIN siswa s ON s.id=d.siswa_id
    LEFT JOIN kelas k ON k.id=COALESCE(s.kelas_id,s.kelas_id_sebelum_keluar)
    LEFT JOIN (
      SELECT td.ref_id, SUM(td.jumlah) total_recorded
      FROM fin_transaksi_detail td JOIN fin_transaksi t ON t.id=td.transaksi_id
      WHERE td.ref_type='dspt' AND t.is_void=0 GROUP BY td.ref_id
    ) r ON r.ref_id=d.id
    WHERE d.total_dibayar-COALESCE(r.total_recorded,0) > 0

    UNION ALL

    SELECT
      'student-spp-balance-' || sp.id, 'student', 'income', 'spp', NULL, 'SPP',
      substr(COALESCE(sp.updated_at,sp.created_at),1,10), sp.total_dibayar-COALESCE(r.total_recorded,0),
      'tunai', s.nama_lengkap, 'Saldo SPP tanpa rincian transaksi', NULL, NULL, NULL, 'Sistem',
      s.id, s.nama_lengkap,
      trim(COALESCE(k.tingkat || '-' || k.nomor_kelas || CASE WHEN k.kelompok IS NOT NULL AND k.kelompok<>'' THEN ' ' || k.kelompok ELSE '' END,'-')),
      s.tahun_masuk, 'active', NULL, COALESCE(sp.updated_at,sp.created_at), s.kelas_id, s.status
    FROM fin_spp_saldo_awal sp
    JOIN siswa s ON s.id=sp.siswa_id
    LEFT JOIN kelas k ON k.id=COALESCE(s.kelas_id,s.kelas_id_sebelum_keluar)
    LEFT JOIN (
      SELECT td.ref_id, SUM(td.jumlah) total_recorded
      FROM fin_transaksi_detail td JOIN fin_transaksi t ON t.id=td.transaksi_id
      WHERE td.ref_type='spp_saldo_awal' AND t.is_void=0 GROUP BY td.ref_id
    ) r ON r.ref_id=sp.id
    WHERE sp.total_dibayar-COALESCE(r.total_recorded,0) > 0

    UNION ALL

    SELECT
      e.id, 'manual', e.direction, 'manual', e.category_id, c.name,
      e.transaction_date, e.amount, e.method, e.counterparty, e.description,
      e.proof_url, e.proof_number, e.created_by,
      COALESCE(u.nama_lengkap,u.name,'-'), NULL, NULL, NULL, NULL,
      CASE WHEN e.is_void=1 THEN 'void' ELSE 'active' END,
      e.void_reason, e.created_at, NULL, NULL
    FROM fin_cashflow_entries e
    JOIN fin_cashflow_categories c ON c.id=e.category_id
    LEFT JOIN "user" u ON u.id=e.created_by;
