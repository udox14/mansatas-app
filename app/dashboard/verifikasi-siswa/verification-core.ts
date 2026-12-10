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
 * Ambang indikator Kehadiran (diatur Super Admin) berbasis JUMLAH HARI ALFA
 * (tidak hadir tanpa keterangan) dari status absen harian akhir.
 * Sakit dan Izin tidak menurunkan status. Persentase kehadiran
 * (Hadir ÷ hari terekap, sama dengan rekap absensi/Full Report) hanya informasi.
 *
 * Versi 1 (ambang persen) sudah tidak dipakai; nilai tersimpan versi 1 jatuh ke default.
 */
export type VerificationThresholds = {
  version: 2
  /** Perlu Perhatian bila hari Alfa ≥ nilai ini. */
  alfaWarning: number
  /** Kritis bila hari Alfa ≥ nilai ini. */
  alfaCritical: number
}

export type DomainIndicator = {
  domain: 'kehadiran' | 'kedisiplinan'
  level: RiskLevel
  label: string
  reason: string
  actual: string
  threshold: string
  /** Belum ada data untuk dinilai; tidak dihitung sebagai masalah. */
  noData?: boolean
}

export const DEFAULT_VERIFICATION_THRESHOLDS: VerificationThresholds = {
  version: 2,
  alfaWarning: 3,
  alfaCritical: 6,
}

export const MAX_ALFA_THRESHOLD = 365

const RISK_WEIGHT: Record<RiskLevel, number> = { aman: 0, perhatian: 1, kritis: 2 }

function isWholeDay(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_ALFA_THRESHOLD
}

/** Pesan galat validasi ambang, atau null bila sah. Dipakai server action. */
export function validateVerificationThresholds(input: { alfaWarning: unknown; alfaCritical: unknown }) {
  const warning = Number(input.alfaWarning)
  const critical = Number(input.alfaCritical)
  if (!isWholeDay(warning) || !isWholeDay(critical)) return `Ambang Alfa harus bilangan bulat 1–${MAX_ALFA_THRESHOLD} hari.`
  if (critical <= warning) return 'Ambang Kritis harus lebih besar daripada ambang Perlu Perhatian.'
  return null
}

export function normalizeVerificationThresholds(value: unknown): VerificationThresholds {
  const source = value && typeof value === 'object' ? value as Partial<VerificationThresholds> : {}
  if (source.version !== 2 || validateVerificationThresholds({ alfaWarning: source.alfaWarning, alfaCritical: source.alfaCritical })) {
    return { ...DEFAULT_VERIFICATION_THRESHOLDS }
  }
  return { version: 2, alfaWarning: Number(source.alfaWarning), alfaCritical: Number(source.alfaCritical) }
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

/** Persentase kehadiran informatif: Hadir ÷ hari terekap (sama dengan rekap absensi & Full Report). */
export function attendancePercentage(counts: DailyAttendanceCounts) {
  return counts.finalCount > 0 ? counts.hadir / counts.finalCount * 100 : null
}

export function attendanceThresholdText(settings: VerificationThresholds) {
  return `Perlu Perhatian: Alfa ${settings.alfaWarning} hari atau lebih · Kritis: Alfa ${settings.alfaCritical} hari atau lebih`
}

export function attendanceIndicator(counts: DailyAttendanceCounts, settings: VerificationThresholds): DomainIndicator {
  const threshold = attendanceThresholdText(settings)
  if (counts.finalCount <= 0) return {
    domain: 'kehadiran', level: 'aman', label: 'Belum ada data', noData: true,
    reason: 'Belum ada hari dengan status kehadiran akhir pada periode ini.', actual: 'Belum ada hari terekap', threshold,
  }
  const level: RiskLevel = counts.alfa >= settings.alfaCritical ? 'kritis' : counts.alfa >= settings.alfaWarning ? 'perhatian' : 'aman'
  const percentage = attendancePercentage(counts)!
  return {
    domain: 'kehadiran', level, label: riskLabel(level),
    reason: counts.alfa === 0
      ? 'Tidak ada hari Alfa (tanpa keterangan).'
      : `${counts.alfa} hari Alfa (tanpa keterangan)${level === 'aman' ? ', masih di bawah ambang.' : '.'}`,
    actual: `Alfa ${counts.alfa} hari · kehadiran ${formatPercent(percentage)} (${counts.hadir}/${counts.finalCount} hari)`,
    threshold,
  }
}

/** Ambang poin dari Pengaturan Sanksi: Perhatian = poin SP1, Kritis = poin SP2. */
export type DisciplineThresholds = { perhatian: number; kritis: number }
export const DEFAULT_DISCIPLINE_THRESHOLDS: DisciplineThresholds = { perhatian: 100, kritis: 150 }

/**
 * Cari SP1 dan SP2 berdasarkan NAMA sanksi (sama seperti modul SP), bukan urutan
 * poin termurah. Bila nama tidak dikenali, jatuh ke urutan poin lalu ke default.
 */
export function disciplineThresholdsFromSanksi(list: Array<{ nama?: string | null; poin_minimal: number | string | null }>): DisciplineThresholds {
  const valid = list
    .filter(item => item.poin_minimal !== null && item.poin_minimal !== '' && Number.isFinite(Number(item.poin_minimal)))
    .map(item => ({ level: spLevel(item.nama), poin: Number(item.poin_minimal) }))
  const byName = (level: number) => valid.filter(item => item.level === level).map(item => item.poin).sort((a, b) => a - b)[0]
  const sorted = valid.map(item => item.poin).sort((a, b) => a - b)
  const perhatian = byName(1) ?? sorted[0] ?? DEFAULT_DISCIPLINE_THRESHOLDS.perhatian
  const kritis = byName(2) ?? sorted.find(poin => poin > perhatian) ?? Math.max(perhatian + 1, DEFAULT_DISCIPLINE_THRESHOLDS.kritis)
  return { perhatian, kritis: Math.max(kritis, perhatian + 1) }
}

/** Level SP tertinggi (0 bila tidak ada) dari nilai seperti 'sp1', 'SP 2'. */
export function spLevel(value: unknown) {
  const match = String(value ?? '').match(/sp\s*([123])/i)
  return match ? Number(match[1]) : 0
}

export function disciplineThresholdText(thresholds: DisciplineThresholds) {
  return `Perlu Perhatian: ${thresholds.perhatian} poin (batas SP1) atau sudah SP1 · Kritis: ${thresholds.kritis} poin (batas SP2) atau sudah SP2/SP3`
}

/**
 * Indikator Kedisiplinan memakai poin AKUMULASI seluruh pelanggaran terpublikasi
 * (sama dengan dasar penetapan sanksi di modul Kedisiplinan/SP) dan SP tertinggi
 * yang pernah terbit.
 */
export function disciplineIndicator(points: number, highestSp: number, thresholds: DisciplineThresholds = DEFAULT_DISCIPLINE_THRESHOLDS): DomainIndicator {
  const byPoints: RiskLevel = points >= thresholds.kritis ? 'kritis' : points >= thresholds.perhatian ? 'perhatian' : 'aman'
  const bySp: RiskLevel = highestSp >= 2 ? 'kritis' : highestSp >= 1 ? 'perhatian' : 'aman'
  const level = RISK_WEIGHT[bySp] > RISK_WEIGHT[byPoints] ? bySp : byPoints
  const reasons: string[] = []
  if (points > 0) reasons.push(`Akumulasi ${points} poin pelanggaran`)
  if (highestSp > 0) reasons.push(`SP${highestSp} sudah diterbitkan`)
  return {
    domain: 'kedisiplinan', level, label: riskLabel(level),
    reason: reasons.length ? `${reasons.join('; ')}.` : 'Belum ada poin pelanggaran.',
    actual: `${points} poin akumulasi${highestSp ? ` · SP${highestSp}` : ''}`,
    threshold: disciplineThresholdText(thresholds),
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
