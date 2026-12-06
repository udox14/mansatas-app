from __future__ import annotations

import copy
import hashlib
import json
import os
import subprocess
import zipfile
from pathlib import Path

from docx import Document
from docx.table import _Row


ROOT = Path.cwd()
TEMP_DIR = ROOT / ".docx_work"
REPORT_SOURCE = ROOT / "Laporan_Bulanan_Oktober_2026_MANSATAS.docx"
PROPOSAL_SOURCE = ROOT / "Proposal_Pengajuan_Anggaran_November_2026_MANSATAS.docx"
REPORT_OUTPUT = ROOT / "Laporan_Bulanan_November_2026_MANSATAS.docx"
PROPOSAL_OUTPUT = ROOT / "Proposal_Pengajuan_Anggaran_Desember_2026_MANSATAS.docx"
REPORT_SHA = "269f61b6bfa7c7c5093097437946855ab7c931ffd01b777b513b62ce8de00a39"
PROPOSAL_SHA = "3572c636aec5d0314aff9fc8dadf29cb258e758d1cfc1a3d7f26dc947f5b8978"
EXPECTED_SUBTOTALS = [1_988_000, 1_325_000, 1_657_000, 250_000, 5_220_000]


AREA_ROWS = [
    ("Kehadiran dan koreksi absensi", "Pengajuan/koreksi, peninjauan, notifikasi hasil, rekap, serta hasil cetak kehadiran disempurnakan.", "18c58ca, 8eb2679, aca7d5a, bc8776e, ebc8472, 682663f, 05d5f3f"),
    ("Guru dan pengelolaan cuti", "Alur cuti guru, periode cuti, pemantauan penugasan, dan kaitan dengan agenda/kehadiran diperluas.", "59e6ab0, 42f483c, 7b4fd06"),
    ("Portal orang tua dan notifikasi", "Pemantauan login, bagian psikotes dan biodata, pengingat DSPT, serta pengaturan pembayaran per tingkat dikembangkan.", "68bc0c4, 6e18698, 709884e"),
    ("Komite dan dokumen persetujuan", "Pembuatan lembar persetujuan, pengaturan alur SPB, validasi sumber dana historis, dan bukti pembayaran diperbarui.", "cd5a34c, 4230887, f9eca9c, ce80f71, 431a3be, 8ec8faf"),
    ("RAPBM dan operasional keuangan", "Publikasi per kelompok, metrik dashboard, pemisahan tab Komite/APBN, serta validasi dan kuitansi ditingkatkan.", "380b3f8, 56b2121, 5b6b574, d6c4e2e, 4e9cf35, 8ec8faf"),
    ("Disiplin dan data siswa", "Riwayat lintas periode akademik, urutan pemantauan, catatan penanganan, serta pengujian komponen siswa diperbarui.", "959bd9e, 0561666, 5640bc6, b6b6eba, 4630859"),
    ("Portal pendidikan lanjutan dan komunikasi", "Pemuatan data bertahap, sinkronisasi komunikasi orang tua, dan penjadwalan tugas latar belakang ditata ulang.", "dcb2460, 709884e"),
    ("RPPM dan laporan pembelajaran", "Lampiran RPPM dan pilihan pencetakan laporan Tahfidz dikembangkan.", "f47d010, 125b218"),
    ("Monitoring agenda dan rekap semester", "Ringkasan statistik semester, mode cetak, pengurutan perhatian, footer tanggal, dan cetak rekap absensi diperbaiki.", "ebc8472, 682663f, 05d5f3f"),
    ("Runtime, keamanan, dan kompatibilitas", "Batas parameter D1, kebijakan keamanan, pemrosesan cron Worker, dependensi PDF, serta dokumentasi sistem diperbarui.", "9d36f1d, 7b4fd06, dcb2460, d6c4e2e, 431a3be, 3f2cb2b"),
]


ACTIVITY_ROWS = [
    ("Kuitansi SPB", "Memulihkan tampilan halaman bukti SPB tanpa penanda draf.", "cd5a34c"),
    ("Pengaturan pembayaran Komite", "Menambahkan pengaturan rekening pembayaran dan QRIS berdasarkan tingkat/kelas.", "6e18698"),
    ("Pemeriksaan keamanan QRIS", "Memperbaiki kasus false positive pada pengujian pengaturan QRIS.", "9d36f1d"),
    ("Lembar persetujuan proposal", "Menambahkan pembuatan lembar persetujuan untuk proposal anggaran Komite.", "4230887"),
    ("Pengingat DSPT", "Mengembangkan sasaran penerima, antrean, konfigurasi, dan pengiriman pengingat DSPT.", "68bc0c4"),
    ("Permintaan koreksi absensi", "Menambahkan pengajuan dan peninjauan koreksi kehadiran pada alur absensi dan Kelas Binaan.", "18c58ca"),
    ("Tinjauan koreksi absensi", "Memperluas tindakan peninjau dan pengiriman notifikasi terkait koreksi.", "8eb2679"),
    ("Hasil koreksi absensi", "Menambahkan pemberitahuan hasil dan tampilan lanjutan pada alur koreksi.", "aca7d5a"),
    ("Kompatibilitas notifikasi absensi", "Memasukkan kembali event notifikasi lama untuk koreksi kehadiran.", "bc8776e"),
    ("Lembar persetujuan", "Menyediakan nilai NIP bawaan dan pembaruan versi penyimpanan lembar persetujuan.", "f9eca9c"),
    ("Kueri pengajuan Komite", "Menyesuaikan kueri agar menangani batas parameter D1 menggunakan dukungan JSON.", "380b3f8"),
    ("Lampiran RPPM", "Menambahkan dukungan lampiran, validasi, tata letak cetak, dan cakupan pengujian RPPM.", "f47d010"),
    ("Periode cuti guru", "Membangun alur pengelolaan cuti guru beserta rentang periode dan kaitan dengan agenda/kehadiran.", "59e6ab0"),
    ("Pembuatan PDF", "Memperbarui @cloudflare/puppeteer dan menyesuaikan sejumlah rute PDF beserta pengujian terkait.", "7b4fd06"),
    ("Fitur Cuti Guru", "Mengembangkan halaman, tindakan, navigasi, dan pemantauan fitur Cuti Guru.", "42f483c"),
    ("Publikasi RAPBM per kelompok", "Menambahkan validasi dan publikasi RAPBM secara terpisah per kelompok dana.", "56b2121"),
    ("Dashboard keuangan", "Mengembangkan metrik kelompok dana dan komponen dashboard bendahara.", "5b6b574"),
    ("Periode disiplin", "Memperbaiki penetapan periode akademik pada catatan disiplin dan histori siswa.", "959bd9e"),
    ("Histori disiplin lintas periode", "Menampilkan riwayat disiplin siswa pada periode akademik yang berbeda.", "0561666"),
    ("Label monitoring disiplin", "Memperjelas label pengurutan pada poin monitoring kedisiplinan.", "5640bc6"),
    ("Pemetaan dana Komite", "Memetakan sumber dana historis dan menambahkan validasi pada pengajuan serta dokumen SPB.", "ce80f71"),
    ("Dokumentasi login", "Merapikan README dengan menghapus bagian login bawaan.", "3f2cb2b"),
    ("Portal orang tua", "Menambahkan pemantauan login dan bagian psikotes serta biodata pada portal orang tua.", "709884e"),
    ("Pendidikan lanjutan dan layanan terjadwal", "Menata pemuatan data, sinkronisasi komunikasi orang tua, cache pengaturan, CSP, dan dispatcher cron Worker.", "dcb2460"),
    ("Penggantian versi RAPBM", "Menambahkan cakupan pengujian untuk penggantian versi RAPBM 2026 yang belum diaktifkan dan berotorisasi.", "d6c4e2e"),
    ("UI Keuangan Komite", "Menyempurnakan tampilan Keuangan Komite, tindakan alur SPB, input Rupiah, dan mode pengembangan jarak jauh.", "431a3be"),
    ("Pengujian data siswa", "Menambahkan pengujian untuk tindakan siswa dan komponen modal edit.", "4630859"),
    ("Cetak laporan Tahfidz", "Menambahkan pilihan pencetakan laporan per siswa, per kelas, atau seluruh siswa.", "125b218"),
    ("Kuitansi arus kas", "Menyempurnakan pembuatan kuitansi arus kas dan format terbilang Rupiah.", "8ec8faf"),
    ("Tampilan RAPBM", "Memisahkan tab anggaran Komite dan APBN pada tampilan RAPBM.", "4e9cf35"),
    ("Catatan penanganan siswa", "Memperbarui skema, validasi, tindakan, dan antarmuka Catatan Penanganan Siswa.", "b6b6eba"),
    ("Cetak monitoring agenda", "Menambahkan ringkasan semester dengan statistik dan dua mode cetak.", "ebc8472"),
    ("Urutan ringkasan semester", "Mengurutkan siswa yang perlu perhatian berdasarkan jumlah alfa dan menambahkan hari/tanggal pada footer.", "682663f"),
    ("Cetak rekap absensi", "Memperbaiki hasil cetak rekap semester, per kelas harian, dan per siswa.", "05d5f3f"),
]


IMPACT_BULLETS = [
    "Alur koreksi kehadiran kini mencakup permintaan, peninjauan, notifikasi hasil, serta perbaikan keluaran rekap dan cetak semester.",
    "Pengelolaan cuti guru terhubung dengan periode, agenda, pemantauan penugasan, dan bagian kehadiran yang terkait.",
    "Portal orang tua mendapat pemantauan login, bagian psikotes dan biodata, serta dukungan notifikasi dan pengaturan pembayaran per tingkat.",
    "Alur Komite dan RAPBM diperluas dengan lembar persetujuan, pemetaan dana historis, publikasi per kelompok, metrik dashboard, dan kuitansi.",
    "Dokumentasi pembelajaran, pemantauan agenda, catatan penanganan siswa, keamanan, runtime terjadwal, dan kompatibilitas keluaran PDF turut diperbarui.",
]


WORK_ITEMS = {
    "cd5a34c": [
        "Memulihkan halaman bukti SPB pada jalur pembuatan dokumen.",
    ],
    "6e18698": [
        "Menambahkan pengaturan rekening pembayaran dan QRIS berdasarkan tingkat kelas.",
        "Menghubungkan pengaturan tingkat dengan tindakan pembayaran dan tampilan portal orang tua.",
        "Memperbarui penyimpanan media dan pengamanan berkas terkait pembayaran.",
        "Menambah atau menyesuaikan pengujian pengaturan pembayaran, keamanan media, dan integrasi penyimpanan.",
    ],
    "9d36f1d": [
        "Menyelesaikan false positive pada pengujian keamanan konfigurasi QRIS.",
    ],
    "4230887": [
        "Membangun rute pembuatan lembar persetujuan untuk pengajuan anggaran.",
        "Menambahkan akses pembuatan lembar persetujuan dari antarmuka pengajuan Komite.",
        "Menambah helper dokumen, pengujian rute, dan pembaruan Denah Aplikasi untuk fitur tersebut.",
    ],
    "68bc0c4": [
        "Menetapkan sasaran penerima dan konfigurasi pengingat DSPT.",
        "Membangun antrean dan alur pengiriman pengingat terjadwal.",
        "Menghubungkan pendaftaran/pengiriman push notification dengan portal orang tua dan perangkat mobile.",
        "Menambahkan migrasi, pengujian integrasi, dokumentasi rollout, dan pengaitan pada Worker.",
    ],
    "18c58ca": [
        "Menambahkan alur permintaan koreksi cepat dari halaman kehadiran dan Kelas Binaan.",
        "Membangun tindakan dan antarmuka peninjauan koreksi kehadiran.",
        "Menghubungkan pengajuan orang tua dan penyajian status kehadiran pada portal.",
        "Menambahkan perubahan skema persetujuan serta integrasi notifikasi yang terkait.",
        "Memperbarui dokumentasi, hak akses, dan pengujian integrasi koreksi absensi.",
    ],
    "8eb2679": [
        "Mengembangkan tindakan peninjau dan layar review permintaan koreksi.",
        "Menghubungkan event review dengan katalog notifikasi, mesin notifikasi, dan kotak masuk staf.",
        "Memperbarui pengaturan notifikasi otomatis, dokumentasi alur, dan pengujian integrasi.",
    ],
    "aca7d5a": [
        "Menambahkan pemberitahuan hasil setelah permintaan koreksi ditinjau.",
        "Menyempurnakan halaman hasil koreksi, layar review, dan pengaturan notifikasi.",
        "Memperbarui pengujian integrasi kehadiran dan Denah Aplikasi untuk perubahan alur.",
    ],
    "bc8776e": [
        "Memasukkan event notifikasi legacy untuk koreksi absensi dan memperbarui pengujian kotak masuk staf.",
    ],
    "f9eca9c": [
        "Menetapkan nilai NIP bawaan pada proses penyusunan lembar persetujuan.",
        "Memperbarui versi penyimpanan dan pengujian rute/tombol lembar persetujuan.",
    ],
    "380b3f8": [
        "Mengubah kueri pengajuan Komite agar tetap menangani batas parameter D1 dengan dukungan JSON dan pengujian terkait.",
    ],
    "f47d010": [
        "Menambahkan penanganan lampiran RPPM dan validasi data lampiran.",
        "Menghubungkan lampiran pada tindakan, halaman, dan antarmuka generator RPPM.",
        "Memperbarui tata letak dokumen cetak untuk dukungan lampiran.",
        "Menambahkan pengujian helper lampiran/RPPM dan pembaruan Denah Aplikasi.",
    ],
    "59e6ab0": [
        "Menambahkan migrasi periode cuti guru dan helper validasi rentang tanggal.",
        "Membangun tindakan, halaman, dan antarmuka pengelolaan cuti guru.",
        "Menghubungkan perubahan cuti dengan agenda kelas, agenda guru, dan penugasan.",
        "Memperbarui alur kehadiran guru, riwayat, izin, dan Kelas Binaan yang berkaitan.",
        "Menyesuaikan notifikasi staf, kotak masuk, pemantauan, dan kewajiban agenda guru.",
        "Menambah cakupan pengujian periode, ekspor, akses, dan integrasi cuti.",
    ],
    "7b4fd06": [
        "Memperbarui dependensi @cloudflare/puppeteer ke versi 2.0.0.",
        "Menyesuaikan sejumlah rute PDF dan pengujian yang terkait dengan perubahan dependensi.",
    ],
    "42f483c": [
        "Menambahkan tindakan, halaman, dan alur antarmuka Cuti Guru.",
        "Menghubungkan pengelolaan cuti dengan tindakan guru dan agenda.",
        "Memperbarui halaman pemantauan penugasan dan navigasi terkait cuti.",
        "Menyesuaikan fitur/otorisasi dan menambah pengujian akses serta navigasi.",
    ],
    "56b2121": [
        "Menambahkan validasi dan publikasi RAPBM yang dikelola terpisah per kelompok dana.",
        "Memperbarui layanan, tindakan, dan alur impor RAPBM untuk sumber dana per kelompok.",
        "Menyelaraskan pemilihan dana Komite dan dokumen SPB dengan sumber dana per kelompok.",
        "Menyesuaikan konfigurasi keuangan, halaman RAPBM, dan dashboard terkait publikasi.",
        "Memperbarui laporan keuangan Komite berformat PDF/XLSX untuk struktur sumber dana.",
        "Menambah migrasi serta pengujian layanan, aksi, laporan, dan kueri terkait RAPBM.",
    ],
    "5b6b574": [
        "Menambahkan metrik kelompok dana pada data dashboard keuangan.",
        "Menyempurnakan kartu kelompok dana dan komponen dashboard bendahara.",
        "Menghubungkan metrik ke halaman DSPT, arus kas, laporan, transaksi, dan pengajuan Komite.",
        "Memperbarui pengujian kueri arus kas/laporan dan Denah Aplikasi.",
    ],
    "959bd9e": [
        "Memperbaiki penetapan periode akademik pada catatan disiplin dan menambahkan penjagaan migrasi.",
        "Menyelaraskan histori disiplin pada halaman siswa dan laporan lengkap.",
        "Memperbarui pemilih periode pada antarmuka disiplin dan data halaman.",
        "Menambah atau menyesuaikan pengujian histori serta resolusi periode disiplin.",
    ],
    "0561666": [
        "Menampilkan histori disiplin siswa lintas periode akademik pada halaman terkait.",
        "Menghubungkan pemilih periode dengan tampilan kedisiplinan dan monitoring.",
        "Memperbarui pengujian histori orang tua/siswa dan Denah Aplikasi.",
    ],
    "5640bc6": [
        "Memperjelas label pengurutan poin pada antarmuka monitoring kedisiplinan.",
    ],
    "ce80f71": [
        "Menambahkan pemetaan sumber dana historis untuk pengajuan Komite.",
        "Memperbarui validasi pemilihan dan nilai sumber dana pada tindakan pengajuan.",
        "Menyelaraskan rute SPB, komponen input dana, pengujian, dan Denah Aplikasi.",
    ],
    "3f2cb2b": [
        "Merapikan README dengan menghapus bagian login bawaan.",
    ],
    "709884e": [
        "Menambahkan halaman dan tindakan pemantauan login portal orang tua.",
        "Menambahkan bagian psikotes pada portal orang tua.",
        "Menambahkan bagian biodata serta navigasi dan kerangka tampilan mobile terkait.",
        "Memperbarui pemuatan data portal orang tua dan penyajian kehadiran.",
        "Menyesuaikan alur impor/ekspor siswa dan dialog data terkait portal.",
        "Menambah migrasi pelacakan login serta pengujian komponen, akses, dan katalog psikotes.",
    ],
    "dcb2460": [
        "Memisahkan pemuatan data server dan client pada modul pendidikan lanjutan.",
        "Menambahkan dispatcher cron dan menyesuaikan rute pengingat terjadwal.",
        "Membangun sinkronisasi komunikasi orang tua untuk catatan penanganan siswa.",
        "Mengoptimalkan entry Worker untuk pemrosesan tugas cron.",
        "Menyesuaikan cache pengaturan sistem dan kebijakan CSP middleware.",
        "Memperbarui konfigurasi deployment, fitur, dan dokumentasi pendukung.",
        "Menambahkan aset assetlinks.json dan favicon serta perubahan header aset.",
        "Memperbarui pengujian Worker dan kontrak autentikasi terkait.",
    ],
    "d6c4e2e": [
        "Menambahkan pengujian otorisasi untuk mengganti versi RAPBM 2026 yang belum diaktifkan.",
        "Menyesuaikan skenario pengujian skrip enable/replace RAPBM dan sumber data terkait.",
    ],
    "431a3be": [
        "Menyempurnakan UI halaman pengaturan dan transaksi Keuangan Komite.",
        "Memperluas tindakan alur SPB dan interaksi pengajuan Komite.",
        "Mengembangkan komponen input Rupiah beserta pengujian formatnya.",
        "Menambahkan konfigurasi mode pengembangan jarak jauh pada skrip dan Next config.",
        "Memperbarui menu, dashboard, dan Denah Aplikasi untuk area keuangan.",
        "Menyelaraskan komponen laporan, DSPT, buku besar, RAPBM, dan transaksi.",
    ],
    "4630859": [
        "Menambahkan pengujian untuk tindakan data siswa.",
        "Menambahkan pengujian komponen modal edit siswa.",
    ],
    "125b218": [
        "Menambahkan pilihan cetak laporan Tahfidz per siswa, per kelas, atau seluruh siswa.",
        "Menyempurnakan tata letak dan penyajian data pada laporan cetak.",
        "Memperbarui integrasi middleware dan Denah Aplikasi untuk alur cetak.",
    ],
    "8ec8faf": [
        "Menyempurnakan rute kuitansi untuk arus kas dan pengajuan Komite.",
        "Memperbarui dialog cetak serta tampilan transaksi kas keluar dan pengajuan Komite.",
        "Memperbaiki format terbilang untuk nominal Rupiah.",
        "Menambah pengujian pembentukan kuitansi dan helper format nominal.",
    ],
    "4e9cf35": [
        "Memisahkan tampilan anggaran Komite dan APBN dalam tab RAPBM.",
        "Memperbarui helper pemetaan sumber dana Komite.",
        "Menyesuaikan pengujian parser RAPBM.",
    ],
    "b6b6eba": [
        "Menambahkan migrasi dan skema Catatan Penanganan Siswa.",
        "Memperbarui validasi catatan dan pengujiannya.",
        "Menyesuaikan tindakan penyimpanan pada modul BK.",
        "Menyempurnakan antarmuka BK dan Denah Aplikasi.",
    ],
    "ebc8472": [
        "Membangun tindakan dan ringkasan cetak monitoring agenda per semester.",
        "Menambahkan statistik serta dua mode pada dokumen cetak semester.",
        "Menghubungkan komponen UI, helper ringkasan, pengujian, dan Denah Aplikasi.",
    ],
    "682663f": [
        "Mengurutkan daftar Perlu Perhatian berdasarkan jumlah alfa terbanyak.",
        "Menambahkan hari dan tanggal pada footer serta memperbarui pengujiannya.",
    ],
    "05d5f3f": [
        "Memperbaiki keluaran cetak Rekap Semester.",
        "Memperbaiki keluaran Rekap Per Kelas Harian.",
        "Memperbaiki keluaran Rekap Per Siswa dan helper ekspor/pengujian terkait.",
    ],
}


def file_sha(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def all_paragraphs(doc):
    seen = set()
    for paragraph in doc.paragraphs:
        if paragraph._p not in seen:
            seen.add(paragraph._p)
            yield paragraph
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for paragraph in cell.paragraphs:
                    if paragraph._p not in seen:
                        seen.add(paragraph._p)
                        yield paragraph
    for section in doc.sections:
        for story_name in ("header", "footer"):
            story = getattr(section, story_name)
            for paragraph in story.paragraphs:
                if paragraph._p not in seen:
                    seen.add(paragraph._p)
                    yield paragraph
            for table in story.tables:
                for row in table.rows:
                    for cell in row.cells:
                        for paragraph in cell.paragraphs:
                            if paragraph._p not in seen:
                                seen.add(paragraph._p)
                                yield paragraph


def set_paragraph_text(paragraph, value: str) -> None:
    runs = paragraph.runs
    if runs:
        runs[0].text = value
        for run in runs[1:]:
            run._element.getparent().remove(run._element)
    else:
        paragraph.add_run(value)


def set_cell_text(cell, value: str) -> None:
    paragraph = cell.paragraphs[0] if cell.paragraphs else cell.add_paragraph()
    set_paragraph_text(paragraph, value)
    for extra in cell.paragraphs[1:]:
        extra._element.getparent().remove(extra._element)


def set_row(table, index: int, values) -> None:
    for cell, value in zip(table.rows[index].cells, values):
        set_cell_text(cell, str(value))


def replace_data_rows(table, data_rows) -> None:
    if len(table.rows) < 2:
        raise ValueError("Cannot reuse table style: no styled data row.")
    donor = copy.deepcopy(table.rows[1]._tr)
    for row in list(table.rows[1:]):
        row._tr.getparent().remove(row._tr)
    for values in data_rows:
        cloned = copy.deepcopy(donor)
        table._tbl.append(cloned)
        row = _Row(cloned, table)
        if len(row.cells) != len(values):
            raise ValueError("Table row column count mismatch.")
        for cell, value in zip(row.cells, values):
            set_cell_text(cell, str(value))


def get_commits() -> list[dict[str, str]]:
    result = subprocess.run(
        [
            "git", "-c", "core.fsmonitor=false", "log",
            "--since=2026-11-01T00:00:00+07:00",
            "--before=2026-12-01T00:00:00+07:00",
            "--date=short",
            "--pretty=format:%H%x09%h%x09%ad%x09%s",
        ],
        cwd=ROOT,
        check=True,
        capture_output=True,
        text=True,
    )
    commits = []
    for line in result.stdout.splitlines():
        full_hash, short_hash, date, subject = line.split("\t", 3)
        commits.append({"full": full_hash, "hash": short_hash, "date": date, "subject": subject})
    if len(commits) != 34:
        raise ValueError(f"Expected 34 November commits, found {len(commits)}.")
    if {item["hash"] for item in commits} != set(WORK_ITEMS):
        raise ValueError("The November task breakdown does not match the Git commit set.")
    if any(not item["date"].startswith("2026-11-") for item in commits):
        raise ValueError("A commit outside November entered the report.")
    return commits


def commit_work_rows(commits):
    return [
        (commit["date"], commit["hash"], description)
        for commit in commits
        for description in WORK_ITEMS[commit["hash"]]
    ]


def package_inventory(path: Path) -> str:
    rows = []
    with zipfile.ZipFile(path, "r") as archive:
        for name in sorted(archive.namelist()):
            data = archive.read(name)
            rows.append(f"| `{name}` | {len(data)} | `{hashlib.sha256(data).hexdigest()}` |")
    return "\n".join(rows)


def write_artifact_contracts() -> None:
    TEMP_DIR.mkdir(parents=True, exist_ok=True)
    report = f"""# Template contract: November 2026 report

## Reference and evidence

- Reference: `{REPORT_SOURCE}`
- SHA-256: `{REPORT_SHA}`
- Page count: 9 pages in Word status bar; portrait US Letter, one section.
- Visual evidence: opened in Microsoft Word at 100% on 2026-12-01; cover, body, tables, appendix, and closing-page patterns reviewed. Packaged LibreOffice renderer is unavailable, so final visual QA will use Word.
- Source audits: one inline Kemenag logo with alt text; one section; no Word fields, footnotes, endnotes, or content controls; no accessibility-audit findings.

## Page and style system

- 8.50 × 11.00 in; margins L/R 1.00 in and T/B 0.75 in; portrait; no first-page header/footer variant.
- Calibri 10.5 pt body, dark gray `#20252B`, 6 pt after; Heading 1 16 pt blue `#2E74B5`; Heading 2 12.5 pt blue; title 26 pt navy `#17365D`.
- Tables use the existing Table Grid styling, blue header fill `#2E74B5`, white header text, and pale alternating body fills.
- Recurring header: “LAPORAN BULANAN | MANSATAS App”. Footer contains reporting period and Git cutoff.
- Page patterns: cover; executive summary and metadata; area/activity tables (continued headers); impact and budget tables; Git appendix; close/signature.

## Editable slots and package preservation

- `word/document.xml`: cover month, report title/summary, metadata, area and activity rows, impact bullets, financial narratives, appendix title/introduction/rows, next steps, and signature date.
- `word/footer1.xml`: month and Git cutoff only.
- `docProps/core.xml`: title, subject, author, and modified timestamp.
- Preserve all other package parts, styles, numbering, relationships, image and header structure byte-for-byte. Use the existing first data row to clone table formatting when expanding rows.
- Preserve monthly allocation values and identify them as internal service allocation, not fabricated vendor transactions or receipts.
- The Git appendix may split one commit into several file/area details. The short hash repeats and the report must separately state the true unique commit count.

## Package-part inventory

| Part | Bytes | SHA-256 |
|---|---:|---|
{package_inventory(REPORT_SOURCE)}
"""
    proposal = f"""# Template contract: December 2026 proposal

## Reference and evidence

- Reference: `{PROPOSAL_SOURCE}`
- SHA-256: `{PROPOSAL_SHA}`
- Page count: 5 pages in Word status bar; A4 portrait, one section.
- Visual evidence: opened in Microsoft Word at 100% on 2026-12-01; cover, proposal body, scope/budget-table patterns, and signature block reviewed. Packaged LibreOffice renderer is unavailable, so final visual QA will use Word.
- Source audits: one inline Kemenag logo with alt text; one section; no Word fields, notes, or content controls; no accessibility-audit findings.

## Page and style system

- A4 8.27 × 11.69 in; margins L/R 1.00 in and T/B 0.75 in; portrait; no first-page header/footer variant.
- Calibri 10.5 pt body, dark gray `#20252B`, 6 pt after; Heading 1 16 pt blue `#2E74B5`; Heading 2 12.5 pt blue; title 26 pt navy `#17365D`.
- Tables use the existing Table Grid styling, blue header fill `#2E74B5`, white header text, and pale alternating body fills.
- Page patterns: cover; proposal title/callout and metadata; scope table; monthly schedule; accountability and signature.

## Editable slots and package preservation

- `word/document.xml`: cover month, proposal period, callout, metadata, period/scope/total prose, and signature date. Remove only the two detailed allocation tables and the associated allocation subheading/paragraph per the user's request.
- `docProps/core.xml`: title, subject, author, and modified timestamp.
- Preserve page setup, cover/logo, scope table, schedule table, paragraph/table formatting, styles, numbering, relationships, and every other package part byte-for-byte.
- The proposal shows only the single requested monthly total of Rp5.220.000; do not include category/pos amounts or a detailed allocation table.

## Package-part inventory

| Part | Bytes | SHA-256 |
|---|---:|---|
{package_inventory(PROPOSAL_SOURCE)}
"""
    (TEMP_DIR / "report" / "artifact.md").write_text(report, encoding="utf-8")
    (TEMP_DIR / "proposal" / "artifact.md").write_text(proposal, encoding="utf-8")


def package_restore(reference: Path, output: Path, allowed_parts: set[str]) -> dict:
    temporary = output.with_name(output.name + ".repack.tmp")
    with zipfile.ZipFile(reference, "r") as baseline, zipfile.ZipFile(output, "r") as edited:
        baseline_names = {item.filename for item in baseline.infolist()}
        edited_names = {item.filename for item in edited.infolist()}
        if not baseline_names.issubset(edited_names):
            raise ValueError("A template package part disappeared: " + str(baseline_names - edited_names))
        with zipfile.ZipFile(temporary, "w") as rebuilt:
            for item in baseline.infolist():
                payload = edited.read(item.filename) if item.filename in allowed_parts else baseline.read(item.filename)
                rebuilt.writestr(item, payload)
    os.replace(temporary, output)
    with zipfile.ZipFile(reference, "r") as baseline, zipfile.ZipFile(output, "r") as result:
        mismatches = [
            name for name in baseline.namelist()
            if name not in allowed_parts and hashlib.sha256(baseline.read(name)).digest() != hashlib.sha256(result.read(name)).digest()
        ]
        if mismatches:
            raise ValueError("Unchanged template parts differ: " + ", ".join(mismatches))
        return {"parts": len(baseline.namelist()), "allowed_edits": sorted(allowed_parts), "preserve_only_parts_match": True}


def update_existing_paragraphs(doc, replacements: dict[str, str]) -> None:
    for paragraph in all_paragraphs(doc):
        old = paragraph.text
        if old in replacements:
            set_paragraph_text(paragraph, replacements[old])


def make_report(commits) -> dict:
    shutil_copy(REPORT_SOURCE, REPORT_OUTPUT)
    doc = Document(REPORT_OUTPUT)
    item_rows = commit_work_rows(commits)
    item_count = len(item_rows)

    for paragraph in doc.paragraphs:
        text = paragraph.text
        if text.startswith("Ringkasan hasil:"):
            set_paragraph_text(
                paragraph,
                "Ringkasan hasil: selama 1-30 November 2026 tercatat perubahan pada alur kehadiran dan koreksi, pengelolaan cuti guru, portal orang tua, pengajuan Komite, RAPBM, pencetakan laporan, dan layanan pendukung. Lampiran merinci "
                + str(item_count)
                + " area perubahan dari 34 commit Git.",
            )
        elif text == "Oktober 2026":
            set_paragraph_text(paragraph, "November 2026")
        elif text.startswith("Laporan ini disusun sebagai dokumentasi pelaksanaan"):
            set_paragraph_text(
                paragraph,
                "Laporan ini mendokumentasikan pekerjaan pengembangan, running, dan maintaining MANSATAS App selama 1-30 November 2026. Kegiatan diringkas dari riwayat Git committed dalam repository mansatas-app.",
            )
        elif text.startswith("Tujuannya adalah memberikan gambaran terukur"):
            set_paragraph_text(
                paragraph,
                "Tujuan laporan adalah merangkum area perubahan, hasil kerja yang tercatat, dasar evaluasi, serta rencana tindak lanjut dan pengajuan anggaran periode berikutnya.",
            )
        elif text.startswith("Ringkasan berikut menyajikan area utama"):
            set_paragraph_text(
                paragraph,
                "Ringkasan berikut mengelompokkan perubahan menurut area aplikasi. Referensi commit menunjukkan sumber Git; uraian kegiatan tidak menyatakan status deployment atau keberhasilan pengujian yang tidak tercatat dalam commit.",
            )
        elif text.startswith("Kegiatan utama dikelompokkan berdasarkan alur kerja"):
            set_paragraph_text(
                paragraph,
                "Tabel berikut merangkum pekerjaan berdasarkan pesan commit dan area aplikasi yang berubah. Rincian lampiran memecah commit yang menyentuh beberapa area tanpa menambah jumlah commit.",
            )
        elif text.startswith("Rincian di bawah mengikuti pagu anggaran"):
            set_paragraph_text(
                paragraph,
                "Pagu bulanan sebesar Rp5.220.000 disajikan sebagai pembebanan jasa internal sesuai komponen dan uraian yang disepakati, bukan sebagai klaim pembelian vendor.",
            )
        elif text.startswith("Rincian berikut merupakan breakdown pembebanan"):
            set_paragraph_text(
                paragraph,
                "Rincian berikut merupakan pembebanan jasa/pelaksanaan internal, bukan daftar transaksi pembelian dengan nota. Seluruh pekerjaan dilaksanakan sendiri oleh M. Iqbal Abdul Wakil. Cloudflare/Worker adalah komponen teknis yang dikelola, bukan penerima pembayaran.",
            )
        elif text.startswith("Lampiran ini memuat seluruh"):
            set_paragraph_text(
                paragraph,
                f"Lampiran memecah 34 commit committed selama 1-30 November 2026 menjadi {item_count} butir area perubahan berdasarkan pesan commit dan file yang berubah. Hash dapat berulang karena satu commit dapat mencakup beberapa area; jumlah commit tetap 34.",
            )
        elif text.startswith("Tindak lanjut periode berikutnya"):
            set_paragraph_text(
                paragraph,
                "Riwayat Git tidak memastikan status deployment, hasil semua pengujian, atau kendala operasional di luar commit. Tindak lanjut diarahkan pada validasi alur koreksi absensi dan cuti guru, persetujuan serta sumber dana RAPBM/Komite, pemeriksaan keluaran cetak, dan pemantauan notifikasi serta tugas cron.",
            )
        elif text.startswith("Demikian laporan bulanan pelaksanaan"):
            set_paragraph_text(
                paragraph,
                "Demikian laporan pelaksanaan pengembangan, running, dan maintaining MANSATAS App untuk periode 1-30 November 2026. Laporan ini disusun berdasarkan riwayat Git dan menjadi bahan evaluasi kegiatan serta pengajuan anggaran periode berikutnya.",
            )
        elif text.startswith("Tasikmalaya,"):
            set_paragraph_text(paragraph, "Tasikmalaya, 1 Desember 2026")

    # Catch any standalone remaining month/date strings in body paragraphs.
    for paragraph in doc.paragraphs:
        text = paragraph.text.replace("Oktober 2026", "November 2026").replace("1-31 Oktober", "1-30 November")
        if text != paragraph.text:
            set_paragraph_text(paragraph, text)

    metadata = doc.tables[0]
    set_row(metadata, 1, ("Periode laporan", "1-30 November 2026"))
    set_row(metadata, 4, ("Dasar laporan", "Riwayat Git committed mansatas-app pada periode 1-30 November 2026."))
    set_row(metadata, 5, ("Jumlah commit", f"34 commit teridentifikasi; commit terakhir {commits[0]['hash']} pada {commits[0]['date']}."))
    set_row(metadata, 6, ("Pagu anggaran bulanan", "Rp5.220.000"))

    for index, row in enumerate(AREA_ROWS, 1):
        set_row(doc.tables[1], index, (str(index), *row))

    activity_table = doc.tables[2]
    replace_data_rows(
        activity_table,
        [(str(index), component, activity, "Tercatat di Git: " + refs) for index, (component, activity, refs) in enumerate(ACTIVITY_ROWS, 1)],
    )

    impact_paragraphs = []
    in_impact = False
    for paragraph in doc.paragraphs:
        if paragraph.text == "4. Dampak dan Capaian":
            in_impact = True
            continue
        if paragraph.text.startswith("5. Rincian Anggaran"):
            in_impact = False
        if in_impact and paragraph.style.name == "List Bullet":
            impact_paragraphs.append(paragraph)
    if len(impact_paragraphs) != len(IMPACT_BULLETS):
        raise ValueError("Unexpected impact bullet count: " + str(len(impact_paragraphs)))
    for paragraph, text in zip(impact_paragraphs, IMPACT_BULLETS):
        set_paragraph_text(paragraph, text)

    budget_summary = doc.tables[3]
    set_row(budget_summary, 1, ("1", "Pengembangan", "Rp1.988.000", "Penyempurnaan fitur akademik, portal, keuangan, dan layanan pengguna yang tercatat pada periode."))
    set_row(budget_summary, 2, ("2", "Operasional Layanan", "Rp1.325.000", "Pengelolaan runtime, penyimpanan, distribusi aset, notifikasi, dan tugas terjadwal."))
    set_row(budget_summary, 3, ("3", "Pemeliharaan", "Rp1.657.000", "Perbaikan validasi, query, keamanan, kompatibilitas keluaran, migrasi, dan pengujian."))
    set_row(budget_summary, 4, ("4", "Dokumentasi & Pelaporan", "Rp250.000", "Rekap perubahan, dokumentasi, dan administrasi laporan periode."))
    set_row(budget_summary, 5, ("", "TOTAL", "Rp5.220.000", "Total pagu/pembebanan jasa internal bulanan"))

    for section in doc.sections:
        for paragraph in section.footer.paragraphs:
            if paragraph.text.startswith("Periode "):
                set_paragraph_text(
                    paragraph,
                    "Periode November 2026 | Sumber data: Git committed repository mansatas-app sampai 30 November 2026",
                )

    appendix = doc.tables[5]
    replace_data_rows(appendix, item_rows)
    # Rename the appendix's third header while retaining its original blue style.
    set_cell_text(appendix.rows[0].cells[2], "Rincian Area Perubahan")

    doc.core_properties.title = "Laporan Bulanan November 2026 MANSATAS"
    doc.core_properties.subject = "Pelaksanaan pengembangan, running, dan maintaining MANSATAS App periode November 2026"
    doc.core_properties.author = "M. Iqbal Abdul Wakil"
    doc.save(REPORT_OUTPUT)
    fidelity = package_restore(
        REPORT_SOURCE,
        REPORT_OUTPUT,
        {"word/document.xml", "docProps/core.xml", "word/footer1.xml"},
    )
    return {
        "path": str(REPORT_OUTPUT),
        "commits": len(commits),
        "latest": [commits[0]["hash"], commits[0]["date"]],
        "oldest": [commits[-1]["hash"], commits[-1]["date"]],
        "work_area_rows": item_count,
        "fidelity": fidelity,
    }


def shutil_copy(source: Path, destination: Path) -> None:
    # Keep the retained source byte-for-byte intact; only copy to a new output.
    destination.write_bytes(source.read_bytes())


def make_proposal() -> dict:
    shutil_copy(PROPOSAL_SOURCE, PROPOSAL_OUTPUT)
    doc = Document(PROPOSAL_OUTPUT)

    # Remove detailed allocation tables and only the subheading/paragraph that describe them.
    for index in (3, 2):
        table = doc.tables[index]
        table._element.getparent().remove(table._element)

    for paragraph in list(doc.paragraphs):
        text = paragraph.text
        if text.startswith("4.1 Breakdown Pembebanan Anggaran/Jasa"):
            paragraph._element.getparent().remove(paragraph._element)
        elif text.startswith("Rincian berikut menjelaskan pembagian nilai per jenis pekerjaan"):
            paragraph._element.getparent().remove(paragraph._element)
        elif text.startswith("4. Rincian Anggaran Biaya"):
            set_paragraph_text(paragraph, "4. Total Anggaran Pengajuan")
        elif text.startswith("Pagu anggaran untuk satu periode bulan"):
            set_paragraph_text(
                paragraph,
                "Jumlah anggaran yang diajukan untuk satu periode bulanan adalah Rp5.220.000 (lima juta dua ratus dua puluh ribu rupiah). Pengajuan ini mencantumkan satu nilai total tanpa alokasi per kategori atau pos.",
            )
        elif text.startswith("Permohonan persetujuan anggaran sebesar"):
            set_paragraph_text(
                paragraph,
                "Permohonan persetujuan anggaran sebesar Rp5.220.000 (lima juta dua ratus dua puluh ribu rupiah) untuk mendukung keberlanjutan pengembangan, operasional layanan, dan pemeliharaan aplikasi pada periode 1-31 Desember 2026.",
            )
        elif text.startswith("Tasikmalaya,"):
            set_paragraph_text(paragraph, "Tasikmalaya, 1 Desember 2026")

    # Update month references across body, remaining tables, and stories.
    for paragraph in all_paragraphs(doc):
        text = paragraph.text
        updated = text.replace("1-30 November 2026", "1-31 Desember 2026").replace("November 2026", "Desember 2026").replace("November", "Desember")
        if updated != text:
            set_paragraph_text(paragraph, updated)

    metadata = doc.tables[0]
    set_row(metadata, 1, ("Periode pengajuan", "Desember 2026 (1-31 Desember 2026)"))
    set_row(metadata, 4, ("Total anggaran", "Rp5.220.000 untuk periode 1-31 Desember 2026"))
    set_row(metadata, 5, ("Penyedia/Penerima", "M. Iqbal Abdul Wakil"))
    set_row(metadata, 6, ("Dasar penyusunan", "Kebutuhan bulanan pengembangan, operasional layanan, dan pemeliharaan aplikasi MANSATAS."))

    doc.core_properties.title = "Proposal Pengajuan Anggaran Desember 2026 MANSATAS"
    doc.core_properties.subject = "Pengajuan anggaran pengelolaan MANSATAS App periode 1-31 Desember 2026"
    doc.core_properties.author = "M. Iqbal Abdul Wakil"
    doc.save(PROPOSAL_OUTPUT)
    fidelity = package_restore(
        PROPOSAL_SOURCE,
        PROPOSAL_OUTPUT,
        {"word/document.xml", "docProps/core.xml"},
    )
    return {"path": str(PROPOSAL_OUTPUT), "fidelity": fidelity}


def row_amount(row) -> int:
    return int("".join(character for character in row.cells[-1].text if character.isdigit()))


def validate_report(path: Path, expected_item_count: int) -> dict:
    with zipfile.ZipFile(path, "r") as archive:
        if archive.testzip() is not None:
            raise ValueError("Report DOCX package is corrupt.")
        xml = archive.read("word/document.xml").decode("utf-8")
    doc = Document(path)
    texts = [paragraph.text for paragraph in all_paragraphs(doc)]
    joined = "\n".join(texts)
    if "Logo Kementerian Agama Republik Indonesia" not in xml:
        raise ValueError("Kemenag logo alt text is missing.")
    if "1-30 November 2026" not in joined or "34 commit" not in joined:
        raise ValueError("November period or true commit count is missing.")
    if "Oktober" in joined or "2026-12-01" in joined:
        raise ValueError("A stale month or out-of-period commit remains.")
    if len(doc.tables) != 6 or len(doc.tables[5].rows) != expected_item_count + 1:
        raise ValueError("Expanded Git-area appendix row count mismatch.")
    hashes = {row.cells[1].text for row in doc.tables[5].rows[1:]}
    if len(hashes) != 34:
        raise ValueError(f"Expected 34 unique hashes in the detailed appendix, found {len(hashes)}.")
    if doc.tables[5].rows[1].cells[1].text != "05d5f3f":
        raise ValueError("Latest November commit is not first in the appendix.")
    if doc.tables[5].rows[-1].cells[1].text != "cd5a34c":
        raise ValueError("Oldest November commit is not last in the appendix.")
    expected = [1_988_000, 1_325_000, 1_657_000, 250_000, 5_220_000]
    observed = [row_amount(doc.tables[4].rows[index]) for index in (7, 12, 18, 22, 23)]
    if observed != expected:
        raise ValueError("Report budget totals differ: " + str(observed))
    footer = " ".join(paragraph.text for paragraph in doc.sections[0].footer.paragraphs)
    if "Periode November 2026" not in footer or "30 November 2026" not in footer:
        raise ValueError("Report footer period was not updated.")
    return {
        "file": str(path),
        "bytes": path.stat().st_size,
        "sha256": file_sha(path),
        "sections": len(doc.sections),
        "tables": [len(table.rows) for table in doc.tables],
        "unique_commits": len(hashes),
        "area_detail_rows": expected_item_count,
        "budget": observed,
        "logo_alt": True,
    }


def validate_proposal(path: Path) -> dict:
    with zipfile.ZipFile(path, "r") as archive:
        if archive.testzip() is not None:
            raise ValueError("Proposal DOCX package is corrupt.")
        xml = archive.read("word/document.xml").decode("utf-8")
    doc = Document(path)
    texts = [paragraph.text for paragraph in all_paragraphs(doc)]
    joined = "\n".join(texts)
    if "Logo Kementerian Agama Republik Indonesia" not in xml:
        raise ValueError("Kemenag logo alt text is missing.")
    if "1-31 Desember 2026" not in joined or "Rp5.220.000" not in joined:
        raise ValueError("December proposal period or total amount is missing.")
    if "November" in joined or "Breakdown" in joined:
        raise ValueError("Stale month or allocation-breakdown content remains.")
    allocation_amounts = ["Rp1.988.000", "Rp1.325.000", "Rp1.657.000", "Rp250.000", "Rp442.000", "Rp387.000", "38,1%", "25,4%"]
    if any(amount in joined for amount in allocation_amounts):
        raise ValueError("Detailed category/pos allocation remains in the proposal.")
    if len(doc.tables) != 3:
        raise ValueError("Proposal should contain metadata, scope, and schedule tables only.")
    if doc.tables[0].rows[5].cells[1].text != "M. Iqbal Abdul Wakil":
        raise ValueError("Proposal provider/recipient mismatch.")
    if not any("Tasikmalaya, 1 Desember 2026" in text for text in texts):
        raise ValueError("Proposal signature date is missing.")
    return {
        "file": str(path),
        "bytes": path.stat().st_size,
        "sha256": file_sha(path),
        "sections": len(doc.sections),
        "tables": [len(table.rows) for table in doc.tables],
        "total_amount": "Rp5.220.000",
        "allocation_breakdown": False,
        "logo_alt": True,
    }


def main() -> None:
    for source, expected in ((REPORT_SOURCE, REPORT_SHA), (PROPOSAL_SOURCE, PROPOSAL_SHA)):
        if not source.is_file():
            raise FileNotFoundError(str(source))
        if file_sha(source) != expected:
            raise ValueError(f"Retained template changed; redistill before use: {source}")
    if REPORT_OUTPUT.exists() or PROPOSAL_OUTPUT.exists():
        raise FileExistsError("An output path already exists; existing file left untouched.")

    commits = get_commits()
    item_count = len(commit_work_rows(commits))
    if item_count <= len(commits):
        raise ValueError("The requested granular Git breakdown was not produced.")
    write_artifact_contracts()
    for contract in (TEMP_DIR / "report" / "artifact.md", TEMP_DIR / "proposal" / "artifact.md"):
        if not contract.is_file() or contract.stat().st_size == 0:
            raise ValueError("Template artifact contract was not written before authoring.")

    report = make_report(commits)
    proposal = make_proposal()
    report_check = validate_report(REPORT_OUTPUT, item_count)
    proposal_check = validate_proposal(PROPOSAL_OUTPUT)
    if file_sha(REPORT_SOURCE) != REPORT_SHA or file_sha(PROPOSAL_SOURCE) != PROPOSAL_SHA:
        raise ValueError("A retained source template changed during authoring.")
    print(json.dumps({
        "report": report,
        "proposal": proposal,
        "checks": [report_check, proposal_check],
        "commit_count": len(commits),
        "granular_work_area_count": item_count,
        "budget_total": EXPECTED_SUBTOTALS[-1],
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
