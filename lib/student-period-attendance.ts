import { getFinalAttendanceForClass, type FinalAttendanceDetail } from '@/lib/wali-kelas-attendance'
import { summarizeKelasBinaanAttendance } from '@/lib/kelas-binaan-attendance'
import { todayWIB } from '@/lib/time'

/**
 * Kehadiran harian final siswa pada satu atau beberapa semester, memakai aturan
 * status harian yang sama dengan rekap/cetak absensi (Perizinan Siswa > koreksi
 * wali > catatan guru). Dipakai Full Report dan Insight & Verifikasi Siswa.
 */

export type AttendanceSemester = {
  id: string
  startDate: string | null
  endDate: string | null
  is_active?: number | boolean | null
}

export type AttendanceStudentRef = {
  id: string
  currentClassId: string | null
  /**
   * true bila kelas saat ini (siswa.kelas_id siswa aktif) adalah sumber kebenaran
   * untuk semester aktif, sama dengan modul Kelas. Riwayat kelas semester aktif
   * bisa tertinggal (mis. impor/penempatan lama tanpa sinkron riwayat).
   */
  currentIsAuthoritative?: boolean
}

export type StudentPeriodAttendanceSummary = {
  hadir: number
  sakit: number
  izin: number
  alfa: number
  /** Hari dengan status akhir (Hadir/Sakit/Izin/Alfa). */
  finalCount: number
  /** Hari efektif yang belum punya status akhir (belum ada input / KBM belum selesai). */
  belumFinal: number
  /** Hari final yang statusnya ditetapkan modul Perizinan (siswa atau kepentingan sekolah). */
  viaPerizinan: number
  /** Hari final yang statusnya ditetapkan/dikoreksi wali kelas, per status akhir. */
  waliCorrections: Array<{ status: string; jumlah: number }>
  /** Rekap per bulan (YYYY-MM) dari status akhir. */
  monthly: Array<{ bulan: string; hadir: number; sakit: number; izin: number; alfa: number }>
}

const IN_CHUNK = 80

type Row = Record<string, any>

async function safeAll<T>(db: D1Database, sql: string, binds: unknown[]): Promise<T[]> {
  try {
    const result = await db.prepare(sql).bind(...binds).all<T>()
    return (result.results || []) as T[]
  } catch {
    return []
  }
}

function chunks<T>(items: T[], size = IN_CHUNK): T[][] {
  const result: T[][] = []
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size))
  return result
}

function placeholders(items: unknown[]) {
  return items.map(() => '?').join(',')
}

/** Kelas siswa pada tiap semester: riwayat kelas → kelas tempat absensinya tercatat → kelas saat ini (semester aktif). */
async function resolveSemesterClasses(db: D1Database, students: AttendanceStudentRef[], semesterIds: string[]) {
  const history = new Map<string, string>()
  const recorded = new Map<string, string>()
  for (const part of chunks(students.map(student => student.id))) {
    const [historyRows, recordedRows] = await Promise.all([
      safeAll<Row>(db, `
        SELECT siswa_id, kelas_id, tahun_ajaran_id FROM riwayat_kelas
        WHERE siswa_id IN (${placeholders(part)}) AND tahun_ajaran_id IN (${placeholders(semesterIds)})
        ORDER BY created_at DESC
      `, [...part, ...semesterIds]),
      safeAll<Row>(db, `
        SELECT DISTINCT ab.siswa_id, pm.kelas_id, pm.tahun_ajaran_id
        FROM absensi_siswa ab JOIN penugasan_mengajar pm ON pm.id = ab.penugasan_id
        WHERE ab.siswa_id IN (${placeholders(part)}) AND pm.tahun_ajaran_id IN (${placeholders(semesterIds)})
      `, [...part, ...semesterIds]),
    ])
    // ORDER BY created_at DESC: entri terbaru per semester menang.
    for (const row of historyRows) {
      const key = `${row.siswa_id}__${row.tahun_ajaran_id}`
      if (row.kelas_id && !history.has(key)) history.set(key, String(row.kelas_id))
    }
    for (const row of recordedRows) {
      const key = `${row.siswa_id}__${row.tahun_ajaran_id}`
      if (row.kelas_id && !recorded.has(key)) recorded.set(key, String(row.kelas_id))
    }
  }
  return (student: AttendanceStudentRef, semester: AttendanceSemester) => {
    const key = `${student.id}__${semester.id}`
    if (semester.is_active && student.currentIsAuthoritative && student.currentClassId) return student.currentClassId
    return history.get(key) || recorded.get(key) || (semester.is_active ? student.currentClassId : null) || null
  }
}

export async function loadStudentsDailyAttendance(
  db: D1Database,
  students: AttendanceStudentRef[],
  semesters: AttendanceSemester[],
  options?: { today?: string },
): Promise<Map<string, FinalAttendanceDetail[]>> {
  const result = new Map<string, FinalAttendanceDetail[]>(students.map(student => [student.id, []]))
  const today = options?.today || todayWIB()
  // Hari setelah hari ini belum terjadi; jangan dihitung sebagai "belum ada input".
  const usable = semesters
    .filter(semester => semester.startDate && semester.endDate)
    .map(semester => ({ ...semester, startDate: semester.startDate!, endDate: semester.endDate! < today ? semester.endDate! : today }))
    .filter(semester => semester.startDate <= semester.endDate)
  if (!students.length || !usable.length) return result

  const classOf = await resolveSemesterClasses(db, students, usable.map(semester => semester.id))
  // Pisahkan per semester dan kelas: hari riwayat memakai kelas dan jadwal semesternya sendiri.
  for (const semester of usable) {
    const byClass = new Map<string, string[]>()
    for (const student of students) {
      const classId = classOf(student, semester)
      if (!classId) continue
      byClass.set(classId, [...(byClass.get(classId) || []), student.id])
    }
    for (const [classId, ids] of byClass) {
      for (const part of chunks(ids)) {
        const classData = await getFinalAttendanceForClass(db, classId, semester.startDate, semester.endDate, {
          tahunAjaranId: semester.id,
          historicalStudentIds: part,
          fresh: true,
        })
        for (const id of part) {
          const days = classData?.statusByStudent.get(id)
          if (days?.length) result.get(id)!.push(...days)
        }
      }
    }
  }
  for (const days of result.values()) days.sort((a, b) => a.tanggal.localeCompare(b.tanggal))
  return result
}

export function summarizeStudentPeriodAttendance(days: FinalAttendanceDetail[]): StudentPeriodAttendanceSummary {
  const base = summarizeKelasBinaanAttendance(days)
  const corrections = new Map<string, number>()
  const monthly = new Map<string, { bulan: string; hadir: number; sakit: number; izin: number; alfa: number }>()
  let viaPerizinan = 0
  for (const day of days) {
    if (!day.is_daily_final) continue
    const key = ({ HADIR: 'hadir', SAKIT: 'sakit', IZIN: 'izin', ALFA: 'alfa' } as const)[day.status_akhir as 'HADIR']
    if (!key) continue
    const bulan = day.tanggal.slice(0, 7)
    const row = monthly.get(bulan) || { bulan, hadir: 0, sakit: 0, izin: 0, alfa: 0 }
    row[key] += 1
    monthly.set(bulan, row)
    if (day.sumber_status === 'perizinan_siswa' || day.sumber_status === 'perizinan_sekolah') viaPerizinan += 1
    if (day.sumber_status === 'wali_kelas' || day.sumber_status === 'koreksi_wali_kelas') {
      corrections.set(day.status_akhir, (corrections.get(day.status_akhir) ?? 0) + 1)
    }
  }
  return {
    hadir: base.hadir,
    sakit: base.sakit,
    izin: base.izin,
    alfa: base.alfa,
    finalCount: base.finalCount,
    belumFinal: base.sementara + base.belumAdaInput,
    viaPerizinan,
    waliCorrections: Array.from(corrections, ([status, jumlah]) => ({ status, jumlah })),
    monthly: Array.from(monthly.values()).sort((a, b) => a.bulan.localeCompare(b.bulan)),
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

/** "2026-10" → "Okt 2026". */
export function monthLabel(bulan: string) {
  const [year, month] = bulan.split('-').map(Number)
  return MONTHS[month - 1] ? `${MONTHS[month - 1]} ${year}` : bulan
}
