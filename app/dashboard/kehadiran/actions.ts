// Lokasi: app/dashboard/kehadiran/actions.ts
'use server'

import { getDB } from '@/utils/db-server'
import { getCurrentUser } from '@/utils/auth/server'
import { revalidatePath } from 'next/cache'
import type { PolaJam, SlotJam } from '@/app/dashboard/settings/types'
import { formatNamaKelas } from '@/lib/utils'
import { getEffectiveUser, getActAsDate } from '@/lib/act-as'
import { resolveTeachingAssignmentAccess } from '@/lib/guru-ppl-access'
import { readReplacementScopes, readTeacherPeriods } from '@/lib/teacher-leave-period'
import { currentTimeWIB, todayWIB, nowWIB } from '@/lib/time'
import { getSystemSettingBoolean, SYSTEM_SETTING_KEYS } from '@/lib/system-settings'
import { prepareAttendanceNotificationWork, flushAttendanceNotificationOutbox } from '@/lib/notification-engine'
import { ensureSchemaOnce } from '@/lib/schema-guard'
import { invalidateAttendanceCache } from '@/lib/attendance-cache'
import { requireActionAccess } from '@/lib/action-security'
import { attendanceNoteMissingMessage, isAttendanceNoteFilled, isAttendanceNoteMissing } from '@/lib/attendance-status'
import {
  getKbmExceptionsForDate,
  getKalenderDateStatus,
  splitTeachingSlotsByExceptions,
  type KbmException,
  type TeachingSlotExceptionSegment,
} from '@/lib/kalender-pendidikan'

// ============================================================
// TYPES
// ============================================================
export type BlokMengajar = {
  penugasan_id: string
  mapel_nama: string
  kelas_id: string
  kelas_label: string
  jam_ke_mulai: number
  jam_ke_selesai: number
  jadwal_jam_ke_mulai: number
  jadwal_jam_ke_selesai: number
  jumlah_jam: number
  slot_mulai: string
  slot_selesai: string
  sudah_absen: boolean
  total_siswa: number
  tidak_hadir: number
  exception_segments: TeachingSlotExceptionSegment[]
  is_fully_excepted: boolean
}

async function ensureAbsensiSessionTable(db: D1Database) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS absensi_sesi_guru (
      id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      penugasan_id TEXT NOT NULL REFERENCES penugasan_mengajar(id) ON DELETE CASCADE,
      tanggal      TEXT NOT NULL,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      diinput_oleh TEXT NOT NULL REFERENCES "user"(id),
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(penugasan_id, tanggal)
    )
  `).run()
  await db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_absensi_sesi_guru_penugasan_tgl
    ON absensi_sesi_guru(penugasan_id, tanggal)
  `).run()
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS absensi_sesi_siswa (
      id              TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      penugasan_id    TEXT NOT NULL REFERENCES penugasan_mengajar(id) ON DELETE CASCADE,
      siswa_id        TEXT NOT NULL REFERENCES siswa(id) ON DELETE CASCADE,
      tanggal         TEXT NOT NULL,
      jam_ke_mulai    INTEGER NOT NULL,
      jam_ke_selesai  INTEGER NOT NULL,
      jumlah_jam      INTEGER NOT NULL DEFAULT 1,
      status          TEXT NOT NULL CHECK(status IN ('HADIR','SAKIT','ALFA','IZIN')),
      catatan         TEXT,
      diinput_oleh    TEXT NOT NULL REFERENCES "user"(id),
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(penugasan_id, siswa_id, tanggal)
    )
  `).run()
  await db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_absensi_sesi_siswa_penugasan_tgl
    ON absensi_sesi_siswa(penugasan_id, tanggal)
  `).run()
  await db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_absensi_sesi_siswa_siswa_status_tgl
    ON absensi_sesi_siswa(siswa_id, status, tanggal)
  `).run()
}

export type SiswaAbsensi = {
  siswa_id: string
  nama_lengkap: string
  nisn: string
  foto_url: string | null
  status: 'HADIR' | 'SAKIT' | 'ALFA' | 'IZIN'
  catatan: string
  ada_izin: boolean
  alasan_izin: string
  keterangan_wali_kelas: string | null  // non-null jika wali kelas sudah input keterangan
}

// ============================================================
// HELPER
// ============================================================
function getSlotsHari(raw: string, hari: number): SlotJam[] {
  try {
    const list: PolaJam[] = JSON.parse(raw)
    return list.find(p => p.hari.includes(hari))?.slots ?? []
  } catch { return [] }
}

function hariNum(d: Date): number { const day = d.getDay(); return day === 0 ? 7 : day }

function parseIzinJamPelajaran(raw: unknown): number[] | null {
  if (raw === null || raw === undefined || raw === '') return null
  if (typeof raw === 'number') return Number.isFinite(raw) ? [raw] : []

  const text = String(raw).trim()
  if (!text) return null

  try {
    const parsed = JSON.parse(text)
    if (Array.isArray(parsed)) {
      return parsed.map(Number).filter(Number.isFinite)
    }
    const n = Number(parsed)
    return Number.isFinite(n) ? [n] : []
  } catch {
    const n = Number(text)
    return Number.isFinite(n) ? [n] : []
  }
}

function jamBeririsan(jamIzin: number[] | null, jamKeMulai?: number, jamKeSelesai?: number): boolean {
  if (jamIzin === null) return true
  if (!jamIzin.length) return false
  if (!jamKeMulai || !jamKeSelesai) return true
  return jamIzin.some(jam => jam >= jamKeMulai && jam <= jamKeSelesai)
}

async function getAccessiblePenugasan(
  db: D1Database,
  penugasanId: string,
  guruId: string,
  tanggal?: string,
) {
  const access = await resolveTeachingAssignmentAccess(db, guruId, penugasanId, tanggal)
  if (!access) return null
  const kelas = await db.prepare(`SELECT id AS kelas_id, tingkat, kbm_nonaktif_mulai FROM kelas WHERE id = ? LIMIT 1`)
    .bind(access.kelasId).first<{ kelas_id: string; tingkat: number; kbm_nonaktif_mulai: string | null }>()
  return kelas && { ...kelas, access }
}

// ============================================================
// 1. AMBIL BLOK MENGAJAR GURU HARI INI
//    Menerima optional guruId untuk fitur Act As
//    dan dateOverride untuk admin memilih tanggal
// ============================================================
export async function getBlokMengajarHariIni(guruIdOverride?: string, dateOverride?: string): Promise<{
  error: string | null
  blocks: BlokMengajar[]
  tanggal: string
  hari: number
  hariNama: string
  kbmExceptions?: KbmException[]
  calendarStatus?: { isEffective: boolean; reason: string | null; category: string | null }
}> {
  const HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
  const user = await getCurrentUser()
  if (!user) return { error: 'Unauthorized', blocks: [], tanggal: '', hari: 0, hariNama: '' }

  // Override hanya boleh sama dengan identitas efektif yang sudah divalidasi oleh mekanisme Act As.
  const effective = await getEffectiveUser()
  const effectiveGuruId = effective?.effectiveUserId || user.id
  const guruId = guruIdOverride === effectiveGuruId ? guruIdOverride : effectiveGuruId

  const db = await getDB()
  await ensureSchemaOnce('absensi-session', () => ensureAbsensiSessionTable(db))

  // Gunakan dateOverride jika tersedia (admin memilih tanggal)
  // Jika tidak ada explicit override, baca dari cookie act-as-date
  let tanggal: string
  let hari: number
  const resolvedDateOverride = dateOverride || (await getActAsDate()) || null
  if (resolvedDateOverride && /^\d{4}-\d{2}-\d{2}$/.test(resolvedDateOverride)) {
    tanggal = resolvedDateOverride
    // Hitung hari dari tanggal override: 1=Senin...7=Minggu
    const d = new Date(resolvedDateOverride + 'T00:00:00')
    const day = d.getDay()
    hari = day === 0 ? 7 : day
  } else {
    // Gunakan WIB (UTC+7) agar tanggal & hari tidak terbalik di dini hari
    const now = nowWIB()
    tanggal = todayWIB()
    hari = hariNum(now)
  }

  if (hari === 7) return { error: null, blocks: [], tanggal, hari, hariNama: 'Minggu' }

  const calendarStatus = await getKalenderDateStatus(db, tanggal)
  if (!calendarStatus.isEffective) {
    return {
      error: null,
      blocks: [],
      tanggal,
      hari,
      hariNama: HARI[hari],
      calendarStatus: {
        isEffective: false,
        reason: calendarStatus.reason,
        category: calendarStatus.category,
      },
    }
  }

  const ta = await db.prepare('SELECT id, jam_pelajaran FROM tahun_ajaran WHERE is_active = 1 LIMIT 1').first<any>()
  if (!ta) return { error: 'Tahun ajaran aktif belum diatur', blocks: [], tanggal, hari, hariNama: HARI[hari] }

  const slots = getSlotsHari(ta.jam_pelajaran || '[]', hari)
  if (!slots.length) return { error: null, blocks: [], tanggal, hari, hariNama: HARI[hari] }
  const kbmExceptions = await getKbmExceptionsForDate(db, tanggal)
  const [scopes, periods] = await Promise.all([readReplacementScopes(db, guruId, tanggal), readTeacherPeriods(db, tanggal)])
  const substituteFor = scopes.map(row => row.guru_id)
  const cuti = new Map(periods.map(row => [row.guru_id, row]))

  const rows = (await db.prepare(`
    SELECT jm.penugasan_id, jm.jam_ke, pm.guru_id,
      mp.nama_mapel, k.id as kelas_id, k.tingkat, k.nomor_kelas, k.kelompok
    FROM jadwal_mengajar jm
    JOIN penugasan_mengajar pm ON jm.penugasan_id = pm.id
    JOIN mata_pelajaran mp ON pm.mapel_id = mp.id
    JOIN kelas k ON pm.kelas_id = k.id
    WHERE jm.tahun_ajaran_id = ? AND jm.hari = ?
      AND (
        pm.guru_id = ? OR pm.guru_id IN (SELECT value FROM json_each(?))
        OR pm.id IN (
          SELECT penugasan_mengajar_id FROM guru_ppl_mapping
          WHERE guru_ppl_id = ? AND berlaku_mulai <= ?
            AND (berlaku_selesai IS NULL OR berlaku_selesai >= ?)
        )
      )
      AND (k.kbm_nonaktif_mulai IS NULL OR k.kbm_nonaktif_mulai > ?)
    ORDER BY jm.jam_ke
  `).bind(ta.id, hari, guruId, JSON.stringify(substituteFor), guruId, tanggal, tanggal, tanggal).all<any>()).results || []

  if (!rows.length) return { error: null, blocks: [], tanggal, hari, hariNama: HARI[hari] }

  // Ambil absensi + total siswa per kelas (batch efisien)
  const kelasIds = [...new Set(rows.map((r: any) => r.kelas_id))]
  const penugasanIds = [...new Set(rows.map((r: any) => r.penugasan_id))]

  const [siswaCountRes, absenCountRes, sesiRes] = await Promise.all([
    db.prepare(
      `SELECT kelas_id, COUNT(*) as cnt FROM siswa WHERE status = 'aktif' AND kelas_id IN (${kelasIds.map(() => '?').join(',')}) GROUP BY kelas_id`
    ).bind(...kelasIds).all<any>(),
    db.prepare(
      `SELECT penugasan_id, COUNT(*) as cnt FROM absensi_siswa WHERE tanggal = ? AND penugasan_id IN (${penugasanIds.map(() => '?').join(',')}) GROUP BY penugasan_id`
    ).bind(tanggal, ...penugasanIds).all<any>(),
    db.prepare(
      `SELECT penugasan_id FROM absensi_sesi_guru WHERE tanggal = ? AND penugasan_id IN (${penugasanIds.map(() => '?').join(',')})`
    ).bind(tanggal, ...penugasanIds).all<any>(),
  ])

  const siswaCountMap = new Map((siswaCountRes.results || []).map((r: any) => [r.kelas_id, r.cnt]))
  const absenCountMap = new Map((absenCountRes.results || []).map((r: any) => [r.penugasan_id, r.cnt]))
  const sesiSet = new Set((sesiRes.results || []).map((r: any) => r.penugasan_id))

  // Group per penugasan
  const grouped = new Map<string, any[]>()
  for (const r of rows) {
    if (cuti.has(r.guru_id) && !substituteFor.includes(r.guru_id)) continue
    if (!grouped.has(r.penugasan_id)) grouped.set(r.penugasan_id, [])
    grouped.get(r.penugasan_id)!.push(r)
  }

  const blocks: BlokMengajar[] = []
  for (const [pid, pRows] of grouped) {
    const jamList = pRows.map((r: any) => r.jam_ke).sort((a: number, b: number) => a - b)
    const f = pRows[0]
    const jadwalJM = jamList[0], jadwalJS = jamList[jamList.length - 1]
    const slotState = splitTeachingSlotsByExceptions(
      kbmExceptions,
      { id: f.kelas_id, tingkat: Number(f.tingkat) },
      jamList
    )
    const jM = slotState.activeJamKe[0] ?? jadwalJM
    const jS = slotState.activeJamKe[slotState.activeJamKe.length - 1] ?? jadwalJS
    const sM = slots.find(s => s.id === jM), sS = slots.find(s => s.id === jS)
    const totalSiswa = siswaCountMap.get(f.kelas_id) || 0
    const tidakHadir = absenCountMap.get(pid) || 0
    blocks.push({
      penugasan_id: pid, mapel_nama: f.nama_mapel,
      kelas_id: f.kelas_id, kelas_label: formatNamaKelas(f.tingkat, f.nomor_kelas, f.kelompok),
      jam_ke_mulai: jM, jam_ke_selesai: jS,
      jadwal_jam_ke_mulai: jadwalJM, jadwal_jam_ke_selesai: jadwalJS,
      jumlah_jam: slotState.activeJamKe.length,
      slot_mulai: sM?.mulai ?? '-', slot_selesai: sS?.selesai ?? '-',
      sudah_absen: sesiSet.has(pid), total_siswa: totalSiswa, tidak_hadir: tidakHadir,
      exception_segments: slotState.exceptionSegments,
      is_fully_excepted: slotState.activeJamKe.length === 0,
    })
  }
  blocks.sort((a, b) => a.jam_ke_mulai - b.jam_ke_mulai)
  return { error: null, blocks, tanggal, hari, hariNama: HARI[hari], kbmExceptions }
}

// ============================================================
// 2. LOAD SISWA + ABSENSI EXISTING + IZIN AKTIF
// ============================================================
export async function loadSiswaAbsensi(penugasanId: string, kelasId: string, tanggal: string, jamKeMulai?: number, jamKeSelesai?: number): Promise<{
  error: string | null; siswa: SiswaAbsensi[]
}> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Unauthorized', siswa: [] }
  const db = await getDB()
  const effective = await getEffectiveUser()
  const guruId = effective?.effectiveUserId || user.id
  const accessiblePenugasan = await getAccessiblePenugasan(db, penugasanId, guruId, tanggal)
  if (!accessiblePenugasan || accessiblePenugasan.kelas_id !== kelasId) {
    return { error: 'Penugasan tidak ditemukan atau bukan sesi mengajar Anda.', siswa: [] }
  }

  const [siswaRes, absensiRes, izinRes, izinKeluarRes, waliKelasRes] = await Promise.all([
    db.prepare(`SELECT id, nama_lengkap, nisn, foto_url FROM siswa WHERE kelas_id = ? AND status = 'aktif' ORDER BY nama_lengkap`).bind(kelasId).all<any>(),
    db.prepare(`SELECT siswa_id, status, catatan FROM absensi_siswa WHERE penugasan_id = ? AND tanggal = ?`).bind(penugasanId, tanggal).all<any>(),
    db.prepare(`
      SELECT itk.siswa_id, itk.alasan, itk.keterangan, itk.jam_pelajaran, u.nama_lengkap as pelapor_nama
      FROM izin_tidak_masuk_kelas itk
      LEFT JOIN "user" u ON itk.diinput_oleh = u.id
      WHERE itk.tanggal = ? AND itk.siswa_id IN (SELECT id FROM siswa WHERE kelas_id = ? AND status = 'aktif')
    `).bind(tanggal, kelasId).all<any>(),
    db.prepare(`
      SELECT ik.siswa_id, ik.keterangan, u.nama_lengkap as pelapor_nama
      FROM izin_keluar_komplek ik
      LEFT JOIN "user" u ON ik.diinput_oleh = u.id
      WHERE ik.status = 'BELUM KEMBALI' AND ik.siswa_id IN (SELECT id FROM siswa WHERE kelas_id = ? AND status = 'aktif')
    `).bind(kelasId).all<any>(),
    db.prepare(`SELECT siswa_id, status, keterangan FROM keterangan_absensi_wali_kelas WHERE tanggal = ? AND siswa_id IN (SELECT id FROM siswa WHERE kelas_id = ? AND status = 'aktif')`).bind(tanggal, kelasId).all<any>(),
  ])

  const absenMap = new Map<string, { status: string; catatan: string }>()
  for (const a of absensiRes.results || []) absenMap.set(a.siswa_id, { status: a.status, catatan: a.catatan || '' })
  const izinMap = new Map<string, string>()
  for (const i of izinRes.results || []) {
    if (jamBeririsan(parseIzinJamPelajaran(i.jam_pelajaran), jamKeMulai, jamKeSelesai)) {
      const detail = [
        i.alasan || 'Izin',
        i.pelapor_nama ? `oleh ${i.pelapor_nama}` : '',
        i.keterangan ? `- ${i.keterangan}` : '',
      ].filter(Boolean).join(' ')
      izinMap.set(i.siswa_id, detail)
    }
  }
  for (const i of izinKeluarRes.results || []) {
    if (!izinMap.has(i.siswa_id)) {
      izinMap.set(i.siswa_id, [
        'Keluar komplek',
        i.pelapor_nama ? `oleh ${i.pelapor_nama}` : '',
        i.keterangan ? `- ${i.keterangan}` : '',
      ].filter(Boolean).join(' '))
    }
  }
  const waliMap = new Map<string, { status: string; keterangan: string }>()
  for (const w of waliKelasRes.results || []) waliMap.set(w.siswa_id, { status: w.status, keterangan: w.keterangan || '' })

  return {
    error: null,
    siswa: (siswaRes.results || []).map((s: any) => {
      const ab = absenMap.get(s.id)
      const adaIzin = izinMap.has(s.id)
      const wali = waliMap.get(s.id)

      // Status input guru harus independen dari keputusan harian wali kelas.
      // Prioritas status: perizinan per blok > absensi guru yang sudah tersimpan > HADIR.
      // Keputusan wali tetap ditampilkan sebagai informasi, tetapi tidak menjadi nilai input guru.
      let status: SiswaAbsensi['status']
      let catatan: string
      if (adaIzin) {
        status = 'IZIN'
        catatan = izinMap.get(s.id) || ''
      } else if (ab) {
        status = ab.status as any
        catatan = ab.catatan
      } else {
        status = 'HADIR'
        catatan = ''
      }

      return {
        siswa_id: s.id, nama_lengkap: s.nama_lengkap, nisn: s.nisn, foto_url: s.foto_url ?? null,
        status, catatan,
        ada_izin: adaIzin, alasan_izin: izinMap.get(s.id) || '',
        keterangan_wali_kelas: wali ? (wali.keterangan || wali.status) : null,
      }
    }),
  }
}

// ============================================================
// 3. SIMPAN ABSENSI BATCH (sparse: hanya non-HADIR)
//    Mendukung Act As: diinput_oleh = real admin user ID
// ============================================================
export async function simpanAbsensi(
  penugasanId: string, tanggal: string,
  slotMulai: string, slotSelesai: string,
  jamKeMulai: number, jamKeSelesai: number, jumlahJam: number,
  dataAbsen: Array<{ siswa_id: string; status: string; catatan: string }>
): Promise<{ error?: string; success?: string }> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Unauthorized' }
  await requireActionAccess('kehadiran', 'create')

  // Cek act-as: gunakan real user ID untuk audit trail
  const effective = await getEffectiveUser()
  const diinputOleh = effective?.realUserId || user.id
  const guruId = effective?.effectiveUserId || user.id

  const db = await getDB()
  await ensureSchemaOnce('absensi-session', () => ensureAbsensiSessionTable(db))
  const penugasan = await getAccessiblePenugasan(db, penugasanId, guruId, tanggal)
  if (!penugasan) return { error: 'Penugasan tidak ditemukan atau bukan sesi mengajar Anda.' }
  if (penugasan.access.ownerOnLeave && penugasan.access.actorKind === 'GURU') return { error: 'Guru utama tercatat cuti pada tanggal ini.' }
  if (penugasan.access.actorKind === 'PENGGANTI') {
    const saved = await db.prepare('SELECT diinput_oleh FROM absensi_sesi_guru WHERE penugasan_id = ? AND tanggal = ?')
      .bind(penugasanId, tanggal).first<{ diinput_oleh: string }>()
    if (saved && saved.diinput_oleh !== user.id) return { error: 'Presensi sesi sudah diisi oleh pelaksana lain.' }
  }
  const calendarStatus = await getKalenderDateStatus(db, tanggal, {
    kelasId: penugasan.kelas_id,
    tingkat: Number(penugasan.tingkat),
  })
  if (!calendarStatus.isEffective) {
    return { error: `Tanggal ini tidak efektif pembelajaran untuk kelas tersebut${calendarStatus.reason ? `: ${calendarStatus.reason}` : ''}. Absensi tidak perlu disimpan.` }
  }
  if (penugasan.kbm_nonaktif_mulai && penugasan.kbm_nonaktif_mulai <= tanggal) {
    return { error: 'Kelas ini sudah dinonaktifkan dari kewajiban KBM. Absensi tidak perlu disimpan.' }
  }
  const validStatuses = new Set(['HADIR', 'SAKIT', 'IZIN', 'ALFA'])
  const uniqueStudentIds = [...new Set(dataAbsen.map(row => row.siswa_id))]
  if (
    dataAbsen.length === 0 ||
    uniqueStudentIds.length !== dataAbsen.length ||
    dataAbsen.some(row => !row.siswa_id || !validStatuses.has(row.status))
  ) {
    return { error: 'Data siswa atau status absensi tidak valid.' }
  }
  const missingNotes = dataAbsen.filter(isAttendanceNoteMissing).length
  if (missingNotes > 0) {
    return { error: attendanceNoteMissingMessage(missingNotes) }
  }
  const studentPlaceholders = uniqueStudentIds.map(() => '?').join(',')
  const students = await db.prepare(`
    SELECT id FROM siswa
    WHERE kelas_id = ? AND status = 'aktif' AND id IN (${studentPlaceholders})
  `).bind(penugasan.kelas_id, ...uniqueStudentIds).all<{ id: string }>()
  if ((students.results || []).length !== uniqueStudentIds.length) {
    return { error: 'Ada siswa yang tidak aktif atau tidak berada di kelas sesi ini.' }
  }
  const tanggalDate = new Date(tanggal + 'T00:00:00')
  const hari = tanggalDate.getDay() === 0 ? 7 : tanggalDate.getDay()
  const ta = await db.prepare('SELECT id, jam_pelajaran FROM tahun_ajaran WHERE is_active = 1 LIMIT 1').first<any>()
  if (!ta) return { error: 'Tahun ajaran aktif belum diatur.' }
  const jadwalRows = await db.prepare(`
    SELECT jam_ke FROM jadwal_mengajar
    WHERE penugasan_id = ? AND tahun_ajaran_id = ? AND hari = ?
    ORDER BY jam_ke
  `).bind(penugasanId, ta.id, hari).all<{ jam_ke: number }>()
  const slotState = splitTeachingSlotsByExceptions(
    await getKbmExceptionsForDate(db, tanggal),
    { id: penugasan.kelas_id, tingkat: Number(penugasan.tingkat) },
    (jadwalRows.results || []).map(row => Number(row.jam_ke))
  )
  if (slotState.activeJamKe.length === 0) {
    const alasan = slotState.exceptionSegments.map(item => item.judul).join(', ')
    return { error: `Seluruh jam pada jadwal ini dikecualikan dari KBM${alasan ? `: ${alasan}` : ''}. Absensi tidak perlu disimpan.` }
  }
  const expectedJamMulai = slotState.activeJamKe[0]
  const expectedJamSelesai = slotState.activeJamKe[slotState.activeJamKe.length - 1]
  if (jamKeMulai !== expectedJamMulai || jamKeSelesai !== expectedJamSelesai || jumlahJam !== slotState.activeJamKe.length) {
    return { error: `Jam efektif absensi berubah menjadi jam ${expectedJamMulai}-${expectedJamSelesai} (${slotState.activeJamKe.length} JP). Silakan refresh halaman.` }
  }
  const attendanceTimeRestrictionEnabled = await getSystemSettingBoolean(
    SYSTEM_SETTING_KEYS.attendanceTimeRestriction,
    false
  )

  if (attendanceTimeRestrictionEnabled) {
    const { hours, minutes } = currentTimeWIB()
    const [mulaiH, mulaiM] = slotMulai.split(':').map(Number)
    const [selesaiH, selesaiM] = slotSelesai.split(':').map(Number)

    const mulaiMinutes = (mulaiH * 60 + mulaiM) - 5
    const selesaiMinutes = selesaiH * 60 + selesaiM
    const currentMinutes = hours * 60 + minutes

    if (currentMinutes < mulaiMinutes) {
      return { error: `Belum waktunya. Absensi bisa diisi mulai pukul ${slotMulai}.` }
    }
    if (currentMinutes > selesaiMinutes) {
      return { error: `Waktu pengisian absensi sudah berakhir (batas: ${slotSelesai}).` }
    }
  }

  const toSave = dataAbsen.filter(d => d.status !== 'HADIR')
  const previousRows = await db.prepare(`
    SELECT siswa_id, status
    FROM absensi_siswa
    WHERE penugasan_id = ? AND tanggal = ?
  `).bind(penugasanId, tanggal).all<{ siswa_id: string; status: string }>()
  const previousStatus = new Map((previousRows.results || []).map(row => [row.siswa_id, row.status]))
  const changedNotificationIds = toSave
    .filter(row => ['ALFA', 'SAKIT', 'IZIN'].includes(row.status) && previousStatus.get(row.siswa_id) !== row.status)
    .map(row => row.siswa_id)
  const delStmt = db.prepare('DELETE FROM absensi_siswa WHERE penugasan_id = ? AND tanggal = ?').bind(penugasanId, tanggal)
  const delSnapshotStmt = db.prepare('DELETE FROM absensi_sesi_siswa WHERE penugasan_id = ? AND tanggal = ?').bind(penugasanId, tanggal)
  const snapshotStmts = dataAbsen.map(d => db.prepare(`
    INSERT INTO absensi_sesi_siswa
      (penugasan_id, siswa_id, tanggal, jam_ke_mulai, jam_ke_selesai, jumlah_jam, status, catatan, diinput_oleh)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    penugasanId, d.siswa_id, tanggal, jamKeMulai, jamKeSelesai, jumlahJam,
    d.status, d.catatan || null, diinputOleh
  ))
  const upsertSesiStmt = db.prepare(`
    INSERT INTO absensi_sesi_guru (penugasan_id, tanggal, submitted_at, diinput_oleh, updated_at)
    VALUES (?, ?, datetime('now'), ?, datetime('now'))
    ON CONFLICT(penugasan_id, tanggal) DO UPDATE SET
      diinput_oleh = excluded.diinput_oleh,
      updated_at = excluded.updated_at
  `).bind(penugasanId, tanggal, diinputOleh)
  const claimReplacementSession = penugasan.access.actorKind === 'PENGGANTI' ? db.prepare(`
    INSERT INTO absensi_sesi_guru (penugasan_id, tanggal, submitted_at, diinput_oleh, updated_at)
    SELECT ?, ?, datetime('now'), ?, datetime('now')
    WHERE NOT EXISTS (SELECT 1 FROM absensi_sesi_guru WHERE penugasan_id = ? AND tanggal = ? AND diinput_oleh = ?)
  `).bind(penugasanId, tanggal, diinputOleh, penugasanId, tanggal, diinputOleh) : null

  const insStmts = toSave.map(d => db.prepare(
    `INSERT INTO absensi_siswa (penugasan_id,siswa_id,tanggal,jam_ke_mulai,jam_ke_selesai,jumlah_jam,status,catatan,diinput_oleh) VALUES (?,?,?,?,?,?,?,?,?)`
  ).bind(penugasanId, d.siswa_id, tanggal, jamKeMulai, jamKeSelesai, jumlahJam, d.status, d.catatan || null, diinputOleh))
  try {
    const work = await prepareAttendanceNotificationWork(db, { penugasanId, tanggal,
      siswaIds: dataAbsen.map(d => d.siswa_id), notifyIds: changedNotificationIds })
    await db.batch([...(claimReplacementSession ? [claimReplacementSession] : []), delStmt, delSnapshotStmt, ...insStmts, ...snapshotStmts, upsertSesiStmt, ...work])
  } catch (error: unknown) { return { error: error instanceof Error ? error.message : 'Absensi gagal disimpan.' } }
  invalidateAttendanceCache()
  try { await flushAttendanceNotificationOutbox(db) } catch (error) { console.error('Antrean absensi akan dipulihkan oleh cron:', error) }

  revalidatePath('/dashboard/kehadiran')
  revalidatePath('/dashboard/rekap-absensi')
  return { success: `Absensi disimpan! ${toSave.length} siswa tidak hadir.` }
}

// Koreksi dari rekap hanya mengubah status siswa. Identitas dan waktu submit
// pertama pada absensi_sesi_guru sengaja tidak disentuh agar audit tidak tertukar.
export async function koreksiAbsensiDariRekap(
  penugasanId: string,
  tanggal: string,
  changes: Array<{ siswa_id: string; status: 'HADIR' | 'SAKIT' | 'IZIN' | 'ALFA'; catatan?: string }>,
): Promise<{ error?: string; success?: string }> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Unauthorized' }
  await requireActionAccess('kehadiran', 'create')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || changes.length === 0) return { error: 'Data koreksi tidak valid.' }
  const date = new Date(`${tanggal}T00:00:00`)
  const hari = date.getDay() === 0 ? 7 : date.getDay()

  const effective = await getEffectiveUser()
  const guruId = effective?.effectiveUserId || user.id
  const db = await getDB()
  await ensureSchemaOnce('absensi-session', () => ensureAbsensiSessionTable(db))

  const penugasan = await getAccessiblePenugasan(db, penugasanId, guruId, tanggal)
  if (!penugasan) return { error: 'Penugasan tidak ditemukan atau bukan sesi mengajar Anda.' }
  const session = await db.prepare(`
    SELECT diinput_oleh FROM absensi_sesi_guru WHERE penugasan_id = ? AND tanggal = ?
  `).bind(penugasanId, tanggal).first<{ diinput_oleh: string }>()
  if (!session) return { error: 'Sesi absensi belum ditemukan.' }
  if (penugasan.access.actorKind === 'PENGGANTI' && session.diinput_oleh !== user.id) return { error: 'Presensi sesi diisi oleh pelaksana lain.' }

  const validStatuses = new Set(['HADIR', 'SAKIT', 'IZIN', 'ALFA'])
  const unique = new Map(changes.map(change => [change.siswa_id, change]))
  if ([...unique.values()].some(change => !change.siswa_id || !validStatuses.has(change.status)
    || (change.catatan !== undefined && (typeof change.catatan !== 'string' || change.catatan.length > 500)))) {
    return { error: 'Status absensi tidak valid.' }
  }
  const studentIds = [...unique.keys()]
  const placeholders = studentIds.map(() => '?').join(',')
  const students = await db.prepare(`
    SELECT id FROM siswa WHERE kelas_id = ? AND id IN (${placeholders})
  `).bind(penugasan.kelas_id, ...studentIds).all<{ id: string }>()
  if ((students.results || []).length !== studentIds.length) return { error: 'Ada siswa yang tidak berada di kelas sesi ini.' }

  const existing = await db.prepare(`
    SELECT siswa_id, jam_ke_mulai, jam_ke_selesai, jumlah_jam, catatan
    FROM absensi_sesi_siswa WHERE penugasan_id = ? AND tanggal = ?
  `).bind(penugasanId, tanggal).all<any>()
  const existingMap = new Map((existing.results || []).map(row => [row.siswa_id, row]))
  // Sesi lama bisa belum punya snapshot; catatan guru tetap dibaca dari absensi_siswa.
  const legacyNotes = await db.prepare(`
    SELECT siswa_id, catatan FROM absensi_siswa WHERE penugasan_id = ? AND tanggal = ?
  `).bind(penugasanId, tanggal).all<{ siswa_id: string; catatan: string | null }>()
  const legacyNoteMap = new Map((legacyNotes.results || []).map(row => [row.siswa_id, row.catatan]))
  const finalNote = (change: { siswa_id: string; catatan?: string }) => {
    const provided = String(change.catatan || '').trim()
    if (isAttendanceNoteFilled(provided)) return provided
    return existingMap.get(change.siswa_id)?.catatan || legacyNoteMap.get(change.siswa_id) || null
  }
  const missingNotes = [...unique.values()]
    .filter(change => isAttendanceNoteMissing({ status: change.status, catatan: finalNote(change) })).length
  if (missingNotes > 0) return { error: attendanceNoteMissingMessage(missingNotes) }
  const scheduledSlots = await db.prepare(`
    SELECT MIN(jam_ke) AS jam_ke_mulai, MAX(jam_ke) AS jam_ke_selesai
    FROM jadwal_mengajar
    WHERE penugasan_id = ? AND hari = ?
  `).bind(penugasanId, hari).first<{ jam_ke_mulai: number | null; jam_ke_selesai: number | null }>()
  const fallback = (existing.results || [])[0] || (scheduledSlots?.jam_ke_mulai && scheduledSlots.jam_ke_selesai
    ? {
        jam_ke_mulai: scheduledSlots.jam_ke_mulai,
        jam_ke_selesai: scheduledSlots.jam_ke_selesai,
        jumlah_jam: Number(scheduledSlots.jam_ke_selesai) - Number(scheduledSlots.jam_ke_mulai) + 1,
        catatan: null,
      }
    : null)
  if (!fallback) return { error: 'Jam mengajar sesi ini tidak ditemukan.' }

  const statements: D1PreparedStatement[] = []
  for (const change of unique.values()) {
    const previous = existingMap.get(change.siswa_id) || fallback
    const jamMulai = Number(previous.jam_ke_mulai)
    const jamSelesai = Number(previous.jam_ke_selesai)
    const jumlahJam = Number(previous.jumlah_jam)
    const catatan = finalNote(change)
    statements.push(db.prepare(`
      INSERT INTO absensi_sesi_siswa
        (penugasan_id, siswa_id, tanggal, jam_ke_mulai, jam_ke_selesai, jumlah_jam, status, catatan, diinput_oleh, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(penugasan_id, siswa_id, tanggal) DO UPDATE SET
        status = excluded.status, catatan = COALESCE(excluded.catatan, catatan), updated_at = excluded.updated_at
    `).bind(penugasanId, change.siswa_id, tanggal, jamMulai, jamSelesai, jumlahJam, change.status, catatan, user.id))
    if (change.status === 'HADIR') {
      statements.push(db.prepare('DELETE FROM absensi_siswa WHERE penugasan_id = ? AND siswa_id = ? AND tanggal = ?').bind(penugasanId, change.siswa_id, tanggal))
    } else {
      statements.push(db.prepare(`
        INSERT INTO absensi_siswa
          (penugasan_id, siswa_id, tanggal, jam_ke_mulai, jam_ke_selesai, jumlah_jam, status, catatan, diinput_oleh)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(penugasan_id, siswa_id, tanggal) DO UPDATE SET
          status = excluded.status, catatan = COALESCE(excluded.catatan, catatan), updated_at = datetime('now')
      `).bind(penugasanId, change.siswa_id, tanggal, jamMulai, jamSelesai, jumlahJam, change.status, catatan, user.id))
    }
  }
  const work = await prepareAttendanceNotificationWork(db, { penugasanId, tanggal, siswaIds: [...unique.keys()], notifyIds: [...unique.values()].filter(c => c.status !== 'HADIR' && existingMap.get(c.siswa_id)?.status !== c.status).map(c => c.siswa_id) })
  try { await db.batch([...statements, ...work]) } catch (error: any) { return { error: error.message || 'Koreksi absensi gagal disimpan.' } }
  invalidateAttendanceCache()
  try {
    await flushAttendanceNotificationOutbox(db)
  } catch (error) {
    console.error('Gagal memperbarui notifikasi koreksi absensi:', error)
  }
  revalidatePath('/dashboard/kehadiran')
  revalidatePath('/dashboard/rekap-absensi')
  return { success: `${unique.size} status absensi diperbarui.` }
}
