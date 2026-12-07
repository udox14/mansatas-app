export type FinalAttendanceStatus =
  | 'HADIR'
  | 'SAKIT'
  | 'IZIN'
  | 'ALFA'
  | 'PARSIAL'
  | 'PERLU_KONFIRMASI_WALI'
  | 'BELUM_ADA_INPUT'
  | 'BELUM_ADA_DATA'

export type FinalAttendanceSource =
  | 'guru'
  | 'wali_kelas'
  | 'koreksi_wali_kelas'
  | 'perizinan_siswa'
  | 'perizinan_sekolah'
  | 'perlu_konfirmasi_wali'
  | 'belum_ada_input'
  | 'belum_ada_data'

export type SubmittedBlockStatus = 'HADIR' | 'SAKIT' | 'IZIN' | 'ALFA'
export type StudentPermissionStatus = 'SAKIT' | 'IZIN'

export const ATTENDANCE_STATUS_META: Record<FinalAttendanceStatus, {
  label: string
  code: string
}> = {
  HADIR: { label: 'Hadir', code: 'H' },
  SAKIT: { label: 'Sakit', code: 'S' },
  IZIN: { label: 'Izin', code: 'I' },
  ALFA: { label: 'Alfa', code: 'A' },
  PARSIAL: { label: 'Bolos', code: 'B' },
  PERLU_KONFIRMASI_WALI: { label: 'Perlu keputusan wali', code: 'K' },
  BELUM_ADA_INPUT: { label: 'Belum ada input', code: 'BI' },
  BELUM_ADA_DATA: { label: 'Belum lengkap', code: 'BL' },
}

export const ATTENDANCE_SOURCE_LABELS: Record<FinalAttendanceSource, string> = {
  guru: 'Guru',
  wali_kelas: 'Wali Kelas',
  koreksi_wali_kelas: 'Koreksi Wali',
  perizinan_siswa: 'Perizinan Siswa',
  perizinan_sekolah: 'Perizinan Sekolah',
  perlu_konfirmasi_wali: 'Perlu Keputusan Wali',
  belum_ada_input: 'Belum Ada Input',
  belum_ada_data: 'Belum Lengkap',
}

export function attendanceStatusLabel(status: string | null | undefined) {
  if (!status) return ATTENDANCE_STATUS_META.BELUM_ADA_DATA.label
  const normalized = status === 'BOLOS'
    ? 'PARSIAL'
    : status === 'PERLU KONFIRMASI WALI'
      ? 'PERLU_KONFIRMASI_WALI'
      : status === 'BELUM ADA INPUT'
        ? 'BELUM_ADA_INPUT'
        : status as FinalAttendanceStatus
  return ATTENDANCE_STATUS_META[normalized]?.label || status
}

export function isWaliDecisionPendingStatus(status: string | null | undefined) {
  if (!status) return false
  const normalized = status === 'BOLOS'
    ? 'PARSIAL'
    : status === 'PERLU KONFIRMASI WALI'
      ? 'PERLU_KONFIRMASI_WALI'
      : status === 'BELUM ADA INPUT'
        ? 'BELUM_ADA_INPUT'
        : status === 'BELUM ADA DATA'
          ? 'BELUM_ADA_DATA'
          : status
  return ['PERLU_KONFIRMASI_WALI', 'PARSIAL'].includes(normalized)
}

/**
 * Normalisasi status izin siswa untuk agregasi harian.
 * Detail blok tetap menyimpan status sumbernya (IZIN atau SAKIT).
 */
export function normalizeDailyTeacherBlockStatus(
  status: SubmittedBlockStatus,
  fromStudentPermission = false,
  studentPermissionStatus: SubmittedBlockStatus = 'HADIR',
): SubmittedBlockStatus {
  return fromStudentPermission ? studentPermissionStatus : status
}

/**
 * Status harian dari catatan modul Perizinan Siswa (blok yang sudah dikecualikan
 * dari izin kepentingan sekolah). Sakit mengalahkan Izin; tanpa catatan = undefined.
 */
export function resolveStudentPermissionDailyStatus(
  permissionStatuses: StudentPermissionStatus[],
): StudentPermissionStatus | undefined {
  if (permissionStatuses.length === 0) return undefined
  return permissionStatuses.includes('SAKIT') ? 'SAKIT' : 'IZIN'
}

export function studentPermissionStatusFromReason(
  alasan: string | null | undefined,
): StudentPermissionStatus {
  const normalized = String(alasan || '').trim().toUpperCase().replace(/\s+/g, ' ')
  return [
    'SAKIT DI UKS',
    'SAKIT (DI UKS)',
    'SAKIT PULANG',
    'SAKIT (PULANG)',
  ].includes(normalized)
    ? 'SAKIT'
    : 'IZIN'
}

export type PendingWaliDecisionDate = {
  tanggal: string
  pendingStudents: number
}

export function summarizePendingWaliDecisionDates(
  rows: Array<{
    siswa_id: string
    tanggal: string
    status_akhir: string | null | undefined
    wali_status: string | null | undefined
  }>,
): PendingWaliDecisionDate[] {
  const pendingStudentIdsByDate = new Map<string, Set<string>>()
  for (const row of rows) {
    if (row.wali_status || !isWaliDecisionPendingStatus(row.status_akhir)) continue
    if (!pendingStudentIdsByDate.has(row.tanggal)) pendingStudentIdsByDate.set(row.tanggal, new Set())
    pendingStudentIdsByDate.get(row.tanggal)!.add(row.siswa_id)
  }

  return Array.from(pendingStudentIdsByDate.entries())
    .map(([tanggal, siswaIds]) => ({ tanggal, pendingStudents: siswaIds.size }))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal))
}

export function attendanceStatusCode(status: string | null | undefined) {
  if (!status) return ATTENDANCE_STATUS_META.BELUM_ADA_DATA.code
  const normalized = status === 'BOLOS'
    ? 'PARSIAL'
    : status === 'PERLU KONFIRMASI WALI'
      ? 'PERLU_KONFIRMASI_WALI'
      : status === 'BELUM ADA INPUT'
        ? 'BELUM_ADA_INPUT'
        : status as FinalAttendanceStatus
  return ATTENDANCE_STATUS_META[normalized]?.code || String(status)
}

export function attendanceSourceLabel(source: string | null | undefined) {
  return ATTENDANCE_SOURCE_LABELS[source as FinalAttendanceSource] || 'Belum Lengkap'
}

export function resolveFinalAttendanceStatus(input: {
  teacherStatus: FinalAttendanceStatus
  waliStatus?: SubmittedBlockStatus | null
  fullDaySchoolPermission?: boolean
  /** Status dari modul Perizinan Siswa pada hari itu; mengalahkan koreksi wali dan catatan guru mapel (IZIN → Hadir, SAKIT → Sakit). */
  studentPermissionStatus?: StudentPermissionStatus
}): { status: FinalAttendanceStatus; source: FinalAttendanceSource } {
  if (input.fullDaySchoolPermission) return { status: 'HADIR', source: 'perizinan_sekolah' }
  // Modul Perizinan Siswa adalah prioritas tertinggi status harian, di atas koreksi wali kelas.
  if (input.studentPermissionStatus) {
    // Izin resmi dihitung Hadir; sakit tetap Sakit.
    return { status: input.studentPermissionStatus === 'SAKIT' ? 'SAKIT' : 'HADIR', source: 'perizinan_siswa' }
  }
  if (input.waliStatus) {
    return {
      status: input.waliStatus,
      source: ['HADIR', 'BELUM_ADA_DATA', 'BELUM_ADA_INPUT'].includes(input.teacherStatus)
        ? 'wali_kelas'
        : 'koreksi_wali_kelas',
    }
  }
  if (input.teacherStatus === 'BELUM_ADA_INPUT') return { status: input.teacherStatus, source: 'belum_ada_input' }
  if (input.teacherStatus === 'BELUM_ADA_DATA') return { status: input.teacherStatus, source: 'belum_ada_data' }
  if (input.teacherStatus === 'PERLU_KONFIRMASI_WALI') return { status: input.teacherStatus, source: 'perlu_konfirmasi_wali' }
  return { status: input.teacherStatus, source: 'guru' }
}

export type DailyTeacherStatusResult = {
  status: FinalAttendanceStatus
  submittedBlocks: number
  pendingBlocks: number
  requiresWaliDecision: boolean
  reason: string
}

/** Clock supplied explicitly so replays and boundary tests do not depend on host timezone. */
const attendanceDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
})

export function dailyAttendanceClock(tanggal: string, endTime: string | null, now = new Date()) {
  const today = attendanceDateFormatter.format(now)
  const validTime = endTime && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(endTime) ? endTime : null
  const kbmEndAt = validTime ? `${tanggal}T${validTime}:00+07:00` : null
  const ended = tanggal < today || (tanggal === today && kbmEndAt !== null && now.getTime() >= Date.parse(kbmEndAt))
  return { ended, kbmEndAt, missingEndTime: !validTime }
}

export function deriveDailyTeacherStatus(input: {
  totalBlocks: number
  submittedStatuses: SubmittedBlockStatus[]
  /** Retained for callers compiled against the old input; no longer changes policy. */
  skipIncomplete?: boolean
  dayEnded?: boolean
  missingEndTime?: boolean
}): DailyTeacherStatusResult {
  const totalBlocks = Math.max(0, input.totalBlocks)
  const submittedBlocks = Math.min(totalBlocks, input.submittedStatuses.length)
  const pendingBlocks = Math.max(0, totalBlocks - submittedBlocks)

  if (totalBlocks === 0) {
    return {
      status: 'BELUM_ADA_DATA',
      submittedBlocks: 0,
      pendingBlocks: 0,
      requiresWaliDecision: false,
      reason: 'Tidak ada blok KBM aktif.',
    }
  }

  if (submittedBlocks === 0) {
    return {
      status: 'BELUM_ADA_INPUT',
      submittedBlocks,
      pendingBlocks,
      requiresWaliDecision: false,
      reason: `0/${totalBlocks} blok berdata; belum ada input guru.${input.dayEnded === false && input.missingEndTime ? ' Waktu akhir KBM belum tersedia. Jam pelajaran perlu dilengkapi.' : ''}`,
    }
  }

  if (input.dayEnded === false) {
    return {
      status: 'BELUM_ADA_DATA',
      submittedBlocks,
      pendingBlocks,
      requiresWaliDecision: false,
      reason: input.missingEndTime
        ? 'Waktu akhir KBM belum tersedia. Jam pelajaran perlu dilengkapi sebelum rekap harian ditetapkan.'
        : `Rekap sementara; status harian ditetapkan setelah KBM selesai. ${submittedBlocks}/${totalBlocks} blok sudah berdata.`,
    }
  }

  const considered = input.submittedStatuses.slice(0, submittedBlocks)
  const status = (['ALFA', 'SAKIT', 'IZIN', 'HADIR'] as const).find(item => considered.includes(item)) || 'HADIR'
  const count = considered.filter(item => item === status).length

  const suffix = pendingBlocks > 0
    ? ` ${submittedBlocks}/${totalBlocks} blok sudah berdata; ${pendingBlocks} blok belum diinput. Rekap memakai data yang tersedia setelah KBM selesai.`
    : ''
  const reason = status === 'HADIR'
    ? `Semua blok yang diperhitungkan dihitung Hadir.${suffix}`
    : `Ada catatan ${ATTENDANCE_STATUS_META[status].label} pada ${count} blok pelajaran. Prioritas harian: Alfa, Sakit, Izin, Hadir.${suffix}`

  return {
    status,
    submittedBlocks,
    pendingBlocks,
    requiresWaliDecision: false,
    reason,
  }
}

/** Guru wajib menulis alasan setiap kali menandai siswa Sakit atau Izin di sesi KBM. */
export const ATTENDANCE_NOTE_MIN_LENGTH = 3

export function attendanceNoteRequired(status: string | null | undefined) {
  return status === 'SAKIT' || status === 'IZIN'
}

/** Catatan dianggap terisi bila minimal 3 karakter dan memuat huruf/angka (bukan sekadar "-" atau "."). */
export function isAttendanceNoteFilled(catatan: string | null | undefined) {
  const text = String(catatan || '').trim()
  return text.length >= ATTENDANCE_NOTE_MIN_LENGTH && /[\p{L}\p{N}]/u.test(text)
}

export function isAttendanceNoteMissing(row: { status: string | null | undefined; catatan?: string | null }) {
  return attendanceNoteRequired(row.status) && !isAttendanceNoteFilled(row.catatan)
}

export function attendanceNoteMissingMessage(count: number) {
  return `Catatan wajib diisi untuk siswa yang Sakit atau Izin (${count} siswa belum ada catatan).`
}
