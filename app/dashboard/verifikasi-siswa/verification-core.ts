/**
 * Akses modul ditentukan Manajemen Fitur (feature id `verifikasi-siswa`).
 * Konstanta ini hanya menentukan CAKUPAN data: peran di bawah melihat seluruh
 * kelas, peran lain (guru mapel/wali kelas) hanya kelas yang diajar/dibina.
 */
export const VERIFICATION_GLOBAL_ROLES = ['super_admin', 'admin_tu', 'kepsek', 'wakamad'] as const

export function hasGlobalVerificationScope(roles: string[]) {
  return roles.some(role => (VERIFICATION_GLOBAL_ROLES as readonly string[]).includes(role))
}
export const VERIFICATION_SETTINGS_ID = 'student_verification_thresholds_v1'

export type RiskLevel = 'aman' | 'perhatian' | 'kritis'

/**
 * Rumus persentase kehadiran indikator (berbasis status harian final):
 * - hadir: Hadir ÷ hari terekap (Sakit, Izin, Alfa mengurangi) — sama dengan Full Report.
 * - tanpa_alfa: (Hadir + Sakit + Izin) ÷ hari terekap (hanya Alfa yang mengurangi).
 */
export const ATTENDANCE_FORMULAS = ['hadir', 'tanpa_alfa'] as const
export type AttendanceFormula = typeof ATTENDANCE_FORMULAS[number]
export const ATTENDANCE_FORMULA_LABELS: Record<AttendanceFormula, string> = {
  hadir: 'Hadir ÷ hari terekap (Sakit, Izin, Alfa mengurangi)',
  tanpa_alfa: 'Hanya Alfa yang mengurangi',
}

export type VerificationThresholds = {
  version: 1
  attendanceWarning: number
  attendanceCritical: number
  attendanceFormula: AttendanceFormula
}

export type DomainIndicator = {
  domain: 'kehadiran' | 'kedisiplinan'
  level: RiskLevel
  label: string
  reason: string
  actual: string
  threshold: string
}

export const DEFAULT_VERIFICATION_THRESHOLDS: VerificationThresholds = {
  version: 1,
  attendanceWarning: 90,
  attendanceCritical: 80,
  attendanceFormula: 'hadir',
}

const RISK_WEIGHT: Record<RiskLevel, number> = { aman: 0, perhatian: 1, kritis: 2 }

export function isAttendanceFormula(value: unknown): value is AttendanceFormula {
  return (ATTENDANCE_FORMULAS as readonly unknown[]).includes(value)
}

export function normalizeVerificationThresholds(value: unknown): VerificationThresholds {
  const source = value && typeof value === 'object' ? value as Partial<VerificationThresholds> : {}
  const warning = Number(source.attendanceWarning)
  const critical = Number(source.attendanceCritical)
  if (
    source.version !== 1 ||
    !Number.isFinite(warning) || !Number.isFinite(critical) ||
    critical < 0 || critical > 100 || warning < 0 || warning > 100 || critical >= warning
  ) return { ...DEFAULT_VERIFICATION_THRESHOLDS }
  return {
    version: 1,
    attendanceWarning: warning,
    attendanceCritical: critical,
    // Setting lama (sebelum rumus dapat dipilih) memakai rumus default.
    attendanceFormula: isAttendanceFormula(source.attendanceFormula) ? source.attendanceFormula : DEFAULT_VERIFICATION_THRESHOLDS.attendanceFormula,
  }
}

export function parseVerificationThresholds(raw?: string | null): VerificationThresholds {
  if (!raw) return { ...DEFAULT_VERIFICATION_THRESHOLDS }
  try { return normalizeVerificationThresholds(JSON.parse(raw)) } catch { return { ...DEFAULT_VERIFICATION_THRESHOLDS } }
}

export function worstRisk(indicators: DomainIndicator[]): RiskLevel {
  return indicators.reduce<RiskLevel>((worst, item) =>
    RISK_WEIGHT[item.level] > RISK_WEIGHT[worst] ? item.level : worst, 'aman')
}

export type DailyAttendanceCounts = { hadir: number; sakit: number; izin: number; alfa: number; finalCount: number }

/** Jumlah hari yang dihitung "hadir" menurut rumus yang dipilih. */
export function attendancePresentDays(counts: DailyAttendanceCounts, formula: AttendanceFormula) {
  return formula === 'tanpa_alfa' ? counts.hadir + counts.sakit + counts.izin : counts.hadir
}

export function attendancePercentage(counts: DailyAttendanceCounts, formula: AttendanceFormula) {
  return counts.finalCount > 0 ? attendancePresentDays(counts, formula) / counts.finalCount * 100 : null
}

export function attendanceIndicator(counts: DailyAttendanceCounts, settings: VerificationThresholds): DomainIndicator {
  const threshold = `Perhatian <${settings.attendanceWarning}% · Kritis <${settings.attendanceCritical}% · ${ATTENDANCE_FORMULA_LABELS[settings.attendanceFormula]}`
  const percentage = attendancePercentage(counts, settings.attendanceFormula)
  if (percentage === null) return {
    domain: 'kehadiran', level: 'perhatian', label: 'Perlu Perhatian',
    reason: 'Belum ada hari dengan status kehadiran akhir pada periode ini.', actual: '0 hari terekap', threshold,
  }
  const present = attendancePresentDays(counts, settings.attendanceFormula)
  const level: RiskLevel = percentage < settings.attendanceCritical ? 'kritis' : percentage < settings.attendanceWarning ? 'perhatian' : 'aman'
  return {
    domain: 'kehadiran', level, label: riskLabel(level),
    reason: level === 'aman' ? 'Persentase kehadiran memenuhi ambang.' : `Persentase kehadiran berada di bawah ambang ${level === 'kritis' ? 'kritis' : 'perhatian'}.`,
    actual: `${formatPercent(percentage)} (${present}/${counts.finalCount} hari)`,
    threshold,
  }
}

/** Ambang poin dari Pengaturan Sanksi: Perhatian = poin SP1, Kritis = poin SP2. */
export type DisciplineThresholds = { perhatian: number; kritis: number }
export const DEFAULT_DISCIPLINE_THRESHOLDS: DisciplineThresholds = { perhatian: 100, kritis: 150 }

export function disciplineThresholdsFromSanksi(list: Array<{ poin_minimal: number | string | null }>): DisciplineThresholds {
  const points = list.map(item => Number(item.poin_minimal)).filter(Number.isFinite).sort((a, b) => a - b)
  const perhatian = points[0] ?? DEFAULT_DISCIPLINE_THRESHOLDS.perhatian
  const kritis = points[1] ?? Math.max(perhatian + 1, DEFAULT_DISCIPLINE_THRESHOLDS.kritis)
  return { perhatian, kritis: Math.max(kritis, perhatian) }
}

/** Level SP tertinggi (0 bila tidak ada) dari nilai seperti 'sp1', 'SP 2'. */
export function spLevel(value: unknown) {
  const match = String(value ?? '').match(/sp\s*([123])/i)
  return match ? Number(match[1]) : 0
}

export function disciplineIndicator(points: number, highestSp: number, thresholds: DisciplineThresholds = DEFAULT_DISCIPLINE_THRESHOLDS): DomainIndicator {
  const level: RiskLevel = points >= thresholds.kritis || highestSp >= 2
    ? 'kritis'
    : points >= thresholds.perhatian || highestSp >= 1 ? 'perhatian' : 'aman'
  return {
    domain: 'kedisiplinan', level, label: riskLabel(level),
    reason: highestSp > 0
      ? `SP${highestSp} diterbitkan pada periode ini.`
      : points > 0 ? `Akumulasi ${points} poin pelanggaran.` : 'Tidak ada poin pelanggaran pada periode ini.',
    actual: `${points} poin${highestSp ? ` · SP${highestSp}` : ''}`,
    threshold: `Perhatian ≥${thresholds.perhatian} poin atau SP1 · Kritis ≥${thresholds.kritis} poin atau SP2/SP3`,
  }
}

function formatPercent(value: number) {
  return `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
}

export function riskLabel(level: RiskLevel) {
  return level === 'aman' ? 'Aman' : level === 'kritis' ? 'Kritis' : 'Perlu Perhatian'
}

export function academicYearDates(name: string) {
  const match = name.match(/(\d{4})\s*\/\s*(\d{4})/)
  return match ? { startDate: `${match[1]}-07-01`, endDate: `${match[2]}-06-30` } : { startDate: null, endDate: null }
}

export function relevantSemesterKeys(grade: number) {
  const first = (grade - 10) * 2 + 1
  return first >= 1 && first <= 5 ? [`nilai_smt${first}`, `nilai_smt${first + 1}`] : []
}

export function summarizeRdmAcademic(record: Record<string, unknown> | null, grade: number, fallbackKkm = 75) {
  const keys = relevantSemesterKeys(grade)
  const semesters = keys.map(key => parseObject(record?.[key]))
  const subjects = Array.from(new Set(semesters.flatMap(item => Object.keys(item)))).sort()
  let problematic = 0
  const rows = subjects.map(subject => {
    const values = semesters.map(item => numeric(item[subject]))
    const missing = values.some(value => value === null)
    const below = values.some(value => value !== null && value < fallbackKkm)
    if (missing || below) problematic += 1
    const available = values.filter((value): value is number => value !== null)
    return {
      subject,
      semester1: values[0],
      semester2: values[1],
      average: available.length ? available.reduce((sum, value) => sum + value, 0) / available.length : null,
      problematic: missing || below,
      reason: missing ? 'Nilai semester belum lengkap' : below ? `Ada nilai di bawah KKM ${fallbackKkm}` : 'Tuntas',
    }
  })
  return { total: subjects.length, problematic, rows }
}

function parseObject(value: unknown): Record<string, unknown> {
  if (!value) return {}
  if (typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>
  try {
    const parsed = JSON.parse(String(value))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch { return {} }
}

function numeric(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}
