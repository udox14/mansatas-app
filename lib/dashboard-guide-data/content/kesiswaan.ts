import type { DashboardGuideEntry } from '../types'

export const KESISWAAN_GUIDES: DashboardGuideEntry[] = [
  {
    id: 'siswa',
    domain: 'kesiswaan',
    featureId: 'siswa',
    title: 'Data Induk Siswa',
    route: '/dashboard/siswa',
    keywords: ['siswa', 'nisn', 'buku induk', 'siswa keluar', 'alumni', 'import siswa', 'foto siswa', 'hapus permanen'],
    summary: 'Direktori induk seluruh siswa aktif, pindahan, keluar, dan alumni lengkap dengan pencarian cepat, foto, impor massal Excel, serta akses ke Buku Induk Siswa.',
    purpose: 'Menjadi pusat pencarian dan pengelolaan biodata utama siswa serta pintu masuk menuju profil lengkap per siswa.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu'],
        summary: 'Memiliki akses penuh: menambah siswa, mengimpor Excel massal, mengedit biodata, mengunggah foto, melihat tab Keluar, mengekspor data, hingga menghapus entri salah input.',
      },
      {
        roles: ['kepsek', 'wakamad'],
        summary: 'Dapat mencari seluruh siswa, mengekspor daftar siswa, dan membuka Buku Induk detail setiap siswa.',
      },
      {
        roles: ['wali_kelas', 'guru_bk'],
        summary: 'Dapat mencari direktori dan membuka Buku Induk khusus untuk siswa di kelas binaan atau kelas walinya.',
      },
      {
        roles: ['guru', 'guru_piket', 'resepsionis', 'satpam', 'pramubakti', 'guru_ppl', 'guru_tahfidz', 'operator', 'bendahara_komite', 'pembina_ekstrakurikuler', 'ketua_komite', 'anggota_komite'],
        summary: 'Melihat daftar dan foto siswa sesuai keperluan identifikasi layanan (detail biodata pribadi dibatasi).',
      },
    ],
    tabs: [
      { label: 'Siswa Aktif', description: 'Daftar siswa aktif (bisa beralih antara tampilan Tabel atau Galeri Foto) dengan filter Kelas (termasuk Tanpa Kelas), Tingkat, Angkatan, dan Status.' },
      { label: 'Keluar', description: 'Khusus Super Admin & Admin TU: daftar siswa berstatus lulus, pindah, atau keluar beserta tombol pemulihan.' },
    ],
    workflows: [
      {
        id: 'import-data-siswa',
        title: 'Memperbarui atau Menambah Data Siswa via Excel',
        roles: ['super_admin', 'admin_tu'],
        steps: [
          'Klik tombol Import di bilah alat lalu unduh template Excel terlebih dahulu.',
          'Isi kolom NISN untuk setiap siswa (sistem mencocokkan pembaruan hanya berdasarkan NISN, bukan nama).',
          'Biarkan kosong kolom yang tidak ingin diubah agar data lama siswa tidak tertimpa.',
          'Unggah file Excel lalu periksa hasil impornya.',
        ],
      },
      {
        id: 'bedakan-keluar-vs-hapus',
        title: 'Mengeluarkan Siswa vs Menghapus Data Salah Input',
        roles: ['super_admin', 'admin_tu'],
        steps: [
          'Untuk siswa yang lulus, pindah, atau berhenti sekolah: buka detail siswa tersebut lalu pilih Aksi Lain > Tandai Siswa Keluar agar histori keuangan, nilai, dan pelanggarannya tetap terjaga.',
          'Gunakan Hapus Permanen hanya jika data tersebut murni salah ketik/data uji coba dan belum memiliki tagihan DSPT/PMB.',
        ],
      },
    ],
    importantRules: [
      'Pencocokan pembaruan saat Import Excel hanya melihat NISN; siswa baru wajib memiliki NISN yang belum pernah dipakai (termasuk di arsip hapus).',
      'Kolom kosong di file Excel impor tidak akan menghapus nilai yang sudah tersimpan di sistem.',
      'Tombol Hapus Permanen otomatis ditolak sistem apabila siswa sudah terhubung ke data PMB atau catatan DSPT agar riwayat keuangan tetap utuh.',
      'Siswa tanpa kelas (misalnya hasil konversi PMB sebelum masuk rombel) dapat dicari menggunakan filter Kelas > Tanpa Kelas.',
    ],
    troubleshooting: [
      {
        id: 'gagal-hapus-siswa-pmb',
        problem: 'Muncul penolakan saat hendak menghapus permanen seorang siswa.',
        cause: 'Siswa tersebut sudah terhubung dengan data pendaftaran PMB atau tagihan DSPT di sistem keuangan.',
        solution: [
          'Jangan gunakan Hapus Permanen. Klik nama siswa untuk membuka Buku Induk, lalu pilih Aksi Lain > Tandai Siswa Keluar.',
        ],
      },
      {
        id: 'tidak-bisa-buka-detail-siswa',
        problem: 'Saat mengklik baris siswa, halaman kembali ke daftar siswa atau tidak membuka Buku Induk.',
        cause: 'Peran Anda saat ini tidak memiliki hak membuka biodata lengkap siswa tersebut (Wali Kelas dan Guru BK hanya bisa membuka siswa di kelas binaannya).',
        solution: [
          'Pastikan siswa tersebut berada di kelas binaan Anda pada tahun ajaran aktif, atau hubungi Admin TU bila memerlukan informasi biodata resmi.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Kelas & Rombel', href: '/dashboard/kelas', reason: 'Mengelola rombongan belajar dan menempatkan siswa tanpa kelas.' },
      { title: 'Plotting & Kenaikan', href: '/dashboard/plotting', reason: 'Membagi siswa baru, penjurusan kelas 11, hingga meluluskan kelas 12.' },
      { title: 'Tagihan DSPT & SPP', href: '/dashboard/keuangan/dspt', reason: 'Mengelola tagihan komite siswa aktif maupun nonaktif.' },
    ],
  },
  {
    id: 'siswa-detail',
    domain: 'kesiswaan',
    featureId: 'siswa',
    title: 'Buku Induk Detail Siswa',
    route: '/dashboard/siswa/[id]',
    keywords: ['buku induk', 'biodata siswa', 'mutasi kelas', 'tandai keluar', 'poin seumur hidup', 'riwayat kelas'],
    summary: 'Profil menyeluruh satu siswa meliputi biodata, nilai akademik lintas semester, tata tertib, perizinan, rekap absensi, catatan siswa, serta ringkasan keuangan.',
    purpose: 'Menjadi tampilan satu pintu untuk meninjau riwayat lengkap perjalanan seorang siswa di madrasah sekaligus melakukan mutasi kelas, menandai keluar, atau mencetak Full Report.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu'],
        summary: 'Melihat semua 7 tab serta berhak mengedit biodata, melakukan mutasi kelas, menandai keluar/membatalkan status keluar, dan mencetak Full Report.',
      },
      {
        roles: ['kepsek', 'wakamad'],
        summary: 'Melihat seluruh 7 tab, mencetak Full Report, dan membuka Insight Verifikasi siswa tersebut.',
      },
      {
        roles: ['wali_kelas'],
        summary: 'Membaca profil lengkap siswa di kelas walinya (tab baca saja; mutasi/edit biodata hanya oleh Admin TU/Super Admin).',
      },
      {
        roles: ['guru_bk'],
        summary: 'Membaca profil siswa di kelas binaan BK-nya dan mencetak Full Report jika diperlukan untuk penanganan.',
      },
    ],
    tabs: [
      { label: 'Biodata Lengkap', description: 'Identitas pribadi siswa, NISN/NIK, data orang tua/wali, kontak WhatsApp, serta alamat domisili/asrama.' },
      { label: 'Akademik & Nilai', description: 'Nilai rapor terkelompok per tingkat (Kelas 10, 11, 12) untuk Semester 1 sampai 6.' },
      { label: 'Tata Tertib', description: 'Riwayat pelanggaran lintas tahun ajaran, jumlah kasus periode aktif, serta total poin seumur hidup dari catatan yang sudah terbit.' },
      { label: 'Perizinan', description: 'Gabungan riwayat Izin Keluar Komplek, Izin Tidak Masuk Kelas, dan keterangan absensi wali kelas.' },
      { label: 'Rekap Absensi', description: 'Ringkasan kehadiran siswa per semester dan riwayat harian.' },
      { label: 'Catatan Siswa', description: 'Kumpulan catatan internal perkembangan atau sikap siswa dari guru dan wali kelas.' },
      { label: 'Keuangan', description: 'Ringkasan status DSPT, tunggakan SPP lama, serta 15 transaksi terakhir siswa.' },
    ],
    workflows: [
      {
        id: 'mutasi-atau-keluar-siswa',
        title: 'Memindahkan Kelas atau Menandai Siswa Keluar',
        roles: ['super_admin', 'admin_tu'],
        steps: [
          'Klik menu dropdown Aksi Lain di kanan atas halaman profil.',
          'Pilih Mutasi / Pindah Kelas untuk memindahkan ke kelas tujuan, atau Tandai Siswa Keluar beserta tanggal/alasan.',
          'Jika siswa batal keluar/pindah, gunakan aksi Batalkan Status Keluar agar siswa otomatis dikembalikan ke kelas terakhirnya.',
        ],
      },
      {
        id: 'cetak-full-report-dari-profil',
        title: 'Mencetak Laporan Lengkap (Full Report)',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'guru_bk'],
        steps: [
          'Klik Aksi Lain di bagian kanan atas profil siswa.',
          'Pilih Cetak Full Report untuk memilih periode serta bagian laporan yang ingin dicetak ke kertas A4.',
        ],
      },
    ],
    importantRules: [
      'Total poin pada tab Tata Tertib dihitung secara kumulatif seumur hidup lintas tahun ajaran hanya dari catatan berstatus Terbit (catatan Menunggu/Ditolak tampil sebagai riwayat tetapi tidak menambah poin).',
      'Catatan pelanggaran historis sebelum Mei 2026 ditampilkan dengan pelapor "Migrasi Data".',
      'Tandai Keluar mengosongkan kelas aktif siswa sambil menyimpan kelas sebelumnya sehingga Batalkan Status Keluar dapat memulihkannya otomatis.',
    ],
    troubleshooting: [
      {
        id: 'edit-biodata-ditolak-non-admin',
        problem: 'Tidak bisa menyimpan perubahan biodata siswa di halaman detail.',
        cause: 'Perubahan biodata induk, mutasi, dan status keluar di server hanya diizinkan untuk Super Admin dan Admin TU.',
        solution: [
          'Kirimkan data perbaikan ke Admin TU agar diperbarui pada data induk siswa.',
        ],
      },
      {
        id: 'poin-terlihat-berbeda-dengan-daftar',
        problem: 'Ada pelanggaran yang tertulis di tab Tata Tertib, tetapi jumlah poin total tidak bertambah.',
        cause: 'Pelanggaran tersebut masih berstatus Menunggu Verifikasi atau Ditolak.',
        solution: [
          'Jika mode verifikasi Portal Ortu aktif, pimpinan atau wali kelas perlu menerbitkan catatan tersebut di menu Kedisiplinan terlebih dahulu.',
        ],
        actionLink: { label: 'Buka Kedisiplinan', href: '/dashboard/kedisiplinan' },
      },
    ],
    relatedLinks: [
      { title: 'Daftar Induk Siswa', href: '/dashboard/siswa', reason: 'Kembali ke pencarian semua siswa.' },
      { title: 'Verifikasi Siswa', href: '/dashboard/verifikasi-siswa', reason: 'Melihat indikator risiko lintas domain siswa.' },
    ],
  },
  {
    id: 'siswa-full-report',
    domain: 'kesiswaan',
    featureId: 'siswa',
    title: 'Cetak Full Report Siswa',
    route: '/dashboard/siswa/[id]/full-report',
    keywords: ['full report', 'cetak profil siswa', 'rapor lengkap', 'rahasia', 'pdf hitam putih', '7 bagian'],
    summary: 'Halaman pratinjau dan pencetakan dokumen resmi Full Report A4 hitam-putih yang merangkum seluruh aspek perkembangan satu siswa.',
    purpose: 'Menyiapkan dokumen cetak lengkap untuk rapat kenaikan kelas, penanganan BK, atau arsip pimpinan dengan memilih periode dan bagian data yang relevan.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Dapat mencetak Full Report seluruh siswa pada semua periode dan bagian laporan.',
      },
      {
        roles: ['guru_bk'],
        summary: 'Hanya dapat membuka dan mencetak Full Report untuk siswa di kelas binaan BK-nya pada tahun ajaran aktif.',
      },
    ],
    workflows: [
      {
        id: 'atur-dan-cetak-full-report',
        title: 'Mengonfigurasi & Mencetak Full Report',
        steps: [
          'Pilih Periode laporan di bilah kontrol (Seluruh Riwayat, tahun ajaran tertentu, atau semester tertentu).',
          'Centang bagian laporan yang ingin disertakan (minimal 1 dari 7 bagian: Identitas & Riwayat, Akademik & Minat, Kehadiran & Izin, Kedisiplinan, BK & Catatan Internal, Tahfidz & Ekstrakurikuler, serta Komunikasi & Administrasi).',
          'Klik Cetak / Simpan PDF lalu simpan melalui dialog cetak.',
        ],
      },
    ],
    importantRules: [
      'Dokumen dicetak dengan format hitam-putih resmi berlabel RAHASIA — DOKUMEN INTERNAL dan tanda tangan Kepala Madrasah serta Wali Kelas.',
      'Minimal 1 bagian laporan harus dicentang agar tombol cetak aktif.',
      'Rekap absensi di tiap semester historis dihitung mengikuti riwayat kelas siswa pada semester tersebut, bukan kelas aktifnya sekarang.',
    ],
    troubleshooting: [
      {
        id: 'tombol-cetak-full-report-mati',
        problem: 'Tombol Cetak / Simpan PDF tidak bisa diklik.',
        cause: 'Seluruh kotak centang bagian laporan dalam keadaan kosong (mengklik Kosongkan).',
        solution: [
          'Centang minimal satu bagian laporan atau klik tombol Pilih Semua / Reset di bilah atas.',
        ],
      },
      {
        id: 'ttd-full-report-kosong',
        problem: 'Kolom tanda tangan Kepala Madrasah atau Wali Kelas di halaman bawah laporan tidak bergambar.',
        cause: 'Pejabat/wali kelas belum mengunggah tanda tangan digital di halaman Profil Saya atau Guru & Pegawai.',
        solution: [
          'Minta Kepala Madrasah atau Wali Kelas mengunggah gambar tanda tangan di Profil Saya, lalu muat ulang halaman cetak ini.',
        ],
        actionLink: { label: 'Buka Profil Saya', href: '/dashboard/settings/profile' },
      },
    ],
    relatedLinks: [
      { title: 'Daftar Induk Siswa', href: '/dashboard/siswa', reason: 'Memilih siswa lain untuk dicetak.' },
    ],
  },
  {
    id: 'kelas',
    domain: 'kesiswaan',
    featureId: 'kelas',
    title: 'Kelas & Rombongan Belajar',
    route: '/dashboard/kelas',
    keywords: ['rombel', 'wali kelas', 'jurusan', 'km kelas', 'kbm nonaktif', 'assign bk', 'cetak absensi kosong'],
    summary: 'Pengelolaan daftar kelas per tingkat dan tahun ajaran, penetapan wali kelas, jurusan, KM kelas, pembinaan BK, serta status aktif KBM.',
    purpose: 'Menjadi pusat pengaturan rombongan belajar agar setiap kelas memiliki wali kelas, pembimbing BK, jurusan yang sah, dan penanda nonaktif KBM (misalnya kelas 12 setelah ujian).',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Mengelola seluruh data kelas, menyimpan jurusan/wali massal, menonaktifkan KBM kelas, menetapkan Assign BK, dan mencetak lembar absensi.',
      },
      {
        roles: ['admin_tu'],
        summary: 'Mengelola kelas, wali kelas, jurusan, status KBM nonaktif, impor/tambah kelas, dan Cetak Absensi.',
      },
      {
        roles: ['kepsek', 'wakamad'],
        summary: 'Mengelola struktur kelas, wali kelas, jurusan, dan pemantauan rombongan belajar.',
      },
      {
        roles: ['guru', 'wali_kelas', 'guru_bk', 'guru_piket', 'guru_ppl', 'guru_tahfidz'],
        summary: 'Melihat daftar kelas, wali kelas, dan jumlah siswa per rombongan belajar.',
      },
    ],
    workflows: [
      {
        id: 'ubah-wali-dan-jurusan',
        title: 'Mengubah Wali Kelas atau Jurusan Secara Cepat',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        steps: [
          'Pastikan Tahun Ajaran yang dipilih adalah Tahun Ajaran Aktif.',
          'Ubah pilihan Jurusan atau Wali Kelas langsung di kolom tabel.',
          'Klik tombol Simpan yang muncul pada bilah mengambang di bagian bawah layar (peran Wali Kelas otomatis disinkronkan ke akun guru tersebut).',
        ],
      },
      {
        id: 'nonaktifkan-kbm-kelas12',
        title: 'Menonaktifkan KBM Kelas 12 Setelah Ujian',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        whenToUse: 'Agar guru mapel kelas 12 tidak dianggap alfa/kosong setelah seluruh pembelajaran kelas 12 berakhir.',
        steps: [
          'Isi tanggal mulai pada kolom Nonaktif mulai di bilah alat.',
          'Klik tombol Nonaktifkan Kelas 12 (atau ubah per kelas lewat ikon aksi baris).',
          'Mulai tanggal tersebut, kewajiban agenda guru, absensi siswa, dan rekap KBM untuk kelas bersangkutan otomatis berhenti.',
        ],
      },
    ],
    importantRules: [
      'Jika Anda memilih Tahun Ajaran terdahulu (non-aktif), halaman otomatis masuk Mode Riwayat yang hanya bisa dibaca tanpa tombol edit atau hapus.',
      'Kelas tidak dapat dihapus selama masih memiliki minimal 1 siswa aktif di dalamnya.',
      'Menetapkan atau mengganti Wali Kelas di sini otomatis memberi/mencabut peran Wali Kelas pada akun guru bersangkutan.',
      'KM Kelas hanya bisa dipilih dari siswa aktif yang terdaftar di kelas tersebut.',
    ],
    troubleshooting: [
      {
        id: 'tombol-edit-kelas-hilang',
        problem: 'Semua tombol Tambah, Edit, Hapus, dan pengaturan KBM tidak muncul.',
        cause: 'Filter Tahun Ajaran di bagian atas sedang memilih tahun ajaran lampau (bukan tahun ajaran aktif).',
        solution: [
          'Ubah dropdown Tahun Ajaran kembali ke periode yang berstatus Aktif.',
        ],
      },
      {
        id: 'badge-jurusan-usang',
        problem: 'Muncul tanda peringatan jurusan "Usang" pada suatu kelas.',
        cause: 'Nama jurusan kelas tersebut sudah dihapus dari daftar jurusan pada tahun ajaran aktif di Pengaturan Aplikasi.',
        solution: [
          'Pilih jurusan terbaru yang sesuai pada kolom Jurusan kelas tersebut lalu klik Simpan di bilah bawah.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Plotting & Kenaikan', href: '/dashboard/plotting', reason: 'Membagi siswa ke dalam kelas-kelas ini secara merata atau acak per jurusan.' },
      { title: 'Bimbingan Konseling (BK)', href: '/dashboard/bk', reason: 'Menggunakan hasil Assign BK sebagai batas cakupan siswa per Guru BK.' },
    ],
  },
  {
    id: 'kelas-detail',
    domain: 'kesiswaan',
    featureId: 'kelas',
    title: 'Detail Anggota Kelas & Mutasi',
    route: '/dashboard/kelas/[id]',
    keywords: ['anggota kelas', 'tambah siswa kelas', 'mutasi', 'barter siswa', 'tukar kelas', 'kapasitas penuh'],
    summary: 'Pengelolaan daftar siswa dalam satu kelas tertentu, penempatan siswa tanpa kelas, serta proses mutasi pindah atau tukar (barter) antar kelas setingkat.',
    purpose: 'Memudahkan pengelola melihat komposisi laki-laki/perempuan di suatu kelas, memasukkan siswa baru yang belum berkelas, dan memindahkan siswa antar kelas tanpa merusak riwayat kelas.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Melihat daftar siswa di kelas, menambahkan siswa tanpa kelas, serta memproses Mutasi Pindah Biasa maupun Mutasi Barter.',
      },
    ],
    workflows: [
      {
        id: 'masukkan-siswa-tanpa-kelas',
        title: 'Memasukkan Siswa Baru ke Kelas',
        steps: [
          'Klik tombol Tambah Siswa di bagian atas tabel kelas.',
          'Pilih satu atau beberapa siswa berstatus aktif yang saat ini belum memiliki kelas.',
          'Simpan; siswa langsung masuk ke kelas ini dan tercatat dalam riwayat kelas tahun ajaran aktif.',
        ],
      },
      {
        id: 'mutasi-atau-barter-siswa',
        title: 'Memindahkan atau Menukar (Barter) Siswa Antar Kelas',
        steps: [
          'Klik tombol Mutasi pada baris siswa yang ingin dipindahkan.',
          'Pilih mode Pindah Biasa atau Barter/Tukar dengan siswa lain dari kelas tujuan pada tingkat yang sama.',
          'Konfirmasi; sistem memindahkan keduanya secara bersamaan dan memperbarui riwayat kelas.',
        ],
      },
    ],
    importantRules: [
      'Mutasi atau Barter hanya dapat dilakukan menuju kelas lain pada tingkat yang sama (misalnya sesama Kelas 10, 11, atau 12).',
      'Daftar Tambah Siswa hanya menampilkan siswa berstatus Aktif yang belum memiliki kelas.',
    ],
    troubleshooting: [
      {
        id: 'kelas-tujuan-mutasi-tidak-ada',
        problem: 'Kelas tujuan yang diinginkan tidak muncul saat hendak memutasi siswa.',
        cause: 'Kelas tujuan berada di tingkat berbeda atau sama dengan kelas saat ini.',
        solution: [
          'Pastikan kelas tujuan berada di tingkat dan tahun ajaran aktif yang sama. Untuk naik/turun tingkat lintas tahun ajaran, gunakan menu Plotting & Kenaikan.',
        ],
        actionLink: { label: 'Buka Plotting & Kenaikan', href: '/dashboard/plotting' },
      },
      {
        id: 'siswa-tidak-ada-di-tambah-siswa',
        problem: 'Siswa pindahan atau PMB tidak ditemukan di tombol Tambah Siswa.',
        cause: 'Siswa belum dikonversi dari PMB menjadi siswa aktif, atau siswa sudah terpasang di kelas lain.',
        solution: [
          'Cek di menu PMB apakah tombol Jadi Siswa sudah dijalankan, atau cek di Data Induk Siswa apakah ia sudah berada di kelas lain.',
        ],
        actionLink: { label: 'Cek Daftar Siswa', href: '/dashboard/siswa' },
      },
    ],
    relatedLinks: [
      { title: 'Daftar Kelas', href: '/dashboard/kelas', reason: 'Kembali ke daftar semua rombel.' },
      { title: 'PMB', href: '/dashboard/pmb', reason: 'Mengonversi calon siswa baru agar masuk ke daftar siswa tanpa kelas.' },
    ],
  },
  {
    id: 'plotting',
    domain: 'kesiswaan',
    featureId: 'plotting',
    title: 'Plotting & Kenaikan Kelas',
    route: '/dashboard/plotting',
    keywords: ['plotting baru', 'penjurusan', 'naik kelas', 'acak kelas 12', 'kelulusan', 'batal lulus', 'tahun ajaran tujuan'],
    summary: 'Pengelolaan penempatan siswa baru kelas 10, peminatan/penjurusan ke kelas 11, pengacakan rombel kelas 12 per jurusan, serta kelulusan siswa.',
    purpose: 'Membagi siswa secara adil dan seimbang komposisi laki-laki/perempuannya ke dalam rombel baru, baik sebagai rencana untuk tahun ajaran mendatang maupun diterapkan langsung.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Mengelola keempat proses plotting dan kelulusan serta mengekspor hasilnya.',
      },
    ],
    tabs: [
      { label: '1. Plotting Baru', description: 'Membagi siswa aktif yang belum memiliki kelas ke rombongan belajar kelas 10 secara proporsional.' },
      { label: '2. Penjurusan (11)', description: 'Mencatat minat jurusan siswa kelas 10, melihat kebutuhan rombel per jurusan, mencetak blanko penjurusan, dan memplot naik ke kelas 11.' },
      { label: '3. Acak Naik (12)', description: 'Mengacak ulang komposisi siswa kelas 11 naik ke kelas 12 dengan tetap menjaga masing-masing jurusan tetap sama.' },
      { label: '4. Kelulusan', description: 'Meluluskan siswa kelas 12 per kelas (maksimal 500 siswa sekali proses) atau memulihkan status siswa yang batal diluluskan.' },
    ],
    workflows: [
      {
        id: 'plotting-rencana-vs-aktif',
        title: 'Menyusun Rencana Rombel Tahun Ajaran Baru',
        whenToUse: 'Menyiapkan pembagian kelas sebelum pergantian tahun ajaran resmi dimulai.',
        steps: [
          'Pada bilah konteks atas, pilih Data asal (TA aktif) dan pilih Simpan hasil ke Tahun Ajaran tujuan yang baru lalu klik Terapkan.',
          'Jalankan simulasi pada tab yang sesuai (Plotting Baru, Penjurusan 11, atau Acak Naik 12) hingga sebaran merata.',
          'Klik Simpan; hasil tersimpan aman di riwayat tahun ajaran tujuan tanpa mengubah kelas aktif siswa saat ini sampai Tahun Ajaran baru tersebut diaktifkan di Pengaturan Aplikasi.',
        ],
      },
      {
        id: 'proses-kelulusan-kelas12',
        title: 'Meluluskan atau Memulihkan Kelulusan Kelas 12',
        steps: [
          'Buka tab 4. Kelulusan lalu pilih kelas 12 yang akan diluluskan (daftar awalnya sengaja kosong demi keamanan).',
          'Centang siswa yang lulus lalu jalankan aksi Luluskan (status siswa menjadi Lulus dan kelasnya dilepas).',
          'Jika terjadi kekeliruan, ganti mode ke Pulihkan/Batalkan Kelulusan untuk mengembalikan siswa ke kelas 12 asalnya.',
        ],
      },
    ],
    importantRules: [
      'Menyimpan hasil ke Tahun Ajaran yang BELUM aktif hanya menyimpannya sebagai rencana rombel; kelas siswa baru benar-benar berpindah saat Tahun Ajaran tersebut diaktifkan di Pengaturan Aplikasi.',
      'Jika Anda memilih Tahun Ajaran tujuan = Tahun Ajaran Aktif saat ini, kelas siswa langsung berubah seketika.',
      'Algoritma pembagian otomatis menyeimbangkan jumlah laki-laki dan perempuan secara genap di tiap kelas.',
      'Pada tab 3. Acak Naik (12), siswa tetap berada dalam jurusan yang sama; pastikan kelas 12 untuk setiap jurusan tersebut sudah dicentang.',
    ],
    troubleshooting: [
      {
        id: 'kelas-siswa-belum-berpindah',
        problem: 'Sudah menjalankan dan menyimpan Plotting naik kelas, tetapi di Data Induk Siswa kelas mereka masih kelas lama.',
        cause: 'Target "Simpan hasil ke" diarahkan ke Tahun Ajaran baru yang statusnya belum diaktifkan di Pengaturan Aplikasi.',
        solution: [
          'Ini memang cara kerja aman sistem agar kelas tahun berjalan tidak rusak. Jika pergantian tahun ajaran sudah resmi tiba, aktifkan Tahun Ajaran baru tersebut di Pengaturan Aplikasi agar kelas siswa otomatis berpindah sesuai rencana plotting.',
        ],
        actionLink: { label: 'Buka Pengaturan Tahun Ajaran', href: '/dashboard/settings' },
      },
      {
        id: 'daftar-kelulusan-kosong',
        problem: 'Daftar siswa di tab 4. Kelulusan terlihat kosong.',
        cause: 'Dropdown kelas pada tab Kelulusan sengaja dikosongkan di awal untuk mencegah kesalahan meluluskan seluruh angkatan sekaligus.',
        solution: [
          'Pilih kelas 12 tertentu pada dropdown kelas terlebih dahulu untuk menampilkan daftar siswanya.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Kelas & Rombel', href: '/dashboard/kelas', reason: 'Memastikan kelas tujuan di tahun ajaran target sudah dibuat beserta jurusannya.' },
      { title: 'Pengaturan Aplikasi', href: '/dashboard/settings', reason: 'Mengaktifkan Tahun Ajaran baru ketika masa belajar baru dimulai.' },
    ],
  },
  {
    id: 'pmb',
    domain: 'kesiswaan',
    featureId: 'pmb',
    title: 'PMB (Penerimaan Murid Baru)',
    route: '/dashboard/pmb',
    keywords: ['pmb', 'ppdb', 'pendaftar', 'verifikasi berkas', 'jadi siswa', 'alih reguler', 'jadwal tes', 'daftar ulang'],
    summary: 'Pengelolaan verifikasi berkas calon siswa baru, penjadwalan tes masuk otomatis, pencatatan kelulusan, alih jalur, hingga konversi menjadi siswa aktif.',
    purpose: 'Mengelola seluruh siklus penerimaan peserta didik baru mulai dari pendaftaran hingga siap diproses pembayarannya di Kasir Daftar Ulang.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Memverifikasi atau menolak berkas pendaftar, mengatur jadwal tes, mengimpor/menetapkan hasil kelulusan, mengalihkan jalur Prestasi ke Reguler, dan mengonversi pendaftar menjadi siswa resmi.',
      },
    ],
    tabs: [
      { label: 'Data Pendaftar', description: 'Daftar calon siswa lengkap dengan filter Jalur, Verifikasi, Kelulusan, Tahap Daftar Ulang, aksi massal, dan tombol Jadi Siswa.' },
      { label: 'Jadwal & Plotting', description: 'Mengelola sesi/kapasitas ruang tes masuk dan menjalankan auto-plotting bagi pendaftar yang sudah terverifikasi.' },
      { label: 'Export Data', description: 'Mengunduh data pendaftar ke format Excel sesuai kebutuhan panitia.' },
      { label: 'Pengaturan', description: 'Pengaturan periode, jadwal, serta konfigurasi penerimaan PMB.' },
    ],
    workflows: [
      {
        id: 'konversi-pendaftar-jadi-siswa',
        title: 'Mengonversi Pendaftar Diterima Menjadi Siswa',
        steps: [
          'Pastikan pendaftar sudah Terverifikasi, status kelulusannya Diterima, konfirmasi daftar ulangnya Bersedia, dan jenis kelaminnya valid.',
          'Klik tombol Jadi Siswa pada baris pendaftar (atau centang beberapa sekaligus dan pilih Jadikan Siswa).',
          'Setelah berhasil, lanjutkan ke tombol Buka Kasir untuk mencatat tagihan/pembayaran DSPT awal di Kasir Daftar Ulang.',
        ],
      },
      {
        id: 'alih-prestasi-ke-reguler',
        title: 'Mengalihkan Pendaftar Jalur Prestasi ke Jalur Reguler',
        whenToUse: 'Jika peserta jalur Prestasi belum dinyatakan diterima namun tetap mendaftar ulang ikut seleksi Reguler.',
        steps: [
          'Filter pendaftar jalur Prestasi yang belum berstatus Jadi Siswa dan kelulusannya Pending atau Tidak Diterima.',
          'Gunakan aksi Alih Reguler (satuan atau massal); status verifikasi dan jadwal tes lama direset agar dapat diverifikasi dan dijadwalkan ulang pada jalur Reguler.',
        ],
      },
    ],
    importantRules: [
      'Tombol Jadi Siswa hanya muncul dan memproses pendaftar jika 5 syarat terpenuhi: belum pernah menjadi siswa, berkas sudah terverifikasi, kelulusan Diterima, konfirmasi daftar ulang Bersedia, dan jenis kelamin terisi valid.',
      'Jika NISN pendaftar sudah ada di database siswa, sistem hanya menautkan jika NIK dan Nama Lengkap identik; jika berbeda, konversi ditolak untuk mencegah tertukarnya data.',
      'Tahap Daftar Ulang dianggap Selesai sepenuhnya setelah catatan DSPT-nya tercatat melalui Kasir Daftar Ulang.',
      'Penolakan berkas mewajibkan alasan minimal 5 karakter; slot jadwal tes yang sudah terisi peserta tidak dapat dihapus sebelum dikosongkan.',
    ],
    troubleshooting: [
      {
        id: 'tombol-jadi-siswa-tidak-muncul',
        problem: 'Pendaftar sudah dinyatakan Diterima tetapi tombol Jadi Siswa tidak muncul atau dilewati saat proses massal.',
        cause: 'Salah satu dari 5 syarat belum lengkap — paling sering berkas belum dicentang Terverifikasi atau konfirmasi daftar ulang masih Belum Konfirmasi.',
        solution: [
          'Buka detail pendaftar tersebut dan pastikan status Verifikasi = Terverifikasi, Kelulusan = Diterima, Konfirmasi Daftar Ulang = Bersedia, dan Jenis Kelamin valid.',
        ],
      },
      {
        id: 'daftar-ulang-belum-selesai',
        problem: 'Siswa sudah dikonversi lewat Jadi Siswa, tetapi status Daftar Ulang-nya masih Menunggu Kasir.',
        cause: 'Status Selesai ditentukan oleh ada tidaknya pencatatan DSPT di Kasir Daftar Ulang.',
        solution: [
          'Klik tombol Buka Kasir pada baris pendaftar atau buka menu Kasir Daftar Ulang untuk menetapkan target DSPT / pembayaran awal siswa tersebut.',
        ],
        actionLink: { label: 'Buka Kasir Daftar Ulang', href: '/dashboard/keuangan/daftar-ulang' },
      },
    ],
    relatedLinks: [
      { title: 'Kasir Daftar Ulang', href: '/dashboard/keuangan/daftar-ulang', reason: 'Tahap lanjutan pencatatan target DSPT dan pembayaran awal setelah Jadi Siswa.' },
      { title: 'Plotting & Kenaikan', href: '/dashboard/plotting', reason: 'Membagi siswa baru yang belum memiliki kelas ke rombongan belajar kelas 10.' },
    ],
  },
  {
    id: 'kelas-binaan',
    domain: 'kesiswaan',
    featureId: 'kelas-binaan',
    title: 'Kelas Binaan (Wali Kelas)',
    route: '/dashboard/kelas-binaan',
    keywords: ['wali kelas', 'kehadiran harian', 'koreksi alfa', 'perlu perhatian', 'panggilan ortu', 'notifikasi wali'],
    summary: 'Pusat kerja utama Wali Kelas untuk memantau kehadiran harian siswa binaan, mengajukan koreksi Alfa, mengelola daftar siswa perlu perhatian, dan menindaklanjuti catatan siswa.',
    purpose: 'Menyatukan seluruh tugas pembinaan satu rombongan belajar agar wali kelas cepat merespons ketidakhadiran, pelanggaran, dan komunikasi dengan orang tua.',
    roleNotes: [
      {
        roles: ['wali_kelas'],
        summary: 'Mengakses seluruh 6 tab untuk kelas binaannya sendiri (serta kelas yang sedang dicover sementara sebagai pengganti cuti pada tanggal berlaku).',
      },
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Dapat berganti-ganti melihat semua kelas melalui pemilih kelas di bagian atas halaman.',
      },
    ],
    tabs: [
      { label: 'Ringkasan', description: 'Ikhtisar kehadiran kelas hari ini, siswa yang memerlukan tindak lanjut, dan akses cepat ke Kotak Masuk Notifikasi.' },
      { label: 'Kehadiran Harian', description: 'Mengisi atau mengoreksi status kehadiran harian siswa per tanggal (dan mengajukan Koreksi Alfa bila ada catatan Alfa dari guru mapel).' },
      { label: 'Rekap Absensi', description: 'Rekap kehadiran kelas binaan per blok mata pelajaran, harian, maupun bulanan langsung di tempat.' },
      { label: 'Daftar Siswa', description: 'Daftar seluruh siswa kelas binaan beserta fitur ubah cepat data dasar siswa.' },
      { label: 'Perlu Perhatian', description: 'Daftar siswa dengan tingkat ketidakhadiran/poin risiko beserta catatan pembinaan dan status panggilan orang tua.' },
      { label: 'Catatan Siswa', description: 'Kumpulan catatan perilaku dan perkembangan siswa kelas binaan.' },
    ],
    workflows: [
      {
        id: 'koreksi-harian-wali',
        title: 'Memperbarui Kehadiran Siswa pada Tab Kehadiran Harian',
        steps: [
          'Pilih tab Kehadiran Harian lalu tentukan tanggal (maksimal hari ini).',
          'Untuk siswa yang masih kosong atau berstatus Sakit/Izin biasa, pilih status dan simpan keterangan.',
          'Jika siswa sudah tercatat Alfa oleh guru mapel, gunakan panel Pengajuan Koreksi Alfa di bagian bawah dengan memilih status usulan dan alasan yang jelas.',
        ],
      },
      {
        id: 'pantau-notifikasi-wali',
        title: 'Menindaklanjuti Notifikasi Kehadiran & Disiplin Kelas',
        steps: [
          'Klik tombol Notifikasi di bagian atas halaman (berangka jika ada yang belum dibaca).',
          'Kotak masuk ini khusus memuat kabar kehadiran, pelanggaran, sanksi, SP, dan klarifikasi siswa di kelas binaan Anda.',
        ],
      },
    ],
    importantRules: [
      'Keputusan kehadiran harian hanya dapat diisi sampai tanggal hari ini (WIB), tidak bisa untuk tanggal mendatang.',
      'Jika seorang siswa memiliki catatan Alfa dari guru mapel yang masih berlaku, wali kelas tidak dapat langsung mengubahnya menjadi Hadir/Sakit/Izin; perubahan wajib melalui Pengajuan Koreksi Alfa untuk disetujui pimpinan.',
      'Jika guru mapel mengubah absen saat formulir sedang dibuka, sistem menolak penyimpanan dan meminta Anda memuat ulang agar data tidak saling menimpa.',
      'Pilih opsi "Otomatis" jika ingin menghapus koreksi wali dan mengembalikan status mengikuti catatan guru mapel.',
    ],
    troubleshooting: [
      {
        id: 'tidak-bisa-langsung-ubah-alfa-wali',
        problem: 'Tombol Hadir/Sakit/Izin ditolak dengan peringatan butuh persetujuan saat memperbaiki status siswa Alfa.',
        cause: 'Siswa tersebut sudah dicatat Alfa oleh guru mata pelajaran di jam belajarnya.',
        solution: [
          'Gunakan form Pengajuan Koreksi Alfa pada halaman yang sama, pilih status usulan (Hadir/Sakit/Izin) serta alasan bukti pendukung, lalu kirim untuk disetujui di Riwayat & Koreksi Absensi.',
        ],
        actionLink: { label: 'Buka Riwayat & Koreksi Absensi', href: '/dashboard/keterangan-absensi' },
      },
      {
        id: 'kelas-binaan-tidak-muncul',
        problem: 'Tidak melihat kelas binaan atau langsung dialihkan ke Beranda.',
        cause: 'Akun Anda belum ditetapkan sebagai Wali Kelas pada salah satu rombel di Tahun Ajaran aktif.',
        solution: [
          'Hubungi Admin TU atau Wakamad untuk menetapkan nama Anda sebagai Wali Kelas pada menu Kelas.',
        ],
        actionLink: { label: 'Cek Daftar Kelas', href: '/dashboard/kelas' },
      },
    ],
    relatedLinks: [
      { title: 'Riwayat & Koreksi Absensi', href: '/dashboard/keterangan-absensi', reason: 'Memantau status atau menyetujui ajuan koreksi Alfa.' },
      { title: 'Notifikasi Kelas Binaan', href: '/dashboard/kelas-binaan/notifikasi', reason: 'Membuka kotak masuk khusus kabar siswa binaan.' },
    ],
  },
  {
    id: 'kelas-binaan-koreksi',
    domain: 'kesiswaan',
    featureId: 'kelas-binaan',
    title: 'Koreksi Cepat Kehadiran Siswa',
    route: '/dashboard/kelas-binaan/koreksi',
    keywords: ['koreksi cepat', 'notifikasi absensi', 'tenggat orang tua', 'draft otomatis', 'konflik revisi'],
    summary: 'Halaman fokus untuk mengoreksi kehadiran satu siswa pada tanggal tertentu secara cepat setelah menerima notifikasi ketidakhadiran.',
    purpose: 'Memungkinkan wali kelas segera memverifikasi kabar ketidakhadiran (misalnya dari pesan WhatsApp orang tua) sebelum tenggat laporan terkirim ke Portal Orang Tua.',
    roleNotes: [
      {
        roles: ['wali_kelas', 'super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Mengoreksi langsung status harian siswa (atau mengirim ajuan Alfa bila ada blok Alfa mapel) lengkap dengan alasan.',
      },
    ],
    workflows: [
      {
        id: 'pakai-koreksi-cepat',
        title: 'Melakukan Koreksi Cepat dari Tautan Notifikasi',
        steps: [
          'Periksa informasi catatan asli guru mapel serta jam batas pengiriman laporan awal ke orang tua di bagian atas kartu.',
          'Jika tersedia, klik status baru (Hadir/Sakit/Izin/Alfa) dan isi alasan koreksi; perubahan otomatis tersimpan setelah 2 detik.',
          'Jika tombol status mati karena ada catatan Alfa guru mapel, isi panel Pengajuan Koreksi Alfa di bagian bawah dan kirim.',
        ],
      },
    ],
    importantRules: [
      'Menampilkan tanda tenggat waktu pengiriman laporan orang tua; jika tenggat sudah lewat, koreksi tetap tercatat pada rekap harian dan memperbarui tampilan orang tua.',
      'Jika guru mapel baru saja memperbarui catatannya sementara Anda membuka halaman, simpan otomatis berhenti dan muncul tombol Gunakan data terbaru.',
    ],
    troubleshooting: [
      {
        id: 'tombol-status-terkunci-alfa',
        problem: 'Pilihan Hadir, Sakit, dan Izin di kartu atas berwarna abu-abu dan tidak bisa diklik.',
        cause: 'Siswa tersebut tercatat Alfa di satu atau lebih jam pelajaran guru mapel sehingga butuh persetujuan pimpinan.',
        solution: [
          'Gulir ke panel Pengajuan Koreksi Alfa di bawah kartu tersebut, pilih usulan dan tulis alasannya, lalu kirim ajuan.',
        ],
      },
      {
        id: 'muncul-konflik-revisi',
        problem: 'Muncul pemberitahuan bahwa data absensi telah berubah dan simpan otomatis berhenti.',
        cause: 'Guru mapel atau wali kelas pengganti baru saja memperbarui catatan pada sesi yang sama.',
        solution: [
          'Klik tombol Gunakan data terbaru untuk memuat kondisi terakhir sebelum menyimpan ulang koreksi Anda.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Kelas Binaan', href: '/dashboard/kelas-binaan', reason: 'Kembali ke tampilan lengkap seluruh siswa di kelas binaan.' },
      { title: 'Notifikasi Kelas Binaan', href: '/dashboard/kelas-binaan/notifikasi', reason: 'Melihat daftar notifikasi siswa lainnya.' },
    ],
  },
  {
    id: 'kelas-binaan-hasil-koreksi',
    domain: 'kesiswaan',
    featureId: 'kelas-binaan',
    title: 'Hasil Ajuan Koreksi Alfa',
    route: '/dashboard/kelas-binaan/hasil-koreksi',
    keywords: ['hasil ajuan', 'disetujui', 'ditolak', 'koreksi alfa'],
    summary: 'Ringkasan keputusan pimpinan (Disetujui atau Ditolak) atas satu ajuan koreksi Alfa yang Anda kirimkan.',
    purpose: 'Memberi tahu wali kelas secara ringkas hasil tinjauan pimpinan tanpa menampilkan halaman antrean yang penuh.',
    roleNotes: [
      {
        roles: ['wali_kelas', 'admin_tu', 'super_admin'],
        summary: 'Hanya pemilik/pengaju dari ajuan bersangkutan yang dapat melihat rincian hasil keputusannya.',
      },
    ],
    workflows: [
      {
        id: 'baca-hasil-koreksi',
        title: 'Memeriksa Keputusan Ajuan Koreksi Alfa',
        steps: [
          'Buka halaman ini melalui tombol Lihat hasil ajuan pada kotak masuk Notifikasi Kelas Binaan.',
          'Baca tanggal absensi serta status keputusan (Disetujui menjadi status baru, atau Ditolak beserta keterangannya).',
          'Klik tautan kembali untuk meninjau notifikasi lainnya.',
        ],
      },
    ],
    importantRules: [
      'Halaman ini dibuka dari tautan hasil ajuan di Kotak Masuk Notifikasi; identitas pemeriksa tidak ditampilkan demi objektivitas proses.',
      'Jika dibuka langsung tanpa memilih ajuan dari notifikasi, sistem menampilkan pesan bahwa hasil ajuan tidak tersedia.',
    ],
    troubleshooting: [
      {
        id: 'hasil-ajuan-tidak-tersedia',
        problem: 'Muncul tulisan "Hasil ajuan tidak tersedia."',
        cause: 'Anda membuka URL secara langsung tanpa memilih item dari kotak masuk, atau ajuan tersebut milik akun lain.',
        solution: [
          'Buka Kotak Masuk Notifikasi Kelas Binaan lalu klik tombol Lihat hasil ajuan pada notifikasi terkait.',
        ],
        actionLink: { label: 'Buka Notifikasi Kelas Binaan', href: '/dashboard/kelas-binaan/notifikasi' },
      },
      {
        id: 'ajuan-ditolak-ingin-ajukan-ulang',
        problem: 'Ajuan koreksi Alfa ditolak dan ingin mengirim ulang dengan bukti atau keterangan lebih lengkap.',
        cause: 'Pemeriksa menilai alasan sebelumnya belum mencukupi.',
        solution: [
          'Buka kembali menu Kelas Binaan tab Kehadiran Harian pada tanggal tersebut lalu kirim ajuan baru dengan penjelasan yang lebih jelas.',
        ],
        actionLink: { label: 'Buka Kelas Binaan', href: '/dashboard/kelas-binaan' },
      },
    ],
    relatedLinks: [
      { title: 'Notifikasi Kelas Binaan', href: '/dashboard/kelas-binaan/notifikasi', reason: 'Kembali ke daftar notifikasi masuk.' },
    ],
  },
  {
    id: 'kelas-binaan-notifikasi',
    domain: 'kesiswaan',
    featureId: 'kelas-binaan',
    title: 'Notifikasi Kelas Binaan',
    route: '/dashboard/kelas-binaan/notifikasi',
    keywords: ['kotak masuk wali', 'inbox absensi', 'belum dibaca', 'tinjau ajuan', 'snapshot'],
    summary: 'Kotak masuk khusus pemberitahuan kehadiran siswa, pelanggaran, sanksi, SP, klarifikasi orang tua, serta hasil atau tinjauan ajuan koreksi Alfa.',
    purpose: 'Menyaring hanya notifikasi penting pembinaan siswa agar tidak tercampur dengan pemberitahuan modul lain.',
    roleNotes: [
      {
        roles: ['wali_kelas', 'super_admin', 'admin_tu'],
        summary: 'Melihat pemberitahuan seputar kehadiran, pelanggaran, sanksi, dan hasil ajuan koreksi kelas binaannya.',
      },
      {
        roles: ['kepsek', 'wakamad'],
        summary: 'Saat membuka mode antrean koreksi, melihat daftar ajuan koreksi Alfa baru yang menunggu ditinjau.',
      },
    ],
    workflows: [
      {
        id: 'proses-notifikasi-wali',
        title: 'Membaca & Menindaklanjuti Notifikasi Masuk',
        steps: [
          'Pilih filter Semua atau Belum dibaca di bagian atas kotak masuk.',
          'Klik tombol aksi pada item notifikasi (Buka & koreksi absensi, Lihat hasil ajuan, atau Tinjau ajuan).',
          'Mengklik tombol tersebut otomatis menandai notifikasi sudah dibaca sekaligus mengarahkan ke halaman detail terbaru.',
        ],
      },
    ],
    importantRules: [
      'Teks pada daftar notifikasi adalah cuplikan kondisi saat pesan dikirim; selalu klik tombol bukanya untuk memeriksa apakah guru mapel sudah memperbarui data terbaru.',
      'Kotak masuk ini tidak menampilkan notifikasi agenda mengajar guru atau modul keuangan/komite.',
    ],
    troubleshooting: [
      {
        id: 'data-berbeda-saat-dibuka',
        problem: 'Isi notifikasi tertulis Siswa Alfa, tetapi saat tombol dibuka ternyata status siswa sudah Hadir/Izin.',
        cause: 'Guru mapel atau wali kelas lain telah memperbarui absensi siswa setelah notifikasi tersebut dikirim.',
        solution: [
          'Ikuti status terbaru yang tampil pada halaman tujuan setelah Anda mengklik tombol buka.',
        ],
      },
      {
        id: 'lencana-belum-dibaca-masih-ada',
        problem: 'Angka notifikasi belum dibaca di menu Kelas Binaan tidak berkurang.',
        cause: 'Notifikasi baru hanya sekadar dilihat di daftar, tombol aksi pada baris notifikasi belum diklik.',
        solution: [
          'Klik tombol aksi (seperti Buka & koreksi absensi atau Buka notifikasi) pada item yang masih bertanda belum dibaca.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Kelas Binaan', href: '/dashboard/kelas-binaan', reason: 'Kembali ke dasbor utama wali kelas.' },
    ],
  },
  {
    id: 'catatan-siswa',
    domain: 'kesiswaan',
    featureId: 'catatan-siswa',
    title: 'Catatan Siswa',
    route: '/dashboard/catatan-siswa',
    keywords: ['catatan internal', 'sikap siswa', 'catatan saya', 'siswa bercatatan', 'mode baca', 'penugasan'],
    summary: 'Pencatatan dan pembacaan riwayat catatan perkembangan sikap, akademik, maupun pembinaan siswa per kelas dan mata pelajaran.',
    purpose: 'Membantu guru, guru PPL, wali kelas, dan pimpinan berbagi catatan kualitatif siswa di kelas yang terhubung tanpa harus menunggu pelanggaran tata tertib.',
    roleNotes: [
      {
        roles: ['guru', 'guru_ppl', 'wali_kelas', 'guru_bk'],
        summary: 'Membaca dan menambahkan catatan baru untuk siswa pada kelas/mapel yang sedang Anda ajar (sesuai masa penugasan bagi PPL).',
      },
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Membaca riwayat catatan lintas seluruh kelas serta menambah catatan jika memiliki penugasan kelas terkait.',
      },
    ],
    tabs: [
      { label: 'Kelas & Siswa', description: 'Memilih penugasan mengajar (untuk menulis dan membaca catatan) atau membuka daftar kelas tertentu dalam mode baca.' },
      { label: 'Catatan Saya', description: 'Daftar seluruh catatan yang pernah Anda buat sendiri.' },
      { label: 'Siswa Bercatatan', description: 'Daftar ringkas siswa yang memiliki catatan, dapat difilter per kelas dan diurutkan berdasarkan terbaru atau terbanyak.' },
    ],
    workflows: [
      {
        id: 'tulis-catatan-siswa',
        title: 'Menambahkan Catatan Baru untuk Siswa',
        steps: [
          'Buka tab Kelas & Siswa. Jika Anda sedang berada di jam mengajar efektif, kelas yang sedang Anda ajar otomatis terpilih.',
          'Pastikan Anda memilih dari daftar Penugasan Mengajar Anda (bukan dropdown baca kelas saja).',
          'Pilih nama siswa, tuliskan isi catatan, lalu simpan.',
        ],
      },
    ],
    importantRules: [
      'Form untuk menulis catatan baru HANYA aktif pada tab Kelas & Siswa ketika Anda memilih Penugasan Mengajar Anda.',
      'Menu pilih kelas umum dan tab Siswa Bercatatan bersifat baca saja agar konteks penginput catatan tetap jelas berasal dari mapel/penugasan.',
    ],
    troubleshooting: [
      {
        id: 'form-tambah-catatan-tidak-muncul',
        problem: 'Bisa melihat riwayat catatan siswa, tetapi tidak ada tombol atau kotak untuk menambah catatan baru.',
        cause: 'Anda sedang membuka tab Siswa Bercatatan atau membuka kelas melalui mode "buka kelas untuk dibaca" alih-alih memilih Penugasan Mengajar.',
        solution: [
          'Pindah ke tab Kelas & Siswa lalu pilih kelas melalui pilihan Penugasan Mengajar Anda.',
          'Jika Anda guru baru/PPL dan belum punya penugasan, hubungi Wakamad Kurikulum atau pengelola di Kelola PPL.',
        ],
      },
      {
        id: 'ppl-tidak-bisa-isi-catatan-tanggal',
        problem: 'Guru PPL tidak melihat kelasnya di Catatan Siswa.',
        cause: 'Tanggal hari ini berada di luar rentang masa berlaku penugasan PPL.',
        solution: [
          'Minta pengelola memeriksa masa aktif penugasan pada menu Kelola PPL.',
        ],
        actionLink: { label: 'Buka Kelola PPL', href: '/dashboard/kelola-ppl' },
      },
    ],
    relatedLinks: [
      { title: 'Kelas Binaan', href: '/dashboard/kelas-binaan', reason: 'Wali kelas dapat memantau seluruh catatan siswanya dalam satu tampilan kelas.' },
      { title: 'Bimbingan Konseling (BK)', href: '/dashboard/bk', reason: 'Untuk pencatatan konseling khusus yang bersifat rahasia BK.' },
    ],
  },
  {
    id: 'izin',
    domain: 'kesiswaan',
    featureId: 'izin',
    title: 'Perizinan Siswa',
    route: '/dashboard/izin',
    keywords: ['izin keluar komplek', 'izin kelas', 'izin kegiatan massal', 'dispensasi', 'hitung sebagai hadir', 'satpam', 'auto close'],
    summary: 'Pengelolaan tiket izin siswa keluar komplek madrasah (dipantau gerbang/satpam) serta izin tidak masuk kelas satuan maupun kegiatan massal.',
    purpose: 'Menjaga tertib keamanan siswa yang meninggalkan lingkungan sekolah sekaligus memastikan status kehadiran di rekap harian otomatis mengikuti izin resmi.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Akses Posko penuh (Keluar Komplek, Izin Kelas, Izin Massal), hapus satuan/massal, serta satu-satunya peran pengelola daftar Master Alasan Izin (termasuk penanda Hitung Sebagai Hadir).',
      },
      {
        roles: ['admin_tu'],
        summary: 'Akses Posko penuh: mencatat, mengedit, dan menghapus izin keluar komplek maupun izin tidak masuk kelas.',
      },
      {
        roles: ['kepsek', 'wakamad', 'guru_bk', 'guru_piket', 'resepsionis', 'satpam'],
        summary: 'Akses Posko untuk mencatat dan mengedit Izin Keluar Komplek (termasuk menandai Sudah Kembali) serta Izin Tidak Masuk Kelas.',
      },
      {
        roles: ['wali_kelas'],
        summary: 'Jika hanya memiliki peran Wali Kelas (tanpa peran Posko), melihat tampilan khusus untuk menginput Izin Tidak Masuk Kelas sehari penuh bagi siswa di kelas binaannya.',
      },
    ],
    tabs: [
      { label: 'Izin Keluar Komplek', description: 'Mencatat siswa izin meninggalkan lingkungan sekolah, mencari status Belum Kembali/Sudah Kembali, dan menandai kepulangan.' },
      { label: 'Izin Tidak Masuk Kelas', description: 'Mencatat izin satuan per jam ke 1–10 maupun Izin Kegiatan Massal (banyak siswa dan rentang tanggal sekaligus).' },
    ],
    workflows: [
      {
        id: 'catat-izin-keluar-komplek',
        title: 'Mencatat & Menutup Izin Keluar Komplek',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'guru_bk', 'guru_piket', 'resepsionis', 'satpam'],
        steps: [
          'Pada tab Izin Keluar Komplek, klik Catat Izin Keluar lalu pilih siswa, jam keluar, dan keperluan.',
          'Saat siswa kembali masuk gerbang madrasah, cari namanya (atau filter Belum Kembali) lalu klik Tandai Sudah Kembali.',
        ],
      },
      {
        id: 'catat-izin-massal-kegiatan',
        title: 'Mencatat Izin Kegiatan / Lomba untuk Banyak Siswa Sekaligus',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'guru_bk', 'guru_piket', 'resepsionis', 'satpam'],
        steps: [
          'Buka tab Izin Tidak Masuk Kelas dan klik Izin Kegiatan (Massal).',
          'Pilih beberapa siswa, rentang tanggal, pilihan jam (sehari penuh atau jam tertentu), serta alasan (misalnya Dispensasi/Lomba yang berstatus Hitung Sebagai Hadir).',
          'Simpan; siswa yang sudah memiliki izin pada tanggal yang sama dilewati otomatis agar tidak ganda.',
        ],
      },
    ],
    importantRules: [
      'Alasan izin selain sakit (termasuk Izin Keluar Komplek dan Dispensasi/Kepentingan Sekolah) dihitung HADIR pada Rekap Absensi harian; hanya izin Sakit yang dihitung Sakit.',
      'Izin Keluar Komplek yang masih berstatus Belum Kembali hingga jam pelajaran terakhir berakhir akan ditutup otomatis oleh sistem tiap 5 menit dengan catatan penutupan otomatis (bukan bukti siswa sudah pulang fisik) agar tidak mengacaukan absensi hari berikutnya.',
      'Pada filter hari ini, izin keluar hari sebelumnya yang belum sempat ditutup tetap dimunculkan agar petugas gerbang dapat menindaklanjutinya.',
      'Wali Kelas yang tidak merangkap peran posko hanya melihat form batch Izin Tidak Masuk Kelas khusus kelas binaannya.',
    ],
    troubleshooting: [
      {
        id: 'izin-keluar-status-otomatis',
        problem: 'Tercatat status "Sudah Kembali" dengan catatan otomatis, padahal petugas piket/satpam merasa belum mengklik kembali.',
        cause: 'Sistem menutup otomatis izin harian setelah jam pelajaran terakhir selesai agar status keluar tidak terbawa ke hari esok.',
        solution: [
          'Baca catatan pada baris izin tersebut: penutupan otomatis memang diberi label bahwa itu bukan konfirmasi kepulangan fisik.',
          'Lakukan pengecekan fisik ke asrama/wali kelas bila siswa belum melapor kembali ke gerbang.',
        ],
      },
      {
        id: 'wali-tidak-lihat-tab-keluar',
        problem: 'Wali Kelas tidak menemukan tab Izin Keluar Komplek di menu Perizinan Siswa.',
        cause: 'Pencatatan izin keluar gerbang dibatasi untuk petugas posko (Satpam, Resepsionis, Piket, BK, Pimpinan, dan TU).',
        solution: [
          'Gunakan halaman yang tampil untuk mencatat Izin Tidak Masuk Kelas (Sakit/Izin sehari penuh) siswa kelas binaan Anda, atau koordinasikan izin keluar gerbang ke Guru Piket/Satpam.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Rekap Absensi Siswa', href: '/dashboard/rekap-absensi', reason: 'Melihat bagaimana catatan izin otomatis memengaruhi status harian siswa.' },
    ],
  },
  {
    id: 'jadwal-piket',
    domain: 'kesiswaan',
    featureId: 'jadwal-piket',
    title: 'Jadwal Guru Piket',
    route: '/dashboard/jadwal-piket',
    keywords: ['guru piket', 'shift 1', 'shift 2', 'jumat', 'jam 99', 'role piket'],
    summary: 'Pengaturan jadwal tugas guru piket harian (Senin–Sabtu) beserta pembagian waktu Shift 1 dan Shift 2.',
    purpose: 'Menentukan guru atau PPL mana saja yang menerima tugas titipan kelas pada hari berjalan serta mengatur batas jam pelajaran masing-masing shift.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Menambah jadwal piket secara massal, menghapus jadwal terpilih, dan mengubah rentang jam untuk Shift 1 serta Shift 2.',
      },
    ],
    tabs: [
      { label: 'Jadwal Piket', description: 'Menambah petugas piket sekaligus (termasuk tombol cepat Semua Guru PPL) ke hari Senin–Sabtu serta menghapus jadwal.' },
      { label: 'Pengaturan Shift', description: 'Mengatur Jam Mulai dan Sampai Jam ke- untuk Shift 1 dan Shift 2.' },
    ],
    workflows: [
      {
        id: 'plot-jadwal-piket-massal',
        title: 'Menambahkan Guru ke Jadwal Piket Secara Massal',
        steps: [
          'Pada tab Jadwal Piket, centang satu atau beberapa guru (atau tekan tombol Semua Guru PPL).',
          'Pilih Shift 1 atau Shift 2 dan hari bertugas (Senin–Sabtu), lalu simpan.',
          'Peran Guru Piket otomatis diberikan ke akun yang masuk daftar jadwal, dan otomatis dicabut jika seluruh jadwalnya dihapus.',
        ],
      },
    ],
    importantRules: [
      'Hari Jumat hanya mendukung Shift 1; pilihan Shift 2 untuk hari Jumat dinonaktifkan otomatis.',
      'Pada Pengaturan Shift, mengisi angka 99 di kolom "Sampai Jam ke-" berarti bertugas hingga seluruh jam pelajaran hari itu usai.',
      'Menghapus jadwal piket juga membersihkan agenda piket yang terikat pada jadwal yang dihapus tersebut.',
    ],
    troubleshooting: [
      {
        id: 'jumat-shift-2-terkunci',
        problem: 'Tidak bisa mencentang hari Jumat saat memilih Shift 2.',
        cause: 'Aturan operasional madrasah menetapkan hari Jumat hanya memiliki Shift 1.',
        solution: [
          'Ubah pilihan shift menjadi Shift 1 terlebih dahulu jika ingin menjadwalkan petugas piket di hari Jumat.',
        ],
      },
      {
        id: 'shift-sampai-selesai',
        problem: 'Ingin mengatur Shift 2 agar selalu berlaku sampai jam pelajaran terakhir tanpa perlu tahu jumlah jam tiap hari.',
        cause: 'Jumlah jam hari Jumat/Sabtu bisa berbeda dengan Senin–Kamis.',
        solution: [
          'Buka tab Pengaturan Shift dan isi kolom Sampai Jam ke- dengan angka 99.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Penugasan & Delegasi Piket', href: '/dashboard/penugasan', reason: 'Melihat daftar tugas masuk yang dikirim ke guru piket hari ini.' },
    ],
  },
  {
    id: 'kedisiplinan',
    domain: 'kesiswaan',
    featureId: 'kedisiplinan',
    title: 'Kedisiplinan & Pelanggaran',
    route: '/dashboard/kedisiplinan',
    keywords: ['pelanggaran', 'poin tata tertib', 'kamus pelanggaran', 'radar risiko', 'klarifikasi ortu', 'publikasi pelanggaran'],
    summary: 'Pusat pencatatan pelanggaran tata tertib, pemantauan siswa berpoin tinggi, analitik risiko, pengelolaan kamus poin, serta penanganan klarifikasi dari orang tua.',
    purpose: 'Menyatukan pelaporan kasus pelanggaran siswa dari seluruh petugas di lapangan dengan transparansi poin seumur hidup dan jalur klarifikasi orang tua.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Akses penuh seluruh 5 tab, termasuk edit/hapus kasus, mengelola kamus & ambang sanksi, memverifikasi publikasi, dan memproses klarifikasi.',
      },
      {
        roles: ['wakamad', 'guru_bk'],
        summary: 'Melapor, mengimpor, memantau risiko, mengelola Kamus & Poin, serta menindaklanjuti publikasi dan klarifikasi sesuai cakupan kelasnya.',
      },
      {
        roles: ['admin_tu', 'kepsek', 'wali_kelas'],
        summary: 'Memantau riwayat, memverifikasi/menerbitkan catatan tertunda, serta menanggapi klarifikasi orang tua sesuai cakupan aksesnya.',
      },
      {
        roles: ['guru_piket', 'resepsionis', 'satpam', 'guru', 'guru_ppl'],
        summary: 'Melaporkan kejadian pelanggaran siswa dan mengedit laporan yang diinputnya sendiri.',
      },
    ],
    tabs: [
      { label: 'Riwayat Pelanggaran', description: 'Daftar kejadian lintas semester dengan filter Periode/Tingkat/Level/Publikasi, tombol Lapor, Import 2 tahap, Cetak PDF/Excel, serta rincian per siswa.' },
      { label: 'Monitoring Pelanggar', description: 'Rekap siswa berdasarkan akumulasi poin pelanggaran yang sudah terbit.' },
      { label: 'Analitik & Radar', description: 'Statistik pelanggaran pada tahun ajaran aktif serta radar siswa dengan kecenderungan pelanggaran tinggi.' },
      { label: 'Kamus & Poin', description: 'Mengelola daftar jenis pelanggaran, bobot poin, template impor Excel kamus, serta pengaturan batas poin level sanksi.' },
      { label: 'Klarifikasi Ortu', description: 'Daftar permintaan klarifikasi yang dikirim orang tua dari Portal Ortu untuk ditandai Diproses, Selesai, atau Ditolak.' },
    ],
    workflows: [
      {
        id: 'lapor-pelanggaran-siswa',
        title: 'Melaporkan Kejadian Pelanggaran Siswa',
        steps: [
          'Pada tab Riwayat Pelanggaran, klik Lapor.',
          'Pilih nama siswa, tanggal kejadian (tidak boleh masa depan), jenis pelanggaran dari kamus, dan keterangan tambahan bila perlu.',
          'Simpan; tahun ajaran dan semester otomatis ditentukan dari tanggal kejadian.',
        ],
      },
      {
        id: 'tanggapi-klarifikasi-ortu',
        title: 'Menanggapi Pengajuan Klarifikasi Orang Tua',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'guru_bk', 'wali_kelas'],
        steps: [
          'Buka tab Klarifikasi Ortu lalu periksa alasan keberatan atau pertanyaan orang tua.',
          'Ubah status ke Diproses, atau ke Selesai / Ditolak sambil wajib menuliskan pesan jawaban yang jelas.',
          'Notifikasi jawaban akan disampaikan ke wali kelas terlebih dahulu sebelum diteruskan ke orang tua.',
        ],
      },
    ],
    importantRules: [
      'Akumulasi poin untuk rekomendasi sanksi/SP dihitung seumur hidup lintas tahun ajaran, dan HANYA menghitung catatan yang sudah berstatus Terbit.',
      'Jika mode publikasi Portal Orang Tua di Pengaturan diatur ke "Setelah diverifikasi", laporan baru masuk berstatus Menunggu hingga diterbitkan sebelum menambah poin atau mengirim notifikasi ke orang tua.',
      'Nama, kategori, dan bobot poin disimpan sebagai salinan saat pelanggaran dicatat; mengedit poin di Kamus di kemudian hari tidak mengubah poin kejadian lama.',
      'Jenis pelanggaran di Kamus yang sudah pernah dipakai dalam riwayat siswa tidak dapat dihapus (ubah atau nonaktifkan isiannya saja).',
    ],
    troubleshooting: [
      {
        id: 'poin-baru-tidak-naik',
        problem: 'Laporan pelanggaran sudah disimpan, tetapi poin siswa dan notifikasi orang tua belum bertambah.',
        cause: 'Pengaturan Portal Ortu menggunakan mode "Setelah diverifikasi", sehingga catatan masih berstatus Menunggu.',
        solution: [
          'Filter Status Publikasi menjadi Menunggu di tab Riwayat Pelanggaran lalu terbitkan/verifikasi catatan tersebut.',
          'Atau ubah mode publikasi di Pengaturan Aplikasi > Portal Ortu bila ingin setiap laporan langsung terbit.',
        ],
        actionLink: { label: 'Buka Pengaturan Portal Ortu', href: '/dashboard/settings' },
      },
      {
        id: 'gagal-hapus-kamus',
        problem: 'Tidak bisa menghapus salah satu jenis pelanggaran pada tab Kamus & Poin.',
        cause: 'Jenis pelanggaran tersebut sudah terpakai pada riwayat pelanggaran siswa sebelumnya.',
        solution: [
          'Edit nama atau poinnya untuk pembaruan aturan baru (catatan lama siswa tidak akan ikut berubah).',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Surat Peringatan (SP)', href: '/dashboard/sp', reason: 'Menetapkan, mencetak, dan memantau tindak lanjut SP1–SP3 berdasarkan poin pelanggaran.' },
      { title: 'Bimbingan Konseling (BK)', href: '/dashboard/bk', reason: 'Menindaklanjuti pembinaan siswa berisiko lewat sesi konseling.' },
    ],
  },
  {
    id: 'sp',
    domain: 'kesiswaan',
    featureId: 'sp',
    title: 'Surat Peringatan (SP)',
    route: '/dashboard/sp',
    keywords: ['sp1', 'sp2', 'sp3', 'surat peringatan', 'ambang poin', 'keputusan akhir', 'upload ttd sp'],
    summary: 'Penetapan, pencetakan resmi, pengunggahan arsip bertanda tangan, serta pemantauan tindak lanjut SP1, SP2, dan SP3 siswa.',
    purpose: 'Menstandarkan proses pemberian Surat Peringatan berjenjang berdasarkan akumulasi poin tata tertib beserta arsip surat yang sudah ditandatangani orang tua dan pihak sekolah.',
    roleNotes: [
      {
        roles: ['super_admin', 'kepsek', 'wakamad', 'admin_tu', 'guru_bk'],
        summary: 'Menetapkan SP1/SP2/SP3, mencetak surat, mengunggah scan SP bertanda tangan, mencatat tindak lanjut, dan menyimpan keputusan akhir.',
      },
    ],
    workflows: [
      {
        id: 'tetapkan-dan-cetak-sp',
        title: 'Menetapkan & Mencetak Surat Peringatan (SP1/SP2/SP3)',
        steps: [
          'Klik salah satu kartu cepat di atas (SP1, SP2, atau SP3).',
          'Pilih siswa dari daftar Rekomendasi otomatis atau pencarian manual, lalu isi Nomor Urut Surat (format klasifikasi dan bulan romawi otomatis terisi), Tanggal, Penandatangan, dan Alasan.',
          'Simpan penetapan (sistem mengirim notifikasi ke wali kelas dan orang tua).',
          'Klik baris siswa pada tabel Siswa Penerima SP di bawah untuk mencetak suratnya maupun mengunggah hasil scan SP yang sudah ditandatangani.',
        ],
      },
    ],
    importantRules: [
      'Ambang rekomendasi poin bawaan adalah SP1 ≥ 100 poin, SP2 ≥ 150 poin, dan SP3 ≥ 200 poin (mengacu pada akumulasi poin seumur hidup yang terbit).',
      'Menyimpan di wizard hanya menetapkan SP dan mengirim notifikasi; pencetakan surat dilakukan dari klik baris siswa setelah SP disimpan.',
      'Mencatat Keputusan Akhir (misalnya dikembalikan ke orang tua/keluar) pada detail SP TIDAK otomatis mengubah status siswa menjadi keluar — status keluar tetap harus dicatat manual di Buku Induk Siswa.',
    ],
    troubleshooting: [
      {
        id: 'cari-tombol-cetak-setelah-simpan',
        problem: 'Setelah menyimpan SP di wizard, surat belum tercetak.',
        cause: 'Proses penetapan dan pencetakan memang dipisah agar penomoran dan riwayat tersimpan rapi terlebih dahulu.',
        solution: [
          'Temukan nama siswa yang baru saja ditetapkan pada tabel Siswa Penerima SP di bagian bawah halaman, klik barisnya, lalu klik tombol Cetak SP.',
        ],
      },
      {
        id: 'keputusan-keluar-siswa-masih-aktif',
        problem: 'Sudah menyimpan Keputusan Akhir di detail SP, tetapi siswa masih muncul di absensi kelas aktif.',
        cause: 'Keputusan Akhir SP hanya berupa catatan administrasi pembinaan dan tidak otomatis mengeluarkan siswa dari kelas.',
        solution: [
          'Buka Buku Induk siswa tersebut di menu Data Induk Siswa lalu jalankan Aksi Lain > Tandai Siswa Keluar.',
        ],
        actionLink: { label: 'Buka Data Induk Siswa', href: '/dashboard/siswa' },
      },
    ],
    relatedLinks: [
      { title: 'Kedisiplinan', href: '/dashboard/kedisiplinan', reason: 'Sumber poin pelanggaran siswa dan pengaturan ambang batas poin SP.' },
      { title: 'Data Induk Siswa', href: '/dashboard/siswa', reason: 'Memperbarui status siswa apabila keputusan akhir SP adalah pindah/keluar.' },
    ],
  },
  {
    id: 'bk',
    domain: 'kesiswaan',
    featureId: 'bk',
    title: 'Bimbingan Konseling (BK)',
    route: '/dashboard/bk',
    keywords: ['konseling', 'penanganan siswa', 'kelas binaan bk', 'topik bk', 'home visit', 'orang tua', 'export pdf bk'],
    summary: 'Layanan rahasia pencatatan Catatan Penanganan Siswa (individu, kelompok, home visit), manajemen topik masalah, dan cetak laporan BK per siswa maupun per kelas.',
    purpose: 'Mendukung guru BK mendokumentasikan konseling pribadi, sosial, belajar, dan karir dengan privasi kelas binaan yang ketat.',
    roleNotes: [
      {
        roles: ['guru_bk'],
        summary: 'Melihat siswa, mengisi Input Bimbingan Baru, mencatat sesi lanjutan, dan mencetak laporan PDF khusus untuk kelas binaan BK-nya pada tahun ajaran aktif.',
      },
      {
        roles: ['super_admin', 'kepsek', 'wakamad'],
        summary: 'Memantau rekaman dan pembagian Kelas Binaan Per Guru BK serta menjalankan Sinkron dari Penugasan (pengisian catatan bimbingan baru di UI dikhususkan bagi Guru BK).',
      },
    ],
    tabs: [
      { label: 'Konseling', description: 'Daftar siswa yang memiliki riwayat penanganan, filter Bidang & Kelas, tombol Export Kelas PDF, dan tombol Input Bimbingan Baru.' },
      { label: 'Topik BK', description: 'Mengelola master topik permasalahan untuk tiap bidang layanan (Pribadi, Karir, Sosial, Akademik).' },
      { label: 'Kelas Binaan', description: 'Melihat pembagian kelas binaan per Kelas atau per Guru BK, serta tombol Sinkron dari Penugasan bagi pimpinan/admin.' },
    ],
    workflows: [
      {
        id: 'catat-konseling-baru',
        title: 'Mencatat Layanan Bimbingan Konseling Siswa',
        roles: ['guru_bk'],
        steps: [
          'Pada tab Konseling, klik Input Bimbingan Baru (atau klik baris siswa yang sudah ada lalu pilih tab Input Baru untuk kasus baru / tambah Sesi Penanganan untuk sesi lanjutan).',
          'Isi tanggal, tempat, waktu, teknik konseling, media, bidang/topik, keluhan, akar masalah, hasil, dan rencana tindak lanjut.',
          'Jika Rencana Tindak Lanjut mencantumkan kata "orang tua", "pemanggilan", atau "kolaborasi", sistem otomatis mengirimkan pemberitahuan tindak lanjut ke Portal Orang Tua.',
        ],
      },
    ],
    importantRules: [
      'Demi kerahasiaan layanan BK, setiap Guru BK hanya dapat mencari dan melihat siswa yang terdaftar di Kelas Binaan BK miliknya pada tahun ajaran aktif.',
      'Jika Rencana Tindak Lanjut mengandung kata "orang tua", "pemanggilan", atau "kolaborasi", notifikasi kolaborasi ke orang tua otomatis tersinkronisasi.',
      'Tombol Export Kelas PDF mewajibkan Anda memilih 1 kelas spesifik di filter Kelas terlebih dahulu (tidak aktif saat pilihan masih Semua Kelas).',
    ],
    troubleshooting: [
      {
        id: 'pencarian-siswa-bk-kosong',
        problem: 'Saat ingin Input Bimbingan Baru, pencarian nama siswa tidak menemukan satu pun siswa.',
        cause: 'Guru BK tersebut belum memiliki Kelas Binaan BK yang ditetapkan pada tahun ajaran aktif.',
        solution: [
          'Minta Super Admin menetapkan kelas binaan BK melalui tombol Assign BK di menu Kelas, atau klik Sinkron dari Penugasan pada tab Kelas Binaan di halaman ini.',
        ],
        actionLink: { label: 'Buka Daftar Kelas', href: '/dashboard/kelas' },
      },
      {
        id: 'gagal-export-kelas-bk',
        problem: 'Tombol Export Kelas PDF tidak bisa digunakan.',
        cause: 'Filter kelas di bagian atas masih berada pada posisi Semua Kelas.',
        solution: [
          'Pilih salah satu kelas spesifik pada dropdown Kelas terlebih dahulu, lalu tekan Export Kelas.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Kelas & Assign BK', href: '/dashboard/kelas', reason: 'Menetapkan pembagian kelas binaan masing-masing guru BK.' },
      { title: 'Psikotes & Minat', href: '/dashboard/psikotes', reason: 'Melihat hasil tes psikologi dan minat jurusan sebagai bahan konseling.' },
    ],
  },
  {
    id: 'psikotes',
    domain: 'kesiswaan',
    featureId: 'psikotes',
    title: 'Psikotes & Minat',
    route: '/dashboard/psikotes',
    keywords: ['iq cfit', 'mbti', 'riasec', 'gaya belajar', 'visual auditori kinestetik', 'kamus istilah', 'fuzzy match'],
    summary: 'Pengelolaan dan visualisasi hasil psikotes siswa meliputi skor IQ CFIT, MBTI, gaya belajar, RIASEC, grafik radar bakat/minat, serta kamus istilah.',
    purpose: 'Membantu guru BK, wali kelas, guru, dan siswa memahami potensi bakat, minat, gaya belajar, dan rekomendasi jurusan secara mudah dipahami.',
    roleNotes: [
      {
        roles: ['super_admin', 'kepsek', 'wakamad'],
        summary: 'Melihat data seluruh kelas, grafik analitik, serta menggunakan tab Import Excel lengkap dengan pencocokan nama otomatis dan pemetaan jurusan.',
      },
      {
        roles: ['guru_bk', 'guru', 'wali_kelas'],
        summary: 'Melihat hasil psikotes dan grafik analitik terbatas untuk siswa di kelas binaan atau kelas ajarnya.',
      },
    ],
    tabs: [
      { label: 'Daftar Siswa', description: 'Daftar siswa dengan klasifikasi IQ dan gaya belajar, tombol Kamus Istilah (?), serta klik baris untuk melihat grafik radar bakat & minat.' },
      { label: 'Analitik', description: 'Statistik sebaran IQ, gaya belajar, rekomendasi jurusan, tipe kepribadian, serta rata-rata bakat/minat per kelas.' },
      { label: 'Import', description: 'Khusus pengelola: mengatur padanan nama jurusan Excel, mengunggah hasil psikotes Excel, dan menuntaskan nama siswa yang mirip.' },
    ],
    workflows: [
      {
        id: 'baca-detail-psikotes',
        title: 'Membaca Profil Psikotes & Kamus Istilah',
        steps: [
          'Buka tab Daftar Siswa lalu ketik nama/NISN siswa di kotak pencarian (atau buka statistik di tab Analitik).',
          'Klik tombol ? (Kamus Istilah) jika membutuhkan penjelasan arti kode IQ, RIASEC, atau MBTI.',
          'Klik baris siswa untuk membuka rincian lengkap dan grafik radar bakat serta minatnya.',
        ],
      },
      {
        id: 'import-psikotes-excel',
        title: 'Mengimpor Hasil Psikotes dari Excel',
        roles: ['super_admin', 'kepsek', 'wakamad'],
        steps: [
          'Buka tab Import dan periksa pemetaan label jurusan Excel agar sesuai nama jurusan madrasah.',
          'Unggah file Excel lalu selesaikan baris nama yang berstatus ambigu/mirip dengan memilih siswa yang tepat.',
          'Jalankan impor; kolom yang kosong pada file baru tidak menghapus hasil tes lama yang sudah tersimpan.',
        ],
      },
    ],
    importantRules: [
      'Akses non-admin (Guru BK, Wali Kelas, Guru) otomatis dibatasi hanya menampilkan kelas yang menjadi binaannya atau yang diajar.',
      'Jika siswa belum pasti kecocokan namanya saat impor (status ambigu), wajib dipilih manual atau dilewati saat disimpan.',
      'Pada bagian import tab Daftar Siswa, pencarian nama paling cepat dilakukan langsung lewat kotak pencarian jika dropdown kelas sedang tidak menampilkan rombel tingkat MA.',
    ],
    troubleshooting: [
      {
        id: 'filter-kelas-psikotes-kosong',
        problem: 'Pilihan filter kelas di tab Daftar Siswa kosong atau tidak menampilkan kelas 10/11/12.',
        cause: 'Dropdown filter kelas pada tab Daftar Siswa saat ini hanya mencocokkan tingkat SMP (7–9) sementara siswa madrasah berada di tingkat 10–12.',
        solution: [
          'Biarkan filter kelas pada pilihan Semua, lalu gunakan kotak pencarian nama/NISN siswa di tab Daftar Siswa atau lihat sebaran per kelas di tab Analitik.',
        ],
      },
      {
        id: 'guru-bk-gagal-import-psikotes',
        problem: 'Guru BK melihat tab Import namun muncul penolakan saat memproses impor Excel.',
        cause: 'Aksi impor dan pemetaan data psikotes di server saat ini dibatasi untuk peran pimpinan/admin (Super Admin, Kepala Madrasah, Wakamad, Admin TU).',
        solution: [
          'Serahkan file Excel hasil psikotes ke Admin TU atau Wakamad untuk diimpor melalui akun admin.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Bimbingan Konseling (BK)', href: '/dashboard/bk', reason: 'Menggunakan hasil psikotes untuk sesi konsultasi pilihan jurusan atau belajar.' },
      { title: 'TKA Kelas 12', href: '/dashboard/tka', reason: 'Menghubungkan minat jurusan dengan rencana studi lanjut kelas 12.' },
    ],
  },
  {
    id: 'tka',
    domain: 'kesiswaan',
    featureId: 'tka',
    title: 'TKA & Rencana Studi Lanjut',
    route: '/dashboard/tka',
    keywords: ['tka', 'mapel pilihan', 'kuliah', 'kampus', 'prodi', 'persetujuan orang tua', 'kelas 12'],
    summary: 'Pendataan mata pelajaran pilihan Tes Kemampuan Akademik (TKA), rencana pasca lulus kelas 12, serta pemantauan status persetujuan orang tua.',
    purpose: 'Mendata rencana studi lanjut atau karir seluruh siswa kelas 12 sekaligus memastikan orang tua menyetujui pilihan mata pelajaran dan perguruan tinggi anaknya.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Menginput dan merekap seluruh siswa kelas 12 serta memantau persetujuan orang tua.',
      },
      {
        roles: ['guru_bk'],
        summary: 'Menginput dan memantau khusus siswa kelas 12 yang menjadi kelas binaan/perwaliannya.',
      },
    ],
    tabs: [
      { label: 'Mapel Pilihan', description: 'Menginput 2 mata pelajaran pilihan TKA, rencana pasca lulus (Kuliah/Kerja/Wirausaha/Lainnya), serta pilihan Kampus & Prodi 1–2 per kelas 12.' },
      { label: 'Rekapitulasi', description: 'Ringkasan jumlah peminat tiap mapel pilihan dan rencana pasca lulus beserta cetak rekap.' },
      { label: 'Persetujuan Orang Tua', description: 'Daftar status apakah orang tua siswa sudah menyetujui pilihan TKA & kampus melalui Portal Orang Tua.' },
    ],
    workflows: [
      {
        id: 'isi-pilihan-tka-siswa',
        title: 'Mengisi Mapel Pilihan & Rencana Studi Kelas 12',
        steps: [
          'Pada tab Mapel Pilihan, pilih kelas 12 atau cari nama siswa.',
          'Pilih 2 Mapel Pilihan TKA serta Rencana Pasca Lulus.',
          'Jika memilih Kuliah dan memilih kampus yang memiliki daftar program studi, wajib isi Prodi dan pastikan Pilihan 1 serta Pilihan 2 tidak sama persis.',
          'Klik Simpan; pilihan kampus otomatis tersinkron ke modul Penerimaan PT.',
        ],
      },
    ],
    importantRules: [
      'Hanya berlaku untuk siswa aktif Kelas 12 pada Tahun Ajaran aktif.',
      'Jika staf mengubah mata pelajaran atau pilihan kampus setelah orang tua menekan setuju, persetujuan orang tua otomatis dibatalkan/kedaluwarsa dan orang tua harus menyetujui ulang pilihan terbaru.',
      'Mengubah rencana dari Kuliah ke Kerja/Wirausaha/Lainnya otomatis menghapus pilihan kampus TKA siswa tersebut; memilih Lainnya mewajibkan pengisian catatan.',
      'Pada tab Rekapitulasi, jumlah peminat Mapel Pilihan 1 dan Pilihan 2 dihitung setara tanpa membedakan urutan.',
    ],
    troubleshooting: [
      {
        id: 'persetujuan-ortu-reset',
        problem: 'Orang tua sudah menyetujui TKA di Portal Ortu, tetapi statusnya kembali menjadi belum disetujui.',
        cause: 'Ada perubahan pada pilihan mapel TKA atau pilihan kampus/prodi siswa setelah persetujuan sebelumnya.',
        solution: [
          'Minta orang tua membuka kembali menu TKA di Portal Orang Tua untuk menyetujui susunan pilihan yang terbaru.',
        ],
      },
      {
        id: 'gagal-simpan-pilihan-kuliah',
        problem: 'Gagal menyimpan data siswa yang memilih rencana Kuliah.',
        cause: 'Program studi belum dipilih untuk kampus yang terdaftar prodinya, atau Pilihan 1 dan Pilihan 2 memilih kampus beserta prodi yang persis sama.',
        solution: [
          'Lengkapi dropdown Prodi pada Pilihan 1 dan 2 serta pastikan keduanya berbeda.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Penerimaan PT', href: '/dashboard/penerimaan-pt', reason: 'Melihat pilihan kampus TKA sekaligus mencatat hasil kelulusan nyata di perguruan tinggi.' },
    ],
  },
  {
    id: 'penerimaan-pt',
    domain: 'kesiswaan',
    featureId: 'penerimaan-pt',
    title: 'Penerimaan Perguruan Tinggi',
    route: '/dashboard/penerimaan-pt',
    keywords: ['snbp', 'snbt', 'span-ptkin', 'um-ptkin', 'mandiri', 'kedinasan', 'diterima pt', 'alumni kampus'],
    summary: 'Pencatatan dan analisis kelulusan siswa kelas 12 di perguruan tinggi lintas jalur seleksi (SNBP, SNBT, SPAN-PTKIN, UM-PTKIN, Mandiri, Kedinasan).',
    purpose: 'Memisahkan antara rencana kampus TKA dan hasil kelulusan nyata di perguruan tinggi sehingga madrasah memiliki statistik sebaran kampus yang akurat.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Melihat, mengimpor Excel, mengekspor CSV/PDF, serta mencatat hasil penerimaan seluruh siswa kelas 12.',
      },
      {
        roles: ['wali_kelas'],
        summary: 'Khusus wali kelas 12 mengelola dan memantau daftar penerimaan perguruan tinggi bagi siswa kelas binaannya.',
      },
    ],
    tabs: [
      { label: 'Input Jalur', description: 'Mencatat hasil seleksi aktual siswa per jalur (SNBP, SNBT, SPAN-PTKIN, UM-PTKIN, Mandiri, Kedinasan, Lainnya).' },
      { label: 'Per Siswa', description: 'Melihat sekaligus mengedit Rencana Pilihan TKA dan riwayat seluruh hasil tes masuk perguruan tinggi satu siswa.' },
      { label: 'Per Kampus', description: 'Mencari nama perguruan tinggi dan melihat daftar siswa yang diterima di kampus tersebut.' },
      { label: 'Analitik', description: 'Statistik ketercapaian serapan siswa per jalur seleksi dan sebaran perguruan tinggi.' },
    ],
    workflows: [
      {
        id: 'catat-hasil-kelulusan-pt',
        title: 'Mencatat Hasil Kelulusan Siswa di Perguruan Tinggi',
        steps: [
          'Buka tab Input Jalur (atau impor massal lewat Import Excel di kanan atas).',
          'Pilih jalur seleksi, siswa kelas 12, perguruan tinggi, program studi, dan status (Diterima, Tidak Diterima, atau Mengundurkan Diri), lalu simpan.',
          'Gunakan Export CSV atau Export PDF di bagian atas untuk pelaporan kelulusan ke pimpinan.',
        ],
      },
    ],
    importantRules: [
      'Data rencana Pilihan TKA (yang tersinkron dengan halaman TKA) dipisahkan dari data Hasil Kelulusan nyata agar statistik diterima tidak tercampur dengan minat awal.',
      'Hanya memproses siswa aktif Kelas 12 pada Tahun Ajaran aktif.',
      'Pastikan hanya memilih salah satu dari 7 jalur resmi (SNBP, SNBT, SPAN-PTKIN, UM-PTKIN, Mandiri, Kedinasan, Lainnya) agar diterima saat disimpan.',
    ],
    troubleshooting: [
      {
        id: 'rencana-tka-muncul-di-per-siswa',
        problem: 'Ada data kampus di tab Per Siswa padahal pengumuman SNBP/SNBT belum keluar.',
        cause: 'Data tersebut adalah rencana pilihan yang diisi dari halaman TKA (berlabel Pilihan TKA), bukan hasil kelulusan final.',
        solution: [
          'Biarkan sebagai referensi rencana; catat hasil kelulusan resminya pada tab Input Jalur saat pengumuman keluar.',
        ],
      },
      {
        id: 'jalur-kustom-gagal-simpan',
        problem: 'Menambahkan nama jalur baru di layar namun gagal tersimpan saat mengirim.',
        cause: 'Sistem hanya menerima salah satu dari 7 kategori jalur standar (SNBP, SNBT, SPAN-PTKIN, UM-PTKIN, Mandiri, Kedinasan, Lainnya).',
        solution: [
          'Pilih kategori Lainnya untuk jalur di luar daftar resmi tersebut, lalu tulis rincian jalurnya pada keterangan jika tersedia.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'TKA Kelas 12', href: '/dashboard/tka', reason: 'Mengelola rencana awal kuliah & mapel pilihan siswa kelas 12.' },
      { title: 'Analitik Akademik', href: '/dashboard/analitik', reason: 'Melihat pemeringkatan nilai PDSS siswa eligible SNBP/SPAN-PTKIN.' },
    ],
  },
  {
    id: 'verifikasi-siswa',
    domain: 'kesiswaan',
    featureId: 'verifikasi-siswa',
    title: 'Insight & Verifikasi Siswa',
    route: '/dashboard/verifikasi-siswa',
    keywords: ['verifikasi kenaikan', 'risiko siswa', 'kritis', 'perlu perhatian', 'aman disembunyikan', 'hari alfa', 'ambang indikator'],
    summary: 'Antrean penyaringan kondisi siswa berdasarkan indikator Kehadiran (jumlah hari Alfa) dan Kedisiplinan untuk bahan evaluasi menjelang kenaikan kelas.',
    purpose: 'Memusatkan perhatian pimpinan, Tata Usaha, wali kelas, dan guru mapel pada siswa yang perlu perhatian khusus sebelum rapat kenaikan kelas.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Melihat seluruh kelas pada antrean serta satu-satunya peran yang dapat mengatur Ambang hari Alfa (bawaan Perlu Perhatian ≥ 3 hari, Kritis ≥ 6 hari).',
      },
      {
        roles: ['admin_tu', 'kepsek', 'wakamad'],
        summary: 'Memilih tahun ajaran dan kelas di seluruh madrasah untuk meninjau daftar siswa berisiko dan membuka halaman detail insight masing-masing.',
      },
      {
        roles: ['guru', 'wali_kelas'],
        summary: 'Dapat memantau antrean dan insight khusus untuk kelas yang diajar atau kelas binaannya (termasuk pengganti cuti) apabila modul diizinkan di Manajemen Fitur.',
      },
    ],
    workflows: [
      {
        id: 'tinjau-antrean-verifikasi',
        title: 'Memeriksa Siswa Berisiko per Kelas',
        steps: [
          'Pilih Tahun Ajaran dan Kelas di bilah kontrol atas (data tidak dimuat sebelum kelas dipilih).',
          'Perhatikan kartu ringkasan Perlu perhatian dan Kritis beserta tabel Cara status ditentukan; klik nama siswa untuk membuka detail insight-nya.',
          'Jika ingin memunculkan juga siswa yang berstatus aman atau belum ada data, ubah filter status risiko ke Semua siswa.',
        ],
      },
    ],
    importantRules: [
      'Status di halaman ini adalah indikator kondisi siswa saat ini untuk bahan rapat, BUKAN keputusan final naik atau tinggal kelas.',
      'Siswa berstatus Aman disembunyikan secara bawaan agar daftar langsung fokus pada siswa yang butuh perhatian.',
      'Status kondisi HANYA ditentukan oleh 2 indikator: Kehadiran (berbasis jumlah hari Alfa harian akhir: bawaan Perhatian ≥ 3 hari, Kritis ≥ 6 hari; Sakit dan Izin tidak menurunkan status, sedangkan 0 hari terekap ditandai "Belum ada data") dan Kedisiplinan (Perhatian ≥ poin SP1 atau sudah SP1, Kritis ≥ poin SP2 atau sudah SP2/SP3).',
      'Data BK, akademik, tahfidz/ekstrakurikuler, dan komunikasi tetap ditampilkan sebagai informasi pendukung, bukan penentu penurunan status.',
    ],
    troubleshooting: [
      {
        id: 'daftar-verifikasi-kosong',
        problem: 'Daftar siswa kosong setelah memilih kelas, padahal kelas tersebut punya puluhan siswa.',
        cause: 'Seluruh siswa di kelas tersebut berstatus Aman sehingga otomatis disembunyikan oleh filter bawaan.',
        solution: [
          'Ubah filter status dari "Perlu perhatian + Kritis" menjadi Semua siswa atau Aman saja.',
        ],
      },
      {
        id: 'lupa-pilih-kelas-verifikasi',
        problem: 'Tidak ada data apa pun saat halaman baru dibuka.',
        cause: 'Halaman mewajibkan Anda memilih Tahun Ajaran dan Kelas terlebih dahulu agar beban pemeriksaan lintas domain tetap cepat.',
        solution: [
          'Pilih salah satu kelas pada dropdown Kelas.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Data Induk Siswa', href: '/dashboard/siswa', reason: 'Membuka Buku Induk siswa secara lengkap.' },
    ],
  },
  {
    id: 'verifikasi-siswa-detail',
    domain: 'kesiswaan',
    featureId: 'verifikasi-siswa',
    title: 'Detail Insight Verifikasi Siswa',
    route: '/dashboard/verifikasi-siswa/[id]',
    keywords: ['insight siswa', 'mode presentasi', 'layar penuh', 'grafik lintas domain', 'rincian ringkasan', 'privasi bk'],
    summary: 'Tampilan analisis mendalam satu siswa yang menggabungkan kartu status Kehadiran & Kedisiplinan, grafik per domain, rincian tabel, dan Mode Presentasi layar penuh.',
    purpose: 'Membantu pimpinan, wali kelas, dan guru menelaah kondisi menyeluruh satu siswa dalam satu layar atau mempresentasikannya saat rapat kenaikan kelas.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Melihat insight seluruh siswa lintas kelas, membuka Mode Presentasi, serta membuka Detail Siswa atau Cetak Full Report.',
      },
      {
        roles: ['guru', 'wali_kelas'],
        summary: 'Melihat insight khusus siswa di kelas yang diajar atau kelas binaannya (termasuk kelas pengganti cuti) jika diizinkan di Manajemen Fitur.',
      },
    ],
    workflows: [
      {
        id: 'analisis-detail-verifikasi',
        title: 'Membaca Insight & Menggunakan Mode Presentasi Rapat',
        steps: [
          'Pastikan Tahun Ajaran di bagian atas sesuai dengan periode yang ingin ditinjau.',
          'Periksa panel Status kondisi (Kehadiran & Kedisiplinan) serta grafik tiap bagian (kehadiran per bulan, poin pelanggaran, layanan BK, nilai rapor terendah di atas, dan tahfidz).',
          'Di layar desktop, klik tombol Presentasi atau ikon layar penuh pada bagian tertentu untuk tampilan huruf & grafik besar (berpindah antar bagian memakai tombol panah ← / → dan keluar dengan Esc), atau klik Cetak Full Report di atas.',
        ],
      },
    ],
    importantRules: [
      'Demi menjaga kerahasiaan konseling, bagian BK bersifat informasi saja dan hanya menampilkan bidang, topik, serta ada/tidaknya rencana tindak lanjut tanpa membeberkan narasi curahan hati atau lampiran rahasia.',
      'Jika siswa belum memiliki data pada tahun ajaran yang dipilih, halaman otomatis mengarahkan kembali ke daftar antrean.',
    ],
    troubleshooting: [
      {
        id: 'narasi-bk-tidak-tampil-di-insight',
        problem: 'Bagian BK hanya menampilkan bidang, topik, dan status rencana tindak lanjut tanpa cerita lengkap konseling.',
        cause: 'Sistem membatasi penayangan narasi mentah konseling di halaman verifikasi untuk melindungi privasi siswa.',
        solution: [
          'Koordinasikan langsung dengan Guru BK pengampu apabila pimpinan membutuhkan klarifikasi lisan yang lebih rinci.',
        ],
      },
      {
        id: 'keterisian-domain-kosong',
        problem: 'Salah satu indikator kehadiran tertulis "Belum ada data" atau bagian lain menampilkan keterangan belum ada data.',
        cause: 'Belum ada input data pada tahun ajaran yang dipilih (misalnya nilai rapor belum diimpor atau absensi semester baru belum masuk). Kondisi tanpa data tidak dihitung sebagai masalah.',
        solution: [
          'Pastikan modul sumbernya (seperti Absensi Siswa atau Rekap Nilai) sudah terisi untuk tahun ajaran tersebut bila memang sudah berjalan.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Antrean Verifikasi Siswa', href: '/dashboard/verifikasi-siswa', reason: 'Kembali memilih siswa atau kelas lain.' },
    ],
  },
  {
    id: 'ekstrakurikuler',
    domain: 'kesiswaan',
    featureId: 'ekstrakurikuler',
    title: 'Ekstrakurikuler',
    route: '/dashboard/ekstrakurikuler',
    keywords: ['ekskul', 'pembina', 'pertemuan ekskul', '13.00', '14.30', 'hari latihan', 'nilai ekskul', 'anggota ekskul'],
    summary: 'Portal pembina untuk mengelola anggota ekstrakurikuler, mencatat presensi pembina & absensi anggota pada hari latihan, serta mengisi nilai rapor ekskul.',
    purpose: 'Mendokumentasikan keaktifan latihan mingguan ekstrakurikuler lengkap dengan foto kegiatan dan penilaian anggota per semester.',
    roleNotes: [
      {
        roles: ['pembina_ekstrakurikuler', 'guru', 'wali_kelas', 'guru_bk', 'guru_ppl', 'guru_tahfidz'],
        summary: 'Melihat dan mengelola hanya kegiatan ekstrakurikuler yang Anda bina secara resmi.',
      },
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Dapat melihat seluruh ekstrakurikuler aktif, dan Super Admin memiliki fitur Act As untuk bertindak atas nama pembina.',
      },
    ],
    workflows: [
      {
        id: 'catat-pertemuan-ekskul',
        title: 'Mencatat Pertemuan & Absensi Latihan Ekskul',
        whenToUse: 'Hanya saat jadwal latihan berlangsung pada pukul 13.00–14.30 WIB.',
        steps: [
          'Pilih nama ekstrakurikuler lalu klik kartu Pertemuan & Absensi.',
          'Pada waktu yang diizinkan (hari sesuai jadwal latihan, pukul 13.00–14.30 WIB), buat pertemuan baru dan ambil/unggah foto bila diperlukan.',
          'Semua anggota otomatis dianggap Hadir; tandai hanya anggota yang Sakit, Izin, atau Alfa, lalu simpan.',
        ],
      },
      {
        id: 'isi-nilai-ekskul',
        title: 'Mengisi Penilaian Ekstrakurikuler',
        steps: [
          'Klik kartu Penilaian.',
          'Isi nilai sesuai format ekskul tersebut (Angka 0–100 atau Huruf A/B/C/D) beserta catatan singkat, lalu simpan.',
        ],
      },
    ],
    importantRules: [
      'Pembuatan pertemuan baru HANYA dapat dilakukan pada hari yang terdaftar sebagai Hari Latihan ekskul tersebut DAN tepat pada rentang waktu 13.00–14.30 WIB.',
      'Di luar hari latihan atau di luar jam 13.00–14.30 WIB (atau jika Master Ekskul belum mengatur hari latihan), tombol buat pertemuan otomatis mati.',
      'Semua anggota otomatis dihitung Hadir; sistem hanya mencatat siswa yang tidak hadir (Sakit, Izin, atau Alfa).',
    ],
    troubleshooting: [
      {
        id: 'tombol-pertemuan-ekskul-mati',
        problem: 'Tombol untuk membuat pertemuan atau mengisi absensi latihan ekskul tidak bisa ditekan.',
        cause: 'Hari ini bukan hari latihan yang ditetapkan di Master Ekskul, jam saat ini bukan antara 13.00–14.30 WIB, atau admin belum mengisi Hari Latihan ekskul tersebut.',
        solution: [
          'Pastikan Anda membuka halaman tepat pada hari jadwal latihan antara pukul 13.00 hingga 14.30 WIB.',
          'Jika jadwal hari latihan belum diatur atau berubah, hubungi admin pengelola Master Ekskul.',
        ],
        actionLink: { label: 'Cek Master Ekskul', href: '/dashboard/ekstrakurikuler/master' },
      },
      {
        id: 'nilai-ditolak-ekskul',
        problem: 'Gagal menyimpan nilai anggota ekskul.',
        cause: 'Format nilai tidak cocok (ekskul bertipe Huruf hanya menerima A/B/C/D, sedangkan tipe Angka hanya menerima 0–100).',
        solution: [
          'Periksa format nilai pada kolom input: ketik A, B, C, atau D untuk ekskul huruf, atau angka 0–100 untuk ekskul angka.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Master Ekstrakurikuler', href: '/dashboard/ekstrakurikuler/master', reason: 'Mengatur daftar ekskul, hari latihan wajib, dan penunjukan pembina.' },
    ],
  },
  {
    id: 'ekstrakurikuler-master',
    domain: 'kesiswaan',
    featureId: 'ekstrakurikuler-master',
    title: 'Master Ekstrakurikuler',
    route: '/dashboard/ekstrakurikuler/master',
    keywords: ['master ekskul', 'hari latihan', 'atur pembina', 'monitoring ekskul', 'hapus ekskul'],
    summary: 'Pengelolaan daftar induk kegiatan ekstrakurikuler, jadwal hari latihan wajib, penunjukan pembina, pemantauan pertemuan, dan cetak data anggota.',
    purpose: 'Menyiapkan wadah kegiatan ekstrakurikuler serta memastikan setiap ekskul memiliki minimal satu hari latihan dan pembina agar bisa digunakan di portal pembina.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Memantau keaktifan semua ekskul, menambah/mengedit daftar ekskul, menetapkan pembina, dan mencetak daftar anggota.',
      },
    ],
    tabs: [
      { label: 'Monitoring', description: 'Rekap jumlah anggota, jumlah pertemuan pada tahun ajaran aktif, pertemuan/foto terakhir, serta cetak laporan bulanan.' },
      { label: 'Daftar Ekskul', description: 'Mengelola master nama ekskul, jenis penilaian, hari latihan, tombol Atur Pembina, Import Excel, dan Cetak Data Siswa (dengan filter asrama/domisili).' },
    ],
    workflows: [
      {
        id: 'tambah-dan-tunjuk-pembina',
        title: 'Membuat Ekskul Baru & Menunjuk Pembina',
        steps: [
          'Pada tab Daftar Ekskul, klik Tambah, isi nama ekskul, jenis penilaian (Angka atau Huruf), dan centang minimal 1 Hari Latihan.',
          'Klik aksi Atur Pembina pada baris ekskul tersebut untuk memilih guru/pembina pengampu (peran Pembina Ekstrakurikuler otomatis ditambahkan ke akunnya).',
        ],
      },
    ],
    importantRules: [
      'Setiap ekstrakurikuler wajib memiliki minimal 1 Hari Latihan; tanpa hari latihan, pembina tidak dapat membuat pertemuan di menu Ekstrakurikuler.',
      'PERHATIAN: Menghapus ekskul di halaman ini menghapus secara permanen seluruh data anggota, pembina, riwayat pertemuan, absensi, dan nilai di dalamnya. Jika kegiatan hanya berhenti sementara, ubah statusnya menjadi Nonaktif lewat tombol Edit.',
      'Menambah atau melepas pembina melalui Atur Pembina otomatis memperbarui hak akses peran Pembina Ekstrakurikuler pada akun tersebut.',
    ],
    troubleshooting: [
      {
        id: 'baris-import-ekskul-dilewati',
        problem: 'Beberapa baris tidak masuk setelah mengimpor daftar ekskul dari Excel.',
        cause: 'Kolom NAMA atau HARI_LATIHAN pada baris Excel tersebut kosong atau penulisannya tidak valid.',
        solution: [
          'Lengkapi nama kegiatan dan minimal satu nama hari latihan (Senin–Minggu) yang valid di Excel lalu impor ulang.',
        ],
      },
      {
        id: 'ingin-arsipkan-ekskul-lama',
        problem: 'Ekstrakurikuler sudah tidak berjalan tahun ini tetapi riwayat nilainya masih ingin disimpan.',
        cause: 'Tombol Hapus akan menghapus permanen seluruh riwayat pertemuan dan nilai.',
        solution: [
          'Jangan klik Hapus; gunakan tombol Edit pada baris ekskul tersebut lalu ubah statusnya menjadi Nonaktif.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Portal Pembina Ekstrakurikuler', href: '/dashboard/ekstrakurikuler', reason: 'Mengelola anggota, presensi latihan, dan nilai anggota.' },
    ],
  },
]
