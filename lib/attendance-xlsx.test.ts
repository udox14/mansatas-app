import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import JSZip from 'jszip'
import { buildAttendanceXlsx, type AttendanceWorkbookInput } from './attendance-xlsx'

function read(input: AttendanceWorkbookInput) {
  return XLSX.read(buildAttendanceXlsx(input), { type: 'array' })
}

function rowsOf(workbook: ReturnType<typeof XLSX.read>, sheetName = workbook.SheetNames[0]) {
  return (XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, defval: '' }) as unknown[][])
    .map(row => row.filter(value => value !== ''))
    .filter(row => row.length > 0)
}

function findRow(rows: unknown[][], value: unknown) {
  return rows.find(row => row.includes(value)) || []
}

// PNG 1x1 minimal (IHDR berisi ukuran 4x1 untuk menguji rasio).
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 4, 0, 0, 0, 1, 8, 6, 0, 0, 0])

describe('buildAttendanceXlsx', () => {
  it('mengekspor tahap rekap dan blok belum diinput bersama status harian', () => {
    const workbook = read({
      kind: 'kelas', mode: 'hari', filename: 'kelas', data: { sections: [{ kelas: { label: 'X-1', wali_kelas_nama: 'Wali Uji' }, rows: [{
        nama_lengkap: 'Alya', status_harian: 'ALFA', is_daily_final: true, pending_blok: 3,
        submitted_blok: 1, total_blok: 4, sumber_status: 'guru', cells: [{ jam_ke: 1, status: 'ALFA' }],
        status_reason: 'Ada catatan Alfa pada 1 blok pelajaran.',
      }] }] },
    })
    const rows = rowsOf(workbook, 'X-1')
    expect(rows.some(row => row.includes('Setelah KBM'))).toBe(true)
    expect(findRow(rows, 'Blok Belum Diinput')).toEqual(expect.arrayContaining(['No', 'Nama Siswa', 'J1', 'Status Harian']))
    expect(findRow(rows, 'Alya')).toEqual(expect.arrayContaining(['A', 'Alfa', 3, '1/4']))
    expect(rows.some(row => row.includes('Wali Uji'))).toBe(true)
  })

  it('membuat monitoring bulanan seperti PDF: judul, header bertingkat, legenda', () => {
    const workbook = read({
      kind: 'monitoring',
      filename: 'monitoring',
      periodLabel: 'Januari 2026',
      data: { sections: [{
        mode: 'bulanan',
        labelPeriode: 'Januari 2026',
        kelas: { label: 'X-A-1' },
        dates: ['2026-01-05'],
        rows: [{
          urut: 1, nis: '001', nama_lengkap: 'Siswa Uji', jenis_kelamin: 'L',
          cells: [{ tanggal: '2026-01-05', mark: 'K' }],
          totals: { H: 0, S: 0, I: 0, A: 0, B: 0, K: 1, BI: 0, BL: 0 },
        }],
      }] },
    })
    const rows = rowsOf(workbook)
    expect(rows[0]).toEqual(['REKAP ABSENSI KELAS X-A-1'])
    expect(rows[1]).toEqual(['BULAN JANUARI 2026'])
    expect(findRow(rows, 'Tanggal')).toEqual(expect.arrayContaining(['Urut', 'NIS', 'Nama', 'JK', 'Jumlah']))
    expect(findRow(rows, 'Siswa Uji')).toEqual(expect.arrayContaining(['K', 1]))
    expect(rows.some(row => String(row[0]).includes('K = Perlu keputusan wali'))).toBe(true)
  })

  it('rekap semester mengosongkan bulan yang belum berjalan', () => {
    const workbook = read({
      kind: 'monitoring', filename: 'semester', selectedStatusCodes: ['S', 'A'], generatedAt: new Date('2026-08-15T03:00:00Z'),
      data: { sections: [{
        mode: 'semester', labelPeriode: 'Semester Ganjil 2026/2027', tglMulai: '2026-07-01', kelas: { label: '10-1' },
        months: [{ month: 7, label: 'JULI' }, { month: 8, label: 'AGT' }, { month: 9, label: 'SEP' }],
        rows: [{
          urut: 1, nis: '9', nama_lengkap: 'Siswa Semester', jenis_kelamin: 'P',
          monthTotals: [{ month: 7, S: 2, A: 1 }, { month: 8, S: 0, A: 3 }, { month: 9, S: 5, A: 5 }],
          semesterTotal: { S: 2, A: 4 },
        }],
      }] },
    })
    const rows = rowsOf(workbook)
    expect(findRow(rows, 'TOTAL')).toEqual(expect.arrayContaining(['JULI', 'AGT', 'SEP']))
    // September belum berjalan: nilai 5 tidak dicetak.
    // Juli S=2 A=1, Agustus S kosong A=3, September kosong, total S=2 A=4.
    expect(findRow(rows, 'Siswa Semester')).toEqual([1, '9', 'Siswa Semester', 'P', 2, 1, 3, 2, 4])
  })

  it('membuat satu sheet untuk setiap kelas', () => {
    const section = (label: string) => ({ kelas: { label }, rows: [] })
    const workbook = read({
      kind: 'kelas', mode: 'rentang', filename: 'kelas', data: { sections: [section('X-1'), section('X-2')] },
    })
    expect(workbook.SheetNames).toEqual(['X-1', 'X-2'])
  })

  it('memuat status final, sumber, kelengkapan, dan alasan pada laporan siswa', () => {
    const workbook = read({
      kind: 'siswa', filename: 'siswa', data: { rekap: { siswa: { nama: 'Siswa Uji', kelas: 'X-1' }, days: [{
        tanggal: '2026-01-01', hariNama: 'Kamis', statusHari: 'PERLU_KONFIRMASI_WALI',
        sumberStatus: 'perlu_konfirmasi_wali', submittedBlok: 2, totalBlok: 2, blokHadir: 1,
        statusReason: 'Terdapat perbedaan status Hadir dan Sakit.', keterangan: '',
      }] }, waliKelas: 'Wali Siswa' },
    })
    const rows = rowsOf(workbook, 'Rekap Siswa')
    expect(rows[0]).toEqual(['REKAP KEHADIRAN SISWA'])
    expect(findRow(rows, 'Nama Siswa')).toEqual(['Nama Siswa', ': Siswa Uji'])
    expect(findRow(rows, 'Kamis')).toEqual(expect.arrayContaining(['Perlu keputusan wali', 'Perlu Keputusan Wali', '2/2', 'Terdapat perbedaan status Hadir dan Sakit.']))
    expect(rows.some(row => row.includes('Wali Siswa'))).toBe(true)
  })

  it('membuat laporan Catatan Absen oleh Guru dari entri guru per jam', () => {
    const workbook = read({
      kind: 'catatan-guru',
      filename: 'catatan-absen-oleh-guru',
      periodLabel: '1 Agustus 2026 s/d 31 Agustus 2026',
      selectedStatusCodes: ['S', 'A'],
      data: { scope: { mode: 'siswa', kelas_label: 'X-A-1', siswa: { nama_lengkap: 'Siswa Satu' } }, data: [
        {
          tanggal: '2026-08-03', hariNama: 'Senin', nama_lengkap: 'Siswa Satu', kelas_label: 'X-A-1',
          nisn: '123', status: 'SAKIT', nama_mapel: 'Matematika', jam_ke_mulai: 1, jam_ke_selesai: 2,
          guru_nama: 'Guru Matematika', catatan: 'Demam saat pelajaran.',
        },
        {
          tanggal: '2026-08-04', hariNama: 'Selasa', nama_lengkap: 'Siswa Dua', kelas_label: 'X-A-1',
          nisn: '456', status: 'IZIN', nama_mapel: 'Bahasa Indonesia', jam_ke_mulai: 3, jam_ke_selesai: 3,
          guru_nama: 'Guru Bahasa', catatan: 'Mengikuti kegiatan sekolah.',
        },
      ] },
    })

    expect(workbook.SheetNames).toEqual(['Catatan Absen oleh Guru'])
    const rows = rowsOf(workbook, 'Catatan Absen oleh Guru')
    expect(rows[0]).toEqual(['CATATAN ABSEN OLEH GURU'])
    expect(rows[1]).toEqual(['Per Siswa: Siswa Satu - Kelas X-A-1 | 1 Agustus 2026 s/d 31 Agustus 2026'])
    expect(findRow(rows, 'Catatan')).toEqual(expect.arrayContaining(['Mata Pelajaran', 'Jam Pelajaran', 'Guru Penginput']))
    expect(findRow(rows, 'Matematika')).toEqual(expect.arrayContaining(['Sakit', '1-2', 'Guru Matematika', 'Demam saat pelajaran.']))
    expect(rows).not.toEqual(expect.arrayContaining([expect.arrayContaining(['Izin', 'Mengikuti kegiatan sekolah.'])]))
  })

  it('per tingkat: Daftar Tidak Hadir dipecah satu sheet per kelas dengan urutan alami', () => {
    const row = (kelas: string, nama: string) => ({ tanggal: '2026-08-03', hariNama: 'Senin', nama_lengkap: nama, kelas_label: kelas, status: 'ALFA', keterangan: '' })
    const workbook = read({
      kind: 'tidak-hadir', filename: 'tidak-hadir', groupByKelas: true, selectedStatusCodes: ['A'],
      data: { kelasOrder: ['10-1', '10-2', '10-10'], data: [row('10-10', 'C'), row('10-2', 'B'), row('10-1', 'A')] },
    })
    expect(workbook.SheetNames).toEqual(['10-1', '10-2', '10-10'])
    expect(rowsOf(workbook, '10-2')[1]).toEqual([expect.stringContaining('Kelas 10-2')])
  })

  it('menulis style, kop surat, page setup, dan judul berulang', async () => {
    const bytes = buildAttendanceXlsx({
      kind: 'kelas', mode: 'rentang', filename: 'kelas', paper: 'A4', orientation: 'portrait',
      kop: { data: PNG, widthPx: 4, heightPx: 1 },
      data: { sections: [{ kelas: { label: 'X-1' }, rows: [{ nama_lengkap: 'Alya', hadir: 10, total_hari_efektif: 10, persentase_hadir: 100 }] }] },
    })
    const zip = await JSZip.loadAsync(bytes)
    const sheet = await zip.file('xl/worksheets/sheet1.xml')!.async('string')
    const styles = await zip.file('xl/styles.xml')!.async('string')
    const workbookXml = await zip.file('xl/workbook.xml')!.async('string')
    expect(styles).toContain('Book Antiqua')
    expect(sheet).toContain('<pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/>')
    expect(sheet).toContain('<drawing r:id="rId1"/>')
    expect(sheet).toContain('<mergeCell ref="A1:')
    expect(zip.file('xl/media/kopsurat.png')).toBeTruthy()
    expect(workbookXml).toContain('_xlnm.Print_Titles')
  })
})
