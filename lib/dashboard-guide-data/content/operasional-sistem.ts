import type { DashboardGuideEntry } from '../types'

export const OPERASIONAL_SISTEM_GUIDES: DashboardGuideEntry[] = [
  {
    id: 'guru',
    domain: 'operasional-sistem',
    featureId: 'guru',
    title: 'Guru & Pegawai',
    route: '/dashboard/guru',
    keywords: ['akun pegawai', 'multi role', 'reset password', 'mansatas2026', 'tanda tangan ckh', 'override fitur', 'akun pengganti cuti'],
    summary: 'Pengelolaan data kepegawaian, pembuatan akun guru & staf, pengaturan peran ganda (multi-role), reset kata sandi, foto, serta tanda tangan digital pegawai.',
    purpose: 'Menjadi pusat administrasi akun seluruh GTK madrasah agar setiap pegawai mendapatkan peran, jabatan cetak CKH/surat, dan tanda tangan yang tepat.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Akses penuh: menambah/mengimpor pegawai, mengatur Multi-Role & Role Utama, Reset Password, mengunggah foto/TTD, serta memberikan Override Fitur per akun.',
      },
      {
        roles: ['admin_tu'],
        summary: 'Menambah, mengedit biodata/NIP/jabatan cetak, mengimpor Excel, mengatur Multi-Role, mengunggah foto & TTD, mereset password, serta menghapus akun non-PPL.',
      },
      {
        roles: ['kepsek'],
        summary: 'Melihat direktori dan mengekspor daftar GTK ke Excel maupun PDF.',
      },
    ],
    workflows: [
      {
        id: 'tambah-atau-import-pegawai',
        title: 'Menambah Pegawai Baru & Mengatur Peran Ganda',
        roles: ['super_admin', 'admin_tu'],
        steps: [
          'Klik Tambah untuk input manual (atau Import untuk unggah template Excel 2 sheet Data_Pegawai dan Daftar_Role).',
          'Arahkan kursor pada baris pegawai lalu klik Atur Role untuk mencentang satu atau beberapa peran dan menandai satu peran Utama (★ Utama).',
          'Gunakan Edit jika ingin melengkapi NIP, Nomor WA, Jabatan Struktural, Jabatan Cetak CKH/Surat, serta mengunggah gambar Tanda Tangan pegawai.',
        ],
      },
    ],
    importantRules: [
      'Kata sandi bawaan untuk akun baru, impor massal, maupun hasil Reset Password adalah mansatas2026 — KECUALI akun khusus pengganti cuti yang otomatis mendapat kata sandi acak (ditampilkan di layar saat selesai dibuat).',
      'Akun Guru PPL tidak dapat dihapus permanen di sini (demi menjaga riwayat) dan akun PPL yang sudah dinonaktifkan otomatis disembunyikan; penonaktifan dilakukan di Kelola PPL.',
      'Akun khusus pengganti cuti hak aksesnya mengikuti periode penugasan cuti dan tidak bisa diubah perannya secara manual dari menu Atur Role.',
      'Saat halaman dibuka, sistem otomatis menyinkronkan peran Pembina Ekskul, Wali Kelas, dan Guru Piket sesuai plotting terbaru.',
    ],
    troubleshooting: [
      {
        id: 'tidak-bisa-hapus-guru-ppl',
        problem: 'Tombol Hapus tidak muncul atau ditolak pada akun Guru PPL.',
        cause: 'Akun Guru PPL dilarang dihapus permanen agar histori absensi, nilai, dan tugas tetap memiliki jejak penginput.',
        solution: [
          'Buka menu Kelola PPL tab Penugasan PPL lalu nonaktifkan akun PPL tersebut setelah masa tugasnya selesai.',
        ],
        actionLink: { label: 'Buka Kelola PPL', href: '/dashboard/kelola-ppl' },
      },
      {
        id: 'password-akun-pengganti-cuti',
        problem: 'Sudah membuat akun khusus pengganti cuti, tetapi login gagal saat mencoba kata sandi standar mansatas2026.',
        cause: 'Akun khusus pengganti cuti selalu dibuatkan kata sandi acak demi keamanan penugasan sementara.',
        solution: [
          'Gunakan tombol Reset Password bila kata sandi acak tadi lupa dicatat, atau catat langsung dari pemberitahuan saat pembuatan.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Kelola PPL', href: '/dashboard/kelola-ppl', reason: 'Mengatur kampus, penugasan, dan menonaktifkan Guru PPL setelah masa PPL berakhir.' },
      { title: 'Cuti Guru', href: '/dashboard/cuti-guru', reason: 'Menetapkan cuti guru dan menunjuk akun pengganti cuti.' },
    ],
  },
  {
    id: 'cuti-guru',
    domain: 'operasional-sistem',
    featureId: 'cuti-guru',
    title: 'Cuti Guru',
    route: '/dashboard/cuti-guru',
    keywords: ['cuti guru', 'pengganti cuti', 'bentrok jadwal', 'periksa penugasan', 'batalkan cuti', 'tanggal lampau'],
    summary: 'Pencatatan periode cuti guru dan penunjukan guru pengganti sementara untuk tugas mengajar maupun wali kelas dengan pemeriksaan bentrok otomatis.',
    purpose: 'Memastikan guru yang sedang cuti tidak dihitung alfa pada agenda mengajar serta kelas yang ditinggalkan tetap dapat ditangani oleh guru pengganti atau piket.',
    roleNotes: [
      {
        roles: ['super_admin', 'wakamad'],
        summary: 'Mencatat cuti berperiode (termasuk tanggal lampau), memeriksa kelas ajar/binaan dan bentrok jadwal calon pengganti, mengubah cuti, atau membatalkan cuti.',
      },
    ],
    workflows: [
      {
        id: 'catat-cuti-2-tahap',
        title: 'Mencatat Cuti Guru & Menunjuk Pengganti (Wajib 2 Tahap)',
        steps: [
          'Klik Catat cuti lalu pilih nama Guru, tanggal Mulai dan Selesai, catatan internal, serta calon Pengganti (opsional).',
          'Tahap 1: klik Periksa penugasan untuk memunculkan kelas mengajar, kelas binaan, dan deteksi bentrok jadwal calon pengganti.',
          'Tahap 2: jika terdeteksi bentrok jadwal, centang konfirmasi "Tetap tunjuk pengganti ini", barulah klik Simpan cuti.',
        ],
      },
    ],
    importantRules: [
      'Formulir cuti mewajibkan 2 langkah: klik Periksa penugasan terlebih dahulu baru Simpan cuti aktif; mengubah tanggal, guru, atau pengganti setelah memeriksa akan mereset tahap pemeriksaan.',
      'Periode cuti tanggal lampau (tanggal selesai sebelum hari ini) hanya untuk pencatatan riwayat dan tidak dapat dipasangkan dengan guru pengganti.',
      'Guru tidak dapat ditunjuk sebagai pengganti dirinya sendiri. Jika guru cuti tanpa pengganti, kelasnya otomatis masuk ke daftar Tugas Masuk milik Guru Piket.',
      'Pembatalan cuti memerlukan klik dua kali (Batalkan cuti → Konfirmasi batal) dan langsung memutus sesi akun pengganti cuti khusus yang terkait.',
    ],
    troubleshooting: [
      {
        id: 'tombol-simpan-cuti-nonaktif',
        problem: 'Tombol Simpan cuti tidak aktif meskipun seluruh kolom tanggal dan nama guru sudah diisi.',
        cause: 'Tahap 1 (tombol Periksa penugasan) belum diklik setelah pengisian/perubahan data, atau ada bentrok jadwal pengganti yang belum dicentang konfirmasinya.',
        solution: [
          'Klik tombol Periksa penugasan terlebih dahulu, lalu baca ringkasan kelas dan centang kotak konfirmasi bentrok jika muncul.',
        ],
      },
      {
        id: 'dropdown-pengganti-terkunci-cuti',
        problem: 'Kolom pilih Pengganti tidak dapat diisi saat mencatat cuti.',
        cause: 'Tanggal selesai cuti yang dipilih sudah lewat dari hari ini (periode lampau).',
        solution: [
          'Untuk pencatatan riwayat lampau, lanjutkan langsung klik Periksa penugasan dan simpan tanpa pengganti. Untuk cuti berjalan/mendatang, pastikan tanggal selesai minimal hari ini.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Monitoring Penugasan', href: '/dashboard/monitoring-penugasan', reason: 'Melihat daftar guru cuti aktif harian dan kelasnya.' },
      { title: 'Guru & Pegawai', href: '/dashboard/guru', reason: 'Membuat akun khusus pengganti cuti jika pengganti berasal dari luar.' },
    ],
  },
  {
    id: 'kelola-ppl',
    domain: 'operasional-sistem',
    featureId: 'kelola-ppl',
    title: 'Kelola Guru PPL',
    route: '/dashboard/kelola-ppl',
    keywords: ['ppl', 'kampus', 'guru utama', 'mapping mapel', 'kehadiran ppl', 'nonaktifkan ppl'],
    summary: 'Pengelolaan kampus asal mahasiswa PPL, pemetaan delegasi mapel–kelas dari Guru Utama, pemantauan & koreksi kehadiran PPL, serta penonaktifan akun pasca PPL.',
    purpose: 'Mengatur pembagian kelas mengajar mahasiswa PPL tanpa mengacaukan identitas Guru Utama pada laporan resmi sekaligus menertibkan pencabutan akses setelah masa PPL berakhir.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Mengelola kampus, mapping Guru Utama ke PPL, memantau & mengoreksi kehadiran PPL, serta satu-satunya peran yang berhak menonaktifkan akun terpilih setelah PPL selesai.',
      },
      {
        roles: ['kepsek', 'wakamad'],
        summary: 'Mengelola master kampus, memetakan penugasan kelas PPL dari Guru Utama, serta memantau dan mengoreksi kehadiran PPL.',
      },
    ],
    tabs: [
      { label: 'Penugasan PPL', description: 'Menandai asal kampus, membuka tombol Kelola untuk memasangkan Guru Utama + Mapel + Kelas tanpa bentrok jadwal, serta menonaktifkan akun PPL selesai.' },
      { label: 'Monitoring Kehadiran', description: 'Memantau status hadir/telat/sakit/izin/alfa/diambil guru (rentang maks 366 hari), mengoreksi kehadiran dengan catatan audit, dan Cetak Rekap.' },
    ],
    workflows: [
      {
        id: 'petakan-kelas-ppl',
        title: 'Menugaskan Kelas ke Mahasiswa PPL',
        steps: [
          'Pada tab Penugasan PPL, klik Kelola pada baris mahasiswa PPL terkait.',
          'Pilih nama Guru Utama (guru pamong), centang satu atau lebih pasangan Mapel–Kelas yang tidak bentrok, lalu klik Tambahkan.',
          'Semua input agenda dan absensi oleh PPL akan tetap tercatat resmi atas nama Guru Utama dengan penanda penginput PPL.',
        ],
      },
      {
        id: 'nonaktifkan-ppl-selesai',
        title: 'Menonaktifkan Akun PPL Setelah Masa Tugas Selesai',
        roles: ['super_admin'],
        steps: [
          'Centang satu atau beberapa akun PPL murni di tab Penugasan PPL.',
          'Klik Nonaktifkan akun terpilih, lalu isi Hari terakhir PPL (WIB) — tidak boleh melebihi hari ini atau lebih awal dari catatan aktivitas PPL terakhir.',
          'Konfirmasi; sesi login diputus dan penugasan diakhiri sambil tetap mempertahankan seluruh histori kehadiran serta catatan penginput.',
        ],
      },
    ],
    importantRules: [
      'Satu kombinasi mapel–kelas hanya dapat dipegang 1 PPL aktif dalam waktu bersamaan dan sistem otomatis menolak jadwal yang bentrok.',
      'Penonaktifan akun PPL hanya berlaku untuk akun yang hanya memiliki peran Guru PPL saja; jika akun terlanjur memiliki peran tambahan lain, lepaskan dulu peran tambahannya di Guru & Pegawai.',
      'Pada Monitoring Kehadiran, status "Diambil Guru" tidak mengurangi persentase kehadiran PPL, sedangkan "Telat" tetap dihitung hadir.',
    ],
    troubleshooting: [
      {
        id: 'gagal-nonaktifkan-ppl-peran-ganda',
        problem: 'Gagal menonaktifkan akun PPL atau muncul penolakan terkait peran ganda/tanggal terakhir.',
        cause: 'Akun masih memiliki peran lain selain Guru PPL, atau tanggal "Hari terakhir PPL" lebih awal daripada tanggal agenda/koreksi terakhir PPL tersebut.',
        solution: [
          'Jika memiliki peran lain, cabut dulu di menu Guru & Pegawai (sisakan Guru PPL saja).',
          'Pastikan Hari terakhir PPL diisi sama atau setelah tanggal agenda/kehadiran terakhir yang tercatat pada PPL tersebut (dan maksimal hari ini).',
        ],
      },
      {
        id: 'tidak-bisa-mapping-mapel-bentrok',
        problem: 'Penugasan Mapel–Kelas gagal ditambahkan ke seorang PPL.',
        cause: 'Jam pelajaran kelas tersebut bentrok dengan kelas lain yang sudah dipegang PPL yang sama, atau mapel–kelas tersebut sudah dipegang PPL lain.',
        solution: [
          'Periksa daftar Mapping Aktif di panel Kelola dan jadwal mengajar kedua Guru Utama sebelum memilih kelas.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Guru & Pegawai', href: '/dashboard/guru', reason: 'Membuat akun awal Guru PPL atau melepas peran ganda sebelum penonaktifan.' },
      { title: 'Monitoring Agenda', href: '/dashboard/monitoring-agenda', reason: 'Melihat laporan kelas yang diisi oleh Guru PPL beserta nama Guru Utama.' },
    ],
  },
  {
    id: 'ckh-generator',
    domain: 'operasional-sistem',
    featureId: 'ckh-generator',
    title: 'CKH Generator',
    route: '/dashboard/ckh-generator',
    keywords: ['ckh', 'catatan kinerja harian', 'kirim ke tu', 'draft', 'tuntas', 'pola harian', 'konflik ckh', 'sinkronkan', 'word docx'],
    summary: 'Penyusun laporan bulanan Capaian Kinerja Harian (CKH) yang otomatis menarik data Agenda Guru/Pramubakti, mendukung edit langsung, tanda tangan digital, hingga ekspor PDF/Word.',
    purpose: 'Mengurangi input manual pegawai setiap akhir bulan dengan menyinkronkan kinerja nyata dari sistem dan memfinalkannya agar dapat dicetak massal oleh Tata Usaha untuk TPG.',
    roleNotes: [
      {
        roles: ['guru', 'wali_kelas', 'guru_bk', 'guru_piket', 'guru_tahfidz', 'admin_tu', 'operator', 'satpam', 'kepsek', 'wakamad'],
        summary: 'Mengatur Pola Harian (template Senin–Sabtu untuk hari tanpa jadwal mengajar), menyinkronkan draft bulanan, mengedit baris, mengatur posisi tanda tangan, mengunduh PDF/Word, lalu menekan Kirim ke TU.',
      },
      {
        roles: ['pramubakti'],
        summary: 'Otomatis menarik laporan kebersihan dari Pelaporan Pramubakti tanpa tab Pola Harian.',
      },
      {
        roles: ['super_admin'],
        summary: 'Memiliki fitur Act As dan pengaturan TTD Kepala (unggah/hapus serta atur posisi tanda tangan kepala madrasah).',
      },
    ],
    tabs: [
      { label: 'Dokumen', description: 'Tabel CKH bulanan editable langsung seperti format cetak (otomatis simpan saat keluar sel), penanda konflik, serta tombol Sinkronkan, Download, dan Kirim ke TU.' },
      { label: 'Pola Harian', description: 'Khusus non-pramubakti: templat kegiatan rutin Senin–Sabtu untuk mengisi otomatis hari kerja efektif di mana Anda tidak memiliki jadwal mengajar.' },
    ],
    workflows: [
      {
        id: 'susun-dan-kirim-ckh',
        title: 'Menyinkronkan & Mengirim CKH Bulanan ke TU',
        steps: [
          'Pilih Bulan dan Tahun di kiri atas lalu klik Buka.',
          '(Non-pramubakti) Jika ada hari kerja tanpa jadwal mengajar, lengkapi dulu tab Pola Harian lalu simpan.',
          'Pada tab Dokumen, klik Sinkronkan untuk menarik Agenda Guru, Delegasi Tugas, Kegiatan Kalender Pendidikan, dan Pola Harian (atau laporan Pramubakti).',
          'Jika ada baris berwarna kuning (konflik edit manual), pilih Pakai versi baru atau selesaikan satu per satu, lalu pastikan seluruh hari kerja efektif di bulan itu terisi minimal 1 baris.',
          'Klik Tanda Tangan untuk memastikan tanda tangan aktif dan posisinya rapi, lalu WAJIB klik Kirim ke TU sampai status berubah menjadi Tuntas.',
        ],
      },
    ],
    importantRules: [
      'PERINGATAN PENTING: Setiap kali Anda mengubah, menambah, menghapus baris, atau mengubah posisi Tanda Tangan pada CKH yang sudah berstatus Tuntas, statusnya OTOMATIS turun kembali menjadi Belum dikirim (Draft)! Anda wajib menekan tombol Kirim ke TU kembali agar dokumen muncul di Cetak CKH Massal Tata Usaha.',
      'Tombol Kirim ke TU hanya berhasil jika tidak ada baris kosong, tidak ada konflik kuning yang belum diselesaikan, dan SELURUH hari kerja efektif bulan tersebut terisi.',
      'Penandatangan "Mengetahui" otomatis menyesuaikan jabatan: Staf TU/Admin TU/Operator/Pramubakti ditandatangani KEPALA TU, sedangkan guru/wakamad ditandatangani KEPALA MAN 1 TASIKMALAYA.',
      'Pengaturan aktif/nonaktif tanda tangan pribadi Anda tersimpan dan berlaku lintas bulan.',
    ],
    troubleshooting: [
      {
        id: 'ckh-tidak-muncul-di-tpg-tu',
        problem: 'Pegawai merasa sudah mengisi dan mengunduh CKH, tetapi di Dokumen TPG milik Admin TU statusnya masih belum siap cetak.',
        cause: 'Status dokumen CKH masih Draft (Belum dikirim) — sering terjadi karena pegawai sempat mengedit satu kata atau menggeser tanda tangan setelah sebelumnya menekan Kirim ke TU.',
        solution: [
          'Buka bulan terkait di CKH Generator dan periksa lencana status di atas tabel.',
          'Jika masih tertulis Belum dikirim, selesaikan baris kuning/kosong jika ada lalu klik Kirim ke TU hingga status menjadi Tuntas.',
        ],
      },
      {
        id: 'gagal-kirim-ckh-hari-kosong',
        problem: 'Gagal menekan Kirim ke TU dengan keterangan ada hari kerja efektif yang belum terisi.',
        cause: 'Terdapat satu atau lebih tanggal hari kerja efektif di bulan itu yang tidak memiliki baris kegiatan maupun agenda.',
        solution: [
          'Lengkapi template pada tab Pola Harian lalu klik Sinkronkan, atau tambahkan baris manual dengan tombol + pada tanggal kerja (format DD/MM/YYYY) yang masih kosong.',
        ],
      },
      {
        id: 'baris-kuning-konflik-ckh',
        problem: 'Muncul tanda kuning pada baris CKH setelah klik Sinkronkan.',
        cause: 'Baris tersebut pernah Anda edit manual, lalu sumber datanya (Agenda Guru atau Pelaporan Pramubakti) berubah (misalnya jadi izin/sakit atau materi diubah).',
        solution: [
          'Periksa isi baris kuning tersebut lalu klik tombol Pakai versi baru untuk menyelaraskannya dengan catatan sumber terbaru.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Dokumen TPG', href: '/dashboard/tpg-dokumen', reason: 'Mengunggah S36 dan memantau kesiapan CKH Tuntas bersama Admin TU.' },
      { title: 'Profil Saya', href: '/dashboard/settings/profile', reason: 'Mengunggah gambar Tanda Tangan dan memperbarui Jabatan Cetak CKH.' },
    ],
  },
  {
    id: 'tpg-dokumen',
    domain: 'operasional-sistem',
    featureId: 'tpg-dokumen',
    title: 'Dokumen TPG (S36 & Monitoring)',
    route: '/dashboard/tpg-dokumen',
    keywords: ['tpg', 's36', 'skakpt', 'cetak ckh massal', 'ceklis berkas', 'ttd kepala', 'profil tpg'],
    summary: 'Pusat pemberkasan Tunjangan Profesi Guru (upload formulir S36 PDF) bagi guru serta monitoring kesiapan berkas dan cetak massal CKH/Ceklis bagi Admin TU.',
    purpose: 'Menyatukan kelengkapan dokumen bulanan TPG (Profil, S36, CKH Tuntas, dan Tanda Tangan Digital) sehingga Admin TU dapat mengunduh dan mencetak seluruh berkas dalam beberapa klik.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu'],
        summary: 'Melihat tab Monitoring Guru (unduh S36 terpilih/semua, Cetak CKH Massal berstatus Tuntas, Cetak Ceklis Berkas, atur TTD Kepala cetak) dan tab Dokumen Saya.',
      },
      {
        roles: ['guru', 'wali_kelas', 'guru_bk', 'guru_piket', 'guru_tahfidz', 'kepsek', 'wakamad', 'operator', 'pramubakti', 'satpam'],
        summary: 'Melihat status 5 kartu kelengkapan pribadi (Dokumen Saya), mengunggah PDF S36 (khusus yang memiliki peran Guru), dan mencetak Ceklis Berkas pribadi.',
      },
    ],
    tabs: [
      { label: 'Monitoring Guru', description: 'Khusus Admin TU/Super Admin: memantau kelengkapan berkas semua guru, mengatur TTD Kepala untuk cetak, mengunduh S36 massal, serta membuka Cetak CKH Massal & Ceklis Berkas.', roles: ['super_admin', 'admin_tu'] },
      { label: 'Dokumen Saya', description: 'Tampilan 5 kartu status kelengkapan TPG pribadi (Profil TPG, Dokumen S36, CKH, Ceklis Berkas, Tanda Tangan) dengan pemilih Periode S36 dan CKH yang dapat berbeda bulan.' },
    ],
    workflows: [
      {
        id: 'upload-s36-guru',
        title: 'Melengkapi Berkas TPG Pribadi',
        steps: [
          'Pastikan seluruh data Profil TPG (Nama, NIP, NRG, Pangkat/Golongan, No. WA, dan No. Urut TPG) serta Tanda Tangan Digital sudah lengkap di Profil Saya.',
          'Pilih Periode S36 dan Periode CKH di atas (secara bawaan mengarah ke bulan lalu) lalu klik Terapkan Periode.',
          'Klik Upload S36 untuk mengunggah file PDF maksimal 5 MB, dan pastikan kartu CKH Kinerja Harian sudah berstatus Tuntas dari CKH Generator.',
        ],
      },
      {
        id: 'cetak-massal-tpg-tu',
        title: 'Mencetak Ceklis & CKH Massal di Tata Usaha',
        roles: ['super_admin', 'admin_tu'],
        steps: [
          'Pada tab Monitoring Guru, atur Periode S36 dan CKH lalu klik Terapkan.',
          'Jika ingin menyertakan tanda tangan kepala pada cetak massal CKH, atur melalui tombol TTD Kepala.',
          'Centang guru atau langsung pilih Cetak CKH > Cetak Semua CKH maupun Ceklis Berkas > Cetak Semua Ceklis Berkas.',
        ],
      },
    ],
    importantRules: [
      'Mengunggah file S36 baru akan menimpa file S36 yang sebelumnya tersimpan pada akun Anda (maksimal 5 MB, wajib format PDF).',
      'Kewajiban unggah S36 hanya berlaku bagi akun yang memiliki peran Guru; pegawai non-guru melihat keterangan Tidak Wajib.',
      'Kelengkapan Profil TPG untuk mencetak Ceklis Berkas mewajibkan 6 data terisi di Profil Saya: Nama, NIP, NRG, Pangkat/Golongan, No. WA, dan No. Urut (NUPTK opsional).',
      'Cetak CKH Massal HANYA menyertakan guru yang CKH bulannya sudah berstatus Tuntas (dikirim via Kirim ke TU di CKH Generator).',
    ],
    troubleshooting: [
      {
        id: 'kartu-profil-tpg-merah',
        problem: 'Kartu Profil TPG masih berstatus belum lengkap saat hendak mencetak Ceklis Berkas.',
        cause: 'Salah satu dari 6 kolom wajib TPG (Nama, NIP, NRG, Pangkat/Golongan, No. WA, atau No. Urut TPG) di halaman Profil Saya masih kosong.',
        solution: [
          'Buka menu Profil Saya, lengkapi seluruh kolom di bagian Informasi Dasar dan Kelengkapan Berkas TPG, lalu klik Simpan Profil.',
        ],
        actionLink: { label: 'Lengkapi di Profil Saya', href: '/dashboard/settings/profile' },
      },
      {
        id: 'guru-hilang-saat-cetak-ckh-massal',
        problem: 'Seorang guru sudah mengisi CKH, tetapi saat Admin TU memilih Cetak CKH Massal namanya tidak ikut tercetak.',
        cause: 'Status CKH guru tersebut masih Draft (belum menekan Kirim ke TU di CKH Generator) atau belum memiliki baris kegiatan pada bulan CKH yang dipilih.',
        solution: [
          'Periksa kolom status CKH guru tersebut di tab Monitoring Guru, lalu minta guru membuka CKH Generator pada bulan tersebut dan menekan Kirim ke TU.',
        ],
        actionLink: { label: 'Buka CKH Generator', href: '/dashboard/ckh-generator' },
      },
    ],
    relatedLinks: [
      { title: 'CKH Generator', href: '/dashboard/ckh-generator', reason: 'Menyelesaikan dan mengirim CKH bulanan ke status Tuntas.' },
      { title: 'Profil Saya', href: '/dashboard/settings/profile', reason: 'Melengkapi NIP, NRG, Pangkat/Gol, No. Urut, dan tanda tangan.' },
    ],
  },
  {
    id: 'tpg-print-ceklis',
    domain: 'operasional-sistem',
    featureId: 'tpg-dokumen',
    title: 'Cetak Ceklis Berkas TPG',
    route: '/dashboard/tpg-dokumen/print-ceklis',
    keywords: ['ceklis tpg', 'asli dan salinan', 'no urut tpg', 'cetak a4'],
    summary: 'Halaman pratinjau cetak lembar Ceklis Kelengkapan Berkas TPG (otomatis rangkap 2: Asli dan Salinan per guru) berukuran A4.',
    purpose: 'Menyediakan lembar sampul/ceklis pemberkasan TPG siap cetak atau simpan PDF yang menarik langsung data identitas guru dari Profil Saya.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu'],
        summary: 'Dapat mencetak ceklis satu, beberapa, atau seluruh guru berurutan sesuai Nomor Urut TPG.',
      },
      {
        roles: ['guru', 'wali_kelas', 'guru_bk', 'guru_piket', 'guru_tahfidz', 'kepsek', 'wakamad'],
        summary: 'Selalu mencetak lembar ceklis profil miliknya sendiri saja.',
      },
    ],
    workflows: [
      {
        id: 'cetak-ceklis-berkas-tpg',
        title: 'Mencetak atau Menyimpan PDF Ceklis TPG',
        steps: [
          'Periksa nama, NIP, NUPTK, NRG, Pangkat/Golongan, No. Urut, serta tanggal/kota cetak pada lembar pratinjau.',
          'Jika data identitas masih ada yang keliru, perbaiki melalui Profil Saya atau Guru & Pegawai lalu buka ulang halaman ini.',
          'Klik tombol Cetak / Simpan PDF di bilah atas halaman.',
        ],
      },
    ],
    importantRules: [
      'Setiap guru otomatis dicetak menjadi 2 halaman berpasangan: lembar ASLI dan lembar SALINAN, diurutkan berdasarkan Nomor Urut TPG.',
      'Jika kolom tanggal dikosongkan pada dialog cetak sebelumnya, baris tanggal otomatis dicetak dengan garis titik-titik untuk diisi pulpen.',
      'Pengguna selain Super Admin/Admin TU hanya dapat mencetak profil dirinya sendiri.',
    ],
    troubleshooting: [
      {
        id: 'identitas-di-ceklis-salah',
        problem: 'NIP, NRG, Pangkat, atau Nomor Urut yang tercetak di lembar ceklis salah atau masih kosong.',
        cause: 'Lembar ceklis membaca langsung isian dari halaman Profil Saya.',
        solution: [
          'Buka menu Profil Saya (atau Guru & Pegawai untuk admin), perbarui kolom yang salah dan klik Simpan Profil, lalu muat ulang halaman cetak ini.',
        ],
        actionLink: { label: 'Perbaiki di Profil Saya', href: '/dashboard/settings/profile' },
      },
      {
        id: 'halaman-jadi-dua-kali-lipat',
        problem: 'Jumlah halaman cetak menjadi 2 kali lipat jumlah guru yang dipilih.',
        cause: 'Ketentuan pemberkasan TPG mencetak dua rangkap otomatis (lembar ASLI dan SALINAN) untuk setiap guru.',
        solution: [
          'Ini perilaku standar; jika hanya butuh satu rangkap saat mencetak fisik, pilih nomor halaman ganjil/tertentu pada dialog print printer.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Dokumen TPG', href: '/dashboard/tpg-dokumen', reason: 'Kembali mengatur tanggal/kota atau memilih ulang daftar guru yang dicetak.' },
    ],
  },
  {
    id: 'tpg-print-ckh',
    domain: 'operasional-sistem',
    featureId: 'tpg-dokumen',
    title: 'Cetak CKH Massal (F4)',
    route: '/dashboard/tpg-dokumen/print-ckh',
    keywords: ['cetak ckh massal', 'f4', 'belum ada ckh', 'ttd kepala', 'kepala tu'],
    summary: 'Halaman cetak massal dokumen CKH bulanan berukuran kertas F4 bagi Tata Usaha dengan pemisahan halaman otomatis per pegawai.',
    purpose: 'Memungkinkan Admin TU mencetak seluruh laporan CKH guru yang sudah Tuntas dalam satu kali proses cetak.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu'],
        summary: 'Membuka halaman cetak F4 massal dan mengaktifkan opsi tanda tangan Kepala Madrasah dari pengaturan sebelumnya.',
      },
    ],
    workflows: [
      {
        id: 'cetak-ckh-f4-massal',
        title: 'Mencetak CKH Massal Berukuran F4',
        steps: [
          'Pastikan sebelumnya Anda memilih periode bulan dan opsi TTD Kepala di halaman Dokumen TPG.',
          'Periksa lembar F4 tiap pegawai di layar.',
          'Klik tombol Cetak / Simpan PDF lalu pastikan ukuran kertas di dialog printer/PDF adalah F4 (215 × 330 mm).',
        ],
      },
    ],
    importantRules: [
      'Hanya memuat CKH yang sudah berstatus Tuntas (Final) dan memiliki minimal 1 baris kegiatan.',
      'Gambar TTD Kepala Madrasah hanya dibubuhkan pada CKH guru/wakamad yang penandatangannya Kepala Madrasah, bukan staf TU/operator/pramubakti yang penandatangannya Kepala TU.',
    ],
    troubleshooting: [
      {
        id: 'pesan-belum-ada-ckh-disimpan',
        problem: 'Muncul pemberitahuan "Belum ada CKH yang disimpan untuk pilihan ini."',
        cause: 'Tidak satu pun pegawai dalam pilihan tersebut yang sudah menekan Kirim ke TU (status Tuntas) pada bulan CKH yang dipilih.',
        solution: [
          'Kembali ke Dokumen TPG untuk melihat siapa saja guru yang status CKH-nya masih Draft atau Belum Dibuat, lalu minta guru mengirimnya dari CKH Generator.',
        ],
        actionLink: { label: 'Kembali ke Dokumen TPG', href: '/dashboard/tpg-dokumen' },
      },
      {
        id: 'ukuran-kertas-terpotong-saat-print',
        problem: 'Tanda tangan di bagian bawah halaman CKH terpotong ke halaman berikutnya saat disimpan PDF.',
        cause: 'Pengaturan ukuran kertas di jendela cetak browser masih memakai Letter atau A4.',
        solution: [
          'Ubah Paper Size di dialog cetak menjadi F4/Folio (atau atur skala sedikit lebih kecil) agar pas dalam satu lembar per bulan.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Dokumen TPG', href: '/dashboard/tpg-dokumen', reason: 'Kembali ke halaman monitoring atau mengubah pilihan TTD Kepala.' },
    ],
  },
  {
    id: 'surat',
    domain: 'operasional-sistem',
    featureId: 'surat',
    title: 'Surat Keluar',
    route: '/dashboard/surat',
    keywords: ['surat resmi', 'nomor surat', 'sppd', 'mutasi', 'skkb', 'siswa aktif', 'penandatangan surat'],
    summary: 'Pembuatan 7 jenis surat dinas resmi berformat madrasah dengan pratinjau langsung, pengarsipan log surat keluar, serta pengaturan pejabat penandatangan.',
    purpose: 'Menyeragamkan penomoran klasifikasi, tata letak kertas A4/F4, dan pencatatan arsip surat keluar tata usaha.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Membuat dan mencetak surat baru, mencetak ulang atau menghapus log surat (satuan/batch), serta menetapkan pejabat penandatangan default.',
      },
    ],
    tabs: [
      { label: 'Buat Surat', description: '7 kartu templat surat (Siswa Aktif, SKKB, Mutasi Keluar, Mutasi Masuk, Penelitian, Panggilan Ortu, SPPD) dengan layar split form + pratinjau langsung.' },
      { label: 'Log Surat Keluar', description: 'Arsip surat yang pernah dibuat beserta filter jenis/bulan/tahun, tombol Cetak Ulang, dan hapus satuan maupun massal (maks 100).' },
      { label: 'Penandatangan', description: 'Menentukan pejabat baku untuk Kepala Madrasah, Kepala TU / PPK SPPD, Waka Kesiswaan, dan Waka Kurikulum.' },
    ],
    workflows: [
      {
        id: 'buat-surat-keluar',
        title: 'Membuat & Mencetak Surat Keluar Baru',
        steps: [
          'Pada tab Buat Surat, klik salah satu dari 7 templat surat (misalnya Siswa Aktif atau SPPD).',
          'Isi Nomor Urut bagian depan saja (contoh: B-762); kode instansi, klasifikasi, bulan Romawi, dan tahun otomatis disusun dari tanggal surat.',
          'Atur margin dan kertas (A4/F4) bila perlu sambil melihat pratinjau di sebelah kanan, lalu klik Simpan dan Cetak.',
        ],
      },
    ],
    importantRules: [
      'Bagian depan nomor urut surat diisi manual sesuai buku agenda surat keluar; sistem otomatis menambahkan kode klasifikasi madrasah serta bulan Romawi.',
      'Pada surat SPPD, daftar pengikut perjalanan dapat digabungkan dari pilihan siswa, pilihan guru/pegawai, sekaligus ketikan nama manual.',
      'Jika pejabat pada tab Penandatangan belum dipilih, sistem otomatis mencari akun berdasarkan jabatan struktural/cetak yang sesuai.',
    ],
    troubleshooting: [
      {
        id: 'pejabat-ttd-surat-salah',
        problem: 'Nama pejabat yang tercetak di bagian tanda tangan surat keliru atau kosong.',
        cause: 'Pejabat penandatangan belum ditetapkan secara eksplisit di tab Penandatangan.',
        solution: [
          'Buka tab Penandatangan, pilih akun yang tepat untuk Kepala Madrasah, Kepala TU, Waka Kesiswaan, dan Waka Kurikulum, lalu klik Simpan Penandatangan.',
        ],
      },
      {
        id: 'gagal-simpan-nomor-surat',
        problem: 'Tidak bisa menyimpan surat atau format nomor terlihat kurang lengkap.',
        cause: 'Kolom Nomor Urut depan dibiarkan kosong.',
        solution: [
          'Isi nomor urut surat (misalnya B-105) saja di kolom Nomor Urut tanpa mengetik ulang kode `/Ma.10.20/...` yang sudah dibuat sistem.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Guru & Pegawai', href: '/dashboard/guru', reason: 'Memastikan NIP dan nama pejabat penandatangan sudah lengkap.' },
    ],
  },
  {
    id: 'rapat',
    domain: 'operasional-sistem',
    featureId: 'rapat',
    title: 'Undangan Rapat',
    route: '/dashboard/rapat',
    keywords: ['undangan rapat', 'konfirmasi hadir', 'berhalangan', 'kirim ulang notif', 'cetak absensi rapat', 'hapus expired'],
    summary: 'Pengelolaan undangan rapat dinas internal, konfirmasi kehadiran peserta sekali klik, pengingat peserta yang belum merespons, serta cetak daftar hadir F4.',
    purpose: 'Menggantikan penyebaran undangan kertas agar pimpinan dan TU mengetahui siapa yang hadir atau berhalangan sebelum rapat dimulai serta memiliki daftar hadir resmi siap cetak.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek'],
        summary: 'Melihat tab Undangan Masuk dan Undangan Saya untuk membuat rapat baru, memantau respons peserta, mengirim ulang notifikasi, mencetak daftar hadir, dan menghapus rapat lewat tanggal.',
      },
      {
        roles: ['wakamad', 'guru', 'wali_kelas', 'guru_bk', 'guru_piket', 'guru_ppl', 'resepsionis'],
        summary: 'Melihat tab Undangan Masuk dan mengonfirmasi Hadir atau Berhalangan beserta alasannya.',
      },
    ],
    tabs: [
      { label: 'Undangan Masuk', description: 'Daftar rapat yang mengundang Anda dengan status Pending, Hadir, atau Tidak Hadir serta tombol konfirmasi.' },
      { label: 'Undangan Saya', description: 'Khusus pembuat rapat (Super Admin/Admin TU/Kepsek): membuat rapat baru, melihat peserta, kirim ulang pengingat, dan cetak daftar hadir F4.' },
    ],
    workflows: [
      {
        id: 'buat-undangan-rapat',
        title: 'Membuat Undangan Rapat & Mengirim Pengingat',
        roles: ['super_admin', 'admin_tu', 'kepsek'],
        steps: [
          'Buka tab Undangan Saya lalu klik Buat Rapat Baru.',
          'Isi agenda, tanggal, waktu, tempat, dan pilih target peserta (Semua Pengguna, Berdasarkan Role, atau Pilih Manual).',
          'Klik Lihat Peserta pada kartu rapat untuk memantau yang belum merespons dan tekan Kirim Ulang untuk mengirim pengingat push, atau Cetak Absensi untuk daftar hadir F4.',
        ],
      },
      {
        id: 'jawab-undangan-rapat',
        title: 'Mengonfirmasi Kehadiran Undangan Masuk',
        steps: [
          'Buka tab Undangan Masuk pada rapat berstatus Pending.',
          'Klik Hadir atau klik Berhalangan lalu tuliskan alasannya.',
        ],
      },
    ],
    importantRules: [
      'Konfirmasi kehadiran (Hadir/Berhalangan) bersifat satu kali di layar dan langsung mengganti tombol menjadi spanduk status.',
      'Pembuat rapat otomatis tidak dimasukkan ke daftar peserta rapat tersebut.',
      'Rapat yang tanggalnya belum berlalu tidak dapat dihapus; tombol Hapus Expired hanya muncul setelah tanggal rapat melewati hari ini.',
    ],
    troubleshooting: [
      {
        id: 'tidak-bisa-hapus-rapat-aktif',
        problem: 'Tidak ada tombol hapus pada undangan rapat yang baru saja dibuat.',
        cause: 'Rapat yang masih berjalan atau belum melewati tanggal pelaksanaannya dilindungi dari penghapusan agar peserta tidak kehilangan informasi.',
        solution: [
          'Tunggu hingga tanggal rapat berlalu jika ingin membersihkan riwayat melalui tombol Hapus Expired.',
        ],
      },
      {
        id: 'salah-pencet-konfirmasi-rapat',
        problem: 'Terlanjur menekan Hadir atau Berhalangan namun kondisi mendadak berubah.',
        cause: 'Demi menjaga kepastian daftar hadir, tombol ubah respons tidak tersedia setelah memilih.',
        solution: [
          'Sampaikan perubahan kehadiran Anda secara langsung ke pengundang rapat atau Tata Usaha.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Broadcast & Notifikasi', href: '/dashboard/settings/notifications', reason: 'Mengelola pengumuman push umum di luar format undangan rapat.' },
    ],
  },
  {
    id: 'buku-tamu',
    domain: 'operasional-sistem',
    featureId: 'buku-tamu',
    title: 'Resepsionis & Buku Tamu',
    route: '/dashboard/buku-tamu',
    keywords: ['buku tamu', 'resepsionis', 'foto tamu', 'kamera tamu', 'monitoring tamu', 'kios tamu'],
    summary: 'Pencatatan digital tamu individu maupun instansi di meja resepsionis lengkap dengan foto webcam opsional dan tab monitoring arsip kunjungan.',
    purpose: 'Menggantikan buku tamu kertas di meja piket/resepsionis dengan tampilan kios yang otomatis siap untuk tamu berikutnya setelah data tersimpan.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Menggunakan Form Tamu sekaligus melihat tab Monitoring untuk meninjau riwayat per tanggal/bulan, memperbesar foto tamu, dan menghapus entri.',
      },
      {
        roles: ['resepsionis'],
        summary: 'Melihat mode kios Form Tamu dan daftar tamu Hari Ini.',
      },
    ],
    tabs: [
      { label: 'Form Tamu', description: 'Formulir kios 2 kolom: kategori Individu/Instansi, identitas & keperluan, serta jendela foto webcam hitung mundur 3 detik.' },
      { label: 'Monitoring', description: 'Khusus pimpinan/admin: riwayat kunjungan lintas tanggal atau per bulan dengan zoom foto dan tombol hapus.' },
    ],
    workflows: [
      {
        id: 'catat-kunjungan-tamu',
        title: 'Mencatat Kunjungan Tamu di Meja Resepsionis',
        steps: [
          'Pilih kategori Individu atau Instansi, lalu isi Nama Lengkap/Instansi beserta Maksud & Tujuan.',
          '(Opsional) Klik Ambil Foto (3 detik) agar tamu bersiap menghadap kamera depan perangkat.',
          'Klik Simpan Data Kunjungan; setelah pesan Terima Kasih muncul, form otomatis bersih kembali dalam 5 detik untuk tamu berikutnya.',
        ],
      },
    ],
    importantRules: [
      'Foto tamu bersifat opsional; jika perangkat tidak memiliki kamera atau izin kamera belum diberikan, data kunjungan tetap dapat disimpan.',
      'Mengubah pilihan kategori antara Individu dan Instansi otomatis mengosongkan kolom nama sebelumnya agar isian tidak tertukar.',
    ],
    troubleshooting: [
      {
        id: 'kamera-buku-tamu-tidak-tampil',
        problem: 'Kotak pratinjau foto tamu gelap atau gagal mengambil foto.',
        cause: 'Browser belum diberi izin mengakses kamera perangkat.',
        solution: [
          'Klik ikon gembok/izin di bilah alamat browser dan izinkan penggunaan Kamera, atau simpan data kunjungan tanpa foto terlebih dahulu.',
        ],
      },
      {
        id: 'resepsionis-cari-tamu-kemarin',
        problem: 'Akun Resepsionis hanya melihat daftar kunjungan Hari Ini dan tidak menemukan riwayat minggu lalu.',
        cause: 'Tab Monitoring riwayat lintas tanggal memang dibatasi hanya untuk pimpinan dan Tata Usaha.',
        solution: [
          'Hubungi Admin TU atau pimpinan untuk memeriksa arsip tamu tanggal lampau pada tab Monitoring.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Perizinan Siswa', href: '/dashboard/izin', reason: 'Mencatat tamu wali murid yang sekaligus menjemput izin pulang siswa.' },
    ],
  },
  {
    id: 'documentation',
    domain: 'operasional-sistem',
    featureId: 'documentation',
    title: 'Denah Aplikasi & Panduan',
    route: '/dashboard/dokumentasi',
    keywords: ['denah aplikasi', 'peta modul', 'matriks role', 'alur kerja', 'siapa berhak'],
    summary: 'Peta besar arsitektur aplikasi MANSATAS berisi daftar modul per domain, matriks tanggung jawab tiap peran, serta alur kerja lintas modul.',
    purpose: 'Memberi gambaran menyeluruh bagaimana modul-modul saling terhubung di madrasah — sedangkan panduan praktis cara pakai & pemecahan masalah tiap halaman tersedia langsung lewat tombol ?.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'guru', 'wali_kelas', 'guru_bk', 'guru_piket', 'guru_tahfidz', 'guru_ppl', 'resepsionis', 'satpam', 'pramubakti', 'operator', 'bendahara_komite', 'ketua_komite', 'anggota_komite', 'pembina_ekstrakurikuler'],
        summary: 'Seluruh pegawai dapat menelusuri peta modul, melihat peran mana yang berhak pada tiap fitur, dan membaca alur proses bisnis inti.',
      },
    ],
    tabs: [
      { label: 'Denah & Peta Modul', description: 'Mencari dan menyaring seluruh modul berdasarkan domain beserta fitur utama, input/output, dan tombol Buka Halaman.' },
      { label: 'Matriks Hak Akses Peran', description: 'Memilih salah satu peran untuk melihat tanggung jawab utama dan daftar modul yang terbuka baginya.' },
      { label: 'Alur Kerja Operasional', description: 'Penjelasan alur berurutan dari awal hingga akhir untuk KBM, Keuangan, Disiplin, CKH, dan Panduan.' },
    ],
    workflows: [
      {
        id: 'cek-peran-modul',
        title: 'Mencari Tahu Siapa yang Berhak Mengakses Suatu Modul',
        steps: [
          'Buka tab Denah & Peta Modul dan ketik nama modul atau gunakan tab Matriks Hak Akses Peran.',
          'Periksa lencana "Akun Anda berhak" atau lihat daftar peran di kartu modul terkait.',
        ],
      },
    ],
    importantRules: [
      'Hak akses yang tampil pada Denah Aplikasi mencerminkan pemetaan standar; apabila Super Admin memberikan izin khusus per akun atau mengubah matriks di Manajemen Fitur, kondisi izin riil Anda mengikuti pengaturan terbaru tersebut.',
    ],
    troubleshooting: [
      {
        id: 'perbedaan-denah-dan-menu-nyata',
        problem: 'Di Denah Aplikasi tertulis suatu peran berhak mengakses modul tertentu, tetapi di menu sidebar tidak tampil.',
        cause: 'Super Admin menyesuaikan hak akses peran tersebut di Manajemen Fitur atau memberi pengecualian khusus pada akun Anda.',
        solution: [
          'Hubungi Super Admin untuk memeriksa matriks peran pada menu Manajemen Fitur maupun Override Fitur pada akun Anda.',
        ],
        actionLink: { label: 'Buka Manajemen Fitur', href: '/dashboard/settings/fitur' },
      },
      {
        id: 'cari-langkah-cepat-halaman',
        problem: 'Ingin panduan langkah demi langkah serta solusi error pada halaman yang sedang dibuka tanpa membuka halaman Denah.',
        cause: 'Denah Aplikasi hanya menampilkan arsitektur garis besar.',
        solution: [
          'Klik langsung ikon tanda tanya (?) di bilah atas pada halaman mana pun untuk membuka Pusat Bantuan & Masalah-Solusi khusus halaman tersebut.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Manajemen Fitur', href: '/dashboard/settings/fitur', reason: 'Melihat atau mengubah hak akses peran aktual (khusus Super Admin).' },
    ],
  },
  {
    id: 'pelaporan-pramubakti',
    domain: 'operasional-sistem',
    featureId: 'pelaporan-pramubakti',
    title: 'Pelaporan Pramubakti',
    route: '/dashboard/pelaporan-pramubakti',
    keywords: ['pramubakti', 'kebersihan', 'laporan wajib', 'tambahan', 'kamera pramubakti', 'jendela waktu', 'tempat lokasi'],
    summary: 'Halaman laporan harian tugas wajib dan tambahan Pramubakti dengan foto kamera ber-watermark otomatis yang langsung terhubung ke CKH Pramubakti.',
    purpose: 'Mendokumentasikan kebersihan area madrasah setiap slot waktu kerja secara ringkas dan transparan tanpa perlu menyusun CKH secara manual.',
    roleNotes: [
      {
        roles: ['pramubakti'],
        summary: 'Mengisi laporan slot wajib Hari Ini sesuai jadwal, membuat laporan Tambahan bila mengerjakan tugas ekstra, dan memantau Riwayat laporan.',
      },
      {
        roles: ['super_admin'],
        summary: 'Dapat memakai mode Act As (termasuk memilih tanggal) untuk menguji atau membantu pelaporan.',
      },
    ],
    tabs: [
      { label: 'Hari Ini', description: 'Kartu slot wajib pekerjaan hari ini lengkap dengan progres penyelesaian dan tombol Isi Laporan.' },
      { label: 'Riwayat', description: 'Daftar laporan terdahulu (per minggu/bulan/rentang tanggal), pratinjau foto bukti, dan pintasan menuju CKH Generator.' },
    ],
    workflows: [
      {
        id: 'isi-laporan-pramubakti',
        title: 'Mengisi Laporan Pekerjaan Wajib',
        steps: [
          'Pada tab Hari Ini, temukan slot jam kerja yang sedang berjalan lalu klik Isi Laporan.',
          'Centang jenis pekerjaan yang dilakukan dan isi lokasi/tempat (tersedia tombol cepat dari 8 lokasi terakhir Anda).',
          'Tekan tombol kamera untuk memotret hasil pekerjaan; setelah foto diambil, sistem otomatis menempelkan stempel waktu, memperkecil file, dan mengirim laporan.',
        ],
      },
    ],
    importantRules: [
      'Laporan wajib hanya dapat diisi menggunakan kamera langsung (tidak bisa memilih file dari galeri).',
      'Saat pembatasan waktu aktif, tombol Isi Laporan slot wajib dibuka 5 menit sebelum jam mulai slot hingga jam selesai slot pada hari ini.',
      'Tidak ada status Telat untuk Pramubakti: laporan yang masuk dalam jendela waktu slot langsung berstatus Selesai, sedangkan pekerjaan di luar slot wajib dilaporkan melalui tombol Tambahan di bagian atas.',
      'Setiap laporan berhasil otomatis masuk ke daftar kegiatan pada CKH Generator Pramubakti.',
    ],
    troubleshooting: [
      {
        id: 'kamera-pramubakti-terkunci',
        problem: 'Tombol kamera di dalam form Isi Laporan tidak bisa ditekan.',
        cause: 'Anda belum mencentang minimal 1 jenis pekerjaan dan mengisi kolom lokasi/tempat.',
        solution: [
          'Centang pekerjaan yang dikerjakan dan ketik/klik cepat tempat pelaksanaannya terlebih dahulu, barulah tombol kamera menyala.',
        ],
      },
      {
        id: 'slot-wajib-tidak-bisa-diisi',
        problem: 'Slot pekerjaan wajib hari ini tidak bisa diklik Isi Laporan.',
        cause: 'Waktu sekarang belum mencapai 5 menit sebelum jam mulai slot atau sudah melewati jam selesai slot (atau hari ini tercatat libur/izin/sakit).',
        solution: [
          'Periksa jam sistem WIB di bagian atas halaman. Jika memang ada pekerjaan di luar jam slot wajib, gunakan tombol Tambahan di sudut kanan atas.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'CKH Generator', href: '/dashboard/ckh-generator', reason: 'Mengirim rekap bulanan yang otomatis ditarik dari laporan Pramubakti.' },
    ],
  },
  {
    id: 'monitoring-pramubakti',
    domain: 'operasional-sistem',
    featureId: 'monitoring-pramubakti',
    title: 'Monitoring Pramubakti',
    route: '/dashboard/monitoring-pramubakti',
    keywords: ['monitoring kebersihan', 'performa pramubakti', 'kelola izin pramubakti', 'cetak laporan pramubakti', 'tampilkan', 'wakamad sarpras'],
    summary: 'Pemantauan harian, rekap performa, pengelolaan Sakit/Izin, koreksi laporan, audit perubahan, dan pencetakan laporan F4 kinerja Pramubakti.',
    purpose: 'Memberi pengawas dan pimpinan kejelasan status pelaksanaan kebersihan madrasah serta dokumentasi izin/sakit yang akurat sebelum periode bulanan ditutup.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu'],
        summary: 'Akses penuh seluruh 5 tab, termasuk mengoreksi laporan, menetapkan/membatalkan Sakit atau Izin di tab Kelola Izin, dan mencetak laporan.',
      },
      {
        roles: ['wakamad'],
        summary: 'Khusus Wakamad Sarpras dapat memantau, mengoreksi laporan, mengelola izin/sakit, dan mencetak laporan.',
      },
      {
        roles: ['kepsek'],
        summary: 'Mode peninjauan (baca saja): melihat Harian, Rekap, Cetak, dan Audit Log tanpa tab Kelola Izin maupun koreksi laporan.',
      },
    ],
    tabs: [
      { label: 'Harian', description: 'Rincian foto dan blok pekerjaan tiap pramubakti per hari disertai tombol koreksi laporan bagi pengelola.' },
      { label: 'Rekap', description: 'Tabel ringkasan per pegawai (Wajib Dinilai, Selesai, Sakit, Izin Biasa, Izin Sekolah, Alfa, Tambahan, dan Performa %).' },
      { label: 'Cetak', description: 'Mengatur kebijakan perhitungan izin pada performa, memuat pratinjau dokumen F4 (Cover + Rekap + Lampiran foto), lalu mencetak PDF.' },
      { label: 'Kelola Izin', description: 'Khusus Super Admin/Admin TU/Wakamad Sarpras: menetapkan atau membatalkan status Sakit/Izin per rentang tanggal & slot beserta alasannya.' },
      { label: 'Audit Log', description: 'Menampilkan hingga 100 riwayat perubahan atau koreksi laporan terbaru pada periode terpilih.' },
    ],
    workflows: [
      {
        id: 'muat-dan-cetak-pramubakti',
        title: 'Menampilkan Data Periode Baru & Mencetak Laporan',
        steps: [
          'Pilih mode periode (Per Hari, Per Bulan, Per Semester, Tahun Ajaran, atau Rentang Tanggal) dan filter tambahan di bilah atas.',
          'WAJIB klik tombol Tampilkan setiap kali mengubah rentang tanggal agar data dimuat ulang.',
          'Buka tab Cetak, tentukan kebijakan performa serta pengecualian pegawai bila perlu, klik Muat Pratinjau, lalu Cetak / Simpan PDF.',
        ],
      },
      {
        id: 'kelola-izin-pramubakti',
        title: 'Menetapkan Izin atau Sakit Pramubakti',
        roles: ['super_admin', 'admin_tu', 'wakamad'],
        steps: [
          'Buka tab Kelola Izin.',
          'Pilih nama pegawai, rentang tanggal, slot jam, jenis status (Sakit atau Izin beserta alasan), dan alasan audit.',
          'Jika slot tersebut sudah telanjur ada laporannya, centang opsi menimpa laporan sebelum menyimpan (foto bukti lama tetap tersimpan aman).',
        ],
      },
    ],
    importantRules: [
      'Setelah mengubah tanggal filter, data tidak berubah dan tombol Cetak tidak aktif sampai Anda mengklik tombol Tampilkan.',
      'Izin dengan kategori tugas dinas madrasah mendapat kredit penuh dalam perhitungan performa.',
      'Jika menetapkan Sakit/Izin menimpa slot yang sudah memiliki laporan, pegawai bersangkutan perlu mengklik "Pakai versi baru" saat menyinkronkan CKH agar baris tersebut terhapus dari CKH.',
    ],
    troubleshooting: [
      {
        id: 'tombol-cetak-pramubakti-mati',
        problem: 'Muncul spanduk "Rentang tanggal diubah" dan tombol Cetak pada tab Cetak tidak bisa ditekan.',
        cause: 'Anda sudah mengganti tanggal atau periode filter, tetapi belum mengklik tombol Tampilkan untuk memuat data periode baru.',
        solution: [
          'Klik tombol Tampilkan di sebelah filter tanggal terlebih dahulu, lalu buka kembali tab Cetak dan klik Muat Pratinjau.',
        ],
      },
      {
        id: 'wakamad-tidak-bisa-buka-monitoring-pb',
        problem: 'Wakamad selain Sarpras atau Kepala Madrasah tidak melihat tombol ubah izin.',
        cause: 'Hak kelola Monitoring Pramubakti dikhususkan bagi Super Admin, Admin TU, dan Wakamad Sarpras; Kepala Madrasah berstatus baca saja.',
        solution: [
          'Koordinasikan penetapan izin/koreksi kepada Admin TU atau Wakamad Sarpras.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Pengaturan Pramubakti', href: '/dashboard/settings/pramubakti', reason: 'Mengatur jadwal bersama, libur kerja khusus, dan template CKH Pramubakti.' },
    ],
  },
  {
    id: 'settings-pramubakti',
    domain: 'operasional-sistem',
    featureId: 'settings-pramubakti',
    title: 'Pengaturan Pramubakti',
    route: '/dashboard/settings/pramubakti',
    keywords: ['jadwal pramubakti', 'libur pramubakti', 'pilihan pekerjaan', 'template ckh pramubakti', 'non-retroaktif'],
    summary: 'Pengaturan jadwal slot kerja mingguan Pramubakti, hari libur kerja mandiri, daftar pilihan pekerjaan, serta templat teks CKH Pramubakti.',
    purpose: 'Memungkinkan admin memperbarui pola kerja dan daftar tugas Pramubakti ke depan tanpa merusak perhitungan performa masa lalu.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu'],
        summary: 'Mengatur jadwal versi baru, menambahkan/membatalkan libur kerja, mengelola pilihan pekerjaan, dan menyunting templat CKH Pramubakti.',
      },
    ],
    tabs: [
      { label: 'Jadwal Bersama', description: 'Editor tabel slot Senin–Minggu beserta tanggal Mulai Berlaku, tombol Salin Senin ke Sel–Sab, dan riwayat versi jadwal.' },
      { label: 'Libur Kerja', description: 'Daftar hari libur khusus Pramubakti (terpisah dari Kalender Pendidikan) beserta tombol Tambah Libur Kerja dan Batalkan.' },
      { label: 'Pilihan Pekerjaan', description: 'Mengelola daftar aktivitas yang dapat dicentang Pramubakti saat mengisi laporan.' },
      { label: 'Template CKH', description: 'Mengatur format teks Kegiatan Bulanan dan Catatan Kinerja Harian lengkap dengan pratinjau hasilnya.' },
    ],
    workflows: [
      {
        id: 'ubah-jadwal-pramubakti',
        title: 'Membuat Perubahan Jadwal Kerja Pramubakti',
        steps: [
          'Pada tab Jadwal Bersama, ubah jam mulai dan jam selesai tiap slot (atau gunakan Salin ke Formulir Tabel dari riwayat versi lama).',
          'Pilih tanggal Mulai Berlaku paling cepat besok (WIB), lalu klik Simpan Jadwal Baru.',
        ],
      },
    ],
    importantRules: [
      'Jadwal baru dan Libur Kerja baru bersifat tidak berlaku surut (paling cepat mulai besok WIB) demi menjaga riwayat penilaian sebelumnya.',
      'Libur Kerja Pramubakti berdiri sendiri dan terpisah dari Kalender Pendidikan KBM.',
      'Libur yang sudah berjalan atau berlalu berstatus Arsip dan tidak dapat dibatalkan.',
      'Pada tab Template CKH, kolom Template Catatan Kinerja Harian WAJIB menyertakan penanda {pekerjaan} dan {tempat} agar sistem mengetahui di mana menyisipkan rincian laporan.',
    ],
    troubleshooting: [
      {
        id: 'tidak-bisa-pilih-tanggal-hari-ini-pb',
        problem: 'Gagal menyimpan jadwal baru atau libur kerja dengan tanggal mulai hari ini atau kemarin.',
        cause: 'Sistem melarang perubahan jadwal/libur berlaku mundur atau hari berjalan agar penilaian yang sedang berlangsung tidak berubah mendadak.',
        solution: [
          'Pilih tanggal Mulai Berlaku minimal besok. Untuk penyesuaian hari ini atau masa lalu, gunakan tab Kelola Izin di Monitoring Pramubakti.',
        ],
        actionLink: { label: 'Buka Monitoring Pramubakti', href: '/dashboard/monitoring-pramubakti' },
      },
      {
        id: 'gagal-simpan-template-ckh-pb',
        problem: 'Muncul penolakan saat menyimpan Template CKH Pramubakti.',
        cause: 'Penanda wajib {pekerjaan} atau {tempat} terhapus dari kotak teks Template Catatan Kinerja Harian.',
        solution: [
          'Pastikan kata persis {pekerjaan} dan {tempat} (dengan kurung kurawal) tetap tercantum di dalam teks templat lalu simpan kembali.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Monitoring Pramubakti', href: '/dashboard/monitoring-pramubakti', reason: 'Mengelola izin/sakit hari berjalan dan melihat hasil laporan.' },
      { title: 'Pengaturan Aplikasi', href: '/dashboard/settings', reason: 'Mengaktifkan atau menonaktifkan pembatasan jam pengisian slot wajib Pramubakti.' },
    ],
  },
  {
    id: 'settings',
    domain: 'operasional-sistem',
    featureId: 'settings',
    title: 'Pengaturan Aplikasi',
    route: '/dashboard/settings',
    keywords: ['tahun ajaran', 'aktifkan tahun ajaran', 'jam pelajaran', 'pola jam', 'jurusan', 'hero dashboard', 'running text', 'perilaku guru', 'portal ortu'],
    summary: 'Pusat konfigurasi global madrasah: tampilan Beranda & teks berjalan, visibilitas item/widget dashboard, aturan jam & kuota guru, pengaturan Portal Orang Tua, serta Tahun Ajaran & Pola Jam.',
    purpose: 'Menjadi panel kendali utama untuk pergantian tahun ajaran/semester, struktur jam pelajaran harian, batas aturan pengisian guru, serta kebijakan transparansi ke Portal Orang Tua.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Memiliki akses penuh pada seluruh 5 tab, termasuk mengubah Tampilan Dashboard, aturan Perilaku Guru, kebijakan Portal Ortu, dan mengaktifkan Tahun Ajaran.',
      },
      {
        roles: ['admin_tu', 'kepsek'],
        summary: 'Dapat mengelola Tahun Ajaran, Pola Jam Pelajaran, Jurusan, serta tampilan item dashboard sesuai kewenangan administratif.',
      },
    ],
    tabs: [
      { label: 'Tampilan Dashboard', description: 'Mengunggah & memotong gambar Hero (16:9), mengatur Teks Berjalan (Running Text), dan memilih warna tampilannya.' },
      { label: 'Item Dashboard', description: 'Menyembunyikan/menampilkan kartu bawaan dan menambah Widget Tambahan per grup peran di Beranda.' },
      { label: 'Perilaku Guru', description: 'Mengatur kuota Lupa Isi Agenda per bulan, pembatasan jam Agenda Guru/Pramubakti/Absensi Siswa, serta batas menit status Telat per jam ke-.' },
      { label: 'Portal Ortu', description: 'Mengatur tampil/mode publikasi Kedisiplinan (Langsung tampil vs Setelah diverifikasi), jalur klarifikasi, bantuan WhatsApp lupa sandi, dan pembatasan login per tingkat.' },
      { label: 'Tahun Ajaran', description: 'Menambah periode baru, mengaktifkan Tahun Ajaran/semester aktif, mengatur Pola Jam Pelajaran Senin–Sabtu, dan mengelola daftar Jurusan.' },
    ],
    workflows: [
      {
        id: 'ganti-tahun-ajaran-aktif',
        title: 'Mengaktifkan Tahun Ajaran atau Semester Baru',
        steps: [
          'Buka tab Tahun Ajaran; pastikan periode tujuan sudah dibuat dan memiliki Pola Jam Pelajaran (tersedia tombol Pakai Template MAN 1 Tasik).',
          'Klik tombol Aktifkan pada periode tujuan.',
          'Sistem otomatis menyimpan posisi kelas siswa aktif ke riwayat periode lama dan memulihkan penempatan kelas siswa berdasarkan riwayat periode baru (misalnya dari rencana Plotting).',
        ],
      },
    ],
    importantRules: [
      'Saat mengaktifkan Tahun Ajaran lain, sistem otomatis memindahkan kelas siswa sesuai rencana/riwayat kelas pada periode tujuan; Tahun Ajaran yang sedang aktif tidak bisa dihapus.',
      'Pada pengaturan Pola Jam Pelajaran, setiap hari (Senin–Sabtu) hanya dapat masuk ke satu pola jam (hari yang sudah dipakai pola lain otomatis dinonaktifkan).',
      'Jurusan UMUM merupakan jurusan bawaan sistem yang tidak dapat dihapus.',
      'Mengubah mode publikasi Kedisiplinan Portal Ortu ke "Langsung tampil" otomatis menerbitkan catatan yang sebelumnya menunggu verifikasi tanpa memicu notifikasi massal.',
      'Kuota pengajuan Lupa Isi Agenda (jika diatur > 0) tetap terpotong oleh pengajuan yang ditolak; Widget Tambahan di Beranda hanya tampil bagi akun yang memiliki akses fitur terkait.',
    ],
    troubleshooting: [
      {
        id: 'hari-abu-abu-di-pola-jam',
        problem: 'Tidak bisa mencentang hari Jumat atau Sabtu saat menambahkan Pola Jam baru.',
        cause: 'Hari tersebut masih tercentang di salah satu Pola Jam lain pada Tahun Ajaran yang sama.',
        solution: [
          'Buka atau edit pola jam sebelumnya lalu lepaskan centang hari tersebut, barulah hari itu bisa dipilih pada pola jam yang baru.',
        ],
      },
      {
        id: 'widget-tambahan-tidak-tampil',
        problem: 'Sudah menambahkan Widget Tambahan untuk peran tertentu di tab Item Dashboard, tetapi di Beranda pengguna tetap tidak muncul.',
        cause: 'Selain visibilitas widget, akun pengguna tetap harus memiliki izin fitur sumber widget tersebut di Manajemen Fitur.',
        solution: [
          'Periksa apakah peran tersebut memiliki izin Baca (R) atas modul terkait di menu Manajemen Fitur.',
        ],
        actionLink: { label: 'Buka Manajemen Fitur', href: '/dashboard/settings/fitur' },
      },
    ],
    relatedLinks: [
      { title: 'Plotting & Kenaikan', href: '/dashboard/plotting', reason: 'Menyiapkan rencana rombel siswa sebelum mengaktifkan Tahun Ajaran baru.' },
      { title: 'Mobile App', href: '/dashboard/settings/mobile-app', reason: 'Pengaturan lanjutan khusus aplikasi APK Android.' },
    ],
  },
  {
    id: 'settings-profile',
    domain: 'operasional-sistem',
    featureId: 'settings-profile',
    title: 'Profil Saya & Navigasi Pribadi',
    route: '/dashboard/settings/profile',
    keywords: ['profil saya', 'ubah password', 'tanda tangan ckh', 'bottom nav', 'skala tampilan', 'nrg', 'no urut tpg', 'push notification'],
    summary: 'Halaman pengaturan akun pribadi setiap pengguna: foto profil, Tanda Tangan CKH, biodata & kelengkapan TPG, skala layar, ubah sandi, tombol navigasi bawah HP, dan notifikasi perangkat.',
    purpose: 'Memungkinkan setiap pegawai melengkapi data pribadi untuk keperluan CKH/TPG serta menyesuaikan kenyamanan tampilan dan pintasan navigasi di perangkat masing-masing.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'guru', 'wali_kelas', 'guru_bk', 'guru_piket', 'guru_tahfidz', 'guru_ppl', 'resepsionis', 'satpam', 'pramubakti', 'operator', 'bendahara_komite', 'ketua_komite', 'anggota_komite', 'pembina_ekstrakurikuler'],
        summary: 'Semua pegawai dapat memperbarui foto, TTD, biodata TPG, password, skala perangkat, bottom nav pribadi (sesuai fitur yang diizinkan), serta notifikasi perangkat.',
      },
    ],
    workflows: [
      {
        id: 'lengkapi-profil-tpg-ttd',
        title: 'Melengkapi Tanda Tangan & Data TPG untuk CKH / S36',
        steps: [
          'Pada bagian Tanda Tangan CKH, unggah gambar tanda tangan berlatar bersih.',
          'Pada Informasi Dasar & Kelengkapan Berkas TPG, isi Nama Lengkap, No. WA, NIP, Pangkat/Gol., Jabatan Cetak CKH, No. Urut TPG, dan NRG (NUPTK opsional).',
          'Klik Simpan Profil agar data langsung terbaca di CKH Generator dan Dokumen TPG.',
        ],
      },
      {
        id: 'atur-bottom-nav-pribadi',
        title: 'Mengatur Tombol Menu Bawah di Ponsel',
        steps: [
          'Gulir ke bagian Konfigurasi Bottom Nav.',
          'Pilih maksimal 4 menu favorit dari daftar fitur yang diizinkan akun Anda untuk mengapit tombol HOME di tengah.',
          'Klik Simpan Pengaturan Navigasi.',
        ],
      },
    ],
    importantRules: [
      'Alamat email akun tidak dapat diubah sendiri oleh pengguna; perubahan email dilakukan melalui Admin TU di menu Guru & Pegawai.',
      'Pengaturan Skala Tampilan (Kecil/Normal/Besar/Ekstra besar) disimpan khusus untuk perangkat/browser yang sedang Anda gunakan.',
      'Konfigurasi Bottom Nav pribadi Anda selalu menjadi prioritas dan menimpa susunan default peran yang diatur oleh Super Admin.',
    ],
    troubleshooting: [
      {
        id: 'tidak-bisa-ubah-email-sendiri',
        problem: 'Kolom Email berwarna abu-abu dan tidak bisa diketik.',
        cause: 'Email merupakan identitas utama login sehingga hanya Admin TU/Super Admin yang berwenang mengubahnya.',
        solution: [
          'Hubungi Admin TU untuk memperbarui alamat email akun Anda melalui menu Guru & Pegawai.',
        ],
      },
      {
        id: 'notif-tidak-masuk-di-hp',
        problem: 'Tidak menerima pemberitahuan push dari aplikasi di browser HP.',
        cause: 'Izin notifikasi pada perangkat/browser saat ini belum diaktifkan.',
        solution: [
          'Gulir ke kartu paling bawah (Push Notifications) pada halaman Profil Saya dan aktifkan izin notifikasi untuk perangkat tersebut.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'CKH Generator', href: '/dashboard/ckh-generator', reason: 'Menggunakan gambar Tanda Tangan dan Jabatan Cetak dari halaman ini.' },
      { title: 'Dokumen TPG', href: '/dashboard/tpg-dokumen', reason: 'Memeriksa status kelengkapan 6 data wajib Profil TPG.' },
    ],
  },
  {
    id: 'settings-fitur',
    domain: 'operasional-sistem',
    featureId: 'settings-fitur',
    title: 'Manajemen Fitur & Peran',
    route: '/dashboard/settings/fitur',
    keywords: ['manajemen fitur', 'crud role', 'template sidebar', 'custom role', 'bottom nav default', 'override sidebar'],
    summary: 'Pengaturan tingkat lanjut eksklusif Super Admin untuk matriks izin Baca/Buat/Ubah/Hapus per peran, label menu, templat sidebar global, peran kustom, dan bilah navigasi bawah bawaan.',
    purpose: 'Memberikan kendali penuh atas siapa bisa membuka atau mengubah fitur apa, sekaligus merapikan susunan menu sidebar dan navigasi HP tiap peran.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Eksklusif hanya untuk Super Admin: mengelola matriks R/C/U/D, mengganti label fitur, menyusun Template Sidebar, membuat Custom Role, serta mengatur Bottom Nav & Override Sidebar per role.',
      },
    ],
    tabs: [
      { label: 'Akses Role', description: 'Memilih Role lalu mengatur sakelar R (Baca), C (Buat), U (Ubah), D (Hapus) serta tombol pensil untuk mengganti nama tampilan fitur secara global.' },
      { label: 'Template Sidebar', description: 'Mengatur urutan grup menu utama global, memindahkan menu antar grup, atau klik Default untuk mengembalikan susunan bawaan.' },
      { label: 'Role & Navigasi', description: 'Mengelola Custom Role, mengatur maksimal 4 tombol Bottom Navbar Default per role, serta menyembunyikan/memindahkan grup menu khusus untuk role tertentu.' },
    ],
    workflows: [
      {
        id: 'atur-akses-crud-role',
        title: 'Memberikan atau Membatasi Izin Fitur per Peran',
        steps: [
          'Pada tab Akses Role, pilih kartu peran yang ingin diatur.',
          'Aktifkan R (Read/Baca) terlebih dahulu agar fitur tampil dan bisa diakses peran tersebut, lalu pilih C, U, atau D sesuai kebutuhan.',
          'Jika ingin menamakan ulang menu (misalnya untuk istilah internal), klik ikon pensil pada nama fitur.',
        ],
      },
    ],
    importantRules: [
      'Izin R (Baca) adalah gerbang utama: mematikan R otomatis mematikan C, U, dan D serta menyembunyikan menu; sebaliknya C/U/D tidak bisa dinyalakan selama R mati.',
      'Fitur inti Dashboard, Pengaturan Aplikasi, dan Manajemen Fitur terkunci aktif bagi peran Super Admin agar sistem tidak terkunci keluar.',
      'Custom Role tidak dapat dihapus selama masih terpasang pada minimal 1 akun pegawai di Guru & Pegawai.',
      'Template Sidebar Global adalah struktur induk; Override Sidebar per role hanya menyimpan pengecualian di atasnya (bisa dikembalikan kapan saja lewat tombol Ikuti Template).',
    ],
    troubleshooting: [
      {
        id: 'gagal-hapus-custom-role',
        problem: 'Custom Role tidak bisa dihapus pada tab Role & Navigasi.',
        cause: 'Masih ada satu atau beberapa pegawai yang memegang peran tersebut.',
        solution: [
          'Buka menu Guru & Pegawai, cari pegawai dengan peran tersebut menggunakan filter Role, lepas perannya di Atur Role, lalu ulangi penghapusan.',
        ],
        actionLink: { label: 'Buka Guru & Pegawai', href: '/dashboard/guru' },
      },
      {
        id: 'bottom-nav-default-tidak-berubah-user',
        problem: 'Sudah mengganti susunan Bottom Navbar Default untuk suatu role, tetapi di HP seorang guru susunannya tetap berbeda.',
        cause: 'Guru tersebut telah menyimpan konfigurasi Bottom Nav pribadi di menu Profil Saya (pilihan pribadi selalu menang atas default role).',
        solution: [
          'Konfirmasikan ke guru bersangkutan bahwa susunan di perangkatnya mengikuti pilihan pribadinya di Profil Saya.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Guru & Pegawai', href: '/dashboard/guru', reason: 'Mengatur pengecualian fitur per satu akun (Override Fitur) atau menetapkan peran ke pegawai.' },
    ],
  },
  {
    id: 'settings-notifications',
    domain: 'operasional-sistem',
    featureId: 'settings-notifications',
    title: 'Broadcast & Notifikasi Otomatis',
    route: '/dashboard/settings/notifications',
    keywords: ['push notification', 'broadcast', 'notifikasi otomatis', 'jeda notifikasi', 'web push', 'fcm', 'kirim tes'],
    summary: 'Pengaturan pemicu notifikasi otomatis sistem (teks, saluran, jeda menit, waktu pengingat), pengiriman broadcast umum/pegawai dengan gambar, serta pemantauan perangkat Web Push terdaftar.',
    purpose: 'Memberi kendali penuh kepada pengelola atas kapan pesan pengingat absensi, keuangan, maupun pengumuman disebarkan ke ponsel pegawai dan orang tua.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Mengatur templat & jeda notifikasi otomatis, menjalankan Kirim Tes, mengirim Broadcast Umum/Pegawai, serta memantau perangkat aktif.',
      },
    ],
    tabs: [
      { label: 'Otomatis', description: 'Daftar aturan notifikasi event sistem dengan tombol Atur untuk menyalakan/mematikan, mengedit teks placeholder, memilih channel (FCM/Web Push/In-app), jeda menit, Preview, dan Kirim Tes.' },
      { label: 'Broadcast', description: 'Terbagi 2 sub-tab: Broadcast Umum (Semua / Pegawai saja / Orang Tua saja, opsional gambar maks 2 MB) dan Broadcast Pegawai (pilih role atau individu tertentu).' },
      { label: 'Perangkat', description: 'Statistik jumlah perangkat Web Push (PWA/browser) yang aktif beserta daftar akun pegawai yang sudah dan belum mengaktifkan notifikasi.' },
    ],
    workflows: [
      {
        id: 'atur-dan-tes-notifikasi',
        title: 'Mengaktifkan & Menguji Notifikasi Otomatis',
        steps: [
          'Pada tab Otomatis, cari event yang dimaksud lalu klik Atur.',
          'Nyalakan sakelar Aktif, periksa Judul/Isi (pertahankan teks di dalam tanda kurung kurawal `{...}`), atur Jeda Pengiriman bila ada, lalu klik Simpan.',
          'Klik Kirim Tes untuk mengirim contoh notifikasi ke perangkat Anda sendiri.',
        ],
      },
    ],
    importantRules: [
      'Tombol Kirim Tes hanya berjalan jika aturan notifikasi tersebut dalam status Aktif dan akun Anda sudah memiliki perangkat yang mengizinkan notifikasi.',
      'Untuk notifikasi awal ketidakhadiran siswa ke orang tua, mengatur Jeda ke 0 menit memunculkan peringatan karena wali kelas mungkin belum sempat melakukan koreksi cepat terlebih dahulu.',
      'Broadcast ke orang tua juga tetap masuk sebagai pemberitahuan di dalam Portal Orang Tua meskipun ponsel orang tua belum menyalakan notifikasi push.',
      'Tab Perangkat memantau langganan Web Push browser/PWA; sedangkan token aplikasi Android APK dipantau di halaman Mobile App.',
    ],
    troubleshooting: [
      {
        id: 'tombol-kirim-tes-gagal',
        problem: 'Menekan Kirim Tes di jendela Atur notifikasi otomatis tetapi gagal atau tidak muncul pesan di HP.',
        cause: 'Event tersebut masih dalam status Nonaktif, atau akun Anda belum mengaktifkan izin notifikasi di perangkat yang dipakai.',
        solution: [
          'Pastikan status Aktif dinyalakan dan disimpan terlebih dahulu, lalu aktifkan Push Notifications pada menu Profil Saya (atau melalui aplikasi APK).',
        ],
        actionLink: { label: 'Cek Profil Saya', href: '/dashboard/settings/profile' },
      },
      {
        id: 'pegawai-tidak-terdaftar-di-tab-perangkat',
        problem: 'Seorang pegawai sudah memakai aplikasi APK Android, tetapi namanya muncul di daftar "Belum mengaktifkan" pada tab Perangkat.',
        cause: 'Tab Perangkat khusus menampilkan perangkat Web Push (browser/PWA), bukan pendaftaran FCM milik aplikasi Android APK.',
        solution: [
          'Arahkan pegawai menggunakan tombol Test Kirim FCM di menu Mobile App (atau cukup buka Profil Saya di browser jika ingin mengaktifkan Web Push juga).',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Mobile App', href: '/dashboard/settings/mobile-app', reason: 'Menguji token notifikasi FCM khusus aplikasi APK Android.' },
      { title: 'Pengumuman Ortu', href: '/dashboard/pengumuman-ortu', reason: 'Menerbitkan pengumuman resmi jangka panjang yang tampil di beranda Portal Ortu.' },
    ],
  },
  {
    id: 'settings-mobile-app',
    domain: 'operasional-sistem',
    featureId: 'settings-mobile-app',
    title: 'Pengaturan Mobile App (Android APK)',
    route: '/dashboard/settings/mobile-app',
    keywords: ['apk android', 'wajib aplikasi', 'tombol back', 'haptic', 'test fcm', 'test kamera', 'branding apk'],
    summary: 'Pengaturan navigasi gesture/tombol kembali di aplikasi Android, diagnostik fitur perangkat (kamera, FCM, getar, file), panduan bangun APK, dan sakelar Wajib Aplikasi Android.',
    purpose: 'Memastikan aplikasi Android MANSATAS berjalan mulus di perangkat guru/staf sekaligus menyediakan alat uji mandiri bila kamera atau notifikasi mengalami kendala.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Memiliki akses ke seluruh diagnostik, pengaturan perangkat, panduan builder, serta satu-satunya peran yang dapat mengaktifkan/mematikan sakelar Wajib Aplikasi untuk Android.',
      },
      {
        roles: ['admin_tu'],
        summary: 'Menggunakan pengaturan gesture/haptic perangkat, memeriksa status APK vs browser, dan menjalankan 8 tombol Test Fitur Native.',
      },
    ],
    workflows: [
      {
        id: 'uji-kamera-dan-fcm-apk',
        title: 'Menguji Kamera & Notifikasi FCM pada Aplikasi Android',
        steps: [
          'Buka halaman ini dari dalam aplikasi Android APK (periksa kartu Status Runtime memastikan terdeteksi APK native).',
          'Klik Izin & Daftar Token lalu klik Test Kirim FCM untuk memastikan notifikasi masuk ke perangkat.',
          'Gunakan Test Kamera atau Test File bila ingin memverifikasi izin perangkat sebelum mengajar.',
        ],
      },
    ],
    importantRules: [
      'PERINGATAN KRUSIAL: Mengaktifkan sakelar "Wajib Aplikasi untuk Android" langsung memblokir akses website dari browser HP Android (Chrome, dll.) sehingga pengguna Android wajib memakai aplikasi APK. Akses dari laptop/komputer, iPhone, dan aplikasi APK tetap berjalan normal.',
      'Pengaturan mode tombol Back (Balik halaman / Konfirmasi keluar / Langsung keluar), getar (Haptic), dan buka tautan tersimpan lokal khusus untuk perangkat yang sedang Anda pegang.',
      'Mengubah ikon atau splash screen di kartu Branding APK hanya pratinjau lokal; perubahan permanen memerlukan penggantian file sumber dan proses ulang APK builder.',
    ],
    troubleshooting: [
      {
        id: 'test-fcm-gagal-di-browser',
        problem: 'Menekan Test Kirim FCM memunculkan error atau tidak ada token.',
        cause: 'Anda membuka halaman ini menggunakan browser web/PWA biasa, bukan aplikasi APK Android, atau belum menekan tombol Izin & Daftar Token.',
        solution: [
          'Buka aplikasi APK MANSATAS di HP Android, masuk ke halaman Mobile App, tekan Izin & Daftar Token, lalu coba Test Kirim FCM kembali.',
        ],
      },
      {
        id: 'browser-android-terblokir',
        problem: 'Seluruh pengguna Android yang memakai Chrome tiba-tiba tidak bisa membuka sistem dan diarahkan mengunduh aplikasi.',
        cause: 'Sakelar "Wajib Aplikasi untuk Android" sedang aktif.',
        solution: [
          'Buka halaman Mobile App menggunakan komputer/laptop (atau lewat aplikasi APK yang sudah terpasang) sebagai Super Admin, lalu matikan sakelar Wajib Aplikasi untuk Android.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Broadcast & Notifikasi', href: '/dashboard/settings/notifications', reason: 'Mengelola pengiriman dan templat notifikasi secara menyeluruh.' },
    ],
  },
  {
    id: 'log-aktivitas',
    domain: 'operasional-sistem',
    featureId: 'log-aktivitas',
    title: 'Log Aktivitas Sistem',
    route: '/dashboard/log-aktivitas',
    keywords: ['log aktivitas', 'audit sistem', 'jejak perubahan', 'before after', 'bersihkan log', 'hapus log'],
    summary: 'Rekaman audit tindakan kritis seluruh pengguna (data master, keuangan, hak akses, perubahan pengaturan) lengkap dengan perbandingan Sebelum & Sesudah serta fitur pembersihan log teraudit.',
    purpose: 'Menjaga akuntabilitas dan membantu Super Admin menelusuri siapa, kapan, dan dari perangkat mana sebuah data penting diubah atau dihapus.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Eksklusif hanya untuk Super Admin: menyaring log, meninjau rincian diff Sebelum/Sesudah/Target Massal, dan menjalankan pembersihan log rentang tanggal tertentu.',
      },
    ],
    workflows: [
      {
        id: 'telusuri-perubahan-data',
        title: 'Menelusuri Riwayat Perubahan Data Tertentu',
        steps: [
          'Gunakan filter Tanggal, Aktor (nama/email), Modul, Aksi, Severity (Info/Warning/Danger), atau kata kunci pencarian.',
          'Klik tombol Lihat pada baris kejadian untuk membuka rincian perbedaan nilai Sebelum dan Sesudah, alamat IP, perangkat, serta daftar Target Massal.',
        ],
      },
      {
        id: 'bersihkan-log-lama',
        title: 'Membersihkan Log Lama Secara Aman',
        steps: [
          'Klik tombol merah Bersihkan Log di bagian atas.',
          'Tentukan rentang tanggal Mulai–Sampai dan isi Alasan pembersihan minimal 10 karakter.',
          'Klik Preview Jumlah Log untuk menghitung baris terdampak, ketik persis kata HAPUS LOG di kolom konfirmasi, barulah klik Bersihkan Log.',
        ],
      },
    ],
    importantRules: [
      'Tombol eksekusi Bersihkan Log tidak akan aktif sebelum Preview Jumlah Log dijalankan, alasan minimal 10 karakter diisi, dan kalimat konfirmasi HAPUS LOG diketik persis.',
      'Setiap kali log dibersihkan, sistem tetap mencatat rekam jejak permanen siapa yang membersihkan, kapan, jumlah log yang dihapus, dan alasannya.',
    ],
    troubleshooting: [
      {
        id: 'tombol-bersihkan-log-terkunci',
        problem: 'Di modal Bersihkan Log, tombol eksekusi tetap mati meskipun tanggal dan teks konfirmasi sudah diketik.',
        cause: 'Anda belum menekan tombol Preview Jumlah Log setelah mengisi/mengubah rentang tanggal, atau panjang alasan kurang dari 10 karakter.',
        solution: [
          'Pastikan alasan minimal 10 karakter, klik Preview Jumlah Log terlebih dahulu, dan pastikan konfirmasi tertulis HAPUS LOG dengan huruf kapital semua.',
        ],
      },
      {
        id: 'target-massal-log-aktivitas',
        problem: 'Di tabel log hanya tertulis jumlah target massal (misalnya 30 item) dan ingin melihat daftar siswa atau data mana saja yang berubah.',
        cause: 'Demi kerapian tabel utama, aksi massal diringkas menjadi angka jumlah target.',
        solution: [
          'Klik tombol Lihat pada baris kejadian tersebut untuk membuka jendela Detail Log Aktivitas yang memuat daftar lengkap Target Massal beserta rincian Sebelum dan Sesudah.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Audit Akses Agenda', href: '/dashboard/audit-akses-agenda', reason: 'Audit khusus deteksi pergantian akun ponsel pada pengisian Agenda Guru.' },
    ],
  },
  {
    id: 'pengumuman-ortu',
    domain: 'operasional-sistem',
    featureId: 'pengumuman-ortu',
    title: 'Pengumuman Orang Tua',
    route: '/dashboard/pengumuman-ortu',
    keywords: ['pengumuman', 'surat edaran', 'portal orang tua', 'jadwal publish', 'target angkatan', 'wali kelas'],
    summary: 'Penerbitan pengumuman atau surat edaran resmi madrasah yang tampil langsung di beranda Portal Orang Tua dengan pilihan sasaran dan penjadwalan tayang.',
    purpose: 'Menyampaikan informasi resmi madrasah atau kelas secara terarah dan terdokumentasi kepada orang tua siswa tanpa harus bergantung pada grup pesan yang mudah tenggelam.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Membuat pengumuman untuk Semua Orang Tua, Satu Angkatan, atau beberapa Kelas Tertentu, mengatur waktu tayang/kedaluwarsa, serta mengaktifkan/menonaktifkan atau menghapusnya.',
      },
      {
        roles: ['wali_kelas'],
        summary: 'Bila hanya berperan sebagai Wali Kelas, target otomatis terkunci hanya untuk kelas binaan miliknya sendiri.',
      },
    ],
    workflows: [
      {
        id: 'terbitkan-pengumuman-ortu',
        title: 'Membuat & Menayangkan Pengumuman ke Portal Orang Tua',
        steps: [
          'Klik Buat Pengumuman, lalu isi Judul dan Isi Pengumuman.',
          'Pilih sasaran penerima (Semua Orang Tua, Kelas Tertentu, atau Satu Angkatan).',
          'Kosongkan Waktu Publish jika ingin langsung tayang dan mengirim notifikasi sekarang, atau isi tanggal/jam bila ingin dijadwalkan di masa depan (tambahkan Berakhir Pada bila perlu), lalu simpan.',
        ],
      },
    ],
    importantRules: [
      'Jika Waktu Publish dikosongkan dan status aktif, sistem otomatis langsung mengirim notifikasi pengumuman ke orang tua sasaran; namun jika dijadwalkan untuk waktu mendatang, notifikasi tidak langsung dikirim saat tombol simpan ditekan.',
      'Menonaktifkan pengumuman menyembunyikannya seketika dari Portal Orang Tua tanpa menghapus arsipnya.',
      'Wali Kelas murni (tanpa peran pimpinan/TU) hanya dapat memilih kelas binaannya pada opsi Kelas Tertentu.',
    ],
    troubleshooting: [
      {
        id: 'wali-tidak-lihat-opsi-semua-ortu',
        problem: 'Pilihan target "Semua Orang Tua" atau "Satu Angkatan" tidak tersedia saat membuat pengumuman.',
        cause: 'Pembatasan otomatis diberlakukan untuk akun yang hanya berperan sebagai Wali Kelas.',
        solution: [
          'Gunakan pilihan Kelas Tertentu yang sudah tersedia untuk kelas binaan Anda; untuk pengumuman tingkat madrasah/angkatan, ajukan ke Admin TU atau Wakamad.',
        ],
      },
      {
        id: 'notif-tidak-terkirim-saat-jadwal-publish',
        problem: 'Sudah membuat pengumuman dengan mengisi Waktu Publish nanti siang/besok, tetapi notifikasi belum terkirim ke orang tua.',
        cause: 'Notifikasi otomatis hanya dikirim seketika saat pengumuman dibuat tayang langsung (Waktu Publish dikosongkan).',
        solution: [
          'Jika ingin orang tua langsung mendapat notifikasi, biarkan Waktu Publish kosong saat membuat pengumuman.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Monitoring Login Ortu', href: '/dashboard/monitoring-login-ortu', reason: 'Memastikan orang tua siswa sudah aktif masuk ke Portal Orang Tua.' },
      { title: 'Broadcast & Notifikasi', href: '/dashboard/settings/notifications', reason: 'Mengirim pesan notifikasi push cepat dengan gambar opsional.' },
    ],
  },
  {
    id: 'kotak-saran-ortu',
    domain: 'operasional-sistem',
    featureId: 'kotak-saran-ortu',
    title: 'Kotak Saran Orang Tua',
    route: '/dashboard/kotak-saran-ortu',
    keywords: ['kotak saran', 'masukan ortu', 'keluhan', 'anonim', 'status saran', 'baru dibaca diproses selesai'],
    summary: 'Daftar seluruh masukan, saran, dan keluhan yang dikirim orang tua dari Portal Orang Tua beserta pelacakan status penanganannya (Baru, Dibaca, Diproses, Selesai).',
    purpose: 'Menampung umpan balik orang tua secara terstruktur agar pimpinan dan Tata Usaha dapat menandai perkembangan tindak lanjutnya secara akuntabel.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Melihat seluruh masukan dari orang tua (maksimal 200 terbaru sesuai filter), menyaring berdasarkan kategori/status/tanggal, dan memperbarui status tindak lanjutnya.',
      },
    ],
    workflows: [
      {
        id: 'tindak-lanjuti-saran',
        title: 'Memperbarui Status Tindak Lanjut Masukan Orang Tua',
        steps: [
          'Gunakan kartu ringkasan di atas (Baru, Dibaca, Diproses, Selesai) atau filter pencarian/kategori/tanggal.',
          'Baca isi masukan serta identitas pengirim (atau penanda Anonim bila orang tua memilih merahasiakan identitas).',
          'Pilih status terbaru pada dropdown di baris masukan tersebut lalu klik Update.',
        ],
      },
    ],
    importantRules: [
      'Jika orang tua mencentang opsi Anonim saat mengirim saran, nama siswa dan NISN disembunyikan ("Pengirim: Anonim"), meskipun informasi kelas tetap dapat tampil bila terhubung.',
      'Mengubah status menjadi Diproses atau Selesai otomatis mencatat nama akun Anda beserta waktu penanganannya.',
      'Halaman ini khusus untuk pencatatan status internal dan tidak menyediakan tombol balas pesan langsung maupun hapus masukan.',
    ],
    troubleshooting: [
      {
        id: 'saran-bertulis-anonim',
        problem: 'Ingin menghubungi orang tua pengirim saran untuk konfirmasi, tetapi pengirim tertulis Anonim.',
        cause: 'Orang tua sengaja memilih kirim sebagai Anonim dari Portal Orang Tua sehingga identitasnya disembunyikan sistem demi kenyamanan menyampaikan masukan.',
        solution: [
          'Tindak lanjuti masukan secara umum melalui perbaikan layanan atau sampaikan informasi tindak lanjutnya lewat Pengumuman Orang Tua.',
        ],
        actionLink: { label: 'Buka Pengumuman Ortu', href: '/dashboard/pengumuman-ortu' },
      },
      {
        id: 'cari-tombol-balas-saran',
        problem: 'Tidak menemukan kolom untuk mengetik balasan pesan kepada orang tua di halaman Kotak Saran.',
        cause: 'Kotak Saran Ortu berfungsi sebagai penampung satu arah dengan status progres; sedangkan tanya-jawab kasus pelanggaran tersedia di tab Klarifikasi Ortu menu Kedisiplinan.',
        solution: [
          'Perbarui status menjadi Diproses atau Selesai saat Anda menindaklanjutinya di lapangan, dan gunakan WhatsApp kontak siswa atau Pengumuman Ortu bila perlu memberi tanggapan.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Pengumuman Ortu', href: '/dashboard/pengumuman-ortu', reason: 'Menyampaikan pemberitahuan resmi atau tindak lanjut umum ke orang tua.' },
      { title: 'Kedisiplinan (Klarifikasi Ortu)', href: '/dashboard/kedisiplinan', reason: 'Menjawab klarifikasi dua arah khusus laporan pelanggaran tata tertib.' },
    ],
  },
  {
    id: 'monitoring-login-ortu',
    domain: 'operasional-sistem',
    featureId: 'monitoring-login-ortu',
    title: 'Monitoring Login Portal Ortu',
    route: '/dashboard/monitoring-login-ortu',
    keywords: ['adopsi portal', 'sudah login', 'belum login', 'terakhir buka portal', 'ingatkan wa', 'riwayat awal', 'excel 2 sheet'],
    summary: 'Pelacakan siswa aktif yang orang tuanya sudah atau belum pernah masuk ke Portal Orang Tua, waktu aktif terakhir, rekap persentase per kelas, pengingat WhatsApp, dan ekspor Excel.',
    purpose: 'Membantu wali kelas, BK, TU, dan pimpinan memastikan seluruh orang tua berhasil mengakses Portal Orang Tua sehingga informasi absensi, nilai, dan tagihan tersampaikan.',
    roleNotes: [
      {
        roles: ['super_admin', 'admin_tu', 'kepsek', 'wakamad'],
        summary: 'Melihat seluruh siswa aktif lintas semua kelas, mengekspor Excel 2 sheet, dan mengirim pengingat WhatsApp.',
      },
      {
        roles: ['wali_kelas', 'guru_bk'],
        summary: 'Cakupan data dan rekap otomatis dibatasi khusus untuk kelas binaan/perwaliannya pada tahun ajaran aktif.',
      },
    ],
    tabs: [
      { label: 'Daftar Siswa', description: 'Daftar siswa dengan filter Status Login, Tingkat, Kelas, Aktivitas Portal (7/30 hari), urutan, serta tombol Ingatkan WA.' },
      { label: 'Rekap per Kelas', description: 'Persentase kemajuan login orang tua per kelas beserta tombol cepat Lihat Belum Login.' },
    ],
    workflows: [
      {
        id: 'tindak-lanjut-belum-login-wa',
        title: 'Mengingatkan Orang Tua yang Belum Login via WhatsApp',
        steps: [
          'Buka tab Rekap per Kelas lalu klik Urutkan Terendah Dulu untuk melihat kelas dengan adopsi paling rendah.',
          'Klik tombol Lihat Belum Login pada baris kelas tersebut untuk langsung memfilter daftar siswa yang belum pernah login.',
          'Klik Ingatkan WA pada baris siswa untuk membuka WhatsApp dengan draf pesan otomatis berisi panduan login NISN siswa.',
        ],
      },
    ],
    importantRules: [
      'Perbedaan istilah: "Terakhir Login" mencatat saat orang tua mengetik NISN & tanggal lahir untuk masuk; sedangkan "Terakhir Buka Portal" mencatat kunjungan aktif (diperbarui berkala tiap 30 menit) sehingga bisa lebih baru daripada waktu login terakhir.',
      'Label "Riwayat awal" menandakan akun orang tua sudah pernah masuk sejak sebelum modul pelacakan waktu detail diaktifkan.',
      'Tombol Ingatkan WA hanya muncul jika nomor WhatsApp orang tua tercatat dengan format nomor Indonesia yang valid (08... atau 62..., 10–15 digit).',
      'Tombol Export Excel menghasilkan file 2 sheet (Daftar Siswa dan Rekap Per Kelas) mengikuti filter dan cakupan peran Anda.',
    ],
    troubleshooting: [
      {
        id: 'tombol-wa-tidak-muncul-monitoring-ortu',
        problem: 'Pada beberapa siswa tertulis "No. WA belum ada" dan tidak ada tombol Ingatkan WA.',
        cause: 'Data nomor HP orang tua pada profil siswa tersebut masih kosong atau format nomornya tidak valid (misalnya kurang digit atau berisi teks lain).',
        solution: [
          'Minta Admin TU melengkapi atau memperbaiki format nomor WhatsApp orang tua (contoh 081234567890) di Data Induk Siswa.',
        ],
        actionLink: { label: 'Perbaiki di Data Induk Siswa', href: '/dashboard/siswa' },
      },
      {
        id: 'waktu-buka-lebih-baru-dari-login',
        problem: 'Tanggal "Terakhir Buka Portal" lebih baru daripada "Terakhir Login".',
        cause: 'Sesi login orang tua masih tersimpan aktif di ponselnya sehingga ketika membuka portal lagi beberapa hari kemudian, sistem cukup memperbarui waktu buka portal tanpa meminta login ulang.',
        solution: [
          'Ini menandakan orang tua memang masih aktif memantau Portal Orang Tua; fokuskan tindak lanjut pada siswa berstatus Belum Login atau tidak aktif di atas 30 hari.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Data Induk Siswa', href: '/dashboard/siswa', reason: 'Melengkapi nomor WhatsApp orang tua atau memverifikasi NISN & tanggal lahir untuk login portal.' },
      { title: 'Pengumuman Ortu', href: '/dashboard/pengumuman-ortu', reason: 'Menyampaikan edaran agar muncul di beranda Portal Orang Tua.' },
    ],
  },
]
