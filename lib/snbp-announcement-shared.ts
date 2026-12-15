import type { AnalitikSiswaComputed } from '@/lib/analitik-kelulusan'

export const SNBP_STATEMENT_VERSION = 'snbp-2027.v1'

export type SnbpParentDecision = 'belum' | 'mengikuti' | 'tidak_mengikuti'
export type SnbpEligibilitySource = 'kuota_utama' | 'pengganti'

export type SnbpAnnouncementConfig = {
  id: string | null
  tahun_ajaran_id: string
  tahun_snbp: number
  kuota_persen: number
  kuota_penuh_persen: number
  tahap_label: string
  catatan_pengumuman: string
  batas_konfirmasi_label: string
  tujuan_pengumpulan: string
  is_published: boolean
  published_at: string | null
  published_by_name: string | null
}

export type SnbpApprovalRow = {
  id: string
  announcement_id: string
  siswa_id: string
  nisn: string | null
  nama_lengkap: string
  kelas_id: string | null
  kelas_nama: string
  rank_snapshot: number
  jumlah_snapshot: number
  rata_snapshot: number
  kuota_persen_snapshot: number
  eligibility_source: SnbpEligibilitySource
  replaced_siswa_id: string | null
  replaced_siswa_nama: string | null
  replaced_by_siswa_id: string | null
  replaced_by_siswa_nama: string | null
  assigned_by_name: string | null
  assigned_at: string | null
  assignment_note: string | null
  published_at: string
  parent_decision: SnbpParentDecision
  parent_name: string | null
  parent_address: string | null
  parent_phone: string | null
  student_phone: string | null
  decline_reason: string | null
  confirmed_at: string | null
  nomor_whatsapp: string | null
  nama_ayah: string | null
  nama_ibu: string | null
  alamat_lengkap_format: string
  wa_reminder_url: string | null
}

export type SnbpCandidateRow = {
  siswa_id: string
  nisn: string | null
  nama_lengkap: string
  kelas_id: string | null
  kelas_nama: string
  rank_snbp: number
  jumlah_snbp: number
  rata_snbp: number
}

export type SnbpApprovalSummary = {
  total: number
  kuotaUtama: number
  pengganti: number
  mengikuti: number
  tidakMengikuti: number
  belum: number
  perluPengganti: number
}

export type AnalitikScopeContext = {
  mode: 'all' | 'scoped'
  allowedClassIds: string[] | null
  canManage: boolean
  canAssignReplacement: boolean
  isBkOrWaliOnly: boolean
}

export type SnbpAnnouncementBundle = {
  config: SnbpAnnouncementConfig
  rows: SnbpApprovalRow[]
  summary: SnbpApprovalSummary
}

export type ParentSnbpBkContact = {
  id: string
  nama_lengkap: string
  nomor_whatsapp: string | null
}

export type ParentSnbpPortalSummary = {
  config: SnbpAnnouncementConfig
  isEligible: boolean
  entry: {
    id: string
    rank_snapshot: number
    rata_snapshot: number
    kuota_persen_snapshot: number
    kelas_nama_snapshot: string
    eligibility_source: SnbpEligibilitySource
    parent_decision: SnbpParentDecision
    parent_name: string | null
    parent_address: string | null
    parent_phone: string | null
    student_phone: string | null
    decline_reason: string | null
    confirmed_at: string | null
  } | null
  defaultParentName: string
  defaultParentAddress: string
  defaultParentPhone: string
  defaultStudentPhone: string
  bkContacts: ParentSnbpBkContact[]
}

export const DEFAULT_SNBP_ANNOUNCEMENT: Omit<
  SnbpAnnouncementConfig,
  'id' | 'tahun_ajaran_id' | 'published_at' | 'published_by_name'
> = {
  tahun_snbp: 2027,
  kuota_persen: 30,
  kuota_penuh_persen: 40,
  tahap_label: 'Tahap 1 (Sementara — Sebelum Nilai TKA)',
  catatan_pengumuman:
    'Pengumuman sementara kuota 30% dari total kuota 40% berdasarkan nilai rapor semester 1–5. Penetapan kuota penuh 40% akan dilakukan setelah nilai TKA resmi diterbitkan.',
  batas_konfirmasi_label: '13 Januari 2027',
  tujuan_pengumpulan: 'Guru BK',
  is_published: false,
}

export function formatStudentFullAddress(row: {
  alamat_lengkap?: string | null
  rt?: string | null
  rw?: string | null
  desa_kelurahan?: string | null
  kecamatan?: string | null
  kabupaten_kota?: string | null
  provinsi?: string | null
  kode_pos?: string | null
}): string {
  const parts: string[] = []
  const street = String(row.alamat_lengkap || '').trim()
  if (street) parts.push(street)

  const rt = String(row.rt || '').trim()
  const rw = String(row.rw || '').trim()
  if (rt || rw) {
    parts.push(`RT ${rt || '-'} / RW ${rw || '-'}`)
  }

  for (const field of [row.desa_kelurahan, row.kecamatan, row.kabupaten_kota, row.provinsi]) {
    const val = String(field || '').trim()
    if (val) parts.push(val)
  }

  const kodePos = String(row.kode_pos || '').trim()
  if (kodePos) parts.push(kodePos)

  return parts.join(', ')
}

export function resolveDefaultParentName(row: {
  nama_ayah?: string | null
  nama_ibu?: string | null
}): string {
  const ayah = String(row.nama_ayah || '').trim()
  if (ayah && ayah !== '-') return ayah
  const ibu = String(row.nama_ibu || '').trim()
  if (ibu && ibu !== '-') return ibu
  return ''
}

export function buildSnbpStatementText(params: {
  tahunSnbp: number
  decision: Exclude<SnbpParentDecision, 'belum'>
}): string {
  if (params.decision === 'mengikuti') {
    return `Dengan ini menyatakan Mengikuti seleksi SNBP tahun ${params.tahunSnbp} dan apabila diterima di PTN dan Prodi pilihan, Kami sanggup Daftar ulang dan tidak akan mengundurkan diri dengan alasan apapun. Demikian surat pernyataan ini saya buat dalam keadaan sadar dan tanpa ada paksaan dari pihak manapun.`
  }
  return `Dengan ini menyatakan Tidak Mengikuti seleksi SNBP tahun ${params.tahunSnbp}. Demikian surat pernyataan ini saya buat dalam keadaan sadar dan tanpa ada paksaan dari pihak manapun.`
}

export type ParentSnbpConfirmationInput = {
  decision: unknown
  parentName: unknown
  parentAddress: unknown
  parentPhone: unknown
  studentPhone?: unknown
  declineReason?: unknown
  checks?: unknown
  confirmKeyword: unknown
}

export type ValidatedParentSnbpConfirmation = {
  decision: Exclude<SnbpParentDecision, 'belum'>
  parentName: string
  parentAddress: string
  parentPhone: string
  studentPhone: string | null
  declineReason: string | null
}

export function validateParentSnbpConfirmation(
  input: ParentSnbpConfirmationInput
): { data: ValidatedParentSnbpConfirmation } | { error: string } {
  const decision = input.decision
  if (decision !== 'mengikuti' && decision !== 'tidak_mengikuti') {
    return { error: 'Pilih keputusan Mengikuti atau Tidak Mengikuti terlebih dahulu.' }
  }

  const parentName = String(input.parentName ?? '').trim()
  if (parentName.length < 2 || parentName.length > 120) {
    return { error: 'Nama orang tua/wali wajib diisi minimal 2 karakter.' }
  }

  const parentAddress = String(input.parentAddress ?? '').trim()
  if (parentAddress.length < 4 || parentAddress.length > 350) {
    return { error: 'Alamat orang tua wajib diisi lengkap.' }
  }

  const parentPhone = String(input.parentPhone ?? '').trim()
  const parentDigits = parentPhone.replace(/\D/g, '')
  if (parentDigits.length < 8 || parentDigits.length > 16) {
    return { error: 'Nomor HP aktif orang tua tidak valid (minimal 8 digit).' }
  }

  const studentPhoneRaw = String(input.studentPhone ?? '').trim()
  const studentPhone = studentPhoneRaw ? studentPhoneRaw.slice(0, 30) : null

  const declineReasonRaw = String(input.declineReason ?? '').trim()
  if (decision === 'tidak_mengikuti' && declineReasonRaw.length < 5) {
    return { error: 'Mohon tuliskan alasan tidak mengikuti seleksi SNBP (minimal 5 karakter).' }
  }
  const declineReason = decision === 'tidak_mengikuti' ? declineReasonRaw.slice(0, 500) : null

  if (!Array.isArray(input.checks) || input.checks.length < 3 || !input.checks.every((v) => v === true)) {
    return { error: 'Semua 3 poin pernyataan kesanggupan wajib dicentang terlebih dahulu.' }
  }

  const expectedKeyword = decision === 'mengikuti' ? 'SETUJU' : 'TIDAK IKUT'
  const typedKeyword = String(input.confirmKeyword ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase()
  if (typedKeyword !== expectedKeyword) {
    return { error: `Ketik "${expectedKeyword}" secara tepat untuk konfirmasi akhir.` }
  }

  return {
    data: {
      decision,
      parentName,
      parentAddress,
      parentPhone,
      studentPhone,
      declineReason,
    },
  }
}

export type SnapshotSyncExistingRow = {
  siswa_id: string
  eligibility_source: SnbpEligibilitySource
  parent_decision: SnbpParentDecision
}

export type SnapshotSyncPlan = {
  toInsert: AnalitikSiswaComputed[]
  toUpdate: AnalitikSiswaComputed[]
  toDeleteSiswaIds: string[]
}

/**
 * Menyusun rencana sinkronisasi snapshot pengumuman secara non-destruktif:
 * - Siswa yang sudah ada & konfirmasi orang tuanya sudah masuk (`parent_decision !== 'belum'`)
 *   atau berasal dari mekanisme pengganti TIDAK PERNAH dihapus.
 * - Siswa baru (misal saat kuota naik 30% -> 40%) ditambahkan dengan status `belum`.
 */
export function planSnbpSnapshotSync(
  existingRows: SnapshotSyncExistingRow[],
  nextEligibleStudents: AnalitikSiswaComputed[]
): SnapshotSyncPlan {
  const existingMap = new Map(existingRows.map((row) => [row.siswa_id, row]))
  const nextIds = new Set(nextEligibleStudents.map((s) => s.id))

  const toInsert: AnalitikSiswaComputed[] = []
  const toUpdate: AnalitikSiswaComputed[] = []
  const toDeleteSiswaIds: string[] = []

  for (const s of nextEligibleStudents) {
    if (existingMap.has(s.id)) {
      toUpdate.push(s)
    } else {
      toInsert.push(s)
    }
  }

  for (const row of existingRows) {
    if (nextIds.has(row.siswa_id)) continue
    if (row.eligibility_source === 'pengganti') continue
    if (row.parent_decision !== 'belum') continue
    toDeleteSiswaIds.push(row.siswa_id)
  }

  return { toInsert, toUpdate, toDeleteSiswaIds }
}

export function buildEmptyAnnouncementSummary(): SnbpApprovalSummary {
  return {
    total: 0,
    kuotaUtama: 0,
    pengganti: 0,
    mengikuti: 0,
    tidakMengikuti: 0,
    belum: 0,
    perluPengganti: 0,
  }
}

export function summarizeApprovalRows(
  rows: Pick<SnbpApprovalRow, 'eligibility_source' | 'parent_decision' | 'replaced_by_siswa_id'>[]
): SnbpApprovalSummary {
  let kuotaUtama = 0
  let pengganti = 0
  let mengikuti = 0
  let tidakMengikuti = 0
  let belum = 0
  let perluPengganti = 0

  for (const row of rows) {
    if (row.eligibility_source === 'pengganti') pengganti++
    else kuotaUtama++

    if (row.parent_decision === 'mengikuti') mengikuti++
    else if (row.parent_decision === 'tidak_mengikuti') {
      tidakMengikuti++
      if (!row.replaced_by_siswa_id) perluPengganti++
    } else {
      belum++
    }
  }

  return {
    total: rows.length,
    kuotaUtama,
    pengganti,
    mengikuti,
    tidakMengikuti,
    belum,
    perluPengganti,
  }
}
