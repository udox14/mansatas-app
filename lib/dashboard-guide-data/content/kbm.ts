import type { DashboardGuideEntry } from '../types'

export const KBM_GUIDES: DashboardGuideEntry[] = [
  {
    id: 'dashboard',
    domain: 'kbm',
    featureId: 'dashboard',
    title: 'Beranda Dashboard',
    route: '/dashboard',
    keywords: ['beranda', 'home', 'menu favorit', 'shortcut', 'atur menu', 'widget', 'jam pelajaran', 'periode aktif'],
    summary: 'Halaman utama yang merangkum jadwal atau tugas hari ini, penanda jam pelajaran aktif, serta pintasan Menu Favorit sesuai peran Anda.',
    purpose: 'Memudahkan Anda langsung melihat informasi terpenting hari ini dan membuka fitur yang paling sering dipakai tanpa harus mencari di daftar menu yang panjang.',
    roleNotes: [
      {
        roles: ['guru', 'guru_tahfidz', 'guru_ppl', 'guru_pengganti_cuti'],
        summary: 'Menampilkan ringkasan jadwal mengajar hari ini dan akses cepat ke pengisian Agenda atau Absensi.',
      },
      {
        roles: ['wali_kelas'],
        summary: 'Menampilkan ringkasan kondisi kehadiran kelas binaan dan pintasan ke Kelas Binaan.',
      },
      {
        roles: ['bendahara_komite', 'ketua_komite', 'anggota_komite'],
        summary: 'Menampilkan ringkasan keuangan komite atau pengajuan sesuai periode dan sumber dana.',
      },
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'guru_bk', 'guru_piket', 'resepsionis', 'satpam', 'pramubakti', 'operator', 'pembina_ekstrakurikuler'],
        summary: 'Menampilkan kartu ringkasan operasional dan statistik madrasah sesuai tugas masing-masing peran.',
      },
    ],
    workflows: [
      {
        id: 'atur-menu-favorit',
        title: 'Mengatur Pintasan Menu Favorit',
        whenToUse: 'Jika Anda ingin menaruh fitur yang paling sering dibuka di layar depan.',
        steps: [
          'Pada bagian Menu Favorit, klik tombol Atur.',
          'Pilih hingga maksimal 8 menu yang paling sering Anda gunakan.',
          'Klik Simpan agar susunan pintasan tersimpan untuk akun Anda.',
          'Jika butuh fitur yang tidak ada di favorit, klik tombol Semua menu.',
        ],
      },
      {
        id: 'pantau-jam-aktif',
        title: 'Memantau Jam Pelajaran & Pengumuman Berjalan',
        steps: [
          'Perhatikan penanda jam pelajaran (Period Chip) di bagian atas Menu Favorit untuk mengetahui jam ke berapa yang sedang berlangsung (WIB).',
          'Jika ada peringatan keamanan akses agenda di bagian paling atas beranda, baca instruksinya atau hubungi pimpinan/Admin.',
        ],
      },
    ],
    importantRules: [
      'Menu Favorit hanya dapat menampung maksimal 8 pintasan dan hanya menampilkan menu yang memang diizinkan untuk akun Anda.',
      'Jika Anda memiliki peran tambahan (misalnya sekaligus Pramubakti), kartu pelaporan tambahannya ikut muncul di beranda.',
      'Sebagian widget statistik dapat disembunyikan atau diatur tampilannya oleh Super Admin melalui Pengaturan Aplikasi.',
    ],
    troubleshooting: [
      {
        id: 'menu-tidak-muncul',
        problem: 'Menu atau widget yang biasa ada tiba-tiba tidak muncul di Beranda.',
        cause: 'Hak akses fitur untuk peran Anda diubah, atau widget tersebut disembunyikan melalui pengaturan Item Dashboard.',
        solution: [
          'Klik tombol Semua menu untuk memastikan apakah fitur tersebut masih tersedia untuk akun Anda.',
          'Jika fitur juga hilang dari daftar Semua menu, hubungi Super Admin untuk memeriksa pengaturan fitur atau peran akun Anda.',
        ],
        actionLink: { label: 'Buka Profil Saya', href: '/dashboard/settings/profile' },
      },
      {
        id: 'pintasan-penuh',
        problem: 'Tidak bisa menambah pintasan baru di Menu Favorit.',
        cause: 'Jumlah Menu Favorit sudah mencapai batas maksimal 8 item, atau akun berada pada mode peninjau hanya-baca.',
        solution: [
          'Klik tombol Atur pada Menu Favorit.',
          'Hapus centang pada satu menu yang jarang dipakai terlebih dahulu, lalu pilih menu penggantinya dan simpan.',
        ],
      },
    ],
    tourOverrides: {
      'page-title': {
        title: 'Identitas & Konteks Kerja',
        description: 'Menampilkan sapaan, tahun ajaran serta semester yang sedang aktif, dan pengumuman berjalan dari madrasah.',
      },
      'dashboard-favorites': {
        title: 'Menu Favorit & Semua Menu',
        description: 'Akses cepat maksimal 8 fitur pilihan Anda. Gunakan tombol Atur untuk mengubah isi pintasan atau Semua menu untuk melihat seluruh fitur yang tersedia.',
      },
      'dashboard-widgets': {
        title: 'Ringkasan Aktivitas Harian',
        description: 'Kartu statistik dan jadwal yang menyesuaikan secara otomatis dengan peran akun Anda hari ini.',
      },
    },
    relatedLinks: [
      { title: 'Profil Saya & Navigasi Bawah', href: '/dashboard/settings/profile', reason: 'Mengatur tombol cepat di bilah navigasi bawah ponsel.' },
      { title: 'Denah Aplikasi', href: '/dashboard/dokumentasi', reason: 'Melihat peta lengkap seluruh modul dan alur kerja sistem.' },
    ],
  },
  {
    id: 'agenda',
    domain: 'kbm',
    featureId: 'agenda',
    title: 'Agenda Guru',
    route: '/dashboard/agenda',
    keywords: ['agenda mengajar', 'jurnal guru', 'foto kelas', 'kamera', 'telat', 'lupa isi', 'draft', 'ppl', 'cuti'],
    summary: 'Halaman pengisian jurnal mengajar harian guru per blok kelas dengan bukti foto ber-timestamp serta pengajuan Lupa Isi Agenda.',
    purpose: 'Digunakan setiap kali guru mengajar di kelas untuk mencatat materi pembelajaran, melampirkan foto bukti kelas, dan memantau riwayat kehadiran mengajar bulanan.',
    roleNotes: [
      {
        roles: ['guru', 'guru_tahfidz', 'wali_kelas', 'guru_bk', 'guru_piket'],
        summary: 'Mengisi agenda dan foto bukti untuk kelas sesuai jadwal mengajar hari ini, serta mengajukan Lupa Isi jika kuota bulanan masih tersedia.',
      },
      {
        roles: ['guru_ppl', 'guru_pengganti_cuti'],
        summary: 'Mengisi agenda pada kelas yang didelegasikan atau digantikan (tercatat di bawah nama guru utama). Tidak dapat mengajukan Lupa Isi Agenda.',
      },
      {
        roles: ['super_admin'],
        summary: 'Memiliki banner Act As di bagian atas untuk memeriksa atau mengisi agenda atas nama guru/tanggal tertentu tanpa batasan jam.',
      },
    ],
    tabs: [
      {
        label: 'Mengajar',
        description: 'Daftar blok jadwal mengajar hari ini. Di sinilah Anda mengisi materi, memotret kelas, mengirim ulang draft gagal kirim, atau mengajukan Lupa Isi.',
      },
      {
        label: 'Riwayat',
        description: 'Rekap status kehadiran mengajar per bulan beserta filter klik cepat (Total, Hadir, Telat, Sakit, Izin, Alfa, Cuti).',
      },
    ],
    workflows: [
      {
        id: 'isi-agenda-harian',
        title: 'Mengisi Agenda Mengajar & Foto Kelas',
        whenToUse: 'Saat jam pelajaran sedang berlangsung (dibuka mulai 5 menit sebelum jam mulai hingga jam selesai).',
        steps: [
          'Buka tab Mengajar, lalu temukan blok kelas yang sedang Anda ajar.',
          'Klik Isi Agenda dan ketik materi pelajaran yang disampaikan.',
          'Ambil foto kelas melalui tombol kamera. Setelah foto berhasil diambil, sistem langsung memperkecil ukuran foto dan otomatis mengirim agenda.',
          'Tunggu hingga muncul tanda tersimpan dari server.',
        ],
      },
      {
        id: 'lupa-isi-agenda',
        title: 'Mengajukan Lupa Isi Agenda',
        whenToUse: 'Jika jam mengajar hari ini sudah berakhir dan Anda lupa mengisi agenda tepat waktu.',
        steps: [
          'Pastikan jam blok pelajaran tersebut sudah lewat pada hari yang sama.',
          'Klik tombol Ajukan Lupa Isi pada kartu blok kelas terkait.',
          'Isi materi dan alasan keterlambatan (tidak memerlukan foto), lalu kirim untuk diperiksa Wakamad Kurikulum atau Super Admin.',
        ],
      },
    ],
    importantRules: [
      'Saat pembatasan waktu aktif, pengisian dibuka 5 menit sebelum jam mulai dan ditutup saat jam selesai. Melewati batas toleransi awal jam (default 10 menit) otomatis tercatat sebagai Telat.',
      'Pengajuan Lupa Isi hanya tersedia pada hari yang sama setelah jam pelajaran berakhir, dengan batas kuota bulanan (default 2 kali per bulan). Pengajuan yang ditolak tetap memotong kuota.',
      'Blok jadwal pada hari libur kalender pendidikan, pengecualian KBM, kelas yang sudah didelegasikan (Sakit/Izin), atau saat guru utama sedang Cuti tidak dapat diisi agenda.',
      'Akun yang sedang diblokir oleh Audit Akses Agenda tidak dapat mengirim agenda hingga blokir dibuka oleh pimpinan/Super Admin.',
    ],
    troubleshooting: [
      {
        id: 'kamera-gagal-android',
        problem: 'Setelah memotret di HP Android, halaman memuat ulang atau foto tidak langsung terkirim.',
        cause: 'Sistem Android terkadang menutup sementara tampilan browser saat aplikasi kamera dibuka, atau hasil kamera gagal dibaca.',
        solution: [
          'Periksa kembali blok kelas tadi: teks materi dan foto yang sempat tersimpan otomatis sebagai draft akan dipulihkan hingga 24 jam.',
          'Klik tombol Coba Kirim Lagi jika draft sudah muncul, atau gunakan tombol Gunakan Kamera di Halaman untuk memotret langsung tanpa berpindah aplikasi kamera.',
        ],
      },
      {
        id: 'tombol-isi-agenda-nonaktif',
        problem: 'Tombol Isi Agenda tidak bisa diklik atau tidak muncul di jadwal hari ini.',
        cause: 'Belum masuk rentang waktu (5 menit sebelum jam mulai), jam pelajaran sudah lewat, hari ini tercatat libur/pengecualian KBM, atau tugas kelas sudah didelegasikan ke piket.',
        solution: [
          'Cek penanda jam pelajaran berjalan di halaman dan keterangan status pada kartu kelas.',
          'Jika jam pelajaran hari ini baru saja lewat dan belum diisi sama sekali, gunakan tombol Ajukan Lupa Isi.',
        ],
      },
      {
        id: 'lupa-isi-tidak-bisa',
        problem: 'Tidak bisa mengajukan Lupa Isi Agenda untuk jadwal kemarin atau kuota habis.',
        cause: 'Lupa Isi Agenda di halaman guru hanya berlaku untuk hari berjalan setelah jam berakhir dan dibatasi kuota bulanan.',
        solution: [
          'Hubungi Admin TU, Kepala Madrasah, atau Super Admin agar status sesi tanggal tersebut diperiksa dan diperbarui melalui Monitoring Agenda.',
        ],
        actionLink: { label: 'Lihat Monitoring Agenda', href: '/dashboard/monitoring-agenda' },
      },
    ],
    tourOverrides: {
      'page-title': {
        title: 'Agenda Mengajar Harian',
        description: 'Pusat pengisian jurnal materi dan bukti foto kelas setiap jam pelajaran berlangsung.',
      },
      tabs: {
        title: 'Tab Mengajar & Riwayat',
        description: 'Gunakan tab Mengajar untuk mengisi jadwal hari ini, dan tab Riwayat untuk memantau catatan hadir/telat/izin per bulan.',
      },
      results: {
        title: 'Daftar Blok Jadwal Kelas',
        description: 'Setiap kartu mewakili blok jam mengajar Anda hari ini. Status pengiriman, draft tersimpan, dan tombol Ajukan Lupa Isi muncul di kartu masing-masing.',
      },
    },
    relatedLinks: [
      { title: 'Absensi Siswa', href: '/dashboard/kehadiran', reason: 'Mencatat kehadiran siswa per jam pelajaran pada kelas yang sama.' },
      { title: 'Delegasi Tugas / Penugasan', href: '/dashboard/penugasan', reason: 'Menitipkan tugas kelas ke guru piket jika berhalangan hadir hari ini.' },
      { title: 'CKH Generator', href: '/dashboard/ckh-generator', reason: 'Agenda yang sudah diisi otomatis ditarik ke laporan kinerja bulanan (CKH).' },
    ],
  },
  {
    id: 'agenda-kelas',
    domain: 'kbm',
    featureId: 'agenda-kelas',
    title: 'Agenda Kelas',
    route: '/dashboard/agenda-kelas',
    keywords: ['cetak agenda kelas', 'lembar agenda', 'tanda tangan', 'pdf', 'excel', 'is', 'izin sekolah'],
    summary: 'Halaman untuk mencetak lembar agenda harian atau rekap bulanan per kelas dalam format resmi PDF maupun Excel.',
    purpose: 'Memudahkan Tata Usaha dan pengelola melihat serta mencetak bukti keterisian agenda per rombongan belajar lengkap dengan posisi tanda tangan Kepala Madrasah dan Wali Kelas.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu'],
        summary: 'Dapat memfilter kelas, mengatur posisi tanda tangan cetak, serta mengunduh lembar agenda harian maupun bulanan (PDF/Excel).',
      },
    ],
    workflows: [
      {
        id: 'cetak-agenda-kelas',
        title: 'Mencetak Lembar Agenda Kelas (Harian atau Bulanan)',
        steps: [
          'Pilih filter Tanggal, Bulan, dan Tingkat kelas di bilah atas sesuai kebutuhan.',
          'Pada baris kelas yang ingin dicetak, klik tombol Cetak.',
          'Pilih format (PDF atau Excel), ukuran kertas (F4 atau A4), dan periode (Satu tanggal atau Satu bulan), lalu lanjutkan proses cetak.',
        ],
      },
      {
        id: 'atur-ttd-agenda-kelas',
        title: 'Menyesuaikan Posisi Tanda Tangan',
        whenToUse: 'Jika gambar tanda tangan Kepala Madrasah atau Wali Kelas terlalu besar, kecil, atau bergeser pada hasil cetak.',
        steps: [
          'Klik tombol Tanda tangan pada kelas terkait.',
          'Aktifkan/nonaktifkan tanda tangan dan atur pergeseran posisi maupun lebarnya sambil melihat pratinjau langsung.',
          'Klik Simpan sebelum mencetak ulang.',
        ],
      },
    ],
    importantRules: [
      'Data isi agenda baru diambil saat Anda menekan tombol cetak atau unduh agar daftar kelas tampil cepat.',
      'Ekspor bulanan otomatis melewati hari libur atau hari tanpa jadwal KBM aktif; jika seluruh bulan kosong, ekspor tidak dapat dibuat.',
      'Jika guru yang bersangkutan belum mengunggah tanda tangan di menu Profil Saya, sistem memberi peringatan dan tidak menampilkan gambar tanda tangan.',
      'Guru yang berhalangan karena tugas dinas madrasah tercatat dengan kode IS (Izin Sekolah) pada lembar cetak.',
    ],
    troubleshooting: [
      {
        id: 'popup-cetak-terblokir',
        problem: 'Saat memilih cetak PDF, jendela pratinjau cetak tidak terbuka.',
        cause: 'Browser memblokir jendela baru (pop-up) dari situs aplikasi.',
        solution: [
          'Izinkan pop-up untuk situs aplikasi pada bilah alamat browser, lalu klik Cetak sekali lagi.',
          'Pada jendela cetak browser, pilih tujuan "Save as PDF" jika ingin menyimpan sebagai file.',
        ],
      },
      {
        id: 'ttd-tidak-muncul-agenda-kelas',
        problem: 'Tanda tangan Kepala Madrasah atau Wali Kelas kosong di hasil cetak.',
        cause: 'Pejabat/wali kelas terkait belum mengunggah gambar tanda tangan di halaman Profil Saya atau opsi Tanda tangan dinonaktifkan.',
        solution: [
          'Pastikan sakelar tanda tangan aktif di tombol Tanda tangan.',
          'Minta pejabat/wali kelas terkait mengunggah gambar tanda tangan di menu Profil Saya atau melalui Admin TU di menu Guru & Pegawai.',
        ],
        actionLink: { label: 'Buka Guru & Pegawai', href: '/dashboard/guru' },
      },
    ],
    tourOverrides: {
      filters: {
        title: 'Filter Tanggal, Bulan & Tingkat',
        description: 'Tentukan tanggal/bulan laporan serta saring daftar kelas berdasarkan tingkat 10, 11, atau 12.',
      },
      results: {
        title: 'Daftar Kelas Siap Cetak',
        description: 'Gunakan tombol Tanda tangan untuk mengatur posisi pengesahan dan tombol Cetak untuk membuat PDF atau Excel.',
      },
    },
    relatedLinks: [
      { title: 'Monitoring Agenda', href: '/dashboard/monitoring-agenda', reason: 'Memeriksa dan melengkapi status pengisian agenda guru sebelum dicetak.' },
      { title: 'Kalender Pendidikan', href: '/dashboard/kalender-pendidikan', reason: 'Menentukan hari libur dan pengecualian KBM yang dilewati saat cetak bulanan.' },
    ],
  },
  {
    id: 'monitoring-agenda',
    domain: 'kbm',
    featureId: 'monitoring-agenda',
    title: 'Monitoring Agenda & Piket',
    route: '/dashboard/monitoring-agenda',
    keywords: ['monitoring guru', 'kelas kosong', 'edit status', 'izin sekolah', 'lupa agenda', 'cetak rekap guru', 'piket'],
    summary: 'Pusat pemantauan kepatuhan agenda mengajar guru, koreksi status kehadiran mengajar, dan persetujuan pengajuan Lupa Isi Agenda.',
    purpose: 'Membantu pimpinan, Tata Usaha, dan Wakamad memantau kelas terisi/kosong secara langsung, meninjau ajuan lupa isi agenda, memetakan alasan izin dinas (Izin Sekolah), serta mencetak rekap performa guru per semester.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Memiliki akses penuh: memantau semua tab, mengedit status satuan/massal, mengelola master Alasan Izin Guru, memetakan Izin Sekolah, dan menyetujui/menolak Lupa Agenda.',
      },
      {
        roles: ['admin_tu', 'kepsek'],
        summary: 'Dapat memantau semua tab, mengedit status agenda harian satuan maupun massal (hingga 100 sesi), dan mencetak laporan.',
      },
      {
        roles: ['wakamad'],
        summary: 'Khusus Wakamad Kurikulum dapat meninjau dan menyetujui atau menolak antrean pengajuan Lupa Agenda dari para guru.',
      },
      {
        roles: ['guru_piket'],
        summary: 'Memantau keterisian kelas harian dan pelaksanaan tugas piket di madrasah.',
      },
    ],
    tabs: [
      { label: 'Harian', description: 'Rincian seluruh sesi mengajar per tanggal, foto bukti, serta tombol Edit Status satuan atau massal dan Atur Alasan Izin.' },
      { label: 'Rekap', description: 'Ringkasan angka Tepat Waktu, Telat, Tugas, Alfa, Sakit, Izin, Izin Sekolah, Cuti, dan persentase kepatuhan per guru dalam rentang tanggal.' },
      { label: 'Riwayat', description: 'Riwayat bulanan kehadiran dan izin guru lintas tanggal.' },
      { label: 'Cetak', description: 'Mencetak rekap kehadiran guru (mode Pimpinan dengan penanda warna ambang atau mode Grup Guru tanpa warna) dan cetak piket harian.' },
      { label: 'Mon. Piket', description: 'Memantau kehadiran dan pelaksanaan tugas guru piket harian beserta koreksi statusnya.' },
      { label: 'Lupa Agenda', description: 'Daftar ajuan guru yang lupa mengisi agenda hari itu untuk disetujui atau ditolak oleh Wakamad Kurikulum / Super Admin.' },
    ],
    workflows: [
      {
        id: 'review-lupa-agenda',
        title: 'Menyetujui atau Menolak Ajuan Lupa Agenda',
        roles: ['super_admin', 'wakamad'],
        steps: [
          'Buka tab Lupa Agenda lalu filter status Menunggu.',
          'Periksa nama guru, tanggal, mata pelajaran, materi, dan alasan yang ditulis guru.',
          'Klik Setujui (otomatis mencatat status Telat tanpa foto) atau Tolak sambil menuliskan catatan penolakan.',
        ],
      },
      {
        id: 'petakan-izin-sekolah',
        title: 'Menandai Izin Guru sebagai Izin Sekolah (Kepentingan Dinas)',
        roles: ['super_admin'],
        whenToUse: 'Agar guru yang izin karena tugas dinas madrasah tetap mendapat kredit penuh pada persentase performa.',
        steps: [
          'Pastikan master alasan Izin Sekolah sudah dibuat di tombol Kelola Alasan Izin Guru.',
          'Pada tab Harian, pilih sesi berstatus Izin lalu klik Atur alasan izin (atau pilih beberapa sekaligus hingga 100 sesi).',
          'Pilih alasan berkategori Kepentingan Sekolah dan simpan; nilai performa guru di tab Rekap otomatis diperbarui.',
        ],
      },
    ],
    importantRules: [
      'Urutan prioritas status mengajar adalah: Agenda/Koreksi Admin > Delegasi Tugas > Alfa. Sesi hari ini yang jamnya belum selesai ditampilkan sebagai Belum Mengisi, bukan Alfa.',
      'Mengubah status sesi menjadi Izin mewajibkan pemilihan alasan izin yang aktif dan deskripsi keterangan.',
      'Jika guru ternyata sudah telanjur mengisi agenda sebelum ajuan Lupa Agenda ditinjau, ajuan otomatis dibatalkan agar tidak bentrok.',
      'Dalam rumus performa, Izin Sekolah dihitung sama seperti hadir (tetap mendapat kredit penuh), sedangkan perubahan pengaturan alasan izin langsung memengaruhi kalkulasi saat halaman dimuat ulang.',
    ],
    troubleshooting: [
      {
        id: 'tombol-setujui-lupa-hilang',
        problem: 'Tidak bisa menyetujui ajuan di tab Lupa Agenda atau tombol edit status tidak muncul.',
        cause: 'Persetujuan Lupa Agenda khusus untuk Super Admin dan Wakamad dengan jabatan struktural Wakamad Kurikulum; edit status harian khusus Super Admin, Admin TU, dan Kepala Madrasah.',
        solution: [
          'Periksa jabatan struktural akun di menu Guru & Pegawai jika Anda menjabat sebagai Wakamad Kurikulum.',
          'Koordinasikan dengan Admin TU atau Super Admin untuk koreksi status harian di luar kewenangan akun Anda.',
        ],
      },
      {
        id: 'persentase-izin-turun',
        problem: 'Guru sedang tugas dinas/lomba membawa nama madrasah, tetapi persentase performanya tetap turun.',
        cause: 'Sesi tersebut masih tercatat sebagai Izin biasa dan belum dipetakan ke alasan berstatus Kepentingan Sekolah.',
        solution: [
          'Minta Super Admin membuka tab Harian (atau Monitoring Penugasan) dan memilih Atur alasan izin ke kategori Kepentingan Sekolah.',
        ],
        actionLink: { label: 'Buka Monitoring Penugasan', href: '/dashboard/monitoring-penugasan' },
      },
    ],
    relatedLinks: [
      { title: 'Monitoring Penugasan', href: '/dashboard/monitoring-penugasan', reason: 'Memetakan alasan izin sekaligus untuk seluruh kelas dalam satu delegasi.' },
      { title: 'Audit Akses Agenda', href: '/dashboard/audit-akses-agenda', reason: 'Memeriksa indikasi pergantian akun pada satu perangkat saat pengisian agenda.' },
    ],
  },
  {
    id: 'audit-akses-agenda',
    domain: 'kbm',
    featureId: 'audit-akses-agenda',
    title: 'Audit Akses Agenda',
    route: '/dashboard/audit-akses-agenda',
    keywords: ['audit perangkat', 'titip absen', 'pergantian akun', 'blokir agenda', 'device id', 'risiko tinggi'],
    summary: 'Alat bantu pimpinan untuk mendeteksi indikasi pergantian akun guru pada ponsel yang sama dan mengelola pembatasan akses isi agenda.',
    purpose: 'Menjaga keakuratan bukti pengisian Agenda Guru dengan memantau riwayat ponsel yang digunakan dan menindaklanjuti indikasi pengisian di luar akun pemiliknya.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Dapat melihat semua temuan, menjalankan Analisis Historis, serta memblokir atau membuka blokir pengisian Agenda akun tertentu.',
      },
      {
        roles: ['kepsek', 'wakamad'],
        summary: 'Kepala Madrasah dan Wakamad Kurikulum dapat meninjau seluruh daftar perangkat ponsel dan indikator risiko untuk tindak lanjut pembinaan.',
      },
    ],
    tabs: [
      { label: 'Hape Akun', description: 'Inventaris perangkat ponsel yang tercatat pernah dipakai setiap akun beserta status aktif dan waktu akses terakhirnya.' },
      { label: 'Indikator Pergantian Akun', description: 'Daftar kejadian pergantian akun pada ponsel yang sama lengkap dengan skor risiko, bukti waktu, dan aksi blokir.' },
    ],
    workflows: [
      {
        id: 'tinjau-indikator-audit',
        title: 'Meninjau Bukti Indikator Pergantian Akun',
        steps: [
          'Pilih rentang tanggal (bawaan mulai September 2026), nama guru, atau tingkat risiko lalu klik Terapkan Filter.',
          'Buka tab Indikator Pergantian Akun dan klik tombol Lihat pada baris terkait untuk memeriksa kronologi login, perangkat, dan waktu pengisian agenda.',
          'Konfirmasi secara langsung ke guru bersangkutan sebelum mengambil tindakan administratif.',
        ],
      },
      {
        id: 'blokir-buka-blokir-agenda',
        title: 'Memblokir atau Membuka Blokir Pengisian Agenda',
        roles: ['super_admin'],
        steps: [
          'Pada baris akun atau indikator terkait, klik tombol Blokir atau Buka Blokir.',
          'Tuliskan alasan yang jelas minimal 10 karakter agar tercatat pada riwayat audit.',
          'Selama diblokir, guru akan melihat spanduk peringatan di Beranda dan tidak bisa mengirim Agenda Guru.',
        ],
      },
    ],
    importantRules: [
      'Audit hanya melacak perangkat ponsel; laptop/PC, tablet, serta pasangan resmi Guru Utama dengan Guru PPL otomatis dikecualikan agar tidak menimbulkan salah tafsir.',
      'Temuan ini bersifat indikator pendukung, bukan bukti pelanggaran mutlak: membersihkan data aplikasi atau berganti browser di ponsel yang sama dapat tercatat sebagai ID perangkat baru.',
      'Skor risiko dihitung dari pergantian akun di perangkat yang sama, jarak keluar-masuk kurang dari 10 menit, pengisian agenda dalam 30 menit setelah ganti akun, dan pengulangan lintas hari (≥80 Tinggi, 40–79 Sedang).',
      'Super Admin tidak dapat memblokir akunnya sendiri.',
    ],
    troubleshooting: [
      {
        id: 'pasangan-ppl-tidak-muncul',
        problem: 'Guru PPL dan Guru Pamong memakai HP yang sama atau bergantian tetapi tidak tercatat sebagai pelanggaran.',
        cause: 'Sistem memang mengecualikan pasangan Guru Utama dan Guru PPL yang terhubung secara resmi di Kelola PPL.',
        solution: [
          'Ini perilaku normal sistem. Jika ingin memutus hubungan PPL setelah masa tugas selesai, lakukan penonaktifan di menu Kelola PPL.',
        ],
        actionLink: { label: 'Buka Kelola PPL', href: '/dashboard/kelola-ppl' },
      },
      {
        id: 'guru-terblokir-tidak-bisa-agenda',
        problem: 'Seorang guru mengeluh muncul spanduk merah dan tidak bisa mengirim Agenda Guru.',
        cause: 'Akun guru tersebut sedang dalam status blokir oleh Super Admin di halaman Audit Akses Agenda.',
        solution: [
          'Super Admin memeriksa riwayat blokir akun tersebut, lalu mengklik Buka Blokir beserta catatan alasan minimal 10 karakter setelah klarifikasi selesai.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Monitoring Agenda', href: '/dashboard/monitoring-agenda', reason: 'Memeriksa bukti foto dan sesi mengajar terkait di tanggal yang sama.' },
      { title: 'Agenda Guru', href: '/dashboard/agenda', reason: 'Halaman pengisian agenda tempat spanduk dan pembatasan akses diterapkan.' },
    ],
  },
  {
    id: 'kehadiran',
    domain: 'kbm',
    featureId: 'kehadiran',
    title: 'Absensi Siswa',
    route: '/dashboard/kehadiran',
    keywords: ['absensi siswa', 'input absen', 'sakit izin alfa', 'offline', 'rekap sesi saya', 'koreksi absen', 'notifikasi ortu'],
    summary: 'Halaman input kehadiran siswa per jam pelajaran oleh guru mapel dengan simpan otomatis tahan sinyal lemah serta rekap sesi mengajar pribadi.',
    purpose: 'Digunakan guru di dalam kelas untuk menandai siswa Sakit, Izin, atau Alfa pada jam pelajarannya, serta mengoreksi kembali input sesi yang pernah diisi.',
    roleNotes: [
      {
        roles: ['guru', 'guru_tahfidz', 'wali_kelas', 'guru_bk', 'guru_piket', 'guru_ppl', 'guru_pengganti_cuti'],
        summary: 'Mengisi absensi siswa pada blok kelas yang diajar hari ini dan meninjau atau mengoreksi riwayat sesi mengajar di Rekap Sesi Saya.',
      },
      {
        roles: ['super_admin'],
        summary: 'Memiliki fitur Act As beserta pemilih tanggal di bagian atas untuk membantu pengisian atau perbaikan absensi atas nama guru lain.',
      },
    ],
    tabs: [
      { label: 'Input Absensi', description: 'Daftar kelas yang Anda ajar hari ini. Ketuk nama siswa untuk mengganti status Hadir → Sakit → Alfa → Izin secara cepat.' },
      { label: 'Rekap Sesi Saya', description: 'Melihat matriks kehadiran seluruh kelas yang Anda ajar berdasarkan rentang tanggal, mapel, dan tahun ajaran, lengkap dengan ekspor PDF/Excel.' },
    ],
    workflows: [
      {
        id: 'input-absen-kelas',
        title: 'Menginput Absensi Siswa Saat Mengajar',
        steps: [
          'Buka tab Input Absensi lalu pilih blok kelas hari ini yang sedang berlangsung.',
          'Semua siswa awalnya dianggap Hadir. Ketuk baris siswa yang tidak hadir untuk mengubah status menjadi Sakit, Alfa, atau Izin dan tambahkan catatan bila perlu.',
          'Diamkan sekitar 2 detik setelah selesai mengetuk: sistem otomatis menyimpan ke perangkat dan mengirim ke server.',
        ],
      },
      {
        id: 'koreksi-sesi-saya',
        title: 'Mengoreksi Absensi pada Pertemuan Sebelumnya',
        steps: [
          'Buka tab Rekap Sesi Saya.',
          'Pilih Tahun Ajaran, rentang tanggal, dan Mata Pelajaran/Kelas lalu muat data.',
          'Klik sel status siswa yang keliru untuk mengubahnya langsung; perubahan tersimpan otomatis.',
        ],
      },
    ],
    importantRules: [
      'Jika pengaturan pembatasan jam absensi diaktifkan admin, input hanya dibuka mulai 5 menit sebelum jam mulai sampai akhir jam pelajaran.',
      'Menyimpan status Alfa, Sakit, atau Izin otomatis mengirim notifikasi cepat ke Wali Kelas (jeda bawaan 0 menit) dan pengingat ke Orang Tua (jeda bawaan 5 menit).',
      'Jika siswa sudah memiliki Izin Keluar Komplek atau Izin Tidak Masuk Kelas resmi hari itu, penanda izin tampil di daftar siswa.',
      'Untuk Guru Pengganti Cuti, jika guru lain sudah telanjur mengisi sesi tersebut, pengisian dikunci agar tidak saling menimpa. Guru utama yang sedang cuti tidak dapat menginput absensi.',
    ],
    troubleshooting: [
      {
        id: 'sinyal-hilang-saat-absen',
        problem: 'Koneksi internet kelas terputus saat sedang mengabsen siswa.',
        cause: 'Sinyal ponsel atau Wi-Fi sedang tidak stabil.',
        solution: [
          'Jangan panik dan tidak perlu mengetik ulang dari awal: setiap perubahan disimpan otomatis di perangkat Anda.',
          'Saat koneksi kembali normal dan halaman terbuka/disegarkan, sistem otomatis mengirim ulang antrean yang tertunda.',
        ],
      },
      {
        id: 'kelas-tidak-ada-di-daftar',
        problem: 'Kelas yang seharusnya diajar hari ini tidak muncul di tab Input Absensi.',
        cause: 'Jadwal hari ini termasuk hari non-efektif/pengecualian KBM, guru utama berstatus cuti, atau penugasan belum dipetakan pada semester aktif.',
        solution: [
          'Periksa jadwal Anda di Pusat Akademik dan status hari di Kalender Pendidikan.',
          'Jika kelas diwakili atau Anda baru ditugaskan, hubungi Wakamad Kurikulum atau Admin TU.',
        ],
        actionLink: { label: 'Cek Pusat Akademik', href: '/dashboard/akademik' },
      },
    ],
    tourOverrides: {
      tabs: {
        title: 'Input Hari Ini & Rekap Sesi',
        description: 'Gunakan Input Absensi di ruang kelas hari ini, dan Rekap Sesi Saya untuk meninjau atau memperbaiki riwayat pertemuan sebelumnya.',
      },
    },
    relatedLinks: [
      { title: 'Rekap Absensi Siswa', href: '/dashboard/rekap-absensi', reason: 'Melihat ringkasan kehadiran gabungan semua mapel per kelas dan siswa.' },
      { title: 'Agenda Guru', href: '/dashboard/agenda', reason: 'Mengisi jurnal materi dan foto dokumentasi kelas yang sama.' },
    ],
  },
  {
    id: 'rekap-absensi',
    domain: 'kbm',
    featureId: 'rekap-absensi',
    title: 'Rekap Absensi Siswa',
    route: '/dashboard/rekap-absensi',
    keywords: ['rekap kehadiran', 'mbg', 'kehadiran saat ini', 'status harian', 'prioritas absen', 'cetak rekap', 'excel', '6 bulan'],
    summary: 'Laporan kehadiran siswa gabungan dari seluruh mata pelajaran, perizinan resmi, dan koreksi wali kelas — termasuk jumlah hadir sementara untuk pembagian MBG.',
    purpose: 'Menjadi rujukan tunggal madrasah untuk melihat siapa siswa yang hadir/tidak hadir saat ini (MBG), rekap harian setelah KBM usai, rincian per jam pelajaran, serta mencetak dokumen laporan resmi dan Excel.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Melihat rekap semua kelas pada semua tab dan mencetak/ekspor laporan satu kelas maupun seluruh kelas per tingkat.',
      },
      {
        roles: ['wali_kelas'],
        summary: 'Cakupan kelas otomatis dibatasi hanya untuk kelas binaannya (atau kelas yang sedang dicover sebagai pengganti).',
      },
      {
        roles: ['pramubakti'],
        summary: 'Melihat tampilan ringkas Kehadiran Saat Ini per kelas hari ini untuk kebutuhan pembagian makan siang/MBG tanpa rincian pribadi siswa.',
      },
    ],
    tabs: [
      { label: 'Per Kelas', description: 'Ringkasan harian (termasuk mode Saat Ini vs Rekap Harian) atau rentang tanggal per kelas, bisa diklik hingga rincian siswa.' },
      { label: 'Per Siswa', description: 'Menelusuri rekap kehadiran satu siswa selama rentang tanggal tertentu (maksimal 1 semester / 6 bulan).' },
      { label: 'Tidak Hadir', description: 'Daftar siswa yang Sakit, Izin, atau Alfa pada periode Hari, Minggu, Bulan, Semester, atau Rentang.' },
      { label: 'Per Jam', description: 'Peta panas (heatmap) tingkat kehadiran per jam pelajaran ke-1 s.d. terakhir berdasarkan tingkat kelas.' },
      { label: 'Cetak', description: 'Menu kartu cetak resmi (Bulanan/Monitoring, Semester, Per Kelas, Per Siswa, Daftar Tidak Hadir, Catatan Absen Guru) beserta ekspor Excel berformat kop surat.' },
    ],
    workflows: [
      {
        id: 'cek-kehadiran-mbg',
        title: 'Melihat Jumlah Hadir Sementara untuk Pembagian MBG',
        steps: [
          'Buka tab Per Kelas pada tanggal hari ini.',
          'Pilih mode tampilan Saat Ini untuk melihat jumlah siswa hadir berdasarkan jam acuan terakhir yang sudah diisi guru per kelas.',
          'Kelas yang belum satu pun diisi gurunya ditandai sebagai belum diabsen agar tidak salah hitung.',
        ],
      },
      {
        id: 'cetak-ekspor-rekap',
        title: 'Mencetak Laporan Resmi atau Ekspor Excel',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'wali_kelas'],
        steps: [
          'Buka tab Cetak dan pilih salah satu dari 5 jenis kartu laporan yang dibutuhkan.',
          'Atur rentang waktu (maksimal 6 bulan), cakupan satu kelas atau semua kelas per tingkat, serta kolom status yang ingin ditampilkan.',
          'Klik Cetak Langsung untuk PDF atau Export Excel untuk mengunduh file berformat rapi tanpa perlu memuat pratinjau terlebih dahulu.',
        ],
      },
    ],
    importantRules: [
      'Aturan prioritas status harian setelah jam pelajaran terakhir berakhir: Perizinan Siswa resmi > Koreksi Wali Kelas > Catatan Guru Mapel.',
      'Jika siswa memiliki catatan di beberapa mapel, sistem mengambil status terberat dengan urutan: Alfa > Sakit > Izin > Hadir.',
      'Izin dari modul Perizinan Siswa (selain sakit) dihitung Hadir pada status harian, bahkan jika guru mapel mencatat Izin atau Alfa; sedangkan izin Sakit tetap dihitung Sakit.',
      'Rentang tanggal rekap dan cetak dibatasi maksimal 6 bulan (1 semester). Blok jam yang belum diisi guru tidak otomatis dihitung Hadir maupun Alfa.',
    ],
    troubleshooting: [
      {
        id: 'beda-guru-mapel-dengan-rekap-harian',
        problem: 'Guru mapel mencatat siswa Alfa/Izin, tetapi di rekap harian statusnya malah Hadir.',
        cause: 'Siswa tersebut tercatat di modul Perizinan Siswa (izin kelas/keluar komplek/kepentingan sekolah) pada hari yang sama, dan Perizinan Siswa memiliki prioritas tertinggi.',
        solution: [
          'Periksa data izin siswa pada tanggal tersebut di menu Perizinan Siswa.',
          'Jika pencatatan izin ternyata keliru, hapus atau ubah catatan izinnya di Perizinan Siswa (bukan di absensi guru).',
        ],
        actionLink: { label: 'Cek Perizinan Siswa', href: '/dashboard/izin' },
      },
      {
        id: 'status-hari-ini-masih-berubah',
        problem: 'Status kehadiran siswa untuk hari ini di Portal Ortu atau rekap masih tertulis sementara.',
        cause: 'Jam pelajaran terakhir di madrasah hari ini belum selesai, sehingga rekap harian final belum dikunci.',
        solution: [
          'Tunggu hingga jam KBM terakhir berakhir agar status harian menjadi final, atau lihat mode Saat Ini untuk pemantauan jam berjalan.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Riwayat & Koreksi Absensi', href: '/dashboard/keterangan-absensi', reason: 'Mengajukan atau menyetujui perubahan status Alfa harian.' },
      { title: 'Perizinan Siswa', href: '/dashboard/izin', reason: 'Sumber catatan izin resmi yang menjadi prioritas utama rekap harian.' },
    ],
  },
  {
    id: 'keterangan-absensi',
    domain: 'kbm',
    featureId: 'keterangan-absensi',
    title: 'Riwayat & Koreksi Absensi',
    route: '/dashboard/keterangan-absensi',
    keywords: ['koreksi absensi', 'persetujuan alfa', 'ajuan alfa', 'wali kelas', 'stale', 'alasan koreksi'],
    summary: 'Halaman koreksi kehadiran harian oleh wali kelas serta antrean persetujuan pimpinan atas ajuan perubahan status Alfa dari guru mapel.',
    purpose: 'Menjaga agar perubahan status siswa yang telanjur dicatat Alfa oleh guru mapel memiliki alasan yang jelas dan disetujui pimpinan yang berwenang tanpa menghapus jejak asli catatan mapel.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Melihat kedua tab (Persetujuan Koreksi & Koreksi Harian) dan satu-satunya peran yang dapat menyetujui ajuan yang dibuatnya sendiri.',
      },
      {
        roles: ['kepsek', 'wakamad'],
        summary: 'Wakamad Kesiswaan, Wakamad Kurikulum, dan Kepala Madrasah dapat memeriksa dan menyetujui/menolak ajuan koreksi Alfa milik wali kelas (tidak bisa menyetujui ajuan sendiri).',
      },
      {
        roles: ['wali_kelas'],
        summary: 'Melihat tab Koreksi Harian untuk kelas binaannya. Untuk siswa yang memiliki blok Alfa mapel, wali wajib mengirim Ajuan Koreksi Alfa beserta alasan.',
      },
      {
        roles: ['admin_tu'],
        summary: 'Membantu koreksi harian seluruh kelas pada tab Koreksi Harian.',
      },
    ],
    tabs: [
      { label: 'Persetujuan Koreksi', description: 'Antrean ajuan perubahan Alfa (Menunggu dan Riwayat) lengkap dengan blok mapel Alfa, izin resmi, alasan wali, dan tombol Setujui/Tolak.' },
      { label: 'Koreksi Harian', description: 'Daftar siswa per kelas dan tanggal (diurutkan dari yang paling butuh konfirmasi) untuk mengoreksi status harian atau mengajukan perubahan Alfa.' },
    ],
    workflows: [
      {
        id: 'ajukan-koreksi-alfa',
        title: 'Mengajukan Koreksi Status Alfa oleh Wali Kelas',
        roles: ['wali_kelas', 'admin_tu', 'super_admin'],
        steps: [
          'Buka tab Koreksi Harian, pilih Kelas Binaan dan Tanggal lalu klik Tampilkan Siswa.',
          'Jika siswa berstatus Alfa dari guru mapel, klik tombol ajuan koreksi pada baris siswa tersebut.',
          'Pilih status usulan (Hadir, Sakit, atau Izin), tulis alasan yang jelas (misalnya surat dokter menyusul), lalu kirim ajuan.',
        ],
      },
      {
        id: 'setujui-koreksi-alfa',
        title: 'Meninjau & Menyetujui Ajuan Koreksi Alfa',
        roles: ['super_admin', 'kepsek', 'wakamad'],
        steps: [
          'Buka tab Persetujuan Koreksi pada daftar Menunggu.',
          'Klik Tinjau ajuan untuk melihat blok jam berapa siswa tercatat Alfa, status izin resmi, serta alasan dari wali kelas.',
          'Klik Setujui agar rekap harian berubah (atau Tolak dengan wajib mengisi alasan penolakan).',
        ],
      },
    ],
    importantRules: [
      'Koreksi harian biasa (non-Alfa) dapat langsung disimpan oleh wali kelas, tetapi perubahan atas blok Alfa aktif WAJIB melalui persetujuan pimpinan.',
      'Persetujuan hanya mengubah status harian siswa dan rekap orang tua; catatan asli guru mapel pada jam pelajarannya tetap tersimpan demi audit.',
      'Jika guru mapel mengubah catatan Alfa-nya setelah ajuan dibuat, ajuan menjadi usang/tidak berlaku dan harus diajukan ulang.',
      'Selain Super Admin, pemeriksa tidak diperbolehkan menyetujui ajuan koreksi yang ia buat sendiri.',
    ],
    troubleshooting: [
      {
        id: 'tidak-bisa-ubah-alfa-langsung',
        problem: 'Pilihan Hadir/Sakit/Izin tidak bisa langsung disimpan pada siswa tertentu.',
        cause: 'Siswa tersebut sudah dicatat Alfa oleh minimal satu guru mapel pada tanggal tersebut.',
        solution: [
          'Gunakan panel Ajuan Koreksi Alfa di bagian bawah atau tombol ajuan pada baris siswa tersebut, isi alasan, lalu tunggu persetujuan Wakamad Kesiswaan/Kurikulum atau Kepala Madrasah.',
        ],
      },
      {
        id: 'ajuan-gagal-disetujui-stale',
        problem: 'Muncul pesan ajuan sudah tidak sesuai saat hendak menyetujui ajuan.',
        cause: 'Guru mapel baru saja mengubah catatan absensi pada tanggal tersebut setelah wali kelas mengirim ajuan.',
        solution: [
          'Minta wali kelas mengecek ulang kondisi terbaru siswa pada tanggal itu dan mengirim ajuan baru jika memang masih terdapat Alfa.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Kelas Binaan', href: '/dashboard/kelas-binaan', reason: 'Pusat kerja harian wali kelas termasuk kotak masuk hasil koreksi.' },
      { title: 'Rekap Absensi Siswa', href: '/dashboard/rekap-absensi', reason: 'Melihat hasil akhir status harian setelah ajuan disetujui.' },
    ],
  },
  {
    id: 'akademik',
    domain: 'kbm',
    featureId: 'akademik',
    title: 'Pusat Akademik',
    route: '/dashboard/akademik',
    keywords: ['jadwal mengajar', 'beban mengajar', 'master mapel', 'asc timetables', 'xml', 'reset jadwal', 'kode mapel'],
    summary: 'Pengelolaan jadwal pelajaran mingguan, beban penugasan guru ke kelas, dan daftar mata pelajaran pada semester aktif.',
    purpose: 'Menjadi fondasi utama seluruh modul KBM karena Agenda Guru, Absensi Siswa, CKH, dan Jadwal di Portal Orang Tua bergantung pada penugasan dan jadwal di halaman ini.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Mengelola seluruh tab (Jadwal Mengajar, Beban Mengajar, Master Mapel) serta memiliki tombol pintasan ke Input Bertahap.',
      },
      {
        roles: ['admin_tu', 'kepsek', 'wakamad'],
        summary: 'Mengelola jadwal pelajaran, penugasan guru-mapel-kelas, impor XML/Excel aSc Timetables, dan master mata pelajaran.',
      },
      {
        roles: ['guru_ppl', 'guru', 'wali_kelas', 'guru_piket'],
        summary: 'Hanya melihat tab Jadwal Mengajar (baca saja) per kelas atau per guru.',
      },
    ],
    tabs: [
      { label: 'Jadwal Mengajar', description: 'Tampilan kisi jadwal Senin–Sabtu per kelas atau per guru, hapus slot satuan, reset jadwal kelas, dan impor XML aSc Timetables.' },
      { label: 'Beban Mengajar', description: 'Daftar penugasan guru-mapel-kelas (dikelompokkan per Guru atau per Mapel), impor Excel template ASC, dan Reset Semester.' },
      { label: 'Master Mapel', description: 'Mengelola daftar mata pelajaran, edit cepat kode mapel secara massal, serta impor Excel daftar mapel.' },
    ],
    workflows: [
      {
        id: 'import-jadwal-asc',
        title: 'Mengimpor Jadwal dari aSc Timetables (XML)',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        whenToUse: 'Saat menyusun jadwal baru di awal semester atau memperbarui jadwal serentak.',
        steps: [
          'Pastikan Tahun Ajaran aktif dan Pola Jam Pelajaran sudah diatur di Pengaturan Aplikasi.',
          'Pada tab Jadwal Mengajar, klik Import XML aSc Timetables dan unggah file XML.',
          'Jika ingin menyusun bertahap dengan pratinjau validasi sebelum menimpa jadwal aktif, gunakan halaman Input Bertahap (khusus Super Admin).',
        ],
      },
      {
        id: 'edit-kode-mapel',
        title: 'Memperbarui Kode Mata Pelajaran Secara Massal',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        steps: [
          'Buka tab Master Mapel.',
          'Ubah kolom kode mapel langsung pada baris mata pelajaran yang diinginkan.',
          'Klik tombol Simpan Perubahan agar kode mapel baru langsung tersimpan.',
        ],
      },
    ],
    importantRules: [
      'Tahun Ajaran aktif wajib sudah memiliki Pola Jam Pelajaran di Pengaturan Aplikasi sebelum jadwal dapat disusun atau diimpor.',
      'PERHATIAN: Impor XML aSc Timetables menghapus dan mengganti seluruh penugasan serta jadwal pada semester aktif.',
      'Reset Semester pada Beban Mengajar mewajibkan pengetikan kata RESET secara persis sebagai pengaman.',
    ],
    troubleshooting: [
      {
        id: 'jadwal-guru-kosong-di-agenda',
        problem: 'Guru sudah punya jadwal tetapi tidak muncul di halaman Agenda Guru atau Absensi Siswa.',
        cause: 'Jadwal atau penugasan dimasukkan pada semester/tahun ajaran yang berbeda, atau pola jam pelajaran hari tersebut belum terpasang.',
        solution: [
          'Cek Tahun Ajaran dan semester aktif di beranda atau Pengaturan Aplikasi.',
          'Pastikan guru dan kelas tersebut tercantum di tab Beban Mengajar dan memiliki slot jam di tab Jadwal Mengajar.',
        ],
        actionLink: { label: 'Cek Pengaturan Tahun Ajaran', href: '/dashboard/settings' },
      },
      {
        id: 'takut-impor-menimpa-jadwal',
        problem: 'Ingin menguji impor Excel mapel/penugasan/jadwal tanpa langsung merusak jadwal yang sedang berjalan.',
        cause: 'Impor XML langsung memperbarui jadwal aktif.',
        solution: [
          'Minta Super Admin menggunakan fitur Input Bertahap untuk memeriksa validasi data di draft terlebih dahulu sebelum diterapkan.',
        ],
        actionLink: { label: 'Buka Input Bertahap', href: '/dashboard/akademik/input-bertahap' },
      },
    ],
    relatedLinks: [
      { title: 'Input Bertahap Akademik', href: '/dashboard/akademik/input-bertahap', reason: 'Menyusun mapel, beban ajar, dan jadwal via draft bertahap dengan pemeriksaan error.' },
      { title: 'Kalender Pendidikan', href: '/dashboard/kalender-pendidikan', reason: 'Mengatur hari libur dan pengecualian jam pelajaran di atas jadwal rutin.' },
    ],
  },
  {
    id: 'akademik-nilai',
    domain: 'kbm',
    featureId: 'akademik-nilai',
    title: 'Rekap Nilai Akademik',
    route: '/dashboard/akademik/nilai',
    keywords: ['nilai rapor', 'rdm', 'kkm', 'ipat', 'ipst', 'tingkat lanjut', 'import nilai', 'export excel', 'nisn'],
    summary: 'Rekapitulasi nilai rapor semester 1 hingga 6 per kelas beserta impor massal nilai RDM dari Excel dan ekspor laporan sesuai kewenangan.',
    purpose: 'Menampilkan hasil nilai rapor siswa lintas semester dengan penanda di bawah KKM, sekaligus menjadi tempat pengelola mengimpor file nilai RDM madrasah.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Melihat seluruh kelas dan mata pelajaran, mengekspor nilai ke Excel, serta mengakses tab Import & Kelola untuk mengunggah nilai RDM atau mereset nilai semester.',
      },
      {
        roles: ['guru'],
        summary: 'Hanya melihat tab Lihat Rekap dan mengekspor nilai terbatas untuk kelas serta mata pelajaran yang diampu pada tahun ajaran aktif.',
      },
    ],
    tabs: [
      { label: 'Lihat Rekap', description: 'Menampilkan tabel nilai rapor per Kelas dan Semester dengan penanda nilai di bawah KKM (bawaan 77) serta tombol Export Excel.' },
      { label: 'Import & Kelola', description: 'Khusus pengelola: mengunggah banyak file Excel/RDM sekaligus, memverifikasi kecocokan nama siswa tanpa NISN, atau mereset nilai per kolom semester.' },
    ],
    workflows: [
      {
        id: 'lihat-export-nilai',
        title: 'Melihat & Mengekspor Rekap Nilai Rapor',
        steps: [
          'Pada tab Lihat Rekap, pilih Kelas, Semester (Smt 1–6 atau UM), dan sesuaikan angka batas KKM bila perlu.',
          'Di layar ponsel, geser tabel ke kanan/kiri sementara kolom nama siswa tetap menempel di kiri.',
          'Klik Export Excel, lalu pilih cakupan semester, kelas/siswa, mapel, dan urutan nama/nilai untuk mengunduh file Excel.',
        ],
      },
      {
        id: 'import-nilai-rdm',
        title: 'Mengimpor Nilai RDM dari File Excel',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        steps: [
          'Buka tab Import & Kelola lalu pilih Semester tujuan (misalnya Semester 1).',
          'Unggah satu atau beberapa file Excel RDM; pastikan file memiliki kolom bernama persis NISN dan judul kolom mapel sesuai Master Mapel.',
          'Jika ada siswa yang NISN-nya tidak cocok, periksa jendela verifikasi kecocokan nama (Anda bisa mencentang pembaruan NISN) sebelum menyimpan.',
        ],
      },
    ],
    importantRules: [
      'Khusus Kelas 10 (Semester 1–2), guru peminatan IPA/IPS otomatis dapat melihat nilai IPA/IPS Terpadu, dan guru mapel Tingkat Lanjut (TL) dapat melihat nilai mapel induknya.',
      'Impor Excel hanya mencocokkan siswa berstatus Aktif dan mengabaikan kolom mata pelajaran yang namanya atau kodenya tidak terdaftar di Master Mapel.',
      'Export Excel untuk guru otomatis membatasi kelas dan mata pelajaran sesuai hak ajarnya.',
    ],
    troubleshooting: [
      {
        id: 'kolom-mapel-hilang-saat-import',
        problem: 'Sebagian nilai mata pelajaran tidak masuk setelah impor Excel.',
        cause: 'Judul kolom mata pelajaran di file Excel tidak sama dengan nama mapel maupun kode mapel di Master Mapel, atau baris header NISN tidak ditemukan.',
        solution: [
          'Periksa nama dan kode mapel pada tab Master Mapel di Pusat Akademik.',
          'Samakan judul kolom di Excel dengan nama atau kode resmi di Master Mapel, lalu impor ulang file tersebut.',
        ],
        actionLink: { label: 'Cek Master Mapel', href: '/dashboard/akademik' },
      },
      {
        id: 'guru-tl-lihat-nilai',
        problem: 'Guru mapel Kelas 10 atau Tingkat Lanjut mengira nilai di kelasnya tidak sesuai mapel yang diampu.',
        cause: 'Pada Kelas 10 Semester 1–2, struktur rapor masih menggunakan IPA/IPS Terpadu sehingga sistem memetakan otomatis ke guru pengampu peminatan/TL terkait.',
        solution: [
          'Pastikan semester yang dipilih sesuai. Nilai Kelas 10 memang dibaca dari IPA/IPS Terpadu atau mapel induk sebelum penjurusan.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Analitik Akademik', href: '/dashboard/analitik', reason: 'Mengolah nilai rapor semester 1–5 menjadi simulasi pemeringkatan SNBP & SPAN-PTKIN.' },
      { title: 'Pusat Akademik', href: '/dashboard/akademik', reason: 'Mengelola daftar Master Mapel dan kode mapel agar cocok dengan template RDM.' },
    ],
  },
  {
    id: 'akademik-input-bertahap',
    domain: 'kbm',
    featureId: 'akademik',
    title: 'Input Bertahap Akademik',
    route: '/dashboard/akademik/input-bertahap',
    keywords: ['input bertahap', 'draft jadwal', 'checkpoint', 'template excel', 'kode kelas', 'X-01'],
    summary: 'Panduan 4 langkah menyusun Master Mapel, Beban Mengajar, dan Jadwal Pelajaran melalui sesi draft aman sebelum diterapkan ke sistem utama.',
    purpose: 'Memungkinkan penyusunan atau pembaruan data akademik secara bertahap dengan pemeriksaan error per baris tanpa langsung mengganggu jadwal KBM yang sedang berjalan.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Menyusun, menyimpan checkpoint, mengedit baris per langkah, serta menerapkan hasil akhir ke jadwal aktif pada langkah Review.',
      },
    ],
    workflows: [
      {
        id: 'proses-input-bertahap',
        title: 'Menyusun Data Akademik Melalui 4 Langkah Checkpoint',
        steps: [
          'Buat atau lanjutkan sesi draft, lalu mulai dari langkah 1. Master Mapel: unduh template Excel atau edit langsung, lalu klik Simpan Checkpoint.',
          'Lanjutkan ke langkah 2. Beban Mengajar dan 3. Jadwal dengan mengunggah template atau mengedit baris hingga semua penanda error hilang.',
          'Pada langkah 4. Review, periksa ringkasan data baru dan pembaruan, lalu klik Terapkan untuk memberlakukan jadwal secara resmi.',
        ],
      },
    ],
    importantRules: [
      'Selama masih di tahap draft (langkah 1–3), perubahan sama sekali belum memengaruhi jadwal mengajar atau absensi siswa yang sedang aktif.',
      'Format penulisan kode kelas pada file Excel template mengikuti angka Romawi dan 2 digit nomor (contoh: X-01, XI-02, XII-01).',
      'Baris yang masih bertanda error harus diperbaiki terlebih dahulu sebelum tahap Review dapat diterapkan dengan bersih.',
    ],
    troubleshooting: [
      {
        id: 'kode-kelas-error-bertahap',
        problem: 'Banyak baris pada langkah Jadwal atau Beban Mengajar bertanda error saat diunggah.',
        cause: 'Penulisan nama kelas, hari (1=Senin s.d. 6=Sabtu), atau kode mapel tidak sesuai format sheet referensi template.',
        solution: [
          'Unduh ulang Template Excel langsung dari halaman langkah tersebut dan periksa sheet HARI serta daftar format kode kelas (seperti X-01).',
          'Perbaiki baris bertanda merah langsung di tabel atau unggah ulang file yang sudah disesuaikan lalu klik Simpan Checkpoint.',
        ],
      },
      {
        id: 'perubahan-belum-tampil-di-agenda',
        problem: 'Jadwal sudah diunggah di Input Bertahap tetapi belum muncul di halaman Agenda Guru.',
        cause: 'Sesi masih berstatus draft dan tombol Terapkan di langkah 4. Review belum dijalankan.',
        solution: [
          'Buka kembali sesi draft tersebut, maju ke langkah 4. Review, pastikan nol error, lalu klik Terapkan.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Pusat Akademik', href: '/dashboard/akademik', reason: 'Melihat jadwal aktif yang sudah diterapkan ke sistem.' },
    ],
  },
  {
    id: 'kalender-pendidikan',
    domain: 'kbm',
    featureId: 'kalender-pendidikan',
    title: 'Kalender Pendidikan',
    route: '/dashboard/kalender-pendidikan',
    keywords: ['hari efektif', 'libur', 'tanggal merah', 'pengecualian kbm', 'skb 3 menteri', 'libur kelas 12', 'jam kbm'],
    summary: 'Pengaturan hari efektif belajar, libur nasional/madrasah, libur khusus tingkat atau kelas, dan pengecualian jam KBM parsial.',
    purpose: 'Menjadi acuan tunggal seluruh modul KBM (Agenda Guru, Absensi, Rekap, Monitoring, dan CKH) dalam menentukan kapan kelas belajar aktif, libur, atau hanya berjalan pada jam tertentu.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Mengelola event kalender, menyinkronkan tanggal merah resmi, dan mengatur pengecualian jam KBM untuk semua siswa, tingkat, atau kelas pilihan.',
      },
    ],
    workflows: [
      {
        id: 'tambah-libur-khusus-kelas',
        title: 'Menambahkan Libur untuk Tingkat atau Kelas Tertentu',
        whenToUse: 'Misalnya kelas 12 selesai ujian sementara kelas 10 dan 11 tetap masuk belajar.',
        steps: [
          'Klik tambah Event Kalender lalu pilih tanggal mulai, tanggal selesai, dan kategori (misalnya Libur Semester atau Kegiatan Madrasah).',
          'Matikan opsi Hari Efektif Belajar (Non-KBM).',
          'Pada pilihan sasaran, pilih Tingkat atau Kelas tertentu dan centang kelas yang dimaksud, lalu simpan.',
        ],
      },
      {
        id: 'tambah-pengecualian-jam',
        title: 'Mengatur Pengecualian Jam KBM Parsial',
        whenToUse: 'Misalnya jam ke-1 hingga ke-4 dipakai upacara/peringatan hari besar, lalu jam ke-5 KBM berjalan normal.',
        steps: [
          'Buka bagian Pengecualian KBM (Per Jam) dan klik tambah pengecualian.',
          'Tentukan tanggal, rentang jam pelajaran yang ditiadakan, serta sasaran (Semua, Tingkat, atau beberapa kelas melalui daftar centang).',
          'Simpan; guru hanya akan diminta mengisi agenda dan absensi pada jam pelajaran yang tersisa.',
        ],
      },
    ],
    importantRules: [
      'Event yang menargetkan Tingkat atau Kelas tertentu hanya bisa dibuat sebagai hari Non-KBM/Libur; hari efektif pengganti harus berlaku untuk Semua siswa.',
      'Kategori Rapat, Ujian, Kegiatan Madrasah, dan Lainnya (yang bertarget Semua) tetap dihitung sebagai hari kerja efektif pada CKH pegawai.',
      'Sinkronisasi Tanggal Merah mengganti entri hasil sinkronisasi otomatis pada tahun yang sama tanpa menghapus event buatan manual.',
      'Libur kerja khusus Pramubakti diatur terpisah di Pengaturan Pramubakti, tidak mengikuti Kalender Pendidikan KBM.',
    ],
    troubleshooting: [
      {
        id: 'tidak-bisa-jadikan-efektif-per-kelas',
        problem: 'Opsi Hari Efektif Belajar tidak bisa diaktifkan saat memilih sasaran satu tingkat atau beberapa kelas.',
        cause: 'Aturan sistem hanya memperbolehkan penandaan hari efektif pengganti berlaku menyeluruh untuk semua siswa.',
        solution: [
          'Jika maksudnya meliburkan sebagian kelas, pastikan opsi Hari Efektif dimatikan (Non-KBM).',
          'Jika ingin menjadikan tanggal tertentu sebagai hari masuk sekolah pengganti, ubah sasaran menjadi Semua Siswa.',
        ],
      },
      {
        id: 'libur-pramubakti-ikut-berubah',
        problem: 'Sudah menandai tanggal merah di Kalender Pendidikan tetapi jadwal Pramubakti masih muncul wajib.',
        cause: 'Kalender Pendidikan hanya mengatur KBM siswa dan guru; jadwal serta libur Pramubakti dikelola mandiri.',
        solution: [
          'Tambahkan hari libur pramubakti di halaman Pengaturan Pramubakti pada tab Libur Kerja (berlaku mulai esok hari).',
        ],
        actionLink: { label: 'Buka Pengaturan Pramubakti', href: '/dashboard/settings/pramubakti' },
      },
    ],
    relatedLinks: [
      { title: 'Agenda Guru', href: '/dashboard/agenda', reason: 'Mengikuti status hari efektif dan pengecualian jam dari kalender ini.' },
      { title: 'CKH Generator', href: '/dashboard/ckh-generator', reason: 'Menarik hari kerja efektif dan kegiatan madrasah untuk laporan bulanan pegawai.' },
    ],
  },
  {
    id: 'nilai-harian',
    domain: 'kbm',
    featureId: 'nilai-harian',
    title: 'Nilai Harian',
    route: '/dashboard/nilai-harian',
    keywords: ['nilai tugas', 'ulangan harian', 'nilai huruf', 'nilai angka', 'kkm', 'autosave', 'import excel'],
    summary: 'Pencatatan nilai tugas, ulangan harian, dan evaluasi proses mengajar per sesi lengkap dengan simpan otomatis serta analitik sebaran kelas.',
    purpose: 'Memudahkan guru merekam nilai formatif siswa secara langsung di kelas atau lewat impor Excel tanpa khawatir data hilang saat jaringan terganggu.',
    roleNotes: [
      {
        roles: ['guru', 'wali_kelas', 'guru_ppl', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Membuat sesi penilaian, menginput nilai angka atau huruf, mengimpor/ekspor Excel, dan mengatur KKM untuk kelas yang diampu.',
      },
      {
        roles: ['super_admin'],
        summary: 'Memiliki banner Act As di bagian atas untuk membantu melihat atau menginput nilai harian atas nama guru tertentu.',
      },
    ],
    tabs: [
      { label: 'Input Nilai', description: 'Membuat sesi penilaian baru (Angka 0–100 atau Huruf A–E), mengisi nilai langsung dengan simpan otomatis, serta impor Excel.' },
      { label: 'Rekap', description: 'Tabel matriks nilai seluruh sesi per kelas beserta rata-rata siswa, dilengkapi Export Excel dan Cetak PDF.' },
      { label: 'Analitik', description: 'Mengatur nilai KKM mapel, melihat sebaran nilai per sesi, serta daftar 5 nilai tertinggi dan 5 nilai terendah.' },
    ],
    workflows: [
      {
        id: 'buat-isi-nilai-harian',
        title: 'Membuat Sesi Penilaian & Mengisi Nilai',
        steps: [
          'Pilih Mata Pelajaran & Kelas di bagian atas (otomatis terpilih jika Anda hanya mengajar 1 kelas/mapel).',
          'Pada tab Input Nilai, klik buat sesi baru, pilih jenis nilai (Angka atau Huruf), tanggal, dan catatan lalu simpan.',
          'Ketik angka 0–100 (atau ketuk sel huruf untuk berganti A–E); perubahan tersimpan otomatis setelah berhenti mengetik selama 2,5 detik.',
        ],
      },
    ],
    importantRules: [
      'Jenis penilaian (Angka atau Huruf) tidak dapat diubah setelah sesi dibuat.',
      'Rata-rata kelas, tingkat ketuntasan KKM, serta peringkat 5 tertinggi dan terendah pada tab Analitik hanya menghitung sesi bertipe Angka.',
      'Jika koneksi terputus saat menginput, perubahan tetap tersimpan sementara di perangkat dan akan dikirim ulang otomatis saat online.',
    ],
    troubleshooting: [
      {
        id: 'salah-pilih-jenis-nilai',
        problem: 'Ingin mengubah sesi penilaian yang sudah terlanjur dibuat sebagai Huruf menjadi Angka.',
        cause: 'Demi konsistensi data, sistem mengunci jenis nilai setelah sesi dibuat.',
        solution: [
          'Buat sesi penilaian baru dengan jenis nilai yang benar, lalu hapus sesi yang keliru jika belum diperlukan.',
        ],
      },
      {
        id: 'rata-rata-tidak-hitung-sesi-huruf',
        problem: 'Sudah mengisi beberapa sesi penilaian tetapi tidak ikut masuk hitungan rata-rata atau peringkat Analitik.',
        cause: 'Sesi tersebut bertipe Huruf (A–E) sehingga tidak bisa dirata-ratakan secara numerik dengan sesi Angka.',
        solution: [
          'Periksa tab Analitik bagian sebaran Huruf untuk melihat rekap A–E secara terpisah, atau gunakan tipe Angka jika membutuhkan nilai rata-rata.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Rekap Nilai Akademik', href: '/dashboard/akademik/nilai', reason: 'Melihat nilai rapor resmi RDM lintas semester.' },
    ],
  },
  {
    id: 'rppm-generator',
    domain: 'kbm',
    featureId: 'rppm-generator',
    title: 'RPPM Generator',
    route: '/dashboard/rppm-generator',
    keywords: ['rppm', 'kbc', 'modul ajar', 'prompt ai', 'json', 'word', 'docx', 'lkpd', 'rubrik'],
    summary: 'Penyusun dokumen Rencana Pelaksanaan Pembelajaran Mendalam (RPPM KBC) beserta lampiran materi, LKPD, dan rubrik siap ekspor ke Word.',
    purpose: 'Membantu guru menyiapkan rancangan pembelajaran terstruktur melalui penyusunan prompt terstandar yang hasilnya diimpor kembali untuk diformat otomatis menjadi dokumen Word A4/F4.',
    roleNotes: [
      {
        roles: ['guru', 'wali_kelas', 'guru_bk', 'guru_tahfidz'],
        summary: 'Memilih mata pelajaran dari daftar kelas yang Anda ajar pada tahun ajaran aktif, menyusun draft, dan mengunduh dokumen Word.',
      },
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'guru_ppl'],
        summary: 'Dapat memilih seluruh mata pelajaran yang terdaftar di Master Mapel saat menyusun RPPM.',
      },
    ],
    workflows: [
      {
        id: 'susun-rppm-word',
        title: 'Menyusun RPPM & Mengunduh Dokumen Word (.docx)',
        steps: [
          'Klik Draft Baru lalu pilih salah satu dari 5 model pembelajaran pada langkah 1. Template.',
          'Lengkapi langkah 2. Spesifikasi (mata pelajaran, kelas/semester, topik, alokasi waktu, konteks, dan tanggal pengesahan).',
          'Pada langkah 3. Prompt, klik Copy Prompt dan jalankan di asisten AI pilihan Anda untuk mendapatkan kode JSON terstruktur.',
          'Tempel hasil JSON di langkah 4. Import (dan jika perlu jalankan Prompt Lampiran terpisah untuk Ringkasan Materi, LKPD, dan Rubrik).',
          'Periksa pratinjau pada langkah 5. Output, klik Simpan Final, lalu klik Download Word (.docx).',
        ],
      },
    ],
    importantRules: [
      'Halaman ini tidak memanggil AI secara otomatis di latar belakang; Anda menyalin prompt yang sudah dirangkai lalu menempelkan hasil JSON-nya.',
      'Simpan Draft dapat dilakukan kapan saja meskipun isian belum lengkap, sedangkan Simpan Final dan Download Word hanya aktif jika seluruh bagian wajib sudah terisi valid.',
    ],
    troubleshooting: [
      {
        id: 'json-gagal-diimpor',
        problem: 'Muncul pesan error saat menempel hasil di langkah 4. Import.',
        cause: 'Hasil salinan dari AI terpotong di tengah jalan atau format JSON tidak lengkap.',
        solution: [
          'Pastikan seluruh blok kode JSON dari tanda kurung kurawal awal hingga penutup akhir tersalin utuh.',
          'Jika jawaban AI terpotong karena terlalu panjang, minta AI melengkapi bagian yang terpotong atau gunakan Prompt Lampiran secara terpisah.',
        ],
      },
      {
        id: 'tombol-download-word-terkunci',
        problem: 'Tombol Simpan Final atau Download Word belum bisa ditekan.',
        cause: 'Masih ada kolom wajib pada dokumen RPPM atau spesifikasi yang belum terisi.',
        solution: [
          'Periksa pesan peringatan pada langkah 5. Output untuk melihat kolom mana yang kosong, lengkapi atau simpan sebagai Draft sementara terlebih dahulu.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Agenda Guru', href: '/dashboard/agenda', reason: 'Mencatat pelaksanaan pembelajaran harian di kelas sesuai RPPM.' },
    ],
  },
  {
    id: 'penugasan',
    domain: 'kbm',
    featureId: 'penugasan',
    title: 'Penugasan & Delegasi Piket',
    route: '/dashboard/penugasan',
    keywords: ['titip tugas', 'delegasi guru', 'berhalangan', 'guru piket', 'tugas masuk', 'cuti', 'absen piket'],
    summary: 'Sarana bagi guru yang berhalangan hadir hari ini untuk menitipkan tugas kelas ke guru piket, serta kotak masuk tugas bagi guru piket.',
    purpose: 'Menjamin kelas tetap memiliki tugas dan absensi siswanya tetap tercatat oleh guru piket saat guru mata pelajaran sakit, izin, atau sedang cuti tanpa pengganti.',
    roleNotes: [
      {
        roles: ['guru', 'wali_kelas', 'guru_bk', 'guru_ppl', 'super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Mengirim titipan tugas untuk kelas jadwal hari ini dan membatalkan delegasi yang belum dikerjakan.',
      },
      {
        roles: ['guru_piket'],
        summary: 'Selain mengirim tugas, juga melihat tab Tugas Masuk berisi daftar kelas titipan dan kelas guru cuti tanpa pengganti untuk diisi absensinya.',
      },
    ],
    tabs: [
      { label: 'Kirim Tugas', description: 'Memilih blok kelas hari ini, mengisi instruksi tugas per kelas, memilih status Sakit/Izin + keterangan, dan mengirim ke guru piket bertugas.' },
      { label: 'Tugas Masuk', description: 'Khusus guru piket: menampilkan seluruh kelas titipan hari ini serta kelas guru cuti tanpa pengganti, dilengkapi tombol Isi Absensi.' },
    ],
    workflows: [
      {
        id: 'kirim-delegasi-piket',
        title: 'Menitipkan Tugas Kelas Saat Berhalangan Hadir',
        steps: [
          'Buka tab Kirim Tugas, centang kelas hari ini yang akan ditinggalkan lalu tuliskan tugas siswa pada masing-masing kelas.',
          'Pilih keterangan Sakit atau Izin beserta deskripsi singkat alasannya.',
          'Periksa daftar guru piket yang bertugas hari ini pada tahap ke-3, lalu klik Kirim.',
          'Disarankan menghubungi guru piket melalui WhatsApp setelah mengirim agar tugas segera dicek.',
        ],
      },
      {
        id: 'piket-kerjakan-absen',
        title: 'Mengisi Absensi Kelas Titipan oleh Guru Piket',
        roles: ['guru_piket'],
        steps: [
          'Buka tab Tugas Masuk dan baca instruksi tugas dari guru bersangkutan (atau tanda Cuti).',
          'Klik tombol Isi Absensi pada kelas yang ditangani dan tandai siswa yang tidak hadir.',
          'Setelah disimpan, status kelas otomatis tercatat selesai atas nama Anda sebagai pelaksana piket.',
        ],
      },
    ],
    importantRules: [
      'Penitipan tugas hanya bisa dibuat untuk jadwal hari ini, bukan hari kemarin atau besok, dan hanya pada blok yang belum diisi agendanya.',
      'Pengiriman akan gagal jika belum ada guru yang terjadwal di Jadwal Guru Piket untuk hari tersebut.',
      'Guru yang menitipkan tugas tidak memilih kategori Izin Sekolah di sini; pemetaan alasan izin dinas dilakukan oleh Super Admin melalui Monitoring Penugasan atau Monitoring Agenda.',
      'Delegasi yang sudah dikerjakan selesai oleh guru piket tidak dapat dibatalkan lagi.',
    ],
    troubleshooting: [
      {
        id: 'gagal-kirim-piket-kosong',
        problem: 'Muncul pesan gagal kirim karena tidak ada penerima guru piket.',
        cause: 'Belum ada guru yang dimasukkan ke Jadwal Guru Piket untuk hari ini.',
        solution: [
          'Hubungi Wakamad atau Admin TU untuk memeriksa dan mengisi jadwal hari ini di menu Jadwal Guru Piket.',
        ],
        actionLink: { label: 'Cek Jadwal Guru Piket', href: '/dashboard/jadwal-piket' },
      },
      {
        id: 'tidak-bisa-batalkan-delegasi',
        problem: 'Tombol Batalkan Delegasi tidak bisa diklik.',
        cause: 'Guru piket sudah menyelesaikan pengisian absensi pada delegasi tersebut.',
        solution: [
          'Jika terjadi kekeliruan status atau tanggal, hubungi Admin TU atau Super Admin untuk memperbaikinya di Monitoring Agenda.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Monitoring Penugasan', href: '/dashboard/monitoring-penugasan', reason: 'Memantau keterlaksanaan semua titipan tugas hari ini dan memetakan Izin Sekolah.' },
      { title: 'Jadwal Guru Piket', href: '/dashboard/jadwal-piket', reason: 'Menentukan siapa guru piket penerima tugas setiap harinya.' },
    ],
  },
  {
    id: 'monitoring-penugasan',
    domain: 'kbm',
    featureId: 'monitoring-penugasan',
    title: 'Monitoring Penugasan',
    route: '/dashboard/monitoring-penugasan',
    keywords: ['pantau delegasi', 'guru izin', 'guru sakit', 'piket hari ini', 'alasan izin sekolah'],
    summary: 'Pemantauan status delegasi tugas mengajar guru yang berhalangan, guru cuti, petugas piket harian, serta pemetaan alasan Izin Sekolah.',
    purpose: 'Memberi gambaran utuh kepada pimpinan dan TU kelas mana saja yang guru utamanya berhalangan pada tanggal tertentu dan apakah guru piket sudah menangani absensinya.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Memantau seluruh delegasi dan guru cuti, serta memiliki akses khusus untuk mengelola dan memetakan alasan Izin Sekolah secara massal per delegasi.',
      },
      {
        roles: ['admin_tu', 'kepsek', 'wakamad'],
        summary: 'Memantau ringkasan jumlah guru izin/sakit/cuti, status penyelesaian kelas oleh guru piket, dan rincian tugas per tanggal.',
      },
    ],
    workflows: [
      {
        id: 'pantau-delegasi-harian',
        title: 'Memantau Status Penyelesaian Tugas Piket',
        steps: [
          'Pilih tanggal yang ingin diperiksa menggunakan pemilih tanggal atau panah kiri/kanan di bagian atas.',
          'Lihat 5 kartu ringkasan (jumlah guru izin/sakit, total kelas, progres selesai, status delegasi, dan daftar petugas piket hari itu).',
          'Klik kartu nama guru untuk melihat rincian tugas per kelas beserta status pengisian absensinya.',
        ],
      },
      {
        id: 'map-alasan-izin-delegasi',
        title: 'Memetakan Alasan Izin Sekolah untuk Satu Delegasi',
        roles: ['super_admin'],
        steps: [
          'Pastikan daftar alasan sudah diatur lewat tombol Kelola Alasan Izin Guru.',
          'Centang satu atau beberapa delegasi berstatus Izin (maksimal 100 sekaligus), lalu klik Atur Alasan Izin.',
          'Pilih alasan berkategori Kepentingan Sekolah; seluruh kelas di dalam delegasi tersebut otomatis diperbarui.',
        ],
      },
    ],
    importantRules: [
      'Menampilkan sekaligus guru yang mengirim delegasi Sakit/Izin maupun guru yang sedang dalam masa Cuti aktif pada tanggal terpilih.',
      'Pemetaan alasan izin di halaman ini berlaku untuk semua kelas sekaligus di dalam satu delegasi (sedangkan di Monitoring Agenda dapat diatur per jam sesi).',
    ],
    troubleshooting: [
      {
        id: 'alasan-izin-hanya-satu-kelas',
        problem: 'Ingin memberi alasan Izin Sekolah hanya pada sebagian jam mengajar, bukan seluruh hari delegasi.',
        cause: 'Pemetaan di Monitoring Penugasan menerapkan satu alasan untuk seluruh kelas dalam delegasi yang sama.',
        solution: [
          'Gunakan menu Monitoring Agenda pada tab Harian untuk memilih dan mengatur alasan izin per sesi jam pelajaran tertentu.',
        ],
        actionLink: { label: 'Buka Monitoring Agenda', href: '/dashboard/monitoring-agenda' },
      },
      {
        id: 'daftar-piket-kosong-monitoring',
        problem: 'Kartu Petugas Piket tampil kosong pada tanggal tertentu.',
        cause: 'Belum ada guru yang diplot di Jadwal Guru Piket untuk hari tersebut, atau tanggal tersebut hari Minggu.',
        solution: [
          'Periksa dan tambahkan petugas piket pada hari tersebut melalui menu Jadwal Guru Piket.',
        ],
        actionLink: { label: 'Buka Jadwal Guru Piket', href: '/dashboard/jadwal-piket' },
      },
    ],
    relatedLinks: [
      { title: 'Cuti Guru', href: '/dashboard/cuti-guru', reason: 'Mengelola periode cuti guru dan penunjukan pengganti sementara.' },
      { title: 'Penugasan & Delegasi', href: '/dashboard/penugasan', reason: 'Halaman pengiriman dan pengerjaan tugas bagi guru dan piket.' },
    ],
  },
  {
    id: 'analitik',
    domain: 'kbm',
    featureId: 'analitik',
    title: 'Analitik Kelulusan & SNBP',
    route: '/dashboard/analitik',
    keywords: ['snbp', 'pdss', 'span-ptkin', 'kuota 30%', 'kuota 40%', 'ijazah', 'bobot rapor', 'ranking', 'kelas 12', 'persetujuan ortu', 'pengganti', 'surat pernyataan'],
    summary: 'Analisis nilai rapor kelas 12, publikasi kuota SNBP bertahap (30%→40%), cetak pengumuman & surat pernyataan, serta pantauan persetujuan orang tua dan pengganti.',
    purpose: 'Membantu pimpinan, tim kurikulum, guru BK, dan wali kelas menyusun daftar siswa eligible SNBP/SPAN-PTKIN, memublikasikan pengumuman bertahap, memantau kesanggupan orang tua, serta menunjuk pengganti bagi siswa yang mengundurkan diri.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Mengelola mapel SNBP/SPAN dan bobot ijazah, mengimpor nilai RDM/UM, memublikasikan kuota 30% hingga 40%, mencetak PDF/Excel pengumuman, membuka ulang konfirmasi, serta menunjuk pengganti lintas semua kelas.',
      },
      {
        roles: ['guru_bk'],
        summary: 'Memantau persetujuan orang tua di kelas binaan BK, mengunduh Surat Pernyataan PDF, mengirim pengingat WhatsApp, serta menunjuk siswa pengganti bagi siswa binaan yang memilih Tidak Mengikuti SNBP.',
      },
      {
        roles: ['wali_kelas'],
        summary: 'Memantau status konfirmasi orang tua di kelas binaannya, mencetak pengumuman kelas binaan, mengunduh Surat Pernyataan PDF, dan mengirim pengingat WhatsApp ke orang tua yang belum konfirmasi.',
      },
    ],
    tabs: [
      { label: 'SNBP (30% / 40%)', description: 'Pemeringkatan menyeluruh siswa kelas 12 sesuai kuota tahap pengumuman aktif (mis. 30% sebelum TKA atau 40% penuh) dalam mode Ranking dan Rincian Mapel (PDSS).' },
      { label: 'SPAN-PTKIN', description: 'Pemeringkatan nilai siswa berdasarkan mata pelajaran acuan jalur SPAN-PTKIN dalam mode Ranking maupun Rincian Mapel.' },
      { label: 'Simulasi Ijazah', description: 'Perhitungan simulasi nilai akhir menggunakan kombinasi Bobot Rapor (bawaan 60%) dan Bobot Ujian Madrasah (40%).' },
      { label: 'Persetujuan Ortu', description: 'Pantauan status konfirmasi orang tua (Mengikuti, Tidak Mengikuti, Belum Konfirmasi), pengingat WA, unduh Surat Pernyataan PDF, dan penunjukan pengganti.' },
    ],
    workflows: [
      {
        id: 'publikasi-dan-cetak-snbp',
        title: 'Memublikasikan Pengumuman Eligible SNBP 30% & Mencetak Dokumen',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        steps: [
          'Klik tombol Publikasi SNBP di kanan atas, pilih preset 30% (Tahap 1 sebelum TKA) atau 40% (Penuh), sesuaikan catatan serta batas tanggal konfirmasi, lalu klik Publikasikan ke Portal.',
          'Gunakan tombol Cetak Pengumuman untuk mengunduh PDF berkop surat atau Excel terformat 2 sheet (dapat memilih Peserta Aktif atau Semua Riwayat, serta menyertakan atau menyembunyikan nilai/status).',
        ],
      },
      {
        id: 'tunjuk-pengganti-snbp',
        title: 'Menunjuk Siswa Pengganti bagi Siswa yang Mengundurkan Diri',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'guru_bk'],
        steps: [
          'Buka tab Persetujuan Ortu dan saring status Perlu Pengganti untuk melihat siswa yang orang tuanya memilih Tidak Mengikuti.',
          'Klik Pilih Pengganti pada baris siswa tersebut, tinjau rekomendasi peringkat SNBP tertinggi berikutnya (atau cari siswa lain), isi catatan bila perlu, lalu klik Tetapkan sebagai Pengganti.',
        ],
      },
      {
        id: 'atur-mapel-pdss',
        title: 'Mengatur Mata Pelajaran PDSS & Bobot Simulasi',
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        steps: [
          'Klik tombol Pengaturan di pojok kanan atas untuk membuka laci pengaturan samping.',
          'Pilih dan urutkan mata pelajaran pada sub-tab Mapel SNBP dan Mapel SPAN, lalu atur persentase Bobot Rapor vs Ujian Madrasah pada sub-tab Bobot Ijazah.',
          'Klik Simpan Pengaturan agar ringkasan KPI, peringkat, dan format ekspor langsung menyesuaikan.',
        ],
      },
    ],
    importantRules: [
      'Saat kuota pengumuman dinaikkan dari 30% ke 40% setelah nilai TKA terbit, persetujuan orang tua yang sudah masuk dan peserta pengganti tetap dipertahankan.',
      'Setelah orang tua menyelesaikan konfirmasi berlapis di Portal Orang Tua, status terkunci otomatis dan hanya Admin yang dapat membukanya ulang lewat tombol Buka Ulang.',
      'Akses Guru BK dan Wali Kelas otomatis dibatasi hanya pada siswa di kelas binaannya dengan peringkat global tetap dihitung lintas seluruh siswa kelas 12 aktif.',
      'Kuota SNBP tidak menetapkan siswa yang belum memiliki nilai rapor (rata-rata 0) sebagai Eligible, dan ekspor rincian PDSS/SPAN membiarkan sel kosong tanpa angka 0.',
    ],
    troubleshooting: [
      {
        id: 'tidak-bisa-reset-sudah-diganti',
        problem: 'Tombol Buka Ulang tidak muncul pada siswa yang memilih Tidak Mengikuti.',
        cause: 'Siswa tersebut sudah memiliki peserta pengganti aktif sehingga konfirmasinya tidak dapat dibuka ulang langsung.',
        solution: [
          'Bila pengganti belum konfirmasi dan perlu dibatalkan, klik Batal Pengganti pada baris siswa pengganti terlebih dahulu sebelum membuka ulang konfirmasi siswa awal.',
        ],
      },
      {
        id: 'nilai-um-belum-ada',
        problem: 'Simulasi Ijazah hanya menampilkan nilai rapor tanpa komponen Ujian Madrasah.',
        cause: 'Nilai Ujian Madrasah (UM) belum diimpor ke kolom nilai_um.',
        solution: [
          'Klik tombol Import Nilai di kanan atas halaman Analitik Kelulusan, pilih target Ujian Madrasah (UM), lalu unggah file Excel nilainya.',
        ],
        actionLink: { label: 'Buka Rekap Nilai', href: '/dashboard/akademik/nilai' },
      },
    ],
    relatedLinks: [
      { title: 'Rekap Nilai Akademik', href: '/dashboard/akademik/nilai', reason: 'Sumber utama pengisian nilai rapor semester 1–6 dan UM.' },
      { title: 'Penerimaan PT', href: '/dashboard/penerimaan-pt', reason: 'Mencatat hasil kelulusan nyata siswa di SNBP, SNBT, dan jalur masuk perguruan tinggi.' },
    ],
  },
  {
    id: 'tahfidz',
    domain: 'kbm',
    featureId: 'tahfidz',
    title: 'Tahfidz Al-Qur\'an',
    route: '/dashboard/tahfidz',
    keywords: ['setoran hafalan', 'ayat', 'juz', 'surat', 'nilai juz', 'riwayat setoran', 'cetak laporan tahfidz'],
    summary: 'Pencatatan setoran hafalan Al-Qur\'an per ayat dan surat, penilaian per juz, riwayat setoran, serta pencetakan laporan resmi A4.',
    purpose: 'Memudahkan guru tahfidz mencatat progres hafalan siswa ayat demi ayat secara akurat dan mencetak mutabaah atau sertifikat capaian per siswa maupun per kelas.',
    roleNotes: [
      {
        roles: ['guru_tahfidz', 'super_admin', 'kepsek', 'wakamad'],
        summary: 'Mencari siswa, menandai ayat hafalan, menyimpan nilai per juz, melihat riwayat setoran, dan mencetak laporan.',
      },
    ],
    tabs: [
      { label: 'Kelola Hafalan', description: 'Menu utama untuk memilih siswa, membuka 30 kartu Juz, menandai ayat yang disetorkan, memberi nilai juz, dan mencetak laporan.' },
      { label: 'Analitik', description: 'Tautan ke halaman statistik rata-rata hafalan per kelas, simulasi target minimal ayat, dan 10 santri hafalan terbanyak.' },
    ],
    workflows: [
      {
        id: 'catat-setoran-ayat',
        title: 'Mencatat Setoran Hafalan Baru',
        steps: [
          'Pilih Kelas atau ketik Nama/NISN siswa pada kotak pencarian, lalu klik nama siswa.',
          'Pilih Juz yang disetorkan, lalu buka surat terkait.',
          'Ketuk ayat-ayat yang baru dihafal (atau gunakan tombol Hafal Semua 1 Juz bila tuntas satu juz penuh) lalu klik Simpan Setoran.',
          'Isi Nilai Juz jika siswa sudah menyelesaikan evaluasi juz tersebut.',
        ],
      },
      {
        id: 'cetak-laporan-tahfidz',
        title: 'Mencetak Laporan Capaian Hafalan',
        steps: [
          'Klik tombol Cetak Laporan di bagian atas halaman.',
          'Pilih cakupan cetak (Per Siswa, Per Kelas, atau Semua Kelas) yang menampilkan daftar surat dan rentang ayat.',
          'Pastikan pop-up cetak di browser tidak diblokir untuk melanjutkan simpan PDF/cetak A4.',
        ],
      },
    ],
    importantRules: [
      'Daftar siswa dibatasi maksimal 50 nama per pencarian agar halaman tetap ringan.',
      'Riwayat Setoran hanya mencatat penambahan ayat baru; melepas centang atau menyimpan ulang ayat yang sudah tercatat sebelumnya tidak membuat baris riwayat baru.',
    ],
    troubleshooting: [
      {
        id: 'siswa-tidak-muncul-tahfidz',
        problem: 'Nama siswa yang dicari tidak tampak pada daftar awal ketika memilih Semua Kelas.',
        cause: 'Sistem hanya menampilkan 50 siswa pertama bila daftar terlalu banyak.',
        solution: [
          'Pilih kelas spesifik siswa tersebut di filter Kelas atau ketik langsung nama/NISN siswa di kotak pencarian.',
        ],
      },
      {
        id: 'setoran-ulang-tidak-masuk-riwayat',
        problem: 'Menyimpan ulang hafalan lama tetapi tidak muncul tanggal baru di Riwayat Setoran.',
        cause: 'Riwayat Setoran hanya merekam ayat yang benar-benar baru ditambahkan pada saat simpan.',
        solution: [
          'Pastikan minimal ada satu ayat baru yang dicentang sebelum klik Simpan Setoran jika ingin tercatat sebagai setoran baru.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Tahfidz — Analitik', href: '/dashboard/tahfidz/analitik', reason: 'Melihat grafik rata-rata hafalan per kelas dan ketuntasan target minimal.' },
    ],
  },
  {
    id: 'tahfidz-analitik',
    domain: 'kbm',
    featureId: 'tahfidz',
    title: 'Analitik Tahfidz',
    route: '/dashboard/tahfidz/analitik',
    keywords: ['analitik tahfidz', 'target minimal ayat', 'muat data', 'top 10 santri', 'rata-rata hafalan'],
    summary: 'Halaman statistik capaian hafalan per kelas, simulasi target minimal ayat, dan daftar 10 santri dengan hafalan terbanyak.',
    purpose: 'Memberikan evaluasi menyeluruh kepada koordinator tahfidz dan pimpinan mengenai ketercapaian target hafalan madrasah secara cepat.',
    roleNotes: [
      {
        roles: ['guru_tahfidz', 'super_admin', 'kepsek', 'wakamad'],
        summary: 'Memilih cakupan kelas, memuat statistik, serta menguji simulasi perubahan target minimal ayat.',
      },
    ],
    tabs: [
      { label: 'Kelola Hafalan', description: 'Kembali ke halaman input setoran hafalan dan cetak laporan per siswa/kelas.' },
      { label: 'Analitik', description: 'Halaman aktif saat ini untuk melihat grafik rata-rata ayat per kelas, persentase tuntas target, dan Top 10 Santri.' },
    ],
    workflows: [
      {
        id: 'muat-analitik-tahfidz',
        title: 'Memuat Statistik & Menguji Target Minimal Ayat',
        steps: [
          'Pilih target kelas pada dropdown (Semua Kelas atau kelas tertentu), lalu klik tombol Muat Data.',
          'Perhatikan kartu jumlah santri yang memenuhi target, persentase ketuntasan, grafik per kelas, dan Top 10 Santri.',
          'Ubah angka pada kolom Standar Kelulusan / Target Minimal (bawaan 250 ayat) untuk langsung melihat simulasi persentase ketuntasan.',
        ],
      },
    ],
    importantRules: [
      'Data statistik tidak dimuat otomatis saat membuka halaman maupun saat mengganti pilihan kelas; Anda wajib mengklik Muat Data.',
      'Mengubah angka Target Minimal hanya menyimulasikan perhitungan di layar saat itu dan akan kembali ke bawaan 250 ayat ketika halaman dimuat ulang.',
    ],
    troubleshooting: [
      {
        id: 'analitik-menunggu-instruksi',
        problem: 'Layar menampilkan tulisan menunggu instruksi dan belum ada grafik saat mengganti kelas.',
        cause: 'Sistem menunda pengambilan data berat hingga tombol Muat Data ditekan.',
        solution: [
          'Klik tombol Muat Data di sebelah pilihan kelas setiap kali selesai memilih kelas yang ingin dianalisis.',
        ],
      },
      {
        id: 'target-minimal-kembali-250',
        problem: 'Angka Target Minimal yang sudah diubah kembali lagi ke 250 setelah halaman dibuka ulang.',
        cause: 'Kolom Target Minimal memang dirancang sebagai alat simulasi sementara di layar, bukan pengaturan permanen.',
        solution: [
          'Ketik kembali angka target yang diinginkan setelah data dimuat saat sedang meninjau atau mempresentasikan capaian.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Kelola Hafalan Tahfidz', href: '/dashboard/tahfidz', reason: 'Menginput setoran ayat baru siswa atau mencetak mutabaah.' },
    ],
  },
]
