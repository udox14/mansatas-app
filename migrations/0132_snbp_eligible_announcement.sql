-- Pengumuman Eligible SNBP (Tahap 30% -> 40% pasca-TKA), Konfirmasi Orang Tua, dan Mekanisme Pengganti.
-- Non-destruktif (CREATE TABLE IF NOT EXISTS & INSERT OR IGNORE).

CREATE TABLE IF NOT EXISTS snbp_announcements (
  id                     TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  tahun_ajaran_id        TEXT NOT NULL UNIQUE REFERENCES tahun_ajaran(id) ON DELETE CASCADE,
  tahun_snbp             INTEGER NOT NULL DEFAULT 2027,
  kuota_persen           INTEGER NOT NULL DEFAULT 30 CHECK(kuota_persen BETWEEN 1 AND 100),
  kuota_penuh_persen     INTEGER NOT NULL DEFAULT 40 CHECK(kuota_penuh_persen BETWEEN 1 AND 100),
  tahap_label            TEXT NOT NULL DEFAULT 'Tahap 1 (Sementara — Sebelum Nilai TKA)',
  catatan_pengumuman     TEXT NOT NULL DEFAULT 'Pengumuman sementara kuota 30% dari total kuota 40% berdasarkan nilai rapor semester 1–5. Penetapan kuota penuh 40% akan dilakukan setelah nilai TKA resmi diterbitkan.',
  batas_konfirmasi_label TEXT NOT NULL DEFAULT '13 Januari 2027',
  tujuan_pengumpulan     TEXT NOT NULL DEFAULT 'Guru BK',
  is_published           INTEGER NOT NULL DEFAULT 0 CHECK(is_published IN (0, 1)),
  published_at           TEXT,
  published_by           TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  created_at             TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS snbp_announcement_students (
  id                     TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  announcement_id        TEXT NOT NULL REFERENCES snbp_announcements(id) ON DELETE CASCADE,
  siswa_id               TEXT NOT NULL REFERENCES siswa(id) ON DELETE CASCADE,
  rank_snapshot          INTEGER NOT NULL,
  jumlah_snapshot        REAL NOT NULL DEFAULT 0,
  rata_snapshot          REAL NOT NULL DEFAULT 0,
  kuota_persen_snapshot  INTEGER NOT NULL DEFAULT 30,
  kelas_nama_snapshot    TEXT NOT NULL,
  eligibility_source     TEXT NOT NULL DEFAULT 'kuota_utama' CHECK(eligibility_source IN ('kuota_utama', 'pengganti')),
  replaced_siswa_id      TEXT REFERENCES siswa(id) ON DELETE SET NULL,
  replaced_by_siswa_id   TEXT REFERENCES siswa(id) ON DELETE SET NULL,
  assigned_by            TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  assigned_at            TEXT,
  assignment_note        TEXT,
  published_at           TEXT NOT NULL DEFAULT (datetime('now')),
  parent_decision        TEXT NOT NULL DEFAULT 'belum' CHECK(parent_decision IN ('belum', 'mengikuti', 'tidak_mengikuti')),
  parent_name            TEXT,
  parent_address         TEXT,
  parent_phone           TEXT,
  student_phone          TEXT,
  decline_reason         TEXT,
  statement_version      TEXT,
  statement_text_snapshot TEXT,
  confirmed_by_identifier TEXT,
  confirmed_at           TEXT,
  reset_by               TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  reset_at               TEXT,
  updated_at             TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(announcement_id, siswa_id)
);

CREATE INDEX IF NOT EXISTS idx_snbp_ann_students_lookup
  ON snbp_announcement_students(announcement_id, parent_decision, rank_snapshot);

CREATE INDEX IF NOT EXISTS idx_snbp_ann_students_siswa
  ON snbp_announcement_students(siswa_id);

-- Buka akses default modul analitik untuk Admin TU, Guru BK, dan Wali Kelas (tetap dikontrol Manajemen Fitur).
INSERT OR IGNORE INTO role_features (role, feature_id) VALUES
  ('super_admin', 'analitik'),
  ('admin_tu', 'analitik'),
  ('kepsek', 'analitik'),
  ('wakamad', 'analitik'),
  ('guru_bk', 'analitik'),
  ('wali_kelas', 'analitik');

INSERT OR IGNORE INTO role_feature_permissions
  (role, feature_id, can_create, can_read, can_update, can_delete)
VALUES
  ('super_admin', 'analitik', 1, 1, 1, 1),
  ('admin_tu', 'analitik', 1, 1, 1, 1),
  ('kepsek', 'analitik', 1, 1, 1, 1),
  ('wakamad', 'analitik', 1, 1, 1, 1),
  ('guru_bk', 'analitik', 0, 1, 1, 0),
  ('wali_kelas', 'analitik', 0, 1, 0, 0);
