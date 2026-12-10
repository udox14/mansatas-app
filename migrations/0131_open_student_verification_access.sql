-- Insight & Verifikasi Siswa: buka akses default untuk Guru Mapel dan Wali Kelas.
-- Non-destruktif (INSERT OR IGNORE). Akses tetap dapat diubah lewat Manajemen Fitur.
-- Cakupan data dibatasi di aplikasi: guru = kelas yang diajar, wali kelas = kelas binaan.
INSERT OR IGNORE INTO role_features (role, feature_id) VALUES
  ('super_admin', 'verifikasi-siswa'),
  ('kepsek', 'verifikasi-siswa'),
  ('wakamad', 'verifikasi-siswa'),
  ('guru', 'verifikasi-siswa'),
  ('wali_kelas', 'verifikasi-siswa');

INSERT OR IGNORE INTO role_feature_permissions
  (role, feature_id, can_create, can_read, can_update, can_delete)
VALUES
  ('super_admin', 'verifikasi-siswa', 0, 1, 0, 0),
  ('kepsek', 'verifikasi-siswa', 0, 1, 0, 0),
  ('wakamad', 'verifikasi-siswa', 0, 1, 0, 0),
  ('guru', 'verifikasi-siswa', 0, 1, 0, 0),
  ('wali_kelas', 'verifikasi-siswa', 0, 1, 0, 0);
