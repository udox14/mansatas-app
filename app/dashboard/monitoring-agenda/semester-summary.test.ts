import { describe, expect, it } from 'vitest'
import {
  buildSemesterStatistics,
  buildSemesterTeacherData,
  clampThreshold,
  defaultSortForMode,
  isBelowThreshold,
  semesterMonths,
  semesterRange,
  summarizeSemester,
  type SemesterSessionInput,
} from './semester-summary'

function s(guru: string, tanggal: string, status: string, kepentingan = false): SemesterSessionInput {
  return { guru_id: guru, guru_nama: guru.toUpperCase(), tanggal, status, kepentingan_sekolah: kepentingan }
}

describe('semester helpers', () => {
  it('maps ganjil and genap to the right date range and months', () => {
    expect(semesterRange(2026, 'ganjil')).toEqual({ start: '2026-07-01', end: '2026-12-31' })
    expect(semesterRange(2026, 'genap')).toEqual({ start: '2027-01-01', end: '2027-06-30' })
    expect(semesterMonths(2026, 'ganjil').map(m => m.key)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'])
    expect(semesterMonths(2026, 'genap').map(m => m.short)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'])
  })

  it('clamps the threshold and falls back to 90', () => {
    expect(clampThreshold(150)).toBe(100)
    expect(clampThreshold(-5)).toBe(0)
    expect(clampThreshold(Number.NaN)).toBe(90)
  })

  it('colors names only in pimpinan mode', () => {
    expect(isBelowThreshold('pimpinan', 80, 90)).toBe(true)
    expect(isBelowThreshold('pimpinan', 90, 90)).toBe(false)
    expect(isBelowThreshold('grup_guru', 10, 90)).toBe(false)
    expect(defaultSortForMode('grup_guru')).toBe('name_asc')
  })
})

describe('buildSemesterTeacherData + summarizeSemester', () => {
  const sessions = [
    s('a', '2026-07-06', 'TEPAT_WAKTU'), s('a', '2026-07-07', 'TELAT'), s('a', '2026-08-03', 'ALFA'), s('a', '2026-08-04', 'CUTI'),
    s('b', '2026-07-06', 'SAKIT'), s('b', '2026-08-03', 'IZIN', true), s('b', '2026-08-04', 'IZIN'), s('b', '2026-09-01', 'TEPAT_WAKTU'),
  ]
  const months = semesterMonths(2026, 'ganjil')

  it('skips CUTI and splits school leave from ordinary leave', () => {
    const data = buildSemesterTeacherData(sessions)
    const a = data.find(item => item.guruId === 'a')!
    expect(a.bulan['2026-08']).toMatchObject({ totalBlok: 1, alfa: 1 })
    const b = data.find(item => item.guruId === 'b')!
    expect(b.bulan['2026-08']).toMatchObject({ totalBlok: 2, izin: 2, izinSekolah: 1 })
  })

  it('sums per month, applies policy, sort, and exclusion', () => {
    const data = buildSemesterTeacherData(sessions)
    const strict = summarizeSemester(data, months, 'excused_penalized', 'performance_asc')
    expect(strict.teachers.map(t => [t.guruId, t.performa])).toEqual([['b', 50], ['a', 67]])
    expect(strict.total).toMatchObject({ totalBlok: 7, hadir: 3, alfa: 1, izinSekolah: 1 })
    const b = strict.teachers.find(t => t.guruId === 'b')!
    expect(b.perBulan).toEqual([0, 50, 100, null, null, null])

    const lenient = summarizeSemester(data, months, 'excused_not_penalized', 'name_asc')
    expect(lenient.teachers.map(t => [t.guruId, t.performa])).toEqual([['a', 67], ['b', 100]])

    const excluded = summarizeSemester(data, months, 'excused_penalized', 'name_asc', new Set(['a']))
    expect(excluded.teachers.map(t => t.guruId)).toEqual(['b'])
    expect(excluded.total.totalBlok).toBe(4)
  })
})

describe('buildSemesterStatistics', () => {
  it('builds distribution, top performers and attention list', () => {
    const sessions = [
      ...Array.from({ length: 20 }, (_, i) => s('top', `2026-07-${String(i + 1).padStart(2, '0')}`, 'TEPAT_WAKTU')),
      ...Array.from({ length: 10 }, (_, i) => s('low', `2026-07-${String(i + 1).padStart(2, '0')}`, i < 4 ? 'ALFA' : 'TEPAT_WAKTU')),
    ]
    const summary = summarizeSemester(buildSemesterTeacherData(sessions), semesterMonths(2026, 'ganjil'), 'excused_not_penalized', 'name_asc')
    const stats = buildSemesterStatistics(summary, 90)
    expect(stats.sebaran).toEqual([
      { label: '95% ke atas', count: 1 },
      { label: '85–94%', count: 0 },
      { label: '75–84%', count: 0 },
      { label: 'Di bawah 75%', count: 1 },
    ])
    expect(stats.tertinggi[0].guruId).toBe('top')
    expect(stats.perhatian.map(t => t.guruId)).toEqual(['low'])
    expect(stats.komposisi.alfa).toBe(13.3)
  })

  it('keeps every tied top performer and lists all teachers below the threshold', () => {
    const sessions = [
      ...Array.from({ length: 10 }, (_, i) => s(`t${String(i).padStart(2, '0')}`, '2026-07-06', 'TEPAT_WAKTU')),
      s('mid', '2026-07-06', 'TEPAT_WAKTU'), s('mid', '2026-07-07', 'ALFA'),
      s('bad1', '2026-07-06', 'ALFA'), s('bad2', '2026-07-06', 'ALFA'), s('bad2', '2026-07-07', 'TEPAT_WAKTU'),
    ]
    const summary = summarizeSemester(buildSemesterTeacherData(sessions), semesterMonths(2026, 'ganjil'), 'excused_not_penalized', 'name_asc')
    const stats = buildSemesterStatistics(summary, 90)
    expect(stats.tertinggi).toHaveLength(10)
    expect(stats.tertinggi.every(teacher => teacher.performa === 100)).toBe(true)
    expect(stats.perhatian.map(teacher => teacher.guruId)).toEqual(['bad1', 'bad2', 'mid'])
    const mixed = summarizeSemester(buildSemesterTeacherData([
      s('sakit', '2026-07-06', 'SAKIT'),
      s('alfa', '2026-07-06', 'ALFA'), s('alfa', '2026-07-07', 'TEPAT_WAKTU'), s('alfa', '2026-07-08', 'TEPAT_WAKTU'),
    ]), semesterMonths(2026, 'ganjil'), 'excused_penalized', 'name_asc')
    // sakit: 0% (tanpa alfa) tetap masuk karena di bawah ambang, tetapi guru beralfa (67%) naik ke atas.
    expect(buildSemesterStatistics(mixed, 90).perhatian.map(teacher => teacher.guruId)).toEqual(['alfa', 'sakit'])

    // Alfa terbanyak di paling atas, meski performanya lebih tinggi dari yang beralfa lebih sedikit.
    const ranked = summarizeSemester(buildSemesterTeacherData([
      s('few', '2026-07-06', 'ALFA'), s('few', '2026-07-07', 'ALFA'),
      s('many', '2026-07-06', 'ALFA'), s('many', '2026-07-07', 'ALFA'), s('many', '2026-07-08', 'ALFA'),
      ...Array.from({ length: 5 }, (_, i) => s('many', `2026-07-${10 + i}`, 'TEPAT_WAKTU')),
    ]), semesterMonths(2026, 'ganjil'), 'excused_penalized', 'name_asc')
    expect(buildSemesterStatistics(ranked, 90).perhatian.map(teacher => [teacher.guruId, teacher.alfa])).toEqual([['many', 3], ['few', 2]])
    expect(buildSemesterStatistics(summary, 0).perhatian).toEqual([])
  })
})
