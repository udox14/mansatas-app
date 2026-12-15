import type {
  DashboardGuideEntry,
  DashboardGuideMeta,
  DashboardGuideSearchResult,
  GuideDomainId,
  GuideRoleNote,
} from './types'

export const GUIDE_INDEX: DashboardGuideMeta[] = [
  // --- KBM & AKADEMIK (19) ---
  {
    id: 'dashboard',
    domain: 'kbm',
    featureId: 'dashboard',
    title: 'Beranda Dashboard',
    route: '/dashboard',
    summary: 'Halaman utama yang merangkum jadwal atau tugas hari ini, penanda jam pelajaran aktif, serta pintasan Menu Favorit sesuai peran Anda.',
    keywords: ['beranda', 'home', 'menu favorit', 'shortcut', 'atur menu', 'widget', 'jam pelajaran', 'periode aktif'],
  },
  {
    id: 'agenda',
    domain: 'kbm',
    featureId: 'agenda',
    title: 'Agenda Guru',
    route: '/dashboard/agenda',
    summary: 'Halaman pengisian jurnal mengajar harian guru per blok kelas dengan bukti foto ber-timestamp serta pengajuan Lupa Isi Agenda.',
    keywords: ['agenda mengajar', 'jurnal guru', 'foto kelas', 'kamera', 'telat', 'lupa isi', 'draft', 'ppl', 'cuti'],
  },
  {
    id: 'agenda-kelas',
    domain: 'kbm',
    featureId: 'agenda-kelas',
    title: 'Agenda Kelas',
    route: '/dashboard/agenda-kelas',
    summary: 'Halaman untuk mencetak lembar agenda harian atau rekap bulanan per kelas dalam format resmi PDF maupun Excel.',
    keywords: ['cetak agenda kelas', 'lembar agenda', 'tanda tangan', 'pdf', 'excel', 'is', 'izin sekolah'],
  },
  {
    id: 'monitoring-agenda',
    domain: 'kbm',
    featureId: 'monitoring-agenda',
    title: 'Monitoring Agenda & Piket',
    route: '/dashboard/monitoring-agenda',
    summary: 'Pusat pemantauan kepatuhan agenda mengajar guru, koreksi status kehadiran mengajar, dan persetujuan pengajuan Lupa Isi Agenda.',
    keywords: ['monitoring guru', 'kelas kosong', 'edit status', 'izin sekolah', 'lupa agenda', 'cetak rekap guru', 'piket'],
  },
  {
    id: 'audit-akses-agenda',
    domain: 'kbm',
    featureId: 'audit-akses-agenda',
    title: 'Audit Akses Agenda',
    route: '/dashboard/audit-akses-agenda',
    summary: 'Alat bantu pimpinan untuk mendeteksi indikasi pergantian akun guru pada ponsel yang sama dan mengelola pembatasan akses isi agenda.',
    keywords: ['audit perangkat', 'titip absen', 'pergantian akun', 'blokir agenda', 'device id', 'risiko tinggi'],
  },
  {
    id: 'kehadiran',
    domain: 'kbm',
    featureId: 'kehadiran',
    title: 'Absensi Siswa',
    route: '/dashboard/kehadiran',
    summary: 'Halaman input kehadiran siswa per jam pelajaran oleh guru mapel dengan simpan otomatis tahan sinyal lemah serta rekap sesi mengajar pribadi.',
    keywords: ['absensi siswa', 'input absen', 'sakit izin alfa', 'offline', 'rekap sesi saya', 'koreksi absen', 'notifikasi ortu'],
  },
  {
    id: 'rekap-absensi',
    domain: 'kbm',
    featureId: 'rekap-absensi',
    title: 'Rekap Absensi Siswa',
    route: '/dashboard/rekap-absensi',
    summary: 'Laporan kehadiran siswa gabungan dari seluruh mata pelajaran, perizinan resmi, dan koreksi wali kelas — termasuk jumlah hadir sementara untuk pembagian MBG.',
    keywords: ['rekap kehadiran', 'mbg', 'kehadiran saat ini', 'status harian', 'prioritas absen', 'cetak rekap', 'excel', '6 bulan'],
  },
  {
    id: 'keterangan-absensi',
    domain: 'kbm',
    featureId: 'keterangan-absensi',
    title: 'Riwayat & Koreksi Absensi',
    route: '/dashboard/keterangan-absensi',
    summary: 'Halaman koreksi kehadiran harian oleh wali kelas serta antrean persetujuan pimpinan atas ajuan perubahan status Alfa dari guru mapel.',
    keywords: ['koreksi absensi', 'persetujuan alfa', 'ajuan alfa', 'wali kelas', 'stale', 'alasan koreksi'],
  },
  {
    id: 'akademik',
    domain: 'kbm',
    featureId: 'akademik',
    title: 'Pusat Akademik',
    route: '/dashboard/akademik',
    summary: 'Pengelolaan jadwal pelajaran mingguan, beban penugasan guru ke kelas, dan daftar mata pelajaran pada semester aktif.',
    keywords: ['jadwal mengajar', 'beban mengajar', 'master mapel', 'asc timetables', 'xml', 'reset jadwal', 'kode mapel'],
  },
  {
    id: 'akademik-nilai',
    domain: 'kbm',
    featureId: 'akademik-nilai',
    title: 'Rekap Nilai Akademik',
    route: '/dashboard/akademik/nilai',
    summary: 'Rekapitulasi nilai rapor semester 1 hingga 6 per kelas beserta impor massal nilai RDM dari Excel dan ekspor laporan sesuai kewenangan.',
    keywords: ['nilai rapor', 'rdm', 'kkm', 'ipat', 'ipst', 'tingkat lanjut', 'import nilai', 'export excel', 'nisn'],
  },
  {
    id: 'akademik-input-bertahap',
    domain: 'kbm',
    featureId: 'akademik',
    title: 'Input Bertahap Akademik',
    route: '/dashboard/akademik/input-bertahap',
    summary: 'Panduan 4 langkah menyusun Master Mapel, Beban Mengajar, dan Jadwal Pelajaran melalui sesi draft aman sebelum diterapkan ke sistem utama.',
    keywords: ['input bertahap', 'draft jadwal', 'checkpoint', 'template excel', 'kode kelas', 'X-01'],
  },
  {
    id: 'kalender-pendidikan',
    domain: 'kbm',
    featureId: 'kalender-pendidikan',
    title: 'Kalender Pendidikan',
    route: '/dashboard/kalender-pendidikan',
    summary: 'Pengaturan hari efektif belajar, libur nasional/madrasah, libur khusus tingkat atau kelas, dan pengecualian jam KBM parsial.',
    keywords: ['hari efektif', 'libur', 'tanggal merah', 'pengecualian kbm', 'skb 3 menteri', 'libur kelas 12', 'jam kbm'],
  },
  {
    id: 'nilai-harian',
    domain: 'kbm',
    featureId: 'nilai-harian',
    title: 'Nilai Harian',
    route: '/dashboard/nilai-harian',
    summary: 'Pencatatan nilai tugas, ulangan harian, dan evaluasi proses mengajar per sesi lengkap dengan simpan otomatis serta analitik sebaran kelas.',
    keywords: ['nilai tugas', 'ulangan harian', 'nilai huruf', 'nilai angka', 'kkm', 'autosave', 'import excel'],
  },
  {
    id: 'rppm-generator',
    domain: 'kbm',
    featureId: 'rppm-generator',
    title: 'RPPM Generator',
    route: '/dashboard/rppm-generator',
    summary: 'Penyusun dokumen Rencana Pelaksanaan Pembelajaran Mendalam (RPPM KBC) beserta lampiran materi, LKPD, dan rubrik siap ekspor ke Word.',
    keywords: ['rppm', 'kbc', 'modul ajar', 'prompt ai', 'json', 'word', 'docx', 'lkpd', 'rubrik'],
  },
  {
    id: 'penugasan',
    domain: 'kbm',
    featureId: 'penugasan',
    title: 'Penugasan & Delegasi Piket',
    route: '/dashboard/penugasan',
    summary: 'Sarana bagi guru yang berhalangan hadir hari ini untuk menitipkan tugas kelas ke guru piket, serta kotak masuk tugas bagi guru piket.',
    keywords: ['titip tugas', 'delegasi guru', 'berhalangan', 'guru piket', 'tugas masuk', 'cuti', 'absen piket'],
  },
  {
    id: 'monitoring-penugasan',
    domain: 'kbm',
    featureId: 'monitoring-penugasan',
    title: 'Monitoring Penugasan',
    route: '/dashboard/monitoring-penugasan',
    summary: 'Pemantauan status delegasi tugas mengajar guru yang berhalangan, guru cuti, petugas piket harian, serta pemetaan alasan Izin Sekolah.',
    keywords: ['pantau delegasi', 'guru izin', 'guru sakit', 'piket hari ini', 'alasan izin sekolah'],
  },
  {
    id: 'analitik',
    domain: 'kbm',
    featureId: 'analitik',
    title: 'Analitik Kelulusan & SNBP',
    route: '/dashboard/analitik',
    summary: 'Analisis nilai rapor kelas 12, publikasi kuota SNBP bertahap (30%→40%), cetak pengumuman & surat pernyataan, serta pantauan persetujuan orang tua dan pengganti.',
    keywords: ['snbp', 'pdss', 'span-ptkin', 'kuota 30%', 'kuota 40%', 'ijazah', 'bobot rapor', 'ranking', 'kelas 12', 'persetujuan ortu', 'pengganti', 'surat pernyataan'],
  },
  {
    id: 'tahfidz',
    domain: 'kbm',
    featureId: 'tahfidz',
    title: 'Tahfidz Al-Qur\'an',
    route: '/dashboard/tahfidz',
    summary: 'Pencatatan setoran hafalan Al-Qur\'an per ayat dan surat, penilaian per juz, riwayat setoran, serta pencetakan laporan resmi A4.',
    keywords: ['setoran hafalan', 'ayat', 'juz', 'surat', 'nilai juz', 'riwayat setoran', 'cetak laporan tahfidz'],
  },
  {
    id: 'tahfidz-analitik',
    domain: 'kbm',
    featureId: 'tahfidz',
    title: 'Analitik Tahfidz',
    route: '/dashboard/tahfidz/analitik',
    summary: 'Halaman statistik capaian hafalan per kelas, simulasi target minimal ayat, dan daftar 10 santri dengan hafalan terbanyak.',
    keywords: ['analitik tahfidz', 'target minimal ayat', 'muat data', 'top 10 santri', 'rata-rata hafalan'],
  },

  // --- KESISWAAN & DATA MASTER (24) ---
  {
    id: 'siswa',
    domain: 'kesiswaan',
    featureId: 'siswa',
    title: 'Data Induk Siswa',
    route: '/dashboard/siswa',
    summary: 'Direktori induk seluruh siswa aktif, pindahan, keluar, dan alumni lengkap dengan pencarian cepat, foto, impor massal Excel, serta akses ke Buku Induk Siswa.',
    keywords: ['siswa', 'nisn', 'buku induk', 'siswa keluar', 'alumni', 'import siswa', 'foto siswa', 'hapus permanen'],
  },
  {
    id: 'siswa-detail',
    domain: 'kesiswaan',
    featureId: 'siswa',
    title: 'Buku Induk Detail Siswa',
    route: '/dashboard/siswa/[id]',
    summary: 'Profil menyeluruh satu siswa meliputi biodata, nilai akademik lintas semester, tata tertib, perizinan, rekap absensi, catatan siswa, serta ringkasan keuangan.',
    keywords: ['buku induk', 'biodata siswa', 'mutasi kelas', 'tandai keluar', 'poin seumur hidup', 'riwayat kelas'],
  },
  {
    id: 'siswa-full-report',
    domain: 'kesiswaan',
    featureId: 'siswa',
    title: 'Cetak Full Report Siswa',
    route: '/dashboard/siswa/[id]/full-report',
    summary: 'Halaman pratinjau dan pencetakan dokumen resmi Full Report A4 hitam-putih yang merangkum seluruh aspek perkembangan satu siswa.',
    keywords: ['full report', 'cetak profil siswa', 'rapor lengkap', 'rahasia', 'pdf hitam putih', '7 bagian'],
  },
  {
    id: 'kelas',
    domain: 'kesiswaan',
    featureId: 'kelas',
    title: 'Kelas & Rombongan Belajar',
    route: '/dashboard/kelas',
    summary: 'Pengelolaan daftar kelas per tingkat dan tahun ajaran, penetapan wali kelas, jurusan, KM kelas, pembinaan BK, serta status aktif KBM.',
    keywords: ['rombel', 'wali kelas', 'jurusan', 'km kelas', 'kbm nonaktif', 'assign bk', 'cetak absensi kosong'],
  },
  {
    id: 'kelas-detail',
    domain: 'kesiswaan',
    featureId: 'kelas',
    title: 'Detail Anggota Kelas & Mutasi',
    route: '/dashboard/kelas/[id]',
    summary: 'Pengelolaan daftar siswa dalam satu kelas tertentu, penempatan siswa tanpa kelas, serta proses mutasi pindah atau tukar (barter) antar kelas setingkat.',
    keywords: ['anggota kelas', 'tambah siswa kelas', 'mutasi', 'barter siswa', 'tukar kelas', 'kapasitas penuh'],
  },
  {
    id: 'plotting',
    domain: 'kesiswaan',
    featureId: 'plotting',
    title: 'Plotting & Kenaikan Kelas',
    route: '/dashboard/plotting',
    summary: 'Pengelolaan penempatan siswa baru kelas 10, peminatan/penjurusan ke kelas 11, pengacakan rombel kelas 12 per jurusan, serta kelulusan siswa.',
    keywords: ['plotting baru', 'penjurusan', 'naik kelas', 'acak kelas 12', 'kelulusan', 'batal lulus', 'tahun ajaran tujuan'],
  },
  {
    id: 'pmb',
    domain: 'kesiswaan',
    featureId: 'pmb',
    title: 'PMB (Penerimaan Murid Baru)',
    route: '/dashboard/pmb',
    summary: 'Pengelolaan verifikasi berkas calon siswa baru, penjadwalan tes masuk otomatis, pencatatan kelulusan, alih jalur, hingga konversi menjadi siswa aktif.',
    keywords: ['pmb', 'ppdb', 'pendaftar', 'verifikasi berkas', 'jadi siswa', 'alih reguler', 'jadwal tes', 'daftar ulang'],
  },
  {
    id: 'kelas-binaan',
    domain: 'kesiswaan',
    featureId: 'kelas-binaan',
    title: 'Kelas Binaan (Wali Kelas)',
    route: '/dashboard/kelas-binaan',
    summary: 'Pusat kerja utama Wali Kelas untuk memantau kehadiran harian siswa binaan, mengajukan koreksi Alfa, mengelola daftar siswa perlu perhatian, dan menindaklanjuti catatan siswa.',
    keywords: ['wali kelas', 'kehadiran harian', 'koreksi alfa', 'perlu perhatian', 'panggilan ortu', 'notifikasi wali'],
  },
  {
    id: 'kelas-binaan-koreksi',
    domain: 'kesiswaan',
    featureId: 'kelas-binaan',
    title: 'Koreksi Cepat Kehadiran Siswa',
    route: '/dashboard/kelas-binaan/koreksi',
    summary: 'Halaman fokus untuk mengoreksi kehadiran satu siswa pada tanggal tertentu secara cepat setelah menerima notifikasi ketidakhadiran.',
    keywords: ['koreksi cepat', 'notifikasi absensi', 'tenggat orang tua', 'draft otomatis', 'konflik revisi'],
  },
  {
    id: 'kelas-binaan-hasil-koreksi',
    domain: 'kesiswaan',
    featureId: 'kelas-binaan',
    title: 'Hasil Ajuan Koreksi Alfa',
    route: '/dashboard/kelas-binaan/hasil-koreksi',
    summary: 'Ringkasan keputusan pimpinan (Disetujui atau Ditolak) atas satu ajuan koreksi Alfa yang Anda kirimkan.',
    keywords: ['hasil ajuan', 'disetujui', 'ditolak', 'koreksi alfa'],
  },
  {
    id: 'kelas-binaan-notifikasi',
    domain: 'kesiswaan',
    featureId: 'kelas-binaan',
    title: 'Notifikasi Kelas Binaan',
    route: '/dashboard/kelas-binaan/notifikasi',
    summary: 'Kotak masuk khusus pemberitahuan kehadiran siswa, pelanggaran, sanksi, SP, klarifikasi orang tua, serta hasil atau tinjauan ajuan koreksi Alfa.',
    keywords: ['kotak masuk wali', 'inbox absensi', 'belum dibaca', 'tinjau ajuan', 'snapshot'],
  },
  {
    id: 'catatan-siswa',
    domain: 'kesiswaan',
    featureId: 'catatan-siswa',
    title: 'Catatan Siswa',
    route: '/dashboard/catatan-siswa',
    summary: 'Pencatatan dan pembacaan riwayat catatan perkembangan sikap, akademik, maupun pembinaan siswa per kelas dan mata pelajaran.',
    keywords: ['catatan internal', 'sikap siswa', 'catatan saya', 'siswa bercatatan', 'mode baca', 'penugasan'],
  },
  {
    id: 'izin',
    domain: 'kesiswaan',
    featureId: 'izin',
    title: 'Perizinan Siswa',
    route: '/dashboard/izin',
    summary: 'Pengelolaan tiket izin siswa keluar komplek madrasah (dipantau gerbang/satpam) serta izin tidak masuk kelas satuan maupun kegiatan massal.',
    keywords: ['izin keluar komplek', 'izin kelas', 'izin kegiatan massal', 'dispensasi', 'hitung sebagai hadir', 'satpam', 'auto close'],
  },
  {
    id: 'jadwal-piket',
    domain: 'kesiswaan',
    featureId: 'jadwal-piket',
    title: 'Jadwal Guru Piket',
    route: '/dashboard/jadwal-piket',
    summary: 'Pengaturan jadwal tugas guru piket harian (Senin–Sabtu) beserta pembagian waktu Shift 1 dan Shift 2.',
    keywords: ['guru piket', 'shift 1', 'shift 2', 'jumat', 'jam 99', 'role piket'],
  },
  {
    id: 'kedisiplinan',
    domain: 'kesiswaan',
    featureId: 'kedisiplinan',
    title: 'Kedisiplinan & Pelanggaran',
    route: '/dashboard/kedisiplinan',
    summary: 'Pusat pencatatan pelanggaran tata tertib, pemantauan siswa berpoin tinggi, analitik risiko, pengelolaan kamus poin, serta penanganan klarifikasi dari orang tua.',
    keywords: ['pelanggaran', 'poin tata tertib', 'kamus pelanggaran', 'radar risiko', 'klarifikasi ortu', 'publikasi pelanggaran'],
  },
  {
    id: 'sp',
    domain: 'kesiswaan',
    featureId: 'sp',
    title: 'Surat Peringatan (SP)',
    route: '/dashboard/sp',
    summary: 'Penetapan, pencetakan resmi, pengunggahan arsip bertanda tangan, serta pemantauan tindak lanjut SP1, SP2, dan SP3 siswa.',
    keywords: ['sp1', 'sp2', 'sp3', 'surat peringatan', 'ambang poin', 'keputusan akhir', 'upload ttd sp'],
  },
  {
    id: 'bk',
    domain: 'kesiswaan',
    featureId: 'bk',
    title: 'Bimbingan Konseling (BK)',
    route: '/dashboard/bk',
    summary: 'Layanan rahasia pencatatan Catatan Penanganan Siswa (individu, kelompok, home visit), manajemen topik masalah, dan cetak laporan BK per siswa maupun per kelas.',
    keywords: ['konseling', 'penanganan siswa', 'kelas binaan bk', 'topik bk', 'home visit', 'orang tua', 'export pdf bk'],
  },
  {
    id: 'psikotes',
    domain: 'kesiswaan',
    featureId: 'psikotes',
    title: 'Psikotes & Minat',
    route: '/dashboard/psikotes',
    summary: 'Pengelolaan dan visualisasi hasil psikotes siswa meliputi skor IQ CFIT, MBTI, gaya belajar, RIASEC, grafik radar bakat/minat, serta kamus istilah.',
    keywords: ['iq cfit', 'mbti', 'riasec', 'gaya belajar', 'visual auditori kinestetik', 'kamus istilah', 'fuzzy match'],
  },
  {
    id: 'tka',
    domain: 'kesiswaan',
    featureId: 'tka',
    title: 'TKA & Rencana Studi Lanjut',
    route: '/dashboard/tka',
    summary: 'Pendataan mata pelajaran pilihan Tes Kemampuan Akademik (TKA), rencana pasca lulus kelas 12, serta pemantauan status persetujuan orang tua.',
    keywords: ['tka', 'mapel pilihan', 'kuliah', 'kampus', 'prodi', 'persetujuan orang tua', 'kelas 12'],
  },
  {
    id: 'penerimaan-pt',
    domain: 'kesiswaan',
    featureId: 'penerimaan-pt',
    title: 'Penerimaan Perguruan Tinggi',
    route: '/dashboard/penerimaan-pt',
    summary: 'Pencatatan dan analisis kelulusan siswa kelas 12 di perguruan tinggi lintas jalur seleksi (SNBP, SNBT, SPAN-PTKIN, UM-PTKIN, Mandiri, Kedinasan).',
    keywords: ['snbp', 'snbt', 'span-ptkin', 'um-ptkin', 'mandiri', 'kedinasan', 'diterima pt', 'alumni kampus'],
  },
  {
    id: 'verifikasi-siswa',
    domain: 'kesiswaan',
    featureId: 'verifikasi-siswa',
    title: 'Insight & Verifikasi Siswa',
    route: '/dashboard/verifikasi-siswa',
    summary: 'Antrean penyaringan kondisi siswa berdasarkan indikator Kehadiran (jumlah hari Alfa) dan Kedisiplinan untuk bahan evaluasi menjelang kenaikan kelas.',
    keywords: ['verifikasi kenaikan', 'risiko siswa', 'kritis', 'perlu perhatian', 'aman disembunyikan', 'hari alfa', 'ambang indikator'],
  },
  {
    id: 'verifikasi-siswa-detail',
    domain: 'kesiswaan',
    featureId: 'verifikasi-siswa',
    title: 'Detail Insight Verifikasi Siswa',
    route: '/dashboard/verifikasi-siswa/[id]',
    summary: 'Tampilan analisis mendalam satu siswa yang menggabungkan kartu status Kehadiran & Kedisiplinan, grafik per domain, rincian tabel, dan Mode Presentasi layar penuh.',
    keywords: ['insight siswa', 'mode presentasi', 'layar penuh', 'grafik lintas domain', 'rincian ringkasan', 'privasi bk'],
  },
  {
    id: 'ekstrakurikuler',
    domain: 'kesiswaan',
    featureId: 'ekstrakurikuler',
    title: 'Ekstrakurikuler',
    route: '/dashboard/ekstrakurikuler',
    summary: 'Portal pembina untuk mengelola anggota ekstrakurikuler, mencatat presensi pembina & absensi anggota pada hari latihan, serta mengisi nilai rapor ekskul.',
    keywords: ['ekskul', 'pembina', 'pertemuan ekskul', '13.00', '14.30', 'hari latihan', 'nilai ekskul', 'anggota ekskul'],
  },
  {
    id: 'ekstrakurikuler-master',
    domain: 'kesiswaan',
    featureId: 'ekstrakurikuler-master',
    title: 'Master Ekstrakurikuler',
    route: '/dashboard/ekstrakurikuler/master',
    summary: 'Pengelolaan daftar induk kegiatan ekstrakurikuler, jadwal hari latihan wajib, penunjukan pembina, pemantauan pertemuan, dan cetak data anggota.',
    keywords: ['master ekskul', 'hari latihan', 'atur pembina', 'monitoring ekskul', 'hapus ekskul'],
  },

  // --- KEUANGAN & KOMITE (11) ---
  {
    id: 'keuangan-dspt',
    domain: 'keuangan',
    featureId: 'keuangan-dspt',
    title: 'Tagihan DSPT & SPP (Siswa Aktif)',
    route: '/dashboard/keuangan/dspt',
    summary: 'Pengelolaan target tagihan DSPT dan tunggakan SPP terdahulu untuk siswa aktif, termasuk verifikasi bukti transfer orang tua serta pengiriman pengingat DSPT.',
    keywords: ['dspt', 'spp lama', 'bukti masuk', 'tandai lunas', 'catat bayar', 'backdate', 'notifikasi dspt', 'angkatan 2026'],
  },
  {
    id: 'keuangan-dspt-nonaktif',
    domain: 'keuangan',
    featureId: 'keuangan-dspt',
    title: 'DSPT & SPP Siswa Nonaktif / Alumni',
    route: '/dashboard/keuangan/dspt/nonaktif',
    summary: 'Pengelolaan target, pembayaran, dan bukti bayar DSPT maupun tunggakan SPP lama khusus bagi siswa berstatus lulus, pindah, atau keluar.',
    keywords: ['alumni', 'siswa keluar', 'nonaktif', 'tunggakan alumni', 'tagihan lulus'],
  },
  {
    id: 'keuangan-siswa-detail',
    domain: 'keuangan',
    featureId: 'keuangan-dspt',
    title: 'Buku Besar Keuangan Siswa',
    route: '/dashboard/keuangan/siswa/[id]',
    summary: 'Halaman transaksi keuangan satu siswa untuk mencatat pembayaran DSPT/SPP Lama, memberi keringanan, mencatat janji bayar, mencetak kuitansi, mengubah tanggal bayar, atau membatalkan (Void) transaksi.',
    keywords: ['buku besar siswa', 'catat bayar', 'keringanan', 'janji bayar', 'void transaksi', 'ubah tanggal bayar', 'spp-awal'],
  },
  {
    id: 'keuangan-transaksi',
    domain: 'keuangan',
    featureId: 'keuangan-transaksi',
    title: 'Pembayaran Siswa (Riwayat Kuitansi)',
    route: '/dashboard/keuangan/transaksi',
    summary: 'Daftar seluruh transaksi pembayaran DSPT dan Tunggakan SPP Lama lintas siswa untuk pencarian kuitansi cepat, koreksi tanggal bayar, dan cetak ulang kuitansi.',
    keywords: ['kuitansi siswa', 'riwayat bayar', 'cetak ulang kuitansi', 'transaksi void', 'tanggal bayar'],
  },
  {
    id: 'keuangan-daftar-ulang',
    domain: 'keuangan',
    featureId: 'keuangan-daftar-ulang',
    title: 'Kasir Daftar Ulang PMB',
    route: '/dashboard/keuangan/daftar-ulang',
    summary: 'Meja kasir khusus untuk menetapkan target DSPT awal dan menerima pembayaran daftar ulang siswa baru PMB yang belum masuk kelas.',
    keywords: ['kasir pmb', 'daftar ulang', 'siswa tanpa kelas', 'paket dspt', 'override nominal', 'preview kuitansi'],
  },
  {
    id: 'keuangan-kas-keluar',
    domain: 'keuangan',
    featureId: 'keuangan-kas-keluar',
    title: 'Arus Kas & Pengeluaran',
    route: '/dashboard/keuangan/kas-keluar',
    summary: 'Pencatatan pemasukan non-siswa dan pengeluaran operasional di luar SPB, pemetaan sumber dana transaksi historis, pencetakan kuitansi pengeluaran, serta analitik arus kas.',
    keywords: ['arus kas', 'kas keluar', 'pemasukan lain', 'cetak kuitansi pengeluaran', 'belum dipetakan', 'saldo minus', 'pos rapbm'],
  },
  {
    id: 'keuangan-laporan',
    domain: 'keuangan',
    featureId: 'keuangan-laporan',
    title: 'Laporan & BKU Resmi',
    route: '/dashboard/keuangan/laporan',
    summary: 'Laporan posisi kas madrasah beserta unduhan Buku Kas Umum (BKU) resmi bulanan dalam format PDF dan Excel serta rincian pemasukan, pengeluaran, rekap angkatan, dan daftar tunggakan.',
    keywords: ['bku', 'buku kas umum', 'laporan bulanan', 'saldo awal', 'rekap kustom', 'tunggakan', 'tanda tangan bku'],
  },
  {
    id: 'keuangan-export',
    domain: 'keuangan',
    featureId: 'keuangan-export',
    title: 'Export Excel Keuangan',
    route: '/dashboard/keuangan/export',
    summary: 'Halaman khusus untuk mengekspor rekap tagihan DSPT dan sisa tunggakan SPP ke format Excel (.xlsx) secara terpisah antara Siswa Aktif dan Siswa Nonaktif.',
    keywords: ['export excel', 'unduh dspt', 'unduh spp', 'kolom kustom', 'alumni vs aktif'],
  },
  {
    id: 'keuangan-pengaturan',
    domain: 'keuangan',
    featureId: 'keuangan-pengaturan',
    title: 'Pengaturan Komite',
    route: '/dashboard/keuangan/pengaturan',
    summary: 'Pusat konfigurasi Rekening & QRIS per tingkat (10/11/12), mode target DSPT kasir daftar ulang, izin saldo minus & saldo awal per sumber dana, kategori kas, serta pengaturan BKU.',
    keywords: ['rekening komite', 'qris', 'target dspt baru', 'saldo minus', 'kategori kas', 'penomoran bukti', 'penandatangan bku'],
  },
  {
    id: 'keuangan-rapbm',
    domain: 'keuangan',
    featureId: 'keuangan-rapbm',
    title: 'RAPBM & Pagu Komite',
    route: '/dashboard/keuangan/rapbm',
    summary: 'Pengelolaan dokumen RAPBM tahunan per angkatan (Anggaran Komite sebagai operasional utama dan Info APBN sebagai referensi baca saja) lengkap dengan kontrol pagu SPB.',
    keywords: ['rapbm', 'pagu komite', 'apbn', 'impor excel rapbm', 'terbitkan versi', 'aktifkan pagu', 'catatan angka', 'tanda strip'],
  },
  {
    id: 'komite-pengajuan',
    domain: 'keuangan',
    featureId: 'komite-pengajuan',
    title: 'Pengajuan & SPB Komite',
    route: '/dashboard/komite/pengajuan',
    summary: 'Siklus penuh pengajuan dana kegiatan ke Komite: cetak lembar persetujuan fisik, review Bendahara & Verifikator, penerbitan SPB, pencairan, koreksi pasca-ACC, hingga kuitansi pengeluaran.',
    keywords: ['spb', 'edit spb', 'ubah spb', 'pengajuan dana', 'verifikator', 'lembar persetujuan', 'pencairan spb', 'ubah sumber dana', 'kuitansi pengeluaran', 'laporan kegiatan'],
  },

  // --- OPERASIONAL, HR, PRAMUBAKTI & SISTEM (23) ---
  {
    id: 'guru',
    domain: 'operasional-sistem',
    featureId: 'guru',
    title: 'Guru & Pegawai',
    route: '/dashboard/guru',
    summary: 'Pengelolaan data kepegawaian, pembuatan akun guru & staf, pengaturan peran ganda (multi-role), reset kata sandi, foto, serta tanda tangan digital pegawai.',
    keywords: ['akun pegawai', 'multi role', 'reset password', 'mansatas2026', 'tanda tangan ckh', 'override fitur', 'akun pengganti cuti'],
  },
  {
    id: 'cuti-guru',
    domain: 'operasional-sistem',
    featureId: 'cuti-guru',
    title: 'Cuti Guru',
    route: '/dashboard/cuti-guru',
    summary: 'Pencatatan periode cuti guru dan penunjukan guru pengganti sementara untuk tugas mengajar maupun wali kelas dengan pemeriksaan bentrok otomatis.',
    keywords: ['cuti guru', 'pengganti cuti', 'bentrok jadwal', 'periksa penugasan', 'batalkan cuti', 'tanggal lampau'],
  },
  {
    id: 'kelola-ppl',
    domain: 'operasional-sistem',
    featureId: 'kelola-ppl',
    title: 'Kelola Guru PPL',
    route: '/dashboard/kelola-ppl',
    summary: 'Pengelolaan kampus asal mahasiswa PPL, pemetaan delegasi mapel–kelas dari Guru Utama, pemantauan & koreksi kehadiran PPL, serta penonaktifan akun pasca PPL.',
    keywords: ['ppl', 'kampus', 'guru utama', 'mapping mapel', 'kehadiran ppl', 'nonaktifkan ppl'],
  },
  {
    id: 'ckh-generator',
    domain: 'operasional-sistem',
    featureId: 'ckh-generator',
    title: 'CKH Generator',
    route: '/dashboard/ckh-generator',
    summary: 'Penyusun laporan bulanan Capaian Kinerja Harian (CKH) yang otomatis menarik data Agenda Guru/Pramubakti, mendukung edit langsung, tanda tangan digital, hingga ekspor PDF/Word.',
    keywords: ['ckh', 'catatan kinerja harian', 'kirim ke tu', 'draft', 'tuntas', 'pola harian', 'konflik ckh', 'sinkronkan', 'word docx'],
  },
  {
    id: 'tpg-dokumen',
    domain: 'operasional-sistem',
    featureId: 'tpg-dokumen',
    title: 'Dokumen TPG (S36 & Monitoring)',
    route: '/dashboard/tpg-dokumen',
    summary: 'Pusat pemberkasan Tunjangan Profesi Guru (upload formulir S36 PDF) bagi guru serta monitoring kesiapan berkas dan cetak massal CKH/Ceklis bagi Admin TU.',
    keywords: ['tpg', 's36', 'skakpt', 'cetak ckh massal', 'ceklis berkas', 'ttd kepala', 'profil tpg'],
  },
  {
    id: 'tpg-print-ceklis',
    domain: 'operasional-sistem',
    featureId: 'tpg-dokumen',
    title: 'Cetak Ceklis Berkas TPG',
    route: '/dashboard/tpg-dokumen/print-ceklis',
    summary: 'Halaman pratinjau cetak lembar Ceklis Kelengkapan Berkas TPG (otomatis rangkap 2: Asli dan Salinan per guru) berukuran A4.',
    keywords: ['ceklis tpg', 'asli dan salinan', 'no urut tpg', 'cetak a4'],
  },
  {
    id: 'tpg-print-ckh',
    domain: 'operasional-sistem',
    featureId: 'tpg-dokumen',
    title: 'Cetak CKH Massal (F4)',
    route: '/dashboard/tpg-dokumen/print-ckh',
    summary: 'Halaman cetak massal dokumen CKH bulanan berukuran kertas F4 bagi Tata Usaha dengan pemisahan halaman otomatis per pegawai.',
    keywords: ['cetak ckh massal', 'f4', 'belum ada ckh', 'ttd kepala', 'kepala tu'],
  },
  {
    id: 'surat',
    domain: 'operasional-sistem',
    featureId: 'surat',
    title: 'Surat Keluar',
    route: '/dashboard/surat',
    summary: 'Pembuatan 7 jenis surat dinas resmi berformat madrasah dengan pratinjau langsung, pengarsipan log surat keluar, serta pengaturan pejabat penandatangan.',
    keywords: ['surat resmi', 'nomor surat', 'sppd', 'mutasi', 'skkb', 'siswa aktif', 'penandatangan surat'],
  },
  {
    id: 'rapat',
    domain: 'operasional-sistem',
    featureId: 'rapat',
    title: 'Undangan Rapat',
    route: '/dashboard/rapat',
    summary: 'Pengelolaan undangan rapat dinas internal, konfirmasi kehadiran peserta sekali klik, pengingat peserta yang belum merespons, serta cetak daftar hadir F4.',
    keywords: ['undangan rapat', 'konfirmasi hadir', 'berhalangan', 'kirim ulang notif', 'cetak absensi rapat', 'hapus expired'],
  },
  {
    id: 'buku-tamu',
    domain: 'operasional-sistem',
    featureId: 'buku-tamu',
    title: 'Resepsionis & Buku Tamu',
    route: '/dashboard/buku-tamu',
    summary: 'Pencatatan digital tamu individu maupun instansi di meja resepsionis lengkap dengan foto webcam opsional dan tab monitoring arsip kunjungan.',
    keywords: ['buku tamu', 'resepsionis', 'foto tamu', 'kamera tamu', 'monitoring tamu', 'kios tamu'],
  },
  {
    id: 'documentation',
    domain: 'operasional-sistem',
    featureId: 'documentation',
    title: 'Denah Aplikasi & Panduan',
    route: '/dashboard/dokumentasi',
    summary: 'Peta besar arsitektur aplikasi MANSATAS berisi daftar modul per domain, matriks tanggung jawab tiap peran, serta alur kerja lintas modul.',
    keywords: ['denah aplikasi', 'peta modul', 'matriks role', 'alur kerja', 'siapa berhak'],
  },
  {
    id: 'pelaporan-pramubakti',
    domain: 'operasional-sistem',
    featureId: 'pelaporan-pramubakti',
    title: 'Pelaporan Pramubakti',
    route: '/dashboard/pelaporan-pramubakti',
    summary: 'Halaman laporan harian tugas wajib dan tambahan Pramubakti dengan foto kamera ber-watermark otomatis yang langsung terhubung ke CKH Pramubakti.',
    keywords: ['pramubakti', 'kebersihan', 'laporan wajib', 'tambahan', 'kamera pramubakti', 'jendela waktu', 'tempat lokasi'],
  },
  {
    id: 'monitoring-pramubakti',
    domain: 'operasional-sistem',
    featureId: 'monitoring-pramubakti',
    title: 'Monitoring Pramubakti',
    route: '/dashboard/monitoring-pramubakti',
    summary: 'Pemantauan harian, rekap performa, pengelolaan Sakit/Izin, koreksi laporan, audit perubahan, dan pencetakan laporan F4 kinerja Pramubakti.',
    keywords: ['monitoring kebersihan', 'performa pramubakti', 'kelola izin pramubakti', 'cetak laporan pramubakti', 'tampilkan', 'wakamad sarpras'],
  },
  {
    id: 'settings-pramubakti',
    domain: 'operasional-sistem',
    featureId: 'settings-pramubakti',
    title: 'Pengaturan Pramubakti',
    route: '/dashboard/settings/pramubakti',
    summary: 'Pengaturan jadwal slot kerja mingguan Pramubakti, hari libur kerja mandiri, daftar pilihan pekerjaan, serta templat teks CKH Pramubakti.',
    keywords: ['jadwal pramubakti', 'libur pramubakti', 'pilihan pekerjaan', 'template ckh pramubakti', 'non-retroaktif'],
  },
  {
    id: 'settings',
    domain: 'operasional-sistem',
    featureId: 'settings',
    title: 'Pengaturan Aplikasi',
    route: '/dashboard/settings',
    summary: 'Pusat konfigurasi global madrasah: tampilan Beranda & teks berjalan, visibilitas item/widget dashboard, aturan jam & kuota guru, pengaturan Portal Orang Tua, serta Tahun Ajaran & Pola Jam.',
    keywords: ['tahun ajaran', 'aktifkan tahun ajaran', 'jam pelajaran', 'pola jam', 'jurusan', 'hero dashboard', 'running text', 'perilaku guru', 'portal ortu'],
  },
  {
    id: 'settings-profile',
    domain: 'operasional-sistem',
    featureId: 'settings-profile',
    title: 'Profil Saya & Navigasi Pribadi',
    route: '/dashboard/settings/profile',
    summary: 'Halaman pengaturan akun pribadi setiap pengguna: foto profil, Tanda Tangan CKH, biodata & kelengkapan TPG, skala layar, ubah sandi, tombol navigasi bawah HP, dan notifikasi perangkat.',
    keywords: ['profil saya', 'ubah password', 'tanda tangan ckh', 'bottom nav', 'skala tampilan', 'nrg', 'no urut tpg', 'push notification'],
  },
  {
    id: 'settings-fitur',
    domain: 'operasional-sistem',
    featureId: 'settings-fitur',
    title: 'Manajemen Fitur & Peran',
    route: '/dashboard/settings/fitur',
    summary: 'Pengaturan tingkat lanjut eksklusif Super Admin untuk matriks izin Baca/Buat/Ubah/Hapus per peran, label menu, templat sidebar global, peran kustom, dan bilah navigasi bawah bawaan.',
    keywords: ['manajemen fitur', 'crud role', 'template sidebar', 'custom role', 'bottom nav default', 'override sidebar'],
  },
  {
    id: 'settings-notifications',
    domain: 'operasional-sistem',
    featureId: 'settings-notifications',
    title: 'Broadcast & Notifikasi Otomatis',
    route: '/dashboard/settings/notifications',
    summary: 'Pengaturan pemicu notifikasi otomatis sistem (teks, saluran, jeda menit, waktu pengingat), pengiriman broadcast umum/pegawai dengan gambar, serta pemantauan perangkat Web Push terdaftar.',
    keywords: ['push notification', 'broadcast', 'notifikasi otomatis', 'jeda notifikasi', 'web push', 'fcm', 'kirim tes'],
  },
  {
    id: 'settings-mobile-app',
    domain: 'operasional-sistem',
    featureId: 'settings-mobile-app',
    title: 'Pengaturan Mobile App (Android APK)',
    route: '/dashboard/settings/mobile-app',
    summary: 'Pengaturan navigasi gesture/tombol kembali di aplikasi Android, diagnostik fitur perangkat (kamera, FCM, getar, file), panduan bangun APK, dan sakelar Wajib Aplikasi Android.',
    keywords: ['apk android', 'wajib aplikasi', 'tombol back', 'haptic', 'test fcm', 'test kamera', 'branding apk'],
  },
  {
    id: 'log-aktivitas',
    domain: 'operasional-sistem',
    featureId: 'log-aktivitas',
    title: 'Log Aktivitas Sistem',
    route: '/dashboard/log-aktivitas',
    summary: 'Rekaman audit tindakan kritis seluruh pengguna (data master, keuangan, hak akses, perubahan pengaturan) lengkap dengan perbandingan Sebelum & Sesudah serta fitur pembersihan log teraudit.',
    keywords: ['log aktivitas', 'audit sistem', 'jejak perubahan', 'before after', 'bersihkan log', 'hapus log'],
  },
  {
    id: 'pengumuman-ortu',
    domain: 'operasional-sistem',
    featureId: 'pengumuman-ortu',
    title: 'Pengumuman Orang Tua',
    route: '/dashboard/pengumuman-ortu',
    summary: 'Penerbitan pengumuman atau surat edaran resmi madrasah yang tampil langsung di beranda Portal Orang Tua dengan pilihan sasaran dan penjadwalan tayang.',
    keywords: ['pengumuman', 'surat edaran', 'portal orang tua', 'jadwal publish', 'target angkatan', 'wali kelas'],
  },
  {
    id: 'kotak-saran-ortu',
    domain: 'operasional-sistem',
    featureId: 'kotak-saran-ortu',
    title: 'Kotak Saran Orang Tua',
    route: '/dashboard/kotak-saran-ortu',
    summary: 'Daftar seluruh masukan, saran, dan keluhan yang dikirim orang tua dari Portal Orang Tua beserta pelacakan status penanganannya (Baru, Dibaca, Diproses, Selesai).',
    keywords: ['kotak saran', 'masukan ortu', 'keluhan', 'anonim', 'status saran', 'baru dibaca diproses selesai'],
  },
  {
    id: 'monitoring-login-ortu',
    domain: 'operasional-sistem',
    featureId: 'monitoring-login-ortu',
    title: 'Monitoring Login Portal Ortu',
    route: '/dashboard/monitoring-login-ortu',
    summary: 'Pelacakan siswa aktif yang orang tuanya sudah atau belum pernah masuk ke Portal Orang Tua, waktu aktif terakhir, rekap persentase per kelas, pengingat WhatsApp, dan ekspor Excel.',
    keywords: ['adopsi portal', 'sudah login', 'belum login', 'terakhir buka portal', 'ingatkan wa', 'riwayat awal', 'excel 2 sheet'],
  },
]

const INDEX_BY_ID = new Map<string, DashboardGuideMeta>(
  GUIDE_INDEX.map(item => [item.id, item]),
)

const REDIRECT_ALIASES: Record<string, string> = {
  '/dashboard/keuangan': 'dashboard',
  '/dashboard/keuangan/spp': 'keuangan-dspt',
  '/dashboard/monitoring-kedisiplinan': 'kedisiplinan',
  '/dashboard/monitoring-penugasan/cuti-guru': 'cuti-guru',
}

const DYNAMIC_ROUTE_MATCHERS: Array<{ pattern: RegExp; guideId: string }> = [
  { pattern: /^\/dashboard\/siswa\/[^/]+\/full-report$/, guideId: 'siswa-full-report' },
  { pattern: /^\/dashboard\/siswa\/[^/]+$/, guideId: 'siswa-detail' },
  { pattern: /^\/dashboard\/kelas\/[^/]+$/, guideId: 'kelas-detail' },
  { pattern: /^\/dashboard\/verifikasi-siswa\/[^/]+$/, guideId: 'verifikasi-siswa-detail' },
  { pattern: /^\/dashboard\/keuangan\/siswa\/[^/]+$/, guideId: 'keuangan-siswa-detail' },
]

export function normalizeGuidePath(pathname: string): string {
  const clean = (pathname || '').split('?')[0].split('#')[0]
  if (clean.length > 1 && clean.endsWith('/')) return clean.slice(0, -1)
  return clean || '/dashboard'
}

export function resolveDashboardGuideMeta(pathname: string): DashboardGuideMeta | null {
  const path = normalizeGuidePath(pathname)

  const exact = GUIDE_INDEX.find(item => item.route === path)
  if (exact) return exact

  const redirectTargetId = REDIRECT_ALIASES[path]
  if (redirectTargetId) return INDEX_BY_ID.get(redirectTargetId) || null

  for (const matcher of DYNAMIC_ROUTE_MATCHERS) {
    if (matcher.pattern.test(path)) {
      return INDEX_BY_ID.get(matcher.guideId) || null
    }
  }

  const parentPrefixMatch = GUIDE_INDEX
    .filter(item => item.route !== '/dashboard' && !item.route.includes('[') && path.startsWith(`${item.route}/`))
    .sort((a, b) => b.route.length - a.route.length)[0]
  if (parentPrefixMatch) return parentPrefixMatch

  return null
}

const domainCache = new Map<GuideDomainId, DashboardGuideEntry[]>()

export async function loadDomainGuides(domain: GuideDomainId): Promise<DashboardGuideEntry[]> {
  const cached = domainCache.get(domain)
  if (cached) return cached

  let entries: DashboardGuideEntry[]
  if (domain === 'kbm') {
    const mod = await import('./content/kbm')
    entries = mod.KBM_GUIDES
  } else if (domain === 'kesiswaan') {
    const mod = await import('./content/kesiswaan')
    entries = mod.KESISWAAN_GUIDES
  } else if (domain === 'keuangan') {
    const mod = await import('./content/keuangan')
    entries = mod.KEUANGAN_GUIDES
  } else {
    const mod = await import('./content/operasional-sistem')
    entries = mod.OPERASIONAL_SISTEM_GUIDES
  }

  domainCache.set(domain, entries)
  return entries
}

export async function loadDashboardGuideEntryById(id: string): Promise<DashboardGuideEntry | null> {
  const meta = INDEX_BY_ID.get(id)
  if (!meta) return null
  const list = await loadDomainGuides(meta.domain)
  return list.find(entry => entry.id === id) || null
}

export async function loadDashboardGuideEntry(pathname: string): Promise<DashboardGuideEntry | null> {
  const meta = resolveDashboardGuideMeta(pathname)
  if (!meta) return null
  return loadDashboardGuideEntryById(meta.id)
}

export async function loadAllDashboardGuideEntries(): Promise<DashboardGuideEntry[]> {
  const domains: GuideDomainId[] = ['kbm', 'kesiswaan', 'keuangan', 'operasional-sistem']
  const groups = await Promise.all(domains.map(loadDomainGuides))
  return groups.flat()
}

function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(token => token.length > 0)
}

function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  const normalized = haystack.toLowerCase()
  return tokens.every(token => normalized.includes(token))
}

function matchesAnyToken(haystack: string, tokens: string[]): boolean {
  const normalized = haystack.toLowerCase()
  return tokens.some(token => normalized.includes(token))
}

export function filterGuideEntryByQuery(entry: DashboardGuideEntry, query: string) {
  const tokens = tokenizeQuery(query)
  if (tokens.length === 0) {
    return {
      tabs: entry.tabs || [],
      workflows: entry.workflows,
      importantRules: entry.importantRules,
      troubleshooting: entry.troubleshooting,
    }
  }

  const tabs = (entry.tabs || []).filter(tab =>
    matchesAnyToken(`${tab.label} ${tab.description}`, tokens),
  )
  const workflows = entry.workflows.filter(workflow =>
    matchesAnyToken(
      `${workflow.title} ${workflow.whenToUse || ''} ${workflow.steps.join(' ')}`,
      tokens,
    ),
  )
  const importantRules = entry.importantRules.filter(rule => matchesAnyToken(rule, tokens))
  const troubleshooting = entry.troubleshooting.filter(item =>
    matchesAnyToken(
      `${item.problem} ${item.cause} ${item.solution.join(' ')}`,
      tokens,
    ),
  )

  return { tabs, workflows, importantRules, troubleshooting }
}

export function searchAllDashboardGuides(
  entries: DashboardGuideEntry[],
  query: string,
  options?: { allowedFeatures?: string[]; currentGuideId?: string },
): DashboardGuideSearchResult[] {
  const tokens = tokenizeQuery(query)
  if (tokens.length === 0) return []

  const cleanQuery = query.toLowerCase().trim()
  const allowedSet = options?.allowedFeatures ? new Set(options.allowedFeatures) : null
  const results: DashboardGuideSearchResult[] = []

  for (const entry of entries) {
    let score = 0
    const matchedSections: DashboardGuideSearchResult['matchedSections'] = []

    const titleAndKeywords = `${entry.title} ${entry.keywords.join(' ')} ${entry.summary} ${entry.purpose}`.toLowerCase()
    if (entry.title.toLowerCase().includes(cleanQuery)) score += 35
    else if (matchesAllTokens(titleAndKeywords, tokens)) score += 20

    if (entry.keywords.some(k => k.toLowerCase().includes(cleanQuery))) score += 25
    else if (matchesAllTokens(entry.keywords.join(' '), tokens)) score += 15

    for (const item of entry.troubleshooting) {
      const text = `${item.problem} ${item.cause} ${item.solution.join(' ')}`
      const all = matchesAllTokens(text, tokens)
      const any = all || matchesAnyToken(text, tokens)
      if (!any) continue
      score += all ? 24 : 8
      if (item.problem.toLowerCase().includes(cleanQuery)) score += 16
      matchedSections.push({
        kind: 'masalah',
        title: item.problem,
        snippet: item.solution[0] || item.cause,
      })
    }

    for (const wf of entry.workflows) {
      const text = `${wf.title} ${wf.whenToUse || ''} ${wf.steps.join(' ')}`
      const all = matchesAllTokens(text, tokens)
      const any = all || matchesAnyToken(text, tokens)
      if (!any) continue
      score += all ? 18 : 6
      matchedSections.push({
        kind: 'cara-pakai',
        title: wf.title,
        snippet: wf.steps[0] || wf.whenToUse || '',
      })
    }

    for (const rule of entry.importantRules) {
      const all = matchesAllTokens(rule, tokens)
      const any = all || matchesAnyToken(rule, tokens)
      if (!any) continue
      score += all ? 14 : 4
      matchedSections.push({
        kind: 'aturan',
        title: 'Aturan Penting',
        snippet: rule,
      })
    }

    for (const tab of entry.tabs || []) {
      const text = `${tab.label} ${tab.description}`
      const all = matchesAllTokens(text, tokens)
      const any = all || matchesAnyToken(text, tokens)
      if (!any) continue
      score += all ? 12 : 4
      matchedSections.push({
        kind: 'tab',
        title: `Tab ${tab.label}`,
        snippet: tab.description,
      })
    }

    if (score === 0) continue

    const hasAccess = !allowedSet || !entry.featureId || allowedSet.has(entry.featureId)
    if (hasAccess) score += 6
    if (options?.currentGuideId && entry.id === options.currentGuideId) score += 4

    results.push({
      entry,
      score,
      hasAccess,
      matchedSections: matchedSections.slice(0, 3),
    })
  }

  return results.sort((a, b) => b.score - a.score)
}

export function splitRoleNotes(
  entry: DashboardGuideEntry,
  userRoles: string[] = [],
  primaryRole?: string,
): { mine: GuideRoleNote[]; others: GuideRoleNote[] } {
  const userRoleSet = new Set(
    [primaryRole, ...userRoles].filter((role): role is string => typeof role === 'string' && role.trim().length > 0),
  )

  if (userRoleSet.size === 0) {
    return { mine: entry.roleNotes, others: [] }
  }

  const mine: GuideRoleNote[] = []
  const others: GuideRoleNote[] = []

  for (const note of entry.roleNotes) {
    if (note.roles.some(role => userRoleSet.has(role))) {
      mine.push(note)
    } else {
      others.push(note)
    }
  }

  return { mine, others }
}
