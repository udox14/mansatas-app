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
    expect(normalizeVerificationThresholds({ version: 1, attendanceWarning: 70, attendanceCritical: 80 }))
      .toEqual(DEFAULT_VERIFICATION_THRESHOLDS)
  })

  it('keeps settings saved before the formula option and defaults their formula', () => {
    expect(parseVerificationThresholds(JSON.stringify({ version: 1, attendanceWarning: 85, attendanceCritical: 70 })))
      .toEqual({ version: 1, attendanceWarning: 85, attendanceCritical: 70, attendanceFormula: 'hadir' })
    expect(normalizeVerificationThresholds({ version: 1, attendanceWarning: 85, attendanceCritical: 70, attendanceFormula: 'tanpa_alfa' }).attendanceFormula)
      .toBe('tanpa_alfa')
    expect(normalizeVerificationThresholds({ version: 1, attendanceWarning: 85, attendanceCritical: 70, attendanceFormula: 'lain' }).attendanceFormula)
      .toBe('hadir')
  })
})

describe('attendance indicator from final daily status', () => {
  it('uses the balanced attendance thresholds on final days', () => {
    expect(attendanceIndicator(days(95, 0, 0, 5), DEFAULT_VERIFICATION_THRESHOLDS).level).toBe('aman')
    expect(attendanceIndicator(days(85, 0, 0, 15), DEFAULT_VERIFICATION_THRESHOLDS).level).toBe('perhatian')
    expect(attendanceIndicator(days(79, 0, 0, 21), DEFAULT_VERIFICATION_THRESHOLDS).level).toBe('kritis')
    expect(attendanceIndicator(days(95, 0, 0, 5), DEFAULT_VERIFICATION_THRESHOLDS).actual).toBe('95% (95/100 hari)')
  })

  it('lets sakit and izin reduce attendance only with the default formula', () => {
    const counts = days(80, 10, 5, 5)
    expect(attendancePercentage(counts, 'hadir')).toBe(80)
    expect(attendancePercentage(counts, 'tanpa_alfa')).toBe(95)
    expect(attendanceIndicator(counts, DEFAULT_VERIFICATION_THRESHOLDS).level).toBe('perhatian')
    expect(attendanceIndicator(counts, { ...DEFAULT_VERIFICATION_THRESHOLDS, attendanceFormula: 'tanpa_alfa' }).level).toBe('aman')
  })

  it('asks for attention when no day has a final status', () => {
    const indicator = attendanceIndicator(days(0), DEFAULT_VERIFICATION_THRESHOLDS)
    expect(indicator.level).toBe('perhatian')
    expect(indicator.actual).toBe('0 hari terekap')
  })
})

describe('discipline indicator from sanction settings', () => {
  const thresholds = disciplineThresholdsFromSanksi([
    { poin_minimal: 200 }, { poin_minimal: 100 }, { poin_minimal: 150 },
  ])

  it('maps SP1 to attention and SP2 to critical', () => {
    expect(thresholds).toEqual({ perhatian: 100, kritis: 150 })
    expect(disciplineIndicator(99, 0, thresholds).level).toBe('aman')
    expect(disciplineIndicator(100, 0, thresholds).level).toBe('perhatian')
    expect(disciplineIndicator(150, 0, thresholds).level).toBe('kritis')
  })

  it('escalates on issued warning letters regardless of points', () => {
    expect(disciplineIndicator(10, spLevel('sp1'), thresholds).level).toBe('perhatian')
    expect(disciplineIndicator(10, spLevel('SP 2'), thresholds).level).toBe('kritis')
    expect(disciplineIndicator(0, spLevel('sp3'), thresholds).level).toBe('kritis')
    expect(spLevel(null)).toBe(0)
  })

  it('falls back to default sanction points when none are configured', () => {
    expect(disciplineThresholdsFromSanksi([])).toEqual({ perhatian: 100, kritis: 150 })
    expect(disciplineThresholdsFromSanksi([{ poin_minimal: 60 }])).toEqual({ perhatian: 60, kritis: 150 })
  })

  it('selects the worst domain without producing a promotion verdict', () => {
    const indicators = [attendanceIndicator(days(95, 0, 0, 5), DEFAULT_VERIFICATION_THRESHOLDS), disciplineIndicator(150, 0, thresholds)]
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
