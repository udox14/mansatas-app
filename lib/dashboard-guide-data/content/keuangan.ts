import type { DashboardGuideEntry } from '../types'

export const KEUANGAN_GUIDES: DashboardGuideEntry[] = [
  {
    id: 'keuangan-dspt',
    domain: 'keuangan',
    featureId: 'keuangan-dspt',
    title: 'Tagihan DSPT & SPP (Siswa Aktif)',
    route: '/dashboard/keuangan/dspt',
    keywords: ['dspt', 'spp lama', 'bukti masuk', 'tandai lunas', 'catat bayar', 'backdate', 'notifikasi dspt', 'angkatan 2026'],
    summary: 'Pengelolaan target tagihan DSPT dan tunggakan SPP terdahulu untuk siswa aktif, termasuk verifikasi bukti transfer orang tua serta pengiriman pengingat DSPT.',
    purpose: 'Menjadi pusat kendali Bendahara Komite untuk menetapkan target DSPT per siswa atau angkatan, mengonfirmasi bukti pembayaran dari Portal Orang Tua, dan memantau sisa tagihan.',
    roleNotes: [
      {
        roles: ['bendahara_komite', 'super_admin'],
        summary: 'Mengatur target DSPT (satuan, massal, atau impor Excel), memeriksa & mengonfirmasi/menolak Bukti Masuk, menandai lunas data lama, serta mengirim Notifikasi DSPT ke orang tua.',
      },
    ],
    workflows: [
      {
        id: 'konfirmasi-bukti-masuk',
        title: 'Memeriksa & Mengonfirmasi Bukti Transfer/QRIS Orang Tua',
        steps: [
          'Klik tombol Bukti Masuk (atau spanduk Periksa Bukti saat ada antrean berwarna kuning).',
          'Buka detail gambar bukti bayar (bisa diperbesar 50%–400%), lalu cocokkan nominal dan mutasi rekening.',
          'Jika uang diterima pada tanggal sebelumnya, ubah Tanggal Masuk Dana / Transfer sebelum klik Konfirmasi (maksimal hari ini, tidak bisa masa depan).',
          'Jika bukti tidak sesuai, klik Tolak dan isi alasan minimal 3 karakter agar orang tua menerima penjelasan di Portal Orang Tua.',
        ],
      },
      {
        id: 'kirim-pengingat-dspt',
        title: 'Mengirim Pengingat Tagihan DSPT ke Orang Tua',
        steps: [
          'Klik tombol Kirim Notifikasi DSPT di kanan atas halaman.',
          'Pada tab Templat, periksa atau sesuaikan pesan (pilih templat netral jika sasaran Semua agar privasi layar kunci ponsel tetap terjaga).',
          'Pada tab Kirim, periksa jumlah sasaran pratinjau lalu tekan Konfirmasi Kirim (siswa yang sedang punya bukti transfer menunggu konfirmasi otomatis dilewati).',
        ],
      },
    ],
    importantRules: [
      'PERBEDAAN PENTING: Tombol "Lunas" (Tandai Lunas) dan "Koreksi Total Terbayar Awal" hanya untuk migrasi/penyesuaian saldo lama dan TIDAK membuat kuitansi maupun catatan Arus Kas. Jika ada uang masuk baru yang butuh kuitansi dan masuk BKU, klik baris siswa lalu gunakan Catat Bayar.',
      'Untuk angkatan 2026 ke atas, target DSPT Rp 0 dihitung sebagai "Belum Diinput", bukan "Lunas".',
      'Jika orang tua atau kasir mencatat pembayaran melebihi sisa tagihan DSPT, nominal target DSPT otomatis dinaikkan mengikuti total bayar + diskon.',
      'Tombol Kirim Notifikasi DSPT hanya bisa mengirim jika fitur pengingatnya sedang aktif; meski nonaktif, Anda tetap bisa menguji pratinjau jumlah sasaran dan mengatur templat.',
      'Siswa lulus, pindah, atau keluar dikelola terpisah lewat sakelar Siswa Nonaktif / Alumni di bagian atas halaman.',
    ],
    troubleshooting: [
      {
        id: 'uang-masuk-tidak-ada-kuitansi',
        problem: 'Sudah menekan tombol Lunas pada tabel, tetapi tidak muncul kuitansi dan pemasukan tidak masuk ke Laporan BKU.',
        cause: 'Tombol Tandai Lunas dirancang khusus untuk penyesuaian/pelunasan data migrasi, bukan penerimaan kas berjalan.',
        solution: [
          'Untuk pembayaran baru atau cicilan yang uangnya baru diterima kas, klik baris nama siswa untuk masuk ke Buku Besar Siswa lalu gunakan tombol Catat Bayar.',
        ],
      },
      {
        id: 'konfirmasi-kirim-notif-mati',
        problem: 'Di jendela Kirim Notifikasi DSPT, tombol Konfirmasi Kirim tidak bisa ditekan atau jumlah penerima berubah.',
        cause: 'Pengiriman notifikasi DSPT belum diaktifkan di sistem, atau ada orang tua yang baru saja membayar/mengunggah bukti saat Anda sedang membuka pratinjau.',
        solution: [
          'Periksa kembali apakah ada pesan pembaruan pratinjau lalu muat ulang pratinjau.',
          'Jika tombol tetap terkunci dengan keterangan fitur belum aktif, hubungi Super Admin untuk menyalakan izin notifikasi DSPT.',
        ],
      },
      {
        id: 'alumni-tidak-ketemu-di-dspt',
        problem: 'Mencari siswa yang sudah lulus/keluar tetapi tidak muncul di tabel DSPT.',
        cause: 'Halaman ini khusus menampilkan Siswa Aktif agar daftar tagihan harian tetap bersih.',
        solution: [
          'Klik tombol sakelar Siswa Nonaktif / Alumni di bagian atas halaman (atau klik kartu angkatan historis di atas tabel).',
        ],
        actionLink: { label: 'Buka DSPT & SPP Nonaktif', href: '/dashboard/keuangan/dspt/nonaktif' },
      },
    ],
    relatedLinks: [
      { title: 'DSPT & SPP Nonaktif', href: '/dashboard/keuangan/dspt/nonaktif', reason: 'Mengelola sisa tagihan siswa lulus, pindah, atau keluar.' },
      { title: 'Export Excel Keuangan', href: '/dashboard/keuangan/export', reason: 'Mengunduh data DSPT atau tunggakan SPP ke Excel secara terpisah.' },
      { title: 'Pembayaran Siswa', href: '/dashboard/keuangan/transaksi', reason: 'Melacak seluruh riwayat kuitansi yang sudah diterbitkan.' },
    ],
  },
  {
    id: 'keuangan-dspt-nonaktif',
    domain: 'keuangan',
    featureId: 'keuangan-dspt',
    title: 'DSPT & SPP Siswa Nonaktif / Alumni',
    route: '/dashboard/keuangan/dspt/nonaktif',
    keywords: ['alumni', 'siswa keluar', 'nonaktif', 'tunggakan alumni', 'tagihan lulus'],
    summary: 'Pengelolaan target, pembayaran, dan bukti bayar DSPT maupun tunggakan SPP lama khusus bagi siswa berstatus lulus, pindah, atau keluar.',
    purpose: 'Memastikan tunggakan alumni atau siswa mutasi tetap bisa diselesaikan dan dicatat kuitansinya secara rapi tanpa bercampur dengan laporan penagihan siswa aktif.',
    roleNotes: [
      {
        roles: ['bendahara_komite', 'super_admin'],
        summary: 'Melihat daftar, memfilter per angkatan/status, memeriksa bukti bayar masuk, serta membuka Buku Besar Siswa untuk mencatat pelunasan alumni.',
      },
    ],
    workflows: [
      {
        id: 'lunasi-tagihan-alumni',
        title: 'Mencatat Pembayaran Tunggakan Siswa Lulus / Keluar',
        steps: [
          'Gunakan filter Angkatan atau kotak pencarian Nama/NISN untuk menemukan siswa nonaktif terkait.',
          'Klik baris siswa untuk membuka Buku Besar Siswa (mode Nonaktif), lalu gunakan Catat Bayar pada tab DSPT atau Tunggakan SPP.',
        ],
      },
    ],
    importantRules: [
      'Halaman ini khusus memproses siswa berstatus Lulus, Pindah, atau Keluar; tombol Kirim Notifikasi DSPT sengaja tidak tersedia di sini.',
      'Jika di tengah jalan status siswa berubah (misalnya dibatalkan status keluarnya oleh Admin TU), sistem menolak penyimpanan dan meminta Anda memuat ulang halaman agar tidak salah cakupan.',
      'Kelas yang tampil merujuk pada kelas terakhir siswa sebelum lulus/keluar.',
    ],
    troubleshooting: [
      {
        id: 'error-status-siswa-berpindah-scope',
        problem: 'Muncul peringatan "Status siswa sudah berpindah dari view ini. Muat ulang halaman."',
        cause: 'Siswa tersebut baru saja diaktifkan kembali statusnya di Data Induk Siswa sehingga tidak lagi masuk cakupan Nonaktif.',
        solution: [
          'Muat ulang halaman ini, lalu lanjutkan pengelolaan tagihan siswa tersebut di halaman Tagihan DSPT & SPP Siswa Aktif.',
        ],
        actionLink: { label: 'Buka DSPT Siswa Aktif', href: '/dashboard/keuangan/dspt' },
      },
      {
        id: 'butuh-kirim-notif-ke-alumni',
        problem: 'Tidak menemukan tombol Kirim Notifikasi DSPT di halaman Nonaktif.',
        cause: 'Pengiriman pengingat massal Portal Orang Tua hanya diperuntukkan bagi siswa berstatus aktif.',
        solution: [
          'Hubungi orang tua/alumni secara langsung menggunakan kontak yang tercatat pada Buku Induk siswa di menu Data Induk Siswa.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'DSPT & SPP Siswa Aktif', href: '/dashboard/keuangan/dspt', reason: 'Kembali ke daftar tagihan siswa yang masih aktif belajar.' },
      { title: 'Export Excel Keuangan', href: '/dashboard/keuangan/export', reason: 'Mengunduh daftar tunggakan siswa nonaktif secara terpisah.' },
    ],
  },
  {
    id: 'keuangan-siswa-detail',
    domain: 'keuangan',
    featureId: 'keuangan-dspt',
    title: 'Buku Besar Keuangan Siswa',
    route: '/dashboard/keuangan/siswa/[id]',
    keywords: ['buku besar siswa', 'catat bayar', 'keringanan', 'janji bayar', 'void transaksi', 'ubah tanggal bayar', 'spp-awal'],
    summary: 'Halaman transaksi keuangan satu siswa untuk mencatat pembayaran DSPT/SPP Lama, memberi keringanan, mencatat janji bayar, mencetak kuitansi, mengubah tanggal bayar, atau membatalkan (Void) transaksi.',
    purpose: 'Menjadi buku catatan lengkap kewajiban dan pembayaran seorang siswa secara transparan dan aman diaudit tanpa pernah menghapus riwayat secara permanen.',
    roleNotes: [
      {
        roles: ['bendahara_komite', 'super_admin'],
        summary: 'Mencatat pembayaran resmi (membuat kuitansi), memberi/membatalkan keringanan, mengatur janji bayar, mengubah tanggal masuk dana, dan melakukan Void transaksi.',
      },
    ],
    tabs: [
      { label: 'DSPT', description: 'Rincian target, total dibayar, keringanan, sisa DSPT, tombol Catat Bayar, Keringanan, Cetak Kuitansi Rekap, dan Janji Bayar.' },
      { label: 'Tunggakan SPP', description: 'Saldo awal tunggakan SPP terdahulu (hasil migrasi) lengkap dengan tombol Catat Bayar dan Edit nominal saldo awal.' },
      { label: 'Riwayat Transaksi', description: 'Seluruh daftar kuitansi siswa beserta aksi Cetak Ulang, Ubah Tanggal Bayar, dan Void (pembatalan resmi tanpa hapus data).' },
    ],
    workflows: [
      {
        id: 'catat-bayar-dspt-atau-spp',
        title: 'Mencatat Pembayaran Baru & Menerbitkan Kuitansi',
        steps: [
          'Pastikan siswa sudah memiliki target DSPT (jika masih "Belum Diinput", atur targetnya dulu di halaman daftar Tagihan DSPT & SPP).',
          'Klik Catat Bayar pada tab DSPT (atau di tab Tunggakan SPP), isi nominal dan metode (Tunai/Transfer).',
          'Jika uang diterima pada hari sebelumnya, ubah Tanggal Masuk Dana / Transfer agar masuk ke bulan BKU yang sesuai.',
          'Simpan; kuitansi resmi otomatis siap dicetak.',
        ],
      },
      {
        id: 'void-atau-ubah-tanggal',
        title: 'Membatalkan (Void) atau Mengoreksi Tanggal Transaksi',
        steps: [
          'Buka tab Riwayat Transaksi.',
          'Klik Ubah Tgl untuk memindahkan tanggal efektif bayar (wajib isi alasan minimal 3 karakter; tanggal catat asli tetap tersimpan untuk audit).',
          'Atau klik Void jika transaksi batal/salah input (wajib isi alasan; saldo terbayar otomatis dikurangi kembali tanpa menghapus jejak kuitansi).',
        ],
      },
    ],
    importantRules: [
      'Jika status DSPT masih Belum Diinput, tombol Catat Bayar, Keringanan, dan Cetak Kuitansi tidak aktif sampai target DSPT ditetapkan.',
      'Pada DSPT, pembayaran melebihi sisa otomatis menaikkan target DSPT; sebaliknya pada Tunggakan SPP Lama, pembayaran dibatasi maksimal sebesar sisa tunggakan.',
      'Baris transaksi berkode SPP-AWAL-... merupakan riwayat migrasi saldo awal lama sehingga tidak dapat dicetak ulang kuitansinya, diubah tanggalnya, maupun di-Void.',
      'Transaksi keuangan tidak pernah dihapus permanen; pembatalan resmi selalu melalui Void agar nomor urut kuitansi dan jejak audit terjaga.',
    ],
    troubleshooting: [
      {
        id: 'tombol-catat-bayar-mati',
        problem: 'Tombol Catat Bayar dan Keringanan pada tab DSPT tidak bisa diklik.',
        cause: 'Target DSPT siswa tersebut belum ditetapkan (status masih Belum Diinput).',
        solution: [
          'Kembali ke halaman Tagihan DSPT & SPP (atau Kasir Daftar Ulang jika siswa belum masuk kelas) untuk mengatur nominal target DSPT terlebih dahulu.',
        ],
        actionLink: { label: 'Buka Tagihan DSPT & SPP', href: '/dashboard/keuangan/dspt' },
      },
      {
        id: 'baris-spp-awal-tidak-bisa-void',
        problem: 'Tidak ada tombol Void atau Ubah Tanggal pada baris berawalan SPP-AWAL-.',
        cause: 'Baris tersebut adalah rekaman ringkasan saldo terbayar awal sebelum sistem keuangan baru digunakan (data migrasi).',
        solution: [
          'Jika perlu mengoreksi nominal saldo awal migrasi, buka tab Tunggakan SPP lalu klik tombol Edit pada kartu Tunggakan Awal.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Tagihan DSPT & SPP', href: '/dashboard/keuangan/dspt', reason: 'Kembali ke daftar tagihan semua siswa aktif.' },
      { title: 'Pembayaran Siswa', href: '/dashboard/keuangan/transaksi', reason: 'Melihat riwayat kuitansi lintas semua siswa.' },
    ],
  },
  {
    id: 'keuangan-transaksi',
    domain: 'keuangan',
    featureId: 'keuangan-transaksi',
    title: 'Pembayaran Siswa (Riwayat Kuitansi)',
    route: '/dashboard/keuangan/transaksi',
    keywords: ['kuitansi siswa', 'riwayat bayar', 'cetak ulang kuitansi', 'transaksi void', 'tanggal bayar'],
    summary: 'Daftar seluruh transaksi pembayaran DSPT dan Tunggakan SPP Lama lintas siswa untuk pencarian kuitansi cepat, koreksi tanggal bayar, dan cetak ulang kuitansi.',
    purpose: 'Memudahkan bendahara memeriksa uang masuk harian dari siswa berdasarkan tanggal bayar efektif dan mencetak ulang kuitansi tanpa harus membuka profil siswa satu per satu.',
    roleNotes: [
      {
        roles: ['bendahara_komite', 'super_admin'],
        summary: 'Melihat transaksi sah maupun void lintas angkatan, mencetak ulang kuitansi, mengubah tanggal masuk dana, dan melompat ke Buku Besar Siswa.',
      },
    ],
    workflows: [
      {
        id: 'cari-dan-cetak-kuitansi',
        title: 'Mencari & Mencetak Ulang Kuitansi Siswa',
        steps: [
          'Pilih kartu Angkatan di atas atau ketik nama siswa, NISN, maupun nomor kuitansi pada kotak pencarian.',
          'Jika ingin menyaring tanggal transaksi atau metode (Tunai/Transfer-QRIS), buka Tanggal & Metode.',
          'Klik ikon cetak pada baris transaksi yang masih Sah untuk mencetak ulang kuitansi.',
        ],
      },
    ],
    importantRules: [
      'Filter tanggal Dari–Sampai mengelompokkan transaksi berdasarkan tanggal efektif masuk dana (tanggal bayar), bukan tanggal saat admin mengetiknya jika dilakukan mundur tanggal.',
      'Pembatalan (Void) transaksi tidak dilakukan langsung di tabel ini; klik baris transaksi untuk membuka Buku Besar Siswa lalu batalkan dari tab Riwayat Transaksi.',
      'Baris migrasi lama berkode SPP-AWAL-... tidak memiliki tombol Ubah Tanggal.',
    ],
    troubleshooting: [
      {
        id: 'cari-tombol-void-di-pembayaran-siswa',
        problem: 'Tidak menemukan tombol Void / Batalkan di daftar Pembayaran Siswa.',
        cause: 'Pembatalan transaksi dipusatkan di Buku Besar Siswa agar bendahara sekaligus melihat dampak sisa tagihan anak tersebut.',
        solution: [
          'Klik baris siswa pada tabel ini untuk masuk ke Buku Besar Siswa, buka tab Riwayat Transaksi, lalu klik tombol Void pada transaksi yang dimaksud.',
        ],
      },
      {
        id: 'beda-tanggal-catat-dan-laporan',
        problem: 'Transaksi baru diinput hari ini, tetapi saat difilter tanggal hari ini malah tidak tampil.',
        cause: 'Saat mengonfirmasi/mencatat, Tanggal Masuk Dana diisi mundur (backdate) ke bulan atau hari sebelumnya.',
        solution: [
          'Sesuaikan rentang tanggal filter dengan Tanggal Bayar efektif yang diisi saat konfirmasi transaksi.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Laporan & BKU', href: '/dashboard/keuangan/laporan', reason: 'Mengunduh rekap pemasukan dan BKU bulanan resmi.' },
      { title: 'Tagihan DSPT & SPP', href: '/dashboard/keuangan/dspt', reason: 'Memeriksa bukti masuk baru atau status lunas siswa.' },
    ],
  },
  {
    id: 'keuangan-daftar-ulang',
    domain: 'keuangan',
    featureId: 'keuangan-daftar-ulang',
    title: 'Kasir Daftar Ulang PMB',
    route: '/dashboard/keuangan/daftar-ulang',
    keywords: ['kasir pmb', 'daftar ulang', 'siswa tanpa kelas', 'paket dspt', 'override nominal', 'preview kuitansi'],
    summary: 'Meja kasir khusus untuk menetapkan target DSPT awal dan menerima pembayaran daftar ulang siswa baru PMB yang belum masuk kelas.',
    purpose: 'Mempercepat layanan loket daftar ulang siswa baru dengan dukungan mode nominal default/paket, pratinjau kuitansi, serta pembaruan otomatis status daftar ulang PMB.',
    roleNotes: [
      {
        roles: ['bendahara_komite', 'super_admin'],
        summary: 'Melayani pembayaran di tab Kasir, mengatur target DSPT di tab Siswa Baru (bila mode Manual), dan mencetak ulang atau mem-Void transaksi di tab Riwayat.',
      },
    ],
    tabs: [
      { label: 'Kasir', description: 'Memilih siswa baru (berdasarkan nama/NISN/nomor PMB), menentukan target DSPT atau paket, input bayar sekarang, diskon, dan cetak kuitansi.' },
      { label: 'Siswa Baru', description: 'Daftar siswa aktif tanpa kelas. Pengeditan target langsung di tabel hanya tersedia bila pengaturan DSPT menggunakan mode Manual.' },
      { label: 'Riwayat', description: 'Riwayat transaksi DSPT lengkap dengan tombol cetak ulang dan Void (wajib isi alasan minimal 5 karakter).' },
    ],
    workflows: [
      {
        id: 'layani-daftar-ulang-pmb',
        title: 'Memproses Pembayaran Daftar Ulang Siswa Baru',
        steps: [
          'Pada tab Kasir, cari dan pilih nama calon siswa baru (pastikan sebelumnya sudah diproses Jadi Siswa di menu PMB).',
          'Periksa mode target yang berlaku (Manual, Nominal Default, atau Paket). Jika ingin mengubah target di luar paket/default, isi Alasan Override minimal 10 karakter (bila diizinkan di Pengaturan).',
          'Isi kolom Bayar Sekarang (isi 0 jika baru menetapkan target saja tanpa pembayaran tunai/transfer), pilih metode, dan atur Tanggal Masuk Dana jika berbeda.',
          'Klik Preview Kuitansi untuk memeriksa, lalu klik Simpan & Cetak Kuitansi.',
        ],
      },
    ],
    importantRules: [
      'Tab Kasir dan Siswa Baru HANYA menampilkan siswa berstatus Aktif yang BELUM ditempatkan di kelas mana pun.',
      'Begitu siswa sudah di-plot masuk ke Kelas 10 melalui Plotting & Kenaikan, ia otomatis keluar dari Kasir Daftar Ulang dan pengelolaannya berpindah ke Tagihan DSPT & SPP.',
      'Jika siswa belum membayar saat ini (Bayar Sekarang = 0), sistem hanya menyimpan target DSPT dan tidak mencetak kuitansi.',
      'Menyimpan target atau pembayaran di kasir ini otomatis menandai status daftar ulang di data PMB menjadi Selesai.',
    ],
    troubleshooting: [
      {
        id: 'siswa-baru-tidak-ada-di-kasir',
        problem: 'Siswa baru PMB tidak muncul saat dicari di tab Kasir Daftar Ulang.',
        cause: 'Kemungkinan siswa belum dikonversi lewat tombol Jadi Siswa di menu PMB, ATAU siswa tersebut sudah terlanjur dimasukkan ke dalam kelas.',
        solution: [
          'Jika siswa belum berstatus siswa aktif: buka menu PMB dan jalankan tombol Jadi Siswa terlebih dahulu.',
          'Jika siswa sudah masuk Kelas 10: kelola pembayarannya melalui menu Tagihan DSPT & SPP.',
        ],
        actionLink: { label: 'Cek Tagihan DSPT & SPP', href: '/dashboard/keuangan/dspt' },
      },
      {
        id: 'gagal-ubah-nominal-default-paket',
        problem: 'Tidak bisa mengubah nominal target DSPT atau ditolak saat menyimpan nominal khusus.',
        cause: 'Pengaturan DSPT Baru memakai mode Default atau Paket, dan opsi izin mengubah nominal belum aktif atau alasan override kurang dari 10 karakter.',
        solution: [
          'Isi Alasan Override minimal 10 karakter jika opsi ubah nominal diaktifkan, atau minta Bendahara/Admin mengaktifkannya di Pengaturan Komite tab Target DSPT Baru.',
        ],
        actionLink: { label: 'Buka Pengaturan Komite', href: '/dashboard/keuangan/pengaturan' },
      },
    ],
    relatedLinks: [
      { title: 'PMB (Penerimaan Baru)', href: '/dashboard/pmb', reason: 'Mengonversi pendaftar diterima menjadi siswa sebelum masuk ke kasir.' },
      { title: 'Pengaturan Komite', href: '/dashboard/keuangan/pengaturan', reason: 'Mengatur mode Manual, Nominal Default, atau Paket DSPT untuk kasir.' },
    ],
  },
  {
    id: 'keuangan-kas-keluar',
    domain: 'keuangan',
    featureId: 'keuangan-kas-keluar',
    title: 'Arus Kas & Pengeluaran',
    route: '/dashboard/keuangan/kas-keluar',
    keywords: ['arus kas', 'kas keluar', 'pemasukan lain', 'cetak kuitansi pengeluaran', 'belum dipetakan', 'saldo minus', 'pos rapbm'],
    summary: 'Pencatatan pemasukan non-siswa dan pengeluaran operasional di luar SPB, pemetaan sumber dana transaksi historis, pencetakan kuitansi pengeluaran, serta analitik arus kas.',
    purpose: 'Menjaga keterlacakan setiap rupiah uang masuk dan keluar per sumber dana (Kas Umum maupun per Angkatan) lengkap dengan bukti nota dan ikatan pagu RAPBM.',
    roleNotes: [
      {
        roles: ['bendahara_komite', 'super_admin'],
        summary: 'Mencatat pemasukan/pengeluaran manual, memetakan transaksi lama yang Belum Dipetakan, mencetak kuitansi pengeluaran, mengedit, dan membatalkan (Void) entri non-SPB.',
      },
    ],
    tabs: [
      { label: 'Daftar Transaksi', description: 'Daftar arus kas masuk dan keluar dengan kartu filter Sumber Dana per angkatan, pencarian lengkap, serta tombol Cetak Kuitansi, Edit, Petakan, dan Void.' },
      { label: 'Analitik Pemasukan', description: 'Ringkasan metrik dan grafik distribusi pemasukan kas.' },
      { label: 'Analitik Pengeluaran', description: 'Ringkasan metrik dan grafik pengeluaran berdasarkan kategori dan periode.' },
    ],
    workflows: [
      {
        id: 'catat-pengeluaran-manual',
        title: 'Mencatat Pengeluaran Manual & Mencetak Kuitansi Pengeluaran',
        steps: [
          'Klik Catat Pengeluaran di bagian kanan atas.',
          'Pilih Tanggal (maksimal hari ini), Kategori pengeluaran, dan Sumber Dana (Kas Umum atau Angkatan). Jika sumber dana adalah Angkatan 2026 ke atas, wajib memilih Pos RAPBM.',
          'Unggah bukti nota (foto maksimal 2 MB atau PDF maksimal 5 MB) jika ada lalu simpan.',
          'Klik Cetak Kuitansi pada notifikasi sukses atau langsung pada baris transaksi untuk mencetak kuitansi pengeluaran A4 (dengan opsi keterangan penerimaan barang dan lampiran).',
        ],
      },
      {
        id: 'petakan-transaksi-lama',
        title: 'Memetakan Transaksi Lama yang Belum Dipetakan',
        steps: [
          'Klik kartu Belum Dipetakan di bagian atas (atau spanduk pengingat transaksi historis).',
          'Klik tombol Petakan pada baris terkait lalu tentukan Sumber Dana dan Pos RAPBM yang sesuai.',
        ],
      },
    ],
    importantRules: [
      'Transaksi pengeluaran yang berasal dari pencairan SPB Komite TIDAK dapat dibuat manual, diedit, maupun di-Void dari Arus Kas; perubahannya wajib melalui menu Pengajuan & SPB Komite (tetapi kuitansi pengeluarannya tetap dapat dicetak dari sini).',
      'Pengeluaran yang menggunakan dana Angkatan 2026 atau lebih baru WAJIB dipetakan ke Pos RAPBM yang aktif.',
      'Secara bawaan, sistem menolak transaksi pengeluaran (atau pembatalan pemasukan) apabila saldo sumber dana tersebut tidak mencukupi (kecuali izin saldo minus dinyalakan untuk sumber dana itu di Pengaturan Komite).',
    ],
    troubleshooting: [
      {
        id: 'tidak-bisa-edit-void-spb-di-arus-kas',
        problem: 'Tidak bisa mengedit atau membatalkan (Void) suatu pengeluaran di Arus Kas karena muncul pesan "Koreksi pencairan ini melalui pengajuan SPB".',
        cause: 'Pengeluaran tersebut tercipta otomatis dari realisasi pencairan SPB Komite.',
        solution: [
          'Buka menu Pengajuan & SPB, cari SPB terkait, lalu gunakan tombol Ubah Data & Sumber Dana atau Koreksi / Batalkan Pencairan.',
        ],
        actionLink: { label: 'Buka Pengajuan & SPB', href: '/dashboard/komite/pengajuan' },
      },
      {
        id: 'ditolak-saldo-kurang',
        problem: 'Pengeluaran gagal disimpan karena pesan saldo sumber dana kurang.',
        cause: 'Saldo bersih untuk Kas Umum atau Angkatan tersebut lebih kecil dari nominal pengeluaran, dan opsi "Izinkan saldo minus" untuk sumber tersebut dalam kondisi mati.',
        solution: [
          'Pilih sumber dana lain yang saldonya mencukupi (atau pecah pembayaran jika menggunakan SPB).',
          'Jika memang diizinkan kas minus sementara, aktifkan terlebih dahulu centang Izinkan saldo minus di Pengaturan Komite tab Sumber Dana & Kategori Kas.',
        ],
        actionLink: { label: 'Buka Pengaturan Komite', href: '/dashboard/keuangan/pengaturan' },
      },
    ],
    relatedLinks: [
      { title: 'Pengajuan & SPB Komite', href: '/dashboard/komite/pengajuan', reason: 'Mengelola pencairan dan koreksi pengeluaran yang bersumber dari SPB.' },
      { title: 'Laporan & BKU', href: '/dashboard/keuangan/laporan', reason: 'Mengunduh Buku Kas Umum resmi bulanan PDF/Excel.' },
    ],
  },
  {
    id: 'keuangan-laporan',
    domain: 'keuangan',
    featureId: 'keuangan-laporan',
    title: 'Laporan & BKU Resmi',
    route: '/dashboard/keuangan/laporan',
    keywords: ['bku', 'buku kas umum', 'laporan bulanan', 'saldo awal', 'rekap kustom', 'tunggakan', 'tanda tangan bku'],
    summary: 'Laporan posisi kas madrasah beserta unduhan Buku Kas Umum (BKU) resmi bulanan dalam format PDF dan Excel serta rincian pemasukan, pengeluaran, rekap angkatan, dan daftar tunggakan.',
    purpose: 'Menyajikan laporan pertanggungjawaban keuangan yang seragam antara tampilan layar, file PDF, dan file Excel dengan pilihan sumber saldo awal serta blok pengesahan pejabat.',
    roleNotes: [
      {
        roles: ['bendahara_komite', 'super_admin'],
        summary: 'Melihat seluruh rincian kas lintas sumber dana, mencetak Rekap Kustom sesuai filter layar, dan mengunduh BKU Resmi bulanan PDF/Excel.',
      },
    ],
    tabs: [
      { label: 'Pemasukan', description: 'Daftar uang masuk (DSPT, SPP Lama, dan pemasukan manual) sesuai rentang tanggal bayar efektif dan filter sumber.' },
      { label: 'Pengeluaran', description: 'Daftar pengeluaran kas komite (manual maupun SPB) dalam periode terpilih.' },
      { label: 'Rekap per Angkatan', description: 'Ringkasan penerimaan, pengeluaran, dan sisa saldo masing-masing sumber dana angkatan.' },
      { label: 'Daftar Tunggakan', description: 'Daftar siswa yang masih memiliki sisa tagihan DSPT dan tunggakan SPP.' },
    ],
    workflows: [
      {
        id: 'unduh-bku-resmi',
        title: 'Mengunduh Buku Kas Umum (BKU) Resmi Bulanan',
        steps: [
          'Klik tombol Unduh BKU Resmi (PDF / Excel) di bagian atas halaman.',
          'Pilih Bulan laporan, Sumber Dana (atau Semua), cakupan transaksi, serta metode Saldo Awal (Kumulatif otomatis sebelum bulan, Input manual, atau Saldo bulanan tersimpan).',
          'Atur susunan Excel (4 sheet lengkap, 1 sheet panjang, atau Ringkasan + BKU) dan pejabat penandatangan, lalu unduh PDF atau Excel.',
        ],
      },
      {
        id: 'cetak-rekap-kustom',
        title: 'Mencetak Rekap Kustom Lintas Tanggal',
        whenToUse: 'Jika membutuhkan laporan periode bebas (misalnya per minggu atau per semester, bukan 1 bulan kalender).',
        steps: [
          'Atur Tanggal Awal–Akhir dan filter lain pada bilah filter di layar.',
          'Klik Cetak Rekap Kustom, pilih orientasi serta bagian yang ingin dicetak, lalu cetak/simpan PDF.',
        ],
      },
    ],
    importantRules: [
      'Unduh BKU Resmi selalu disusun per bulan kalender dan tidak memasukkan transaksi yang sudah dibatalkan (Void).',
      'Transaksi yang dicatat mundur tanggal (backdate) masuk ke laporan bulan sesuai Tanggal Bayar efektifnya, disertai penanda tanggal pencatatan aslinya.',
      'Jika Anda memfilter satu Angkatan saja, SPB yang didanai patungan dari beberapa angkatan hanya dihitung sebesar porsi angkatan yang Anda pilih.',
    ],
    troubleshooting: [
      {
        id: 'perbedaan-cetak-kustom-vs-bku',
        problem: 'Bingung memilih antara Cetak Rekap Kustom dan Unduh BKU Resmi.',
        cause: 'Keduanya memiliki fungsi laporan yang berbeda.',
        solution: [
          'Gunakan Unduh BKU Resmi (PDF / Excel) untuk laporan bulanan formal bersaldo awal-akhir dan tanda tangan resmi Bendahara, Ketua Komite, dan Kepala Madrasah.',
          'Gunakan Cetak Rekap Kustom bila Anda perlu mencetak data tepat sesuai rentang tanggal acak dan filter yang sedang tampil di layar.',
        ],
      },
      {
        id: 'saldo-awal-bku-tidak-sesuai',
        problem: 'Saldo awal pada BKU Resmi ingin mengikuti saldo penutupan catatan fisik sebelumnya.',
        cause: 'Mode saldo awal bawaan memakai hitungan kumulatif otomatis dari seluruh transaksi sebelum bulan laporan.',
        solution: [
          'Pada dialog Unduh BKU Resmi, ubah Sumber Saldo Awal ke Input Manual atau atur Saldo Awal Bulanan tersimpan di Pengaturan Komite.',
        ],
        actionLink: { label: 'Buka Pengaturan Komite', href: '/dashboard/keuangan/pengaturan' },
      },
    ],
    relatedLinks: [
      { title: 'Pengaturan Komite', href: '/dashboard/keuangan/pengaturan', reason: 'Mengatur metode saldo awal bawaan, nomor bukti kas, dan nama penandatangan BKU.' },
      { title: 'Arus Kas', href: '/dashboard/keuangan/kas-keluar', reason: 'Memeriksa dan memetakan transaksi sebelum menutup BKU bulanan.' },
    ],
  },
  {
    id: 'keuangan-export',
    domain: 'keuangan',
    featureId: 'keuangan-export',
    title: 'Export Excel Keuangan',
    route: '/dashboard/keuangan/export',
    keywords: ['export excel', 'unduh dspt', 'unduh spp', 'kolom kustom', 'alumni vs aktif'],
    summary: 'Halaman khusus untuk mengekspor rekap tagihan DSPT dan sisa tunggakan SPP ke format Excel (.xlsx) secara terpisah antara Siswa Aktif dan Siswa Nonaktif.',
    purpose: 'Memungkinkan bendahara mengunduh data tagihan dengan pilihan cakupan (semua data, per kelas, per angkatan) dan kolom yang bisa dipilih sesuai kebutuhan rapat atau pelaporan.',
    roleNotes: [
      {
        roles: ['bendahara_komite', 'super_admin'],
        summary: 'Mengunduh file Excel DSPT atau Tunggakan SPP dengan pemisahan ketat antara Siswa Aktif dan Siswa Nonaktif.',
      },
    ],
    workflows: [
      {
        id: 'export-excel-keuangan',
        title: 'Mengunduh Rekap DSPT atau Tunggakan SPP ke Excel',
        steps: [
          'Pilih kartu Siswa Aktif atau kartu Siswa Nonaktif sesuai data yang dibutuhkan.',
          'Pilih Sumber Data (DSPT atau SPP) dan Cakupan (Semua data, Per kelas, atau Per angkatan).',
          'Centang kolom-kolom yang ingin disertakan, lalu klik tombol unduh Excel.',
        ],
      },
    ],
    importantRules: [
      'Data Siswa Aktif dan Siswa Nonaktif/Alumni dipisahkan agar jumlah piutang siswa aktif tidak tercampur dengan tunggakan alumni.',
      'Ekspor DSPT menyertakan seluruh siswa pada cakupan tersebut (termasuk yang sudah lunas maupun belum diinput targetnya), sedangkan ekspor SPP HANYA menyertakan siswa yang masih memiliki sisa tunggakan SPP lama.',
    ],
    troubleshooting: [
      {
        id: 'export-spp-lebih-sedikit',
        problem: 'Saat memilih sumber data SPP, jumlah baris Excel jauh lebih sedikit daripada jumlah siswa di madrasah.',
        cause: 'Ekspor SPP memang hanya memuat siswa yang masih memiliki sisa tunggakan SPP lama belum lunas.',
        solution: [
          'Jika ingin mengunduh daftar lengkap seluruh siswa beserta status pembayaran tagihan, pilih Sumber Data DSPT.',
        ],
      },
      {
        id: 'ingin-ekspor-gabungan-sesuai-filter-dspt',
        problem: 'Ingin mengekspor tepat seperti hasil pencarian yang sedang difilter di tabel.',
        cause: 'Di halaman DSPT sudah tersedia tombol Export Excel yang langsung mengikuti filter aktif.',
        solution: [
          'Atur filter yang diinginkan di halaman Tagihan DSPT & SPP lalu klik tombol Export Excel di bilah atas tabel.',
        ],
        actionLink: { label: 'Buka Tagihan DSPT & SPP', href: '/dashboard/keuangan/dspt' },
      },
    ],
    relatedLinks: [
      { title: 'Tagihan DSPT & SPP', href: '/dashboard/keuangan/dspt', reason: 'Mengelola data dan mengekspor langsung sesuai filter tabel.' },
    ],
  },
  {
    id: 'keuangan-pengaturan',
    domain: 'keuangan',
    featureId: 'keuangan-pengaturan',
    title: 'Pengaturan Komite',
    route: '/dashboard/keuangan/pengaturan',
    keywords: ['rekening komite', 'qris', 'target dspt baru', 'saldo minus', 'kategori kas', 'penomoran bukti', 'penandatangan bku'],
    summary: 'Pusat konfigurasi Rekening & QRIS per tingkat (10/11/12), mode target DSPT kasir daftar ulang, izin saldo minus & saldo awal per sumber dana, kategori kas, serta pengaturan BKU.',
    purpose: 'Menyesuaikan nomor rekening tujuan orang tua di Portal Orang Tua, aturan kasir daftar ulang, kebijakan saldo kas, dan pejabat penandatangan laporan BKU.',
    roleNotes: [
      {
        roles: ['bendahara_komite', 'super_admin'],
        summary: 'Mengelola rekening bank & QRIS per tingkat, pengaturan target DSPT kasir, izin saldo minus, saldo awal bulanan, kategori kas, dan penandatangan BKU.',
      },
    ],
    tabs: [
      { label: 'Rekening & QRIS', description: 'Menambah/mengubah rekening transfer serta mengunggah gambar QRIS terpisah untuk Kelas 10, 11, dan 12, plus nomor WhatsApp komite.' },
      { label: 'Target DSPT Baru', description: 'Mengatur mode pengisian di Kasir Daftar Ulang (Manual, Nominal Default, atau Paket) serta izin ubah nominal dengan alasan.' },
      { label: 'Sumber Dana & Kategori Kas', description: 'Mengatur izin saldo minus per angkatan/Kas Umum, Saldo Awal Bulanan per sumber dana, dan nama/urutan jenis Pemasukan/Pengeluaran.' },
      { label: 'Laporan BKU & Penandatangan', description: 'Mengatur metode saldo awal BKU bawaan, mode nomor bukti kas (otomatis/manual), jumlah tanda tangan, serta nama Bendahara, Ketua Komite, dan Kepala Madrasah.' },
    ],
    workflows: [
      {
        id: 'atur-rekening-qris-per-tingkat',
        title: 'Mengatur Rekening Bank & QRIS untuk Portal Orang Tua',
        steps: [
          'Pada tab Rekening & QRIS, pilih tingkat kelas terlebih dahulu (Kelas 10, Kelas 11, atau Kelas 12).',
          'Tambahkan atau aktifkan rekening bank tujuan untuk tingkat tersebut; jika ingin memakai QRIS, unggah gambar QR Code terlebih dahulu sebelum mencentang Tampilkan QRIS di Portal Orang Tua.',
          'Isi Nomor WhatsApp komite (berlaku untuk semua tingkat) lalu klik Simpan Pengaturan.',
        ],
      },
      {
        id: 'izinkan-saldo-minus',
        title: 'Mengatur Izin Saldo Minus atau Saldo Awal Sumber Dana',
        steps: [
          'Buka tab Sumber Dana & Kategori Kas.',
          'Centang atau lepas centang Izinkan saldo minus pada Kas Umum atau Angkatan tertentu (tersimpan otomatis disertai log audit).',
          'Di panel sebelahnya, Anda dapat menetapkan Saldo Awal Bulanan per sumber dana termasuk untuk kelompok Belum Dipetakan.',
        ],
      },
    ],
    importantRules: [
      'Rekening dan QRIS diatur terpisah per tingkat (Kelas 10, 11, 12); orang tua di Portal Orang Tua otomatis melihat tujuan transfer sesuai tingkat kelas anaknya saat ini.',
      'QRIS tidak bisa diaktifkan selama gambar QR Code untuk tingkat tersebut belum diunggah.',
      'Setiap kategori Pemasukan maupun Pengeluaran harus selalu menyisakan minimal 1 jenis yang aktif dan tidak boleh bernama sama.',
      'Penunjukan Verifikator Aktif dan Ketua Komite penandatangan pada dokumen SPB tidak diatur di sini, melainkan di menu Pengajuan & SPB tab Pengaturan Pengaju oleh Super Admin.',
    ],
    troubleshooting: [
      {
        id: 'qris-tidak-muncul-di-portal-ortu',
        problem: 'Sudah mengunggah gambar QRIS atau mengatur rekening, tetapi tidak muncul di Portal Orang Tua siswa Kelas 11.',
        cause: 'Rekening/QRIS baru diatur pada tab Kelas 10 saja dan belum diisi untuk Kelas 11, atau centang "Tampilkan QRIS" belum diaktifkan.',
        solution: [
          'Pilih tombol Kelas 11 pada tab Rekening & QRIS, pastikan rekening aktif/gambar QRIS sudah diunggah untuk Kelas 11, lalu simpan.',
        ],
      },
      {
        id: 'cari-pengaturan-verifikator-spb',
        problem: 'Mencari pengaturan siapa Verifikator Aktif atau Ketua Penandatangan SPB di Pengaturan Komite.',
        cause: 'Pengaturan penandatangan dan verifikator alur Pengajuan SPB dipisahkan agar hanya dikelola oleh Super Admin.',
        solution: [
          'Pada tab Laporan BKU & Penandatangan di halaman ini, klik kartu pintasan Buka Pengaturan SPB (atau buka Pengajuan & SPB > tab Pengaturan Pengaju sebagai Super Admin).',
        ],
        actionLink: { label: 'Buka Pengajuan & SPB', href: '/dashboard/komite/pengajuan?tab=settings' },
      },
    ],
    relatedLinks: [
      { title: 'Kasir Daftar Ulang', href: '/dashboard/keuangan/daftar-ulang', reason: 'Menggunakan pengaturan mode Manual/Default/Paket dari halaman ini.' },
      { title: 'Laporan & BKU', href: '/dashboard/keuangan/laporan', reason: 'Menggunakan pengaturan saldo awal bawaan dan pejabat penandatangan BKU.' },
    ],
  },
  {
    id: 'keuangan-rapbm',
    domain: 'keuangan',
    featureId: 'keuangan-rapbm',
    title: 'RAPBM & Pagu Komite',
    route: '/dashboard/keuangan/rapbm',
    keywords: ['rapbm', 'pagu komite', 'apbn', 'impor excel rapbm', 'terbitkan versi', 'aktifkan pagu', 'catatan angka', 'tanda strip'],
    summary: 'Pengelolaan dokumen RAPBM tahunan per angkatan (Anggaran Komite sebagai operasional utama dan Info APBN sebagai referensi baca saja) lengkap dengan kontrol pagu SPB.',
    purpose: 'Menjadikan dokumen RAPBM resmi sebagai batas pagu belanja yang memantau dana terkunci SPB dan realisasi cair di setiap pos anggaran Komite.',
    roleNotes: [
      {
        roles: ['bendahara_komite', 'super_admin'],
        summary: 'Mengimpor draft Excel RAPBM (maks 6 MB), mengakui Catatan Angka, menerbitkan versi dokumen, mengonfirmasi & mengaktifkan Pagu Komite, serta merevisi pagu melalui impor versi baru.',
      },
      {
        roles: ['ketua_komite', 'anggota_komite', 'kepsek'],
        summary: 'Membaca versi RAPBM yang sudah terbit dan arsip versi terdahulu beserta serapan pagu per pos (tidak melihat draft yang belum diterbitkan).',
      },
    ],
    tabs: [
      { label: 'Pagu Komite', description: 'Menampilkan 4 ringkasan pagu (Total Pagu, Terkunci SPB, Realisasi Cair, Sisa Tersedia), rincian pemakaian tiap pos, dan tombol Konfirmasi/Aktifkan Pagu.' },
      { label: 'Anggaran Komite', description: 'Rincian Belanja dan Pendapatan Komite lengkap dengan volume, satuan, dan kode akun langsung di tabel.' },
      { label: 'Info APBN', description: 'Data rencana anggaran APBN sebagai informasi referensi saja (hanya baca, tidak memengaruhi kas atau pengeluaran Komite).' },
      { label: 'Dokumen Gabungan', description: 'Tampilan lengkap struktur Excel gabungan antara pos Komite dan APBN.' },
    ],
    workflows: [
      {
        id: 'impor-terbit-aktifkan-rapbm',
        title: 'Mengimpor, Menerbitkan, & Mengaktifkan Pagu RAPBM Baru (2 Tahap)',
        roles: ['bendahara_komite', 'super_admin'],
        steps: [
          'Klik Impor Versi Baru, pilih Angkatan sumber dana (2026 ke atas) dan unggah file Excel RAPBM maksimal 6 MB.',
          'Periksa isi draft dan panel Catatan Angka (selisih hitung Excel ditampilkan apa adanya tanpa diubah otomatis); jika ada catatan, centang kotak pengakuan sebelum klik Terbitkan versi ini.',
          'Pada tab Pagu Komite, klik Konfirmasi Pagu untuk Pemetaan terlebih dahulu (saat ini statusnya Menunggu Aktivasi agar transaksi lama bisa dipetakan dulu).',
          'Setelah seluruh SPB dan pengeluaran Arus Kas angkatan tersebut dipetakan posnya, centang kotak rekonsiliasi lalu klik Aktifkan Pagu Operasional.',
        ],
      },
    ],
    importantRules: [
      'Versi RAPBM yang sudah diterbitkan bersifat tetap (tidak bisa diedit atau dihapus). Jika ada revisi anggaran, impor Excel versi baru agar versi lama tersimpan sebagai Arsip dan sisa pagu berlanjut.',
      'Aktifkan Pagu Operasional tahap pertama akan ditolak sistem jika masih ada SPB aktif atau pengeluaran Arus Kas pada angkatan tersebut yang belum dipetakan posnya.',
      'Pos yang murni berasal dari APBN (pagu Komite Rp 0) otomatis disaring dari daftar operasional Pagu Komite serta dropdown pilihan Pos RAPBM di SPB dan Arus Kas.',
      'Tanda strip (—) berarti sel pada Excel memang kosong, bukan bernilai Rp 0.',
    ],
    troubleshooting: [
      {
        id: 'gagal-aktifkan-pagu-rapbm',
        problem: 'Muncul penolakan saat hendak menekan tombol Aktifkan Pagu Operasional.',
        cause: 'Masih ada pengajuan SPB yang disetujui atau transaksi pengeluaran di Arus Kas untuk angkatan tersebut yang belum dipetakan ke Pos RAPBM.',
        solution: [
          'Buka Arus Kas pada tab Daftar Transaksi > kartu Belum Dipetakan, serta Pengajuan & SPB > tab SPB Disetujui, lalu petakan seluruh transaksi lama yang masih kosong posnya sebelum mengaktifkan pagu.',
        ],
        actionLink: { label: 'Buka Arus Kas', href: '/dashboard/keuangan/kas-keluar' },
      },
      {
        id: 'pos-apbn-tidak-muncul-di-dropdown',
        problem: 'Sebagian pos belanja dari dokumen RAPBM tidak muncul di dropdown Pos RAPBM saat review SPB.',
        cause: 'Pos tersebut merupakan pos khusus APBN dengan pagu Komite Rp 0 sehingga disembunyikan dari daftar operasional Komite.',
        solution: [
          'Periksa di tab Pagu Komite pada lipatan "Pos khusus APBN (Rp 0)" atau tab Info APBN; pengeluaran Komite hanya dapat dibebankan ke pos yang memiliki alokasi anggaran Komite.',
        ],
      },
    ],
    relatedLinks: [
      { title: 'Pengajuan & SPB Komite', href: '/dashboard/komite/pengajuan', reason: 'Mengalokasikan belanja ke pos RAPBM dan memantau dana terkunci.' },
      { title: 'Arus Kas', href: '/dashboard/keuangan/kas-keluar', reason: 'Memetakan pengeluaran historis sebelum aktivasi pagu.' },
    ],
  },
  {
    id: 'komite-pengajuan',
    domain: 'keuangan',
    featureId: 'komite-pengajuan',
    title: 'Pengajuan & SPB Komite',
    route: '/dashboard/komite/pengajuan',
    keywords: ['spb', 'edit spb', 'ubah spb', 'pengajuan dana', 'verifikator', 'lembar persetujuan', 'pencairan spb', 'ubah sumber dana', 'kuitansi pengeluaran', 'laporan kegiatan'],
    summary: 'Siklus penuh pengajuan dana kegiatan ke Komite: cetak lembar persetujuan fisik, review Bendahara & Verifikator, penerbitan SPB, pencairan, koreksi pasca-ACC, hingga kuitansi pengeluaran.',
    purpose: 'Menertibkan pengajuan pencairan dana Komite melalui alur persetujuan berjenjang yang mengunci pagu RAPBM dan otomatis terhubung ke Arus Kas.',
    roleNotes: [
      {
        roles: ['super_admin'],
        summary: 'Dapat mengajukan, melihat semua pengajuan, membantu review tahap mana saja, membatalkan/mengoreksi SPB, serta mengatur Verifikator Aktif, Ketua Penandatangan SPB, dan pengaju tambahan di tab Pengaturan Pengaju.',
      },
      {
        roles: ['bendahara_komite'],
        summary: 'Mereview tahap Bendahara (mengisi Nomor SPB, Penerima, Tahun Anggaran, Rincian, Sumber Dana & Pos RAPBM), mencatat pencairan SPB, mengubah data/sumber dana pasca-ACC, membatalkan pencairan/SPB, serta menandai Laporan Kegiatan diterima.',
      },
      {
        roles: ['anggota_komite'],
        summary: 'Melihat semua SPB Disetujui; khusus satu anggota yang dipilih sebagai Verifikator Aktif berwenang memberi persetujuan akhir SPB (tidak dapat mereview pengajuannya sendiri).',
      },
      {
        roles: ['ketua_komite'],
        summary: 'Berperan sebagai pejabat penandatangan resmi pada dokumen cetak SPB (tidak melakukan klik persetujuan di aplikasi).',
      },
      {
        roles: ['kepsek'],
        summary: 'Dapat membuat pengajuan dan memantau seluruh pengajuan lintas madrasah, namun tidak melakukan klik persetujuan di alur SPB.',
      },
      {
        roles: ['wakamad', 'pembina_ekstrakurikuler'],
        summary: 'Mencetak Lembar Persetujuan sebelum pengajuan, membuat draft/mengirim pengajuan, mengunggah revisi PDF, dan mencetak SPB pengajuannya.',
      },
    ],
    tabs: [
      { label: 'Pengajuan Saya', description: 'Daftar pengajuan yang Anda buat beserta panduan singkat alur.' },
      { label: 'Perlu Direview', description: 'Khusus peninjau: antrean pengajuan yang menunggu tindakan Bendahara atau Verifikator Aktif.' },
      { label: 'SPB Disetujui', description: 'Daftar SPB terbit dengan filter Sumber Dana, status Belum Dicairkan, dan status penerimaan Laporan Kegiatan.' },
      { label: 'Riwayat Review', description: 'Pengajuan yang sudah selesai Anda putuskan pada tahap review.' },
      { label: 'Semua Pengajuan', description: 'Mencari pengajuan termasuk yang berstatus Ditolak sesuai cakupan peran Anda.' },
      { label: 'Pengaturan Pengaju', description: 'Khusus Super Admin: menetapkan 1 Verifikator Aktif, 1 Ketua Komite penandatangan SPB, dan menambah hak pengaju khusus.' },
    ],
    workflows: [
      {
        id: 'buat-pengajuan-komite',
        title: 'Mengajukan Dana Komite Baru',
        roles: ['super_admin', 'kepsek', 'wakamad', 'pembina_ekstrakurikuler', 'bendahara_komite'],
        steps: [
          'Klik Cetak Lembar Persetujuan terlebih dahulu untuk meminta tanda tangan basah Bendahara BOS dan Kepala Madrasah pada berkas fisik (diserahkan langsung ke Bendahara Komite tanpa perlu diunggah).',
          'Klik Buat Pengajuan, isi judul, uraian, rincian pengeluaran (1–10 baris), dan unggah dokumen PDF (maksimal 10 file, total maksimal 6 MB).',
          'Klik Kirim ke Bendahara (pengajuan yang sudah pernah dikirim tidak dapat dihapus, hanya bisa direvisi atau dibatalkan oleh reviewer).',
        ],
      },
      {
        id: 'review-dan-cairkan-spb',
        title: 'Memproses Review Bendahara, Verifikator, & Pencairan SPB',
        roles: ['bendahara_komite', 'anggota_komite', 'super_admin'],
        steps: [
          'Tahap Bendahara: buka pengajuan di Perlu Direview, tetapkan Nomor SPB, Penerima, Tahun Anggaran, Sumber Dana dan Pos RAPBM lalu klik Setujui (menunggu Verifikator).',
          'Tahap Verifikator Aktif: periksa pengajuan lalu klik Setujui untuk menerbitkan SPB resmi dan mengunci pagu RAPBM.',
          'Pencairan oleh Bendahara: buka SPB terbit lalu klik Catat Pencairan SPB, pilih tanggal, metode, dan unggah foto/PDF bukti serah terima dana (wajib).',
          'Setelah SPB disetujui, Anda dapat mencetak SPB 3 penandatangan maupun Cetak Kuitansi Pengeluaran otomatis kapan saja.',
        ],
      },
    ],
    importantRules: [
      'Alur persetujuan berjalan: Bendahara → Verifikator Aktif (anggota komite) → SPB Terbit. Ketua Komite dan Kepala Madrasah tidak melakukan klik persetujuan di aplikasi.',
      'Jika pengajuan dikembalikan dengan status Perlu Revisi, tombol Kirim ke Bendahara terkunci sampai pengaju mengklik Upload Revisi dan mengunggah dokumen PDF versi terbaru.',
      'Verifikator Aktif tidak dapat menyetujui SPB sebelum Super Admin menetapkan Verifikator Aktif dan Ketua Komite penandatangan SPB di tab Pengaturan Pengaju.',
      'KOREKSI PASCA-ACC: Bendahara dan Super Admin tetap dapat mengubah Nomor SPB, Penerima, Tahun Anggaran, Rincian Nominal, maupun Sumber Dana & Pos RAPBM setelah SPB disetujui — bahkan setelah dicairkan — lewat tombol Ubah Data & Sumber Dana (otomatis memperbarui pagu RAPBM dan Arus Kas dengan catatan alasan wajib).',
    ],
    troubleshooting: [
      {
        id: 'tidak-bisa-kirim-ulang-revisi-spb',
        problem: 'Pengajuan berstatus Perlu Revisi, sudah mengedit teks, tetapi tombol Kirim ke Bendahara masih mati.',
        cause: 'Alur revisi mewajibkan pengaju mengunggah ulang berkas PDF revisi sebagai versi dokumen baru.',
        solution: [
          'Buka rincian pengajuan lalu klik tombol Upload Revisi di bilah bawah, unggah dokumen PDF perbaikan Anda, barulah tombol Kirim ke Bendahara aktif kembali.',
        ],
      },
      {
        id: 'ketua-atau-kepsek-tidak-bisa-approve',
        problem: 'Ketua Komite atau Kepala Madrasah tidak melihat tombol Setujui pada pengajuan masuk.',
        cause: 'Pada alur v2 saat ini, peninjauan di aplikasi dilakukan oleh Bendahara dan satu Verifikator Aktif dari unsur anggota komite; Ketua Komite tercantum sebagai penandatangan resmi pada cetakan SPB.',
        solution: [
          'Pastikan Super Admin sudah menetapkan Verifikator Aktif dan Ketua Komite penandatangan pada tab Pengaturan Pengaju, lalu minta Verifikator Aktif meninjau antrean di tab Perlu Direview.',
        ],
      },
      {
        id: 'cara-ubah-sumber-dana-spb-cair',
        problem: 'SPB sudah terlanjur disetujui atau dicairkan, ternyata rincian, sumber dana angkatan, atau pos RAPBM-nya perlu diedit.',
        cause: 'Edit atau perubahan SPB yang sudah disetujui dan cair tidak dilakukan di Arus Kas, melainkan langsung di Pengajuan & SPB.',
        solution: [
          'Buka detail SPB di halaman ini (Pengajuan & SPB) dengan akun Bendahara Komite atau Super Admin, lalu tekan tombol Ubah Data & Sumber Dana (atau Koreksi / Batalkan Pencairan jika hendak membatalkan realisasi kasnya).',
        ],
      },
    ],
    relatedLinks: [
      { title: 'RAPBM & Pagu Komite', href: '/dashboard/keuangan/rapbm', reason: 'Mengaktifkan pagu dan memantau pos anggaran yang terkunci SPB.' },
      { title: 'Arus Kas', href: '/dashboard/keuangan/kas-keluar', reason: 'Melihat catatan otomatis kas keluar hasil pencairan SPB dan memetakan SPB historis.' },
    ],
  },
]
