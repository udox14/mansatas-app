import { describe, expect, it } from 'vitest'
import {
  DEFAULT_VERIFICATION_THRESHOLDS,
  academicYearDates,
  attendanceIndicator,
  attendancePercentage,
  disciplineIndicator,
  disciplineThresholdsFromSanksi,
  normalizeVerificationThresholds,
  parseVerificationThresholds,
  spLevel,
  summarizeRdmAcademic,
  validateVerificationThresholds,
  hasGlobalVerificationScope,
  VERIFICATION_GLOBAL_ROLES,
  worstRisk,
} from './verification-core'

const days = (hadir: number, sakit = 0, izin = 0, alfa = 0) => ({ hadir, sakit, izin, alfa, finalCount: hadir + sakit + izin + alfa })

describe('student verification access and settings', () => {
  it('gives school-wide scope only to leadership/admin roles', () => {
    expect(VERIFICATION_GLOBAL_ROLES).toEqual(['super_admin', 'admin_tu', 'kepsek', 'wakamad'])
    expect(hasGlobalVerificationScope(['guru', 'wakamad'])).toBe(true)
    expect(hasGlobalVerificationScope(['guru'])).toBe(false)
    expect(hasGlobalVerificationScope(['wali_kelas', 'guru'])).toBe(false)
  })

  it('falls back when persisted settings are malformed', () => {
    expect(parseVerificationThresholds('{broken')).toEqual(DEFAULT_VERIFICATION_THRESHOLDS)
    expect(normalizeVerificationThresholds({ version: 2, alfaWarning: 6, alfaCritical: 3 })).toEqual(DEFAULT_VERIFICATION_THRESHOLDS)
    expect(normalizeVerificationThresholds({ version: 2, alfaWarning: 2.5, alfaCritical: 6 })).toEqual(DEFAULT_VERIFICATION_THRESHOLDS)
  })

  it('drops legacy percent-based settings (v1) to the Alfa defaults', () => {
    expect(parseVerificationThresholds(JSON.stringify({ version: 1, attendanceWarning: 85, attendanceCritical: 70, attendanceFormula: 'hadir' })))
      .toEqual({ version: 2, alfaWarning: 3, alfaCritical: 6 })
    expect(normalizeVerificationThresholds({ version: 2, alfaWarning: 5, alfaCritical: 10 })).toEqual({ version: 2, alfaWarning: 5, alfaCritical: 10 })
  })

  it('validates Alfa thresholds at the server', () => {
    expect(validateVerificationThresholds({ alfaWarning: 3, alfaCritical: 6 })).toBeNull()
    expect(validateVerificationThresholds({ alfaWarning: 6, alfaCritical: 6 })).toMatch(/lebih besar/)
    expect(validateVerificationThresholds({ alfaWarning: 0, alfaCritical: 6 })).toMatch(/bilangan bulat/)
    expect(validateVerificationThresholds({ alfaWarning: 'x', alfaCritical: 6 })).toMatch(/bilangan bulat/)
  })
})

describe('attendance indicator from final daily status', () => {
  it('uses Alfa days, not the attendance percentage', () => {
    expect(attendanceIndicator(days(95, 0, 0, 2), DEFAULT_VERIFICATION_THRESHOLDS).level).toBe('aman')
    expect(attendanceIndicator(days(95, 0, 0, 3), DEFAULT_VERIFICATION_THRESHOLDS).level).toBe('perhatian')
    expect(attendanceIndicator(days(95, 0, 0, 5), DEFAULT_VERIFICATION_THRESHOLDS).level).toBe('perhatian')
    expect(attendanceIndicator(days(95, 0, 0, 6), DEFAULT_VERIFICATION_THRESHOLDS).level).toBe('kritis')
    expect(attendanceIndicator(days(95, 0, 0, 5), DEFAULT_VERIFICATION_THRESHOLDS).actual).toBe('Alfa 5 hari · kehadiran 95% (95/100 hari)')
  })

  it('never penalizes sakit or izin, even early in the year', () => {
    expect(attendanceIndicator(days(8, 2, 0, 0), DEFAULT_VERIFICATION_THRESHOLDS).level).toBe('aman')
    expect(attendanceIndicator(days(60, 30, 10, 0), DEFAULT_VERIFICATION_THRESHOLDS).level).toBe('aman')
    expect(attendancePercentage(days(80, 10, 5, 5))).toBe(80)
  })

  it('honours custom thresholds', () => {
    const settings = { version: 2 as const, alfaWarning: 1, alfaCritical: 2 }
    expect(attendanceIndicator(days(10, 0, 0, 1), settings).level).toBe('perhatian')
    expect(attendanceIndicator(days(10, 0, 0, 2), settings).level).toBe('kritis')
  })

  it('does not flag a student without any final day', () => {
    const indicator = attendanceIndicator(days(0), DEFAULT_VERIFICATION_THRESHOLDS)
    expect(indicator.level).toBe('aman')
    expect(indicator.noData).toBe(true)
    expect(indicator.label).toBe('Belum ada data')
  })
})

describe('discipline indicator from sanction settings', () => {
  const thresholds = disciplineThresholdsFromSanksi([
    { nama: 'SP3', poin_minimal: 200 }, { nama: 'SP1', poin_minimal: 100 }, { nama: 'SP2', poin_minimal: 150 },
  ])

  it('maps SP1 to attention and SP2 to critical', () => {
    expect(thresholds).toEqual({ perhatian: 100, kritis: 150 })
    expect(disciplineIndicator(99, 0, thresholds).level).toBe('aman')
    expect(disciplineIndicator(100, 0, thresholds).level).toBe('perhatian')
    expect(disciplineIndicator(150, 0, thresholds).level).toBe('kritis')
  })

  it('finds SP1/SP2 by name, not by the cheapest sanction', () => {
    expect(disciplineThresholdsFromSanksi([
      { nama: 'Teguran lisan', poin_minimal: 25 }, { nama: 'Panggilan orang tua', poin_minimal: 50 },
      { nama: 'SP 1', poin_minimal: 100 }, { nama: 'SP 2', poin_minimal: 150 }, { nama: 'SP 3', poin_minimal: 200 },
    ])).toEqual({ perhatian: 100, kritis: 150 })
  })

  it('escalates on issued warning letters regardless of points', () => {
    expect(disciplineIndicator(10, spLevel('sp1'), thresholds).level).toBe('perhatian')
    expect(disciplineIndicator(10, spLevel('SP 2'), thresholds).level).toBe('kritis')
    expect(disciplineIndicator(0, spLevel('sp3'), thresholds).level).toBe('kritis')
    expect(disciplineIndicator(150, spLevel('sp1'), thresholds).level).toBe('kritis')
    expect(spLevel(null)).toBe(0)
  })

  it('falls back to point order or defaults when names are unknown', () => {
    expect(disciplineThresholdsFromSanksi([])).toEqual({ perhatian: 100, kritis: 150 })
    expect(disciplineThresholdsFromSanksi([{ poin_minimal: 60 }])).toEqual({ perhatian: 60, kritis: 150 })
    expect(disciplineThresholdsFromSanksi([{ nama: 'A', poin_minimal: 80 }, { nama: 'B', poin_minimal: 120 }])).toEqual({ perhatian: 80, kritis: 120 })
  })

  it('selects the worst domain without producing a promotion verdict', () => {
    const indicators = [attendanceIndicator(days(95, 0, 0, 0), DEFAULT_VERIFICATION_THRESHOLDS), disciplineIndicator(150, 0, thresholds)]
    expect(worstRisk(indicators)).toBe('kritis')
  })
})

describe('student verification periods and RDM mapping', () => {
  it('maps an academic year to July through June', () => {
    expect(academicYearDates('2025/2026')).toEqual({ startDate: '2025-07-01', endDate: '2026-06-30' })
  })

  it('combines both semester records and detects missing or sub-KKM values', () => {
    const result = summarizeRdmAcademic({
      nilai_smt1: JSON.stringify({ Matematika: 80, Fisika: 70, Kimia: 82 }),
      nilai_smt2: JSON.stringify({ Matematika: 82, Fisika: 78 }),
    }, 10)
    expect(result.total).toBe(3)
    expect(result.problematic).toBe(2)
    expect(result.rows.find(row => row.subject === 'Matematika')?.problematic).toBe(false)
  })
})
