import { describe, expect, it } from 'vitest'
import {
  buildRekapNilaiExport,
  parseRekapExportParams,
  type RekapExportParams,
  type RekapExportReport,
  type RekapExportSource,
} from './rekap-nilai-export'
import { buildRekapNilaiXlsx } from './rekap-nilai-xlsx'

const source: RekapExportSource = {
  mapelOrder: ['Matematika', 'Bahasa Indonesia'],
  scopedToTeachingAssignments: false,
  siswa: [
    { id: 's1', nisn: '001', nama_lengkap: 'Citra', kelas_id: 'k1', tingkat: 10, nomor_kelas: '1', kelompok: 'UMUM',
      nilai: { nilai_smt1: { Matematika: 90, 'Bahasa Indonesia': 80 }, nilai_smt2: { Matematika: 70 } } },
    { id: 's2', nisn: '002', nama_lengkap: 'Ahmad', kelas_id: 'k1', tingkat: 10, nomor_kelas: '1', kelompok: 'UMUM',
      nilai: { nilai_smt1: { Matematika: 60, 'Bahasa Indonesia': 70 }, nilai_smt2: {} } },
    { id: 's3', nisn: '003', nama_lengkap: 'Budi', kelas_id: 'k2', tingkat: 10, nomor_kelas: '2', kelompok: 'UMUM',
      nilai: { nilai_smt1: { Matematika: 95 }, nilai_smt2: { Matematika: 85 } } },
  ],
}

const base: RekapExportParams = {
  semesters: ['nilai_smt1'], scope: 'all', kelasIds: [], siswaIds: [], mapel: null, urut: 'nama', perKelas: false, kkm: 75,
}

function ok(result: ReturnType<typeof buildRekapNilaiExport>): RekapExportReport {
  if ('error' in result) throw new Error(result.error)
  return result
}

describe('parseRekapExportParams', () => {
  it('menolak tanpa semester dan menyaring kunci semester asing', () => {
    expect(parseRekapExportParams({ ...base, semesters: ['nilai_smt9'] })).toEqual({ error: 'Pilih minimal satu semester.' })
    const parsed = parseRekapExportParams({ ...base, semesters: ['nilai_smt3', 'x', 'nilai_smt1'] })
    expect('error' in parsed ? null : parsed.semesters).toEqual(['nilai_smt1', 'nilai_smt3'])
  })

  it('mewajibkan pilihan saat cakupan kelas/siswa', () => {
    expect(parseRekapExportParams({ ...base, scope: 'siswa' })).toEqual({ error: 'Pilih minimal satu siswa.' })
  })
})

describe('buildRekapNilaiExport', () => {
  it('urut nama A–Z', () => {
    const report = ok(buildRekapNilaiExport(source, base))
    expect(report.sheets[0].rows.map((r) => r.nama)).toEqual(['Ahmad', 'Budi', 'Citra'])
  })

  it('urut nilai tertinggi memakai rata-rata', () => {
    const report = ok(buildRekapNilaiExport(source, { ...base, urut: 'nilai_desc' }))
    expect(report.sheets[0].rows.map((r) => [r.nama, r.rata])).toEqual([['Budi', 95], ['Citra', 85], ['Ahmad', 65]])
  })

  it('kelompok per kelas me-reset nomor urut', () => {
    const report = ok(buildRekapNilaiExport(source, { ...base, urut: 'nilai_asc', perKelas: true }))
    expect(report.sheets[0].rows.map((r) => [r.no, r.nama])).toEqual([[1, 'Ahmad'], [2, 'Citra'], [1, 'Budi']])
  })

  it('satu mapel beberapa semester = satu lembar, siswa tanpa nilai disaring', () => {
    const report = ok(buildRekapNilaiExport(source, { ...base, semesters: ['nilai_smt1', 'nilai_smt2'], mapel: 'Matematika', urut: 'nilai_desc' }))
    expect(report.sheets).toHaveLength(1)
    expect(report.sheets[0].rows.map((r) => [r.nama, r.values, r.rata])).toEqual([
      ['Budi', [95, 85], 90],
      ['Citra', [90, 70], 80],
      ['Ahmad', [60, null], 60],
    ])
  })

  it('semua mapel beberapa semester = Ringkasan + lembar per semester', () => {
    const report = ok(buildRekapNilaiExport(source, { ...base, semesters: ['nilai_smt1', 'nilai_smt2'] }))
    expect(report.sheets.map((s) => s.name)).toEqual(['Ringkasan', 'Kls 10 Smt 1', 'Kls 10 Smt 2'])
    expect(report.sheets[2].rows.map((r) => r.nama)).toEqual(['Budi', 'Citra'])
  })

  it('tidak dapat memperluas akses: siswa/mapel di luar data sumber diabaikan atau ditolak', () => {
    expect(buildRekapNilaiExport(source, { ...base, scope: 'siswa', siswaIds: ['bukan-milik-saya'] }))
      .toEqual({ error: 'Tidak ada siswa yang dapat diakses sesuai pilihan.' })
    expect(buildRekapNilaiExport(source, { ...base, mapel: 'Fisika' }))
      .toEqual({ error: 'Mata pelajaran tidak tersedia untuk akun Anda.' })
    const report = ok(buildRekapNilaiExport(source, { ...base, scope: 'siswa', siswaIds: ['s3', 'asing'] }))
    expect(report.sheets[0].rows.map((r) => r.nama)).toEqual(['Budi'])
  })

  it('menghasilkan workbook zip yang valid', () => {
    const report = ok(buildRekapNilaiExport(source, { ...base, semesters: ['nilai_smt1', 'nilai_smt2'] }))
    const bytes = buildRekapNilaiXlsx(report)
    expect(bytes[0]).toBe(0x50)
    expect(bytes[1]).toBe(0x4b)
  })
})
