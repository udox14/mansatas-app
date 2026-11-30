import {
  calculatePerformance,
  sortTeacherAttendance,
  type AttendanceCounts,
  type PerformancePolicy,
  type TeacherAttendanceSort,
} from './print-summary'

export type SemesterMode = 'pimpinan' | 'grup_guru'
export type SemesterName = 'ganjil' | 'genap'

export type MonthCounts = Omit<AttendanceCounts, 'performa'>

/** Data ringkas per guru per bulan ('YYYY-MM'); dikirim dari server ke klien. */
export type SemesterTeacherData = {
  guruId: string
  guruNama: string
  bulan: Record<string, MonthCounts>
}

export type SemesterSessionInput = {
  guru_id: string
  guru_nama: string
  tanggal: string
  status: string
  kepentingan_sekolah?: boolean
}

export type SemesterMonth = { key: string; label: string; short: string }

export type SemesterTeacherSummary = AttendanceCounts & {
  guruId: string
  guruNama: string
  /** Performa per bulan; null bila guru tidak punya blok pada bulan itu. */
  perBulan: Array<number | null>
}

export type SemesterStatistics = {
  total: AttendanceCounts
  perBulan: Array<number | null>
  komposisi: { hadir: number; sakit: number; izinBiasa: number; izinSekolah: number; alfa: number }
  sebaran: Array<{ label: string; count: number }>
  tertinggi: SemesterTeacherSummary[]
  perhatian: SemesterTeacherSummary[]
}

const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export function emptyCounts(): MonthCounts {
  return { totalBlok: 0, hadir: 0, sakit: 0, izin: 0, izinSekolah: 0, alfa: 0 }
}

export function semesterRange(tahunAwal: number, semester: SemesterName) {
  return semester === 'ganjil'
    ? { start: `${tahunAwal}-07-01`, end: `${tahunAwal}-12-31` }
    : { start: `${tahunAwal + 1}-01-01`, end: `${tahunAwal + 1}-06-30` }
}

export function semesterMonths(tahunAwal: number, semester: SemesterName): SemesterMonth[] {
  const year = semester === 'ganjil' ? tahunAwal : tahunAwal + 1
  const first = semester === 'ganjil' ? 6 : 0
  return Array.from({ length: 6 }, (_, index) => {
    const month = first + index
    return { key: `${year}-${String(month + 1).padStart(2, '0')}`, label: BULAN_PANJANG[month], short: BULAN_PENDEK[month] }
  })
}

export function semesterLabel(tahunAwal: number, semester: SemesterName) {
  return `Semester ${semester === 'ganjil' ? 'Ganjil' : 'Genap'} Tahun Ajaran ${tahunAwal}/${tahunAwal + 1}`
}

/** Menghitung blok per guru per bulan. CUTI tidak masuk target (sama seperti Rekap). */
export function buildSemesterTeacherData(sessions: SemesterSessionInput[]): SemesterTeacherData[] {
  const grouped = new Map<string, SemesterTeacherData>()
  for (const session of sessions) {
    if (session.status === 'CUTI') continue
    let teacher = grouped.get(session.guru_id)
    if (!teacher) {
      teacher = { guruId: session.guru_id, guruNama: session.guru_nama, bulan: {} }
      grouped.set(session.guru_id, teacher)
    }
    const key = session.tanggal.slice(0, 7)
    const counts = teacher.bulan[key] || (teacher.bulan[key] = emptyCounts())
    counts.totalBlok += 1
    if (session.status === 'IZIN' && session.kepentingan_sekolah === true) counts.izinSekolah += 1
    if (session.status === 'TEPAT_WAKTU' || session.status === 'TELAT' || session.status === 'HADIR') counts.hadir += 1
    else if (session.status === 'SAKIT') counts.sakit += 1
    else if (session.status === 'IZIN') counts.izin += 1
    else counts.alfa += 1
  }
  return Array.from(grouped.values())
}

function addCounts(target: MonthCounts, source: MonthCounts) {
  target.totalBlok += source.totalBlok
  target.hadir += source.hadir
  target.sakit += source.sakit
  target.izin += source.izin
  target.izinSekolah += source.izinSekolah
  target.alfa += source.alfa
}

function monthPerformance(counts: MonthCounts | undefined, policy: PerformancePolicy) {
  return counts && counts.totalBlok > 0 ? calculatePerformance(counts, policy) : null
}

export function summarizeSemester(
  data: SemesterTeacherData[],
  months: SemesterMonth[],
  policy: PerformancePolicy,
  sort: TeacherAttendanceSort,
  excludedTeacherIds: ReadonlySet<string> = new Set(),
) {
  const grand = emptyCounts()
  const grandPerMonth = months.map(() => emptyCounts())
  const teachers: SemesterTeacherSummary[] = []

  for (const teacher of data) {
    if (excludedTeacherIds.has(teacher.guruId)) continue
    const total = emptyCounts()
    months.forEach((month, index) => {
      const counts = teacher.bulan[month.key]
      if (!counts) return
      addCounts(total, counts)
      addCounts(grandPerMonth[index], counts)
    })
    if (total.totalBlok === 0) continue
    addCounts(grand, total)
    teachers.push({
      guruId: teacher.guruId,
      guruNama: teacher.guruNama,
      ...total,
      performa: calculatePerformance(total, policy),
      perBulan: months.map(month => monthPerformance(teacher.bulan[month.key], policy)),
    })
  }

  return {
    teachers: sortTeacherAttendance(teachers, sort),
    total: { ...grand, performa: calculatePerformance(grand, policy) } as AttendanceCounts,
    perBulan: grandPerMonth.map(counts => monthPerformance(counts, policy)),
  }
}

export const PERFORMANCE_BANDS = [
  { label: '95% ke atas', min: 95 },
  { label: '85–94%', min: 85 },
  { label: '75–84%', min: 75 },
  { label: 'Di bawah 75%', min: 0 },
] as const

/**
 * tertinggi: peringkat teratas, tetapi seri di batas peringkat tidak dipotong
 * (mis. 10 guru dengan 100% semuanya tampil).
 * perhatian: semua guru dengan performa di bawah ambang (sama dengan yang diberi warna),
 * tanpa batas jumlah. Yang punya alfa diurutkan di atas, lalu performa terendah.
 */
export function buildSemesterStatistics(
  summary: ReturnType<typeof summarizeSemester>,
  threshold: number,
  limit = 3,
): SemesterStatistics {
  const { teachers, total, perBulan } = summary
  const pct = (value: number) => total.totalBlok > 0 ? Math.round(value / total.totalBlok * 1000) / 10 : 0
  const sebaran = PERFORMANCE_BANDS.map((band, index) => {
    const upper = index === 0 ? Infinity : PERFORMANCE_BANDS[index - 1].min
    return { label: band.label, count: teachers.filter(teacher => teacher.performa >= band.min && teacher.performa < upper).length }
  })
  const byName = (a: SemesterTeacherSummary, b: SemesterTeacherSummary) => a.guruNama.localeCompare(b.guruNama, 'id-ID')
  return {
    total,
    perBulan,
    komposisi: {
      hadir: pct(total.hadir),
      sakit: pct(total.sakit),
      izinBiasa: pct(total.izin - total.izinSekolah),
      izinSekolah: pct(total.izinSekolah),
      alfa: pct(total.alfa),
    },
    sebaran,
    tertinggi: (() => {
      const ranked = [...teachers].sort((a, b) => b.performa - a.performa || byName(a, b))
      const cutoff = ranked[Math.min(limit, ranked.length) - 1]?.performa
      return cutoff === undefined ? [] : ranked.filter(teacher => teacher.performa >= cutoff)
    })(),
    perhatian: [...teachers]
      .filter(teacher => teacher.performa < threshold)
      .sort((a, b) => Number(b.alfa > 0) - Number(a.alfa > 0) || a.performa - b.performa || b.alfa - a.alfa || byName(a, b)),
  }
}

/** Nama guru diberi warna hanya di mode pimpinan dan bila performa di bawah ambang. */
export function isBelowThreshold(mode: SemesterMode, performa: number, threshold: number) {
  return mode === 'pimpinan' && performa < threshold
}

export function clampThreshold(value: number) {
  if (!Number.isFinite(value)) return 90
  return Math.min(100, Math.max(0, Math.round(value)))
}

export function defaultSortForMode(mode: SemesterMode): TeacherAttendanceSort {
  return mode === 'pimpinan' ? 'performance_asc' : 'name_asc'
}
