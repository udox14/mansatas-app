import { formatNamaKelas } from '@/lib/utils'
import { ensureRiwayatKelasSnapshotColumns } from '@/lib/riwayat-kelas'
import { academicPeriodDates } from '@/lib/tahun-ajaran'
import { attendanceSourceLabel, attendanceStatusLabel, studentPermissionStatusFromReason } from '@/lib/attendance-status'
import { loadPublishedDisciplineRecords, type PublishedDisciplineRecord } from '@/lib/discipline-history'
import { ensureParentDisciplineSchema } from '@/lib/parent-discipline'
import { loadSanksiList } from '@/lib/sanksi-service'
import {
  loadStudentsDailyAttendance,
  monthLabel,
  summarizeStudentPeriodAttendance,
  type StudentPeriodAttendanceSummary,
} from '@/lib/student-period-attendance'
import { getAccessibleWaliKelasClasses, type FinalAttendanceDetail } from '@/lib/wali-kelas-attendance'
import {
  academicYearDates,
  attendanceIndicator,
  attendancePercentage,
  attendanceThresholdText,
  disciplineThresholdText,
  disciplineIndicator,
  disciplineThresholdsFromSanksi,
  hasGlobalVerificationScope,
  parseVerificationThresholds,
  riskLabel,
  spLevel,
  summarizeRdmAcademic,
  VERIFICATION_SETTINGS_ID,
  worstRisk,
  type DisciplineThresholds,
  type DomainIndicator,
  type RiskLevel,
  type VerificationThresholds,
} from './verification-core'

export type VerificationSemester = { id: string; semester: number; is_active: number; startDate: string | null; endDate: string | null }
export type VerificationYear = {
  name: string
  semesterIds: string[]
  semesters: VerificationSemester[]
  active: boolean
  startDate: string | null
  endDate: string | null
}
export type VerificationQueueStudent = {
  id: string
  nisn: string
  nis: string | null
  name: string
  photoUrl: string | null
  status: string
  classId: string | null
  className: string
  grade: number
  indicators: DomainIndicator[]
  overall: RiskLevel
}
export type VerificationQueueData = {
  years: VerificationYear[]
  selectedYear: VerificationYear
  settings: VerificationThresholds
  settingsUpdatedAt: string | null
  disciplineThresholds: DisciplineThresholds
  classes: { id: string; name: string }[]
  selectedClassId: string | null
  students: VerificationQueueStudent[]
}
export type InsightMetric = { label: string; value: string; hint?: string }
export type InsightTable = { title: string; headers: string[]; rows: string[][] }
export type InsightRankingItem = { label: string; value: number; display: string; warn?: boolean }
export type InsightChart =
  | { kind: 'bar'; title: string; data: Array<Record<string, string | number>>; keys: string[]; stacked?: boolean }
  | { kind: 'ranking'; title: string; items: InsightRankingItem[]; max?: number }
export type InsightSection = {
  id: string
  title: string
  description: string
  indicator?: DomainIndicator
  /** Bagian informasi: ditampilkan, tetapi tidak memengaruhi status kondisi. */
  informational?: boolean
  /** Penjelasan aturan perhitungan; hanya ditampilkan di rincian. */
  note?: string
  metrics: InsightMetric[]
  chart?: InsightChart
  tables: InsightTable[]
  hasData: boolean
}
export type StudentInsightData = {
  student: VerificationQueueStudent & Record<string, unknown>
  year: VerificationYear
  years: VerificationYear[]
  settings: VerificationThresholds
  sections: InsightSection[]
  completeness: { domain: string; filled: boolean }[]
  generatedAt: string
}

type Row = Record<string, any>

/** Pengguna yang membuka modul. Tanpa viewer = cakupan penuh (dipakai test/integrasi internal). */
export type VerificationViewer = { userId: string; roles: string[] }
export type VerificationScope = { global: true } | { global: false; classIds: Set<string> }

/**
 * Hak buka modul diatur Manajemen Fitur. Fungsi ini hanya membatasi DATA:
 * pimpinan/admin melihat seluruh kelas, guru mapel melihat kelas yang diajar pada
 * tahun ajaran terpilih, wali kelas melihat kelas binaan (termasuk pengganti cuti).
 */
export async function loadVerificationScope(db: D1Database, viewer: VerificationViewer | undefined, year: VerificationYear): Promise<VerificationScope> {
  if (!viewer || hasGlobalVerificationScope(viewer.roles)) return { global: true }
  const [waliClasses, teaching] = await Promise.all([
    getAccessibleWaliKelasClasses(db, viewer.userId, viewer.roles).catch(() => []),
    year.semesterIds.length
      ? safeAll<{ kelas_id: string }>(db,
        `SELECT DISTINCT kelas_id FROM penugasan_mengajar WHERE guru_id = ? AND tahun_ajaran_id IN (${year.semesterIds.map(() => '?').join(',')})`,
        [viewer.userId, ...year.semesterIds])
      : Promise.resolve([]),
  ])
  const classIds = new Set<string>()
  for (const row of waliClasses) if (row.id) classIds.add(String(row.id))
  for (const row of teaching) if (row.kelas_id) classIds.add(String(row.kelas_id))
  return { global: false, classIds }
}

function inScope(scope: VerificationScope, classId: unknown) {
  return scope.global || (!!classId && scope.classIds.has(String(classId)))
}

async function safeAll<T>(db: D1Database, sql: string, binds: unknown[] = []): Promise<T[]> {
  try {
    const result = await db.prepare(sql).bind(...binds).all<T>()
    return (result.results || []) as T[]
  } catch { return [] }
}

async function safeFirst<T>(db: D1Database, sql: string, binds: unknown[] = []): Promise<T | null> {
  try { return await db.prepare(sql).bind(...binds).first<T>() } catch { return null }
}

function asNumber(value: unknown) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function display(value: unknown, fallback = '-') {
  return value === null || value === undefined || value === '' ? fallback : String(value)
}

function dateId(value: unknown) {
  if (!value) return '-'
  const source = String(value).slice(0, 10)
  const parsed = new Date(`${source}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? display(value) : parsed.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function dateTimeId(value: unknown) {
  if (!value) return '-'
  const text = String(value)
  const time = text.match(/[T\s](\d{2}:\d{2})/)?.[1]
  return time ? `${dateId(text)} ${time}` : dateId(text)
}

function percent(value: number | null) {
  return value === null ? '-' : `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
}

function yearIn(ids: string[], column: string) {
  return ids.length ? { sql: ` AND ${column} IN (${ids.map(() => '?').join(',')})`, binds: ids } : { sql: ' AND 1 = 0', binds: [] as string[] }
}

function dateBetween(year: VerificationYear, column: string) {
  return year.startDate && year.endDate
    ? { sql: ` AND substr(${column}, 1, 10) BETWEEN ? AND ?`, binds: [year.startDate, year.endDate] }
    : { sql: ' AND 1 = 0', binds: [] as string[] }
}

function table(title: string, headers: string[], rows: string[][]): InsightTable { return { title, headers, rows } }
function metric(label: string, value: unknown, hint?: string): InsightMetric { return { label, value: display(value), hint } }

function ranking(title: string, entries: Iterable<[string, number]>, unit: string): InsightChart | undefined {
  const items = Array.from(entries).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value, display: `${value.toLocaleString('id-ID')} ${unit}` }))
  return items.length ? { kind: 'ranking', title, items } : undefined
}

export async function loadVerificationYears(db: D1Database, selectedName?: string): Promise<{ years: VerificationYear[]; selected: VerificationYear | null }> {
  const rows = await safeAll<{ id: string; nama: string; semester: number; is_active: number }>(db,
    'SELECT id, nama, semester, is_active FROM tahun_ajaran ORDER BY nama DESC, semester ASC')
  const grouped = new Map<string, VerificationYear>()
  for (const row of rows) {
    const current = grouped.get(row.nama) || { name: row.nama, semesterIds: [], semesters: [], active: false, ...academicYearDates(row.nama) }
    current.semesterIds.push(row.id)
    current.semesters.push({ id: row.id, semester: Number(row.semester), is_active: row.is_active === 1 ? 1 : 0, ...academicPeriodDates(row.nama, Number(row.semester)) })
    current.active ||= row.is_active === 1
    grouped.set(row.nama, current)
  }
  const years = Array.from(grouped.values())
  const selected = years.find(item => item.name === selectedName) || years.find(item => item.active) || years[0] || null
  return { years, selected }
}

function className(tingkat: unknown, nomor: unknown, kelompok: unknown, fallback = 'Tanpa nama kelas') {
  const name = formatNamaKelas(display(tingkat, ''), display(nomor, ''), display(kelompok, ''))
  return name === '-' ? fallback : name
}

/** Kelas akhir tiap siswa pada tahun ajaran (riwayat semester terakhir). Untuk tahun ajaran lampau dan siswa yang keluar di tengah tahun aktif. */
const HISTORY_CTE = `
  WITH history AS (
    SELECT rk.siswa_id, rk.kelas_id,
      COALESCE(rk.kelas_tingkat, k.tingkat) AS tingkat,
      COALESCE(rk.kelas_nomor, k.nomor_kelas) AS nomor_kelas,
      COALESCE(rk.kelas_kelompok, k.kelompok) AS kelompok,
      ROW_NUMBER() OVER (PARTITION BY rk.siswa_id ORDER BY ta.semester DESC, rk.created_at DESC) AS rn
    FROM riwayat_kelas rk
    JOIN tahun_ajaran ta ON ta.id = rk.tahun_ajaran_id
    LEFT JOIN kelas k ON k.id = rk.kelas_id
    WHERE ta.nama = ?
  )`

/**
 * Daftar kelas. Tahun ajaran aktif = tabel kelas (sama persis dengan modul Kelas,
 * semester aktif). Tahun ajaran lampau = kelas akhir siswa dari riwayat kelas.
 */
export async function loadVerificationClasses(db: D1Database, selected: VerificationYear): Promise<{ id: string; name: string }[]> {
  const rows = selected.active
    ? await safeAll<Row>(db, `SELECT id, tingkat, nomor_kelas, kelompok FROM kelas
        ORDER BY tingkat, CAST(nomor_kelas AS INTEGER), nomor_kelas, kelompok`)
    : await safeAll<Row>(db, `${HISTORY_CTE}
        SELECT kelas_id AS id, MAX(tingkat) AS tingkat, MAX(nomor_kelas) AS nomor_kelas, MAX(kelompok) AS kelompok
        FROM history WHERE rn = 1 AND kelas_id IS NOT NULL
        GROUP BY kelas_id
        ORDER BY MAX(tingkat), CAST(MAX(nomor_kelas) AS INTEGER), MAX(nomor_kelas), MAX(kelompok)`, [selected.name])
  return rows.map(row => ({ id: String(row.id), name: className(row.tingkat, row.nomor_kelas, row.kelompok) }))
}

async function loadSettings(db: D1Database) {
  const row = await safeFirst<{ value: string; updated_at: string | null }>(db,
    'SELECT value, updated_at FROM system_settings WHERE key = ?', [VERIFICATION_SETTINGS_ID])
  return { settings: parseVerificationThresholds(row?.value), updatedAt: row?.updated_at || null }
}

export async function loadVerificationCatalog(db: D1Database, selectedName?: string): Promise<VerificationQueueData | null> {
  await ensureRiwayatKelasSnapshotColumns(db).catch(() => undefined)
  const [{ years, selected }, settingData, sanksi] = await Promise.all([
    loadVerificationYears(db, selectedName), loadSettings(db), loadSanksiList(db),
  ])
  if (!selected) return null
  const classes = await loadVerificationClasses(db, selected)
  return {
    years, selectedYear: selected, settings: settingData.settings, settingsUpdatedAt: settingData.updatedAt,
    disciplineThresholds: disciplineThresholdsFromSanksi(sanksi), classes, selectedClassId: null, students: [],
  }
}

const ROSTER_COLUMNS = 's.id, s.nisn, s.nis_lokal, s.nama_lengkap, s.foto_url, s.status, s.kelas_id AS current_kelas_id'

/**
 * Siswa pada tahun ajaran terpilih.
 * - Tahun ajaran aktif: siswa berstatus aktif pada kelasnya saat ini (siswa.kelas_id),
 *   sama persis dengan isi kelas di modul Kelas. Riwayat kelas semester aktif TIDAK
 *   dipakai karena bisa tertinggal (impor/penempatan tanpa sinkron, plotting semester lain).
 * - Tahun ajaran lampau: kelas akhir dari riwayat kelas semester terakhir.
 * Halaman insight satu siswa pada tahun aktif tetap dapat dibuka untuk siswa yang
 * keluar di tengah tahun (jatuh ke riwayat kelas tahun tersebut).
 */
async function loadRoster(db: D1Database, year: VerificationYear, filter: { classId: string } | { studentId: string }) {
  const byClass = 'classId' in filter
  const value = byClass ? filter.classId : filter.studentId
  if (year.active) {
    const live = await safeAll<Row>(db, `
      SELECT ${ROSTER_COLUMNS}, s.kelas_id AS kelas_id, k.tingkat, k.nomor_kelas, k.kelompok, 1 AS current_authoritative
      FROM siswa s
      JOIN kelas k ON k.id = s.kelas_id
      WHERE s.status = 'aktif' AND ${byClass ? 's.kelas_id = ?' : 's.id = ?'}
      ORDER BY s.nama_lengkap COLLATE NOCASE
    `, [value])
    if (byClass || live.length) return live
  }
  return safeAll<Row>(db, `${HISTORY_CTE}
    SELECT ${ROSTER_COLUMNS}, h.kelas_id, h.tingkat, h.nomor_kelas, h.kelompok, 0 AS current_authoritative
    FROM history h
    JOIN siswa s ON s.id = h.siswa_id
    WHERE h.rn = 1 AND ${byClass ? 'h.kelas_id = ?' : 's.id = ?'}
    ORDER BY s.nama_lengkap COLLATE NOCASE
  `, [year.name, value])
}

type StudentSignals = {
  days: FinalAttendanceDetail[]
  attendance: StudentPeriodAttendanceSummary
  /** Pelanggaran terpublikasi pada tahun ajaran terpilih (untuk rincian). */
  discipline: PublishedDisciplineRecord[]
  /** Poin pada tahun ajaran terpilih (informasi). */
  disciplinePoints: number
  /** Poin akumulasi seluruh pelanggaran terpublikasi (dasar indikator, sama dengan modul Kedisiplinan/SP). */
  lifetimePoints: number
  warningLetters: Row[]
  highestSp: number
  indicators: DomainIndicator[]
}

/**
 * Sinyal indikator per siswa. Dipakai antrean (seluruh kelas) dan halaman insight
 * (satu siswa) agar label kondisi siswa yang sama selalu identik.
 */
async function loadVerificationSignals(
  db: D1Database,
  year: VerificationYear,
  roster: Row[],
  settings: VerificationThresholds,
  disciplineThresholds: DisciplineThresholds,
): Promise<Map<string, StudentSignals>> {
  const ids = roster.map(row => String(row.id))
  const yearSemesters = new Set(year.semesterIds)
  await ensureParentDisciplineSchema(db).catch(() => undefined)
  const [daysByStudent, disciplineRecords, spRows] = await Promise.all([
    loadStudentsDailyAttendance(db, roster.map(row => ({
      id: String(row.id),
      currentClassId: row.current_kelas_id || null,
      currentIsAuthoritative: asNumber(row.current_authoritative) === 1,
    })), year.semesters),
    // Seluruh pelanggaran terpublikasi (lintas tahun) — poin akumulasi adalah dasar sanksi.
    loadPublishedDisciplineRecords(db, ids),
    (async () => {
      const rows: Row[] = []
      for (let i = 0; i < ids.length; i += 80) {
        const part = ids.slice(i, i + 80)
        // Semua SP yang pernah terbit: SP bersifat akumulatif, tidak hangus per tahun ajaran.
        rows.push(...await safeAll<Row>(db, `SELECT siswa_id, level, COALESCE(tanggal_sp, created_at) AS tanggal_sp, total_poin FROM surat_peringatan
          WHERE siswa_id IN (${part.map(() => '?').join(',')}) ORDER BY COALESCE(tanggal_sp, created_at) DESC`, part))
      }
      return rows
    })(),
  ])
  const signals = new Map<string, StudentSignals>()
  for (const id of ids) {
    const days = daysByStudent.get(id) || []
    const attendance = summarizeStudentPeriodAttendance(days)
    const allDiscipline = disciplineRecords.filter(row => row.siswa_id === id)
    const lifetimePoints = allDiscipline.reduce((sum, row) => sum + asNumber(row.poin), 0)
    const discipline = allDiscipline.filter(row => yearSemesters.has(String(row.tahun_ajaran_id)))
    const disciplinePoints = discipline.reduce((sum, row) => sum + asNumber(row.poin), 0)
    const warningLetters = spRows.filter(row => String(row.siswa_id) === id)
    const highestSp = warningLetters.reduce((highest, row) => Math.max(highest, spLevel(row.level)), 0)
    signals.set(id, {
      days, attendance, discipline, disciplinePoints, lifetimePoints, warningLetters, highestSp,
      indicators: [
        attendanceIndicator(attendance, settings),
        disciplineIndicator(lifetimePoints, highestSp, disciplineThresholds),
      ],
    })
  }
  return signals
}

function toQueueStudent(row: Row, indicators: DomainIndicator[]): VerificationQueueStudent {
  const grade = asNumber(row.tingkat)
  return {
    id: String(row.id), nisn: display(row.nisn), nis: row.nis_lokal || null, name: display(row.nama_lengkap),
    photoUrl: row.foto_url || null, status: display(row.status), classId: row.kelas_id || null,
    className: className(row.tingkat, row.nomor_kelas, row.kelompok, 'Tanpa kelas'), grade, indicators, overall: worstRisk(indicators),
  }
}

export async function loadVerificationQueue(db: D1Database, selectedName?: string, selectedClassId?: string, viewer?: VerificationViewer): Promise<VerificationQueueData | null> {
  const fullCatalog = await loadVerificationCatalog(db, selectedName)
  if (!fullCatalog) return null
  const scope = await loadVerificationScope(db, viewer, fullCatalog.selectedYear)
  const catalog = scope.global ? fullCatalog : { ...fullCatalog, classes: fullCatalog.classes.filter(item => inScope(scope, item.id)) }
  if (!selectedClassId || !inScope(scope, selectedClassId)) return catalog
  const roster = await loadRoster(db, catalog.selectedYear, { classId: selectedClassId })
  const signals = await loadVerificationSignals(db, catalog.selectedYear, roster, catalog.settings, catalog.disciplineThresholds)
  const students = roster.map(row => toQueueStudent(row, signals.get(String(row.id))?.indicators || []))
  return { ...catalog, selectedClassId, students }
}

const PERMISSION_COUNTED_AS = (alasan: unknown) => studentPermissionStatusFromReason(String(alasan || '')) === 'SAKIT'
  ? 'Sakit'
  : 'Hadir (izin resmi)'

export async function loadStudentInsight(db: D1Database, studentId: string, selectedName?: string, viewer?: VerificationViewer): Promise<StudentInsightData | null> {
  const catalog = await loadVerificationCatalog(db, selectedName)
  if (!catalog) return null
  const year = catalog.selectedYear
  const [[rosterRow], scope] = await Promise.all([
    loadRoster(db, year, { studentId }),
    loadVerificationScope(db, viewer, year),
  ])
  if (!rosterRow?.kelas_id) return null
  if (!inScope(scope, rosterRow.kelas_id) && !inScope(scope, rosterRow.current_kelas_id)) return null
  const signals = (await loadVerificationSignals(db, year, [rosterRow], catalog.settings, catalog.disciplineThresholds)).get(studentId)
  if (!signals) return null
  const queueStudent = toQueueStudent(rosterRow, signals.indicators)
  const ta = yearIn(year.semesterIds, 'tahun_ajaran_id')
  const dates = (column: string) => dateBetween(year, column)

  const student = await safeFirst<Row>(db, `SELECT id, nisn, nis_lokal, nama_lengkap, foto_url, status,
    jenis_kelamin, tempat_lahir, tanggal_lahir, agama, tempat_tinggal, asal_sekolah,
    alamat_lengkap, desa_kelurahan, kecamatan, kabupaten_kota, provinsi,
    nama_ayah, pendidikan_ayah, pekerjaan_ayah, nama_ibu, pendidikan_ibu, pekerjaan_ibu,
    minat_jurusan, nomor_whatsapp FROM siswa WHERE id = ?`, [studentId])
  if (!student) return null

  const permitDate = dates('itk.tanggal')
  const exitDate = dates('waktu_keluar')
  const noteDate = dates('created_at')
  const [
    history, rdmRecord, dailyGrades, permits, exits,
    bkRecords, notes, psychology, tka, futurePlans, university,
    tahfidz, tahfidzLogs, tahfidzScores, extracurricular, extracurricularAttendance,
    admission, parentNotifications, parentSummons, parentNotes, outgoingLetters,
  ] = await Promise.all([
    safeAll<Row>(db, `SELECT COALESCE(rk.kelas_nama, 'Kelas ' || COALESCE(rk.kelas_tingkat,k.tingkat) || ' ' || COALESCE(rk.kelas_kelompok,k.kelompok) || '-' || COALESCE(rk.kelas_nomor,k.nomor_kelas)) AS kelas,
      ta.nama, ta.semester FROM riwayat_kelas rk LEFT JOIN kelas k ON k.id=rk.kelas_id LEFT JOIN tahun_ajaran ta ON ta.id=rk.tahun_ajaran_id
      WHERE rk.siswa_id=? ORDER BY ta.nama DESC, ta.semester DESC`, [studentId]),
    safeFirst<Row>(db, 'SELECT nilai_smt1,nilai_smt2,nilai_smt3,nilai_smt4,nilai_smt5,nilai_smt6 FROM rekap_nilai_akademik WHERE siswa_id=?', [studentId]),
    safeAll<Row>(db, `SELECT mp.nama_mapel, ta.semester, nh.judul, nh.tanggal, nh.kkm, nd.nilai
      FROM nilai_harian_detail nd JOIN nilai_harian_header nh ON nh.id=nd.header_id
      JOIN penugasan_mengajar pm ON pm.id=nh.penugasan_id JOIN mata_pelajaran mp ON mp.id=pm.mapel_id
      JOIN tahun_ajaran ta ON ta.id=nh.tahun_ajaran_id WHERE nd.siswa_id=?${ta.sql.replaceAll('tahun_ajaran_id','nh.tahun_ajaran_id')}
      ORDER BY nh.tanggal DESC`, [studentId, ...ta.binds]),
    safeAll<Row>(db, `SELECT itk.tanggal, itk.alasan, itk.jam_pelajaran, COALESCE(aik.hitung_sebagai_hadir, 0) AS hitung_sebagai_hadir
      FROM izin_tidak_masuk_kelas itk LEFT JOIN alasan_izin_kelas aik ON aik.alasan = itk.alasan
      WHERE itk.siswa_id=?${permitDate.sql} ORDER BY itk.tanggal DESC`, [studentId, ...permitDate.binds]),
    safeAll<Row>(db, `SELECT waktu_keluar, waktu_kembali, status FROM izin_keluar_komplek WHERE siswa_id=?${exitDate.sql} ORDER BY waktu_keluar DESC`, [studentId, ...exitDate.binds]),
    safeAll<Row>(db, `SELECT br.created_at, br.bidang, COALESCE(bt.nama,'Tidak ditentukan') AS topik,
      CASE WHEN TRIM(COALESCE(br.tindak_lanjut,'')) = '' THEN 0 ELSE 1 END AS ada_tindak_lanjut
      FROM bk_rekaman br LEFT JOIN bk_topik bt ON bt.id=br.topik_id WHERE br.siswa_id=?${ta.sql.replaceAll('tahun_ajaran_id','br.tahun_ajaran_id')} ORDER BY br.created_at DESC`, [studentId, ...ta.binds]),
    safeAll<Row>(db, `SELECT created_at, mapel_nama_snapshot, pencatat_nama_snapshot FROM catatan_siswa WHERE siswa_id=?${ta.sql} ORDER BY created_at DESC`, [studentId, ...ta.binds]),
    safeFirst<Row>(db, `SELECT iq_score,iq_klasifikasi,riasec,rekom_jurusan,mbti,gaya_belajar,mapel_pilihan FROM siswa_psikotes WHERE siswa_id=?`, [studentId]),
    safeAll<Row>(db, `SELECT ta.semester,p.mapel_pilihan1,p.mapel_pilihan2,h.nilai_bind,h.nilai_mat,h.nilai_bing,h.nilai_pilihan1,h.nilai_pilihan2
      FROM tka_mapel_pilihan p JOIN tahun_ajaran ta ON ta.id=p.tahun_ajaran_id LEFT JOIN tka_hasil h ON h.siswa_id=p.siswa_id AND h.tahun_ajaran_id=p.tahun_ajaran_id
      WHERE p.siswa_id=?${ta.sql.replaceAll('tahun_ajaran_id','p.tahun_ajaran_id')} ORDER BY ta.semester`, [studentId, ...ta.binds]),
    safeAll<Row>(db, `SELECT kategori FROM rencana_pasca_lulus WHERE siswa_id=?${ta.sql} ORDER BY updated_at DESC`, [studentId, ...ta.binds]),
    safeAll<Row>(db, `SELECT kampus_nama,program_studi,jalur,status,pilihan_ke FROM penerimaan_pt WHERE siswa_id=?${ta.sql} ORDER BY pilihan_ke`, [studentId, ...ta.binds]),
    safeAll<Row>(db, `SELECT juz,COUNT(*) AS surah,SUM(json_array_length(ayat_hafal)) AS ayat FROM tahfidz_progress WHERE siswa_id=? GROUP BY juz ORDER BY juz`, [studentId]),
    (() => { const f=dates('created_at'); return safeAll<Row>(db, `SELECT juz,COUNT(*) AS setoran FROM tahfidz_setoran_log WHERE siswa_id=?${f.sql} GROUP BY juz ORDER BY juz`, [studentId,...f.binds]) })(),
    safeAll<Row>(db, `SELECT juz,nilai FROM tahfidz_nilai WHERE siswa_id=? ORDER BY juz`, [studentId]),
    safeAll<Row>(db, `SELECT e.nama,ea.status,en.nilai,ta.semester FROM ekstrakurikuler_anggota ea JOIN ekstrakurikuler e ON e.id=ea.ekstrakurikuler_id
      LEFT JOIN ekstrakurikuler_nilai en ON en.ekstrakurikuler_id=e.id AND en.siswa_id=ea.siswa_id${ta.sql.replaceAll('tahun_ajaran_id','en.tahun_ajaran_id')}
      LEFT JOIN tahun_ajaran ta ON ta.id=en.tahun_ajaran_id WHERE ea.siswa_id=? ORDER BY e.nama`, [...ta.binds, studentId]),
    safeAll<Row>(db, `SELECT e.nama,UPPER(a.status) AS status,COUNT(*) AS jumlah FROM ekstrakurikuler_absensi a
      JOIN ekstrakurikuler_pertemuan p ON p.id=a.pertemuan_id JOIN ekstrakurikuler e ON e.id=p.ekstrakurikuler_id
      WHERE a.siswa_id=?${ta.sql.replaceAll('tahun_ajaran_id','p.tahun_ajaran_id')} GROUP BY e.nama,UPPER(a.status)`, [studentId,...ta.binds]),
    safeFirst<Row>(db, `SELECT no_pendaftaran,tahun_ajaran,jalur,status_verifikasi,status_kelulusan,daftar_ulang_status FROM pmb_pendaftar WHERE siswa_id=? LIMIT 1`, [studentId]),
    safeAll<Row>(db, `SELECT created_at,type,level,is_read FROM parent_notifications WHERE siswa_id=?${noteDate.sql} ORDER BY created_at DESC`, [studentId,...noteDate.binds]),
    safeAll<Row>(db, `SELECT created_at,event_date,status,CASE WHEN parent_responded_at IS NULL THEN 'Belum' ELSE 'Sudah' END AS direspons FROM parent_summons WHERE siswa_id=?${noteDate.sql} ORDER BY created_at DESC`, [studentId,...noteDate.binds]),
    safeAll<Row>(db, `SELECT created_at,actor_type,note_type FROM parent_thread_notes WHERE siswa_id=?${noteDate.sql} ORDER BY created_at DESC`, [studentId,...noteDate.binds]),
    safeAll<Row>(db, `SELECT jenis_surat,created_at FROM surat_keluar WHERE json_valid(data_surat)=1 AND (json_extract(data_surat,'$.siswa_id')=? OR json_extract(data_surat,'$.siswa.id')=? OR json_extract(data_surat,'$.nisn')=?)${noteDate.sql} ORDER BY created_at DESC`, [studentId,studentId,student.nisn,...noteDate.binds]),
  ])

  const [attendanceIndicatorItem, disciplineIndicatorItem] = signals.indicators
  const att = signals.attendance
  const rdmSummary = summarizeRdmAcademic(rdmRecord, queueStudent.grade)
  const disciplineCategoryMap = new Map<string, number>()
  for (const row of signals.discipline) {
    const key = display(row.kategori, 'Tanpa kategori')
    disciplineCategoryMap.set(key, (disciplineCategoryMap.get(key) || 0) + asNumber(row.poin))
  }
  const bkCategoryMap = new Map<string, number>()
  for (const row of bkRecords) bkCategoryMap.set(display(row.bidang), (bkCategoryMap.get(display(row.bidang)) || 0) + 1)
  const bkWithPlan = bkRecords.filter(row => asNumber(row.ada_tindak_lanjut) === 1).length
  const tahfidzMap = new Map(tahfidz.map(row => [String(row.juz), row]))
  for (const row of tahfidzLogs) tahfidzMap.set(String(row.juz), { ...(tahfidzMap.get(String(row.juz)) || {}), ...row })
  const absentDays = signals.days.filter(day => day.is_daily_final && ['SAKIT', 'IZIN', 'ALFA'].includes(day.status_akhir))

  const sections: InsightSection[] = [
    {
      id: 'profil', title: 'Profil & Riwayat', description: 'Identitas, keluarga, asal sekolah, PMB, dan perjalanan kelas.',
      metrics: [metric('Status', String(student.status || '').toUpperCase()), metric('Kelas periode', queueStudent.className), metric('Tempat tinggal', student.tempat_tinggal), metric('Asal sekolah', student.asal_sekolah)],
      tables: [
        table('Identitas', ['Data', 'Keterangan'], [
          ['Tempat, tanggal lahir', `${display(student.tempat_lahir)}, ${dateId(student.tanggal_lahir)}`],
          ['Orang tua', `${display(student.nama_ayah)} / ${display(student.nama_ibu)}`],
          ['Alamat', [student.alamat_lengkap, student.desa_kelurahan, student.kecamatan, student.kabupaten_kota, student.provinsi].filter(Boolean).join(', ') || '-'],
          ['PMB', admission ? `${display(admission.jalur)} · ${display(admission.status_kelulusan)} · daftar ulang ${display(admission.daftar_ulang_status)}` : 'Tidak ada data'],
        ]),
        table('Riwayat Kelas', ['Tahun Ajaran', 'Semester', 'Kelas'], history.map(row => [display(row.nama), display(row.semester), display(row.kelas)])),
      ],
      hasData: true,
    },
    {
      id: 'kehadiran', title: 'Kehadiran & Perizinan',
      description: 'Status akhir harian setelah KBM, sama dengan rekap absensi.',
      note: `Status ditentukan oleh jumlah hari Alfa (tidak hadir tanpa keterangan) dalam tahun ajaran ini: ${attendanceThresholdText(catalog.settings)}. Sakit dan Izin tidak menurunkan status; persentase kehadiran (Hadir ÷ hari terekap) hanya informasi. Urutan penentu status harian: Perizinan Siswa (izin dihitung Hadir, sakit dihitung Sakit), lalu keputusan wali kelas, lalu catatan guru. Hari yang belum berstatus akhir belum dihitung.`,
      indicator: attendanceIndicatorItem,
      metrics: [
        metric('Alfa (tanpa keterangan)', `${att.alfa} hari`, 'penentu status'),
        metric('Kehadiran', percent(attendancePercentage(att)), `${att.hadir} dari ${att.finalCount} hari hadir`),
        metric('Sakit / Izin', `${att.sakit} / ${att.izin}`, 'hari · tidak menurunkan status'),
        metric('Ditetapkan Perizinan', `${att.viaPerizinan} hari`),
        metric('Belum berstatus akhir', `${att.belumFinal} hari`, att.belumFinal ? 'belum dihitung' : undefined),
      ],
      chart: att.monthly.some(row => row.sakit + row.izin + row.alfa > 0)
        ? { kind: 'bar', stacked: true, title: 'Hari tidak hadir per bulan', data: att.monthly.map(row => ({ name: monthLabel(row.bulan), Sakit: row.sakit, Izin: row.izin, Alfa: row.alfa })), keys: ['Sakit', 'Izin', 'Alfa'] }
        : undefined,
      tables: [
        table('Rekap per Bulan', ['Bulan', 'Hadir', 'Sakit', 'Izin', 'Alfa', 'Kehadiran'], att.monthly.map(row => {
          const finalCount = row.hadir + row.sakit + row.izin + row.alfa
          return [monthLabel(row.bulan), String(row.hadir), String(row.sakit), String(row.izin), String(row.alfa),
            percent(attendancePercentage({ ...row, finalCount }))]
        })),
        table('Hari Tidak Hadir', ['Tanggal', 'Status', 'Ditetapkan oleh'], absentDays.map(day => [
          dateId(day.tanggal), attendanceStatusLabel(day.status_akhir), attendanceSourceLabel(day.sumber_status),
        ])),
        table('Keputusan Wali Kelas', ['Status Akhir', 'Jumlah Hari'], att.waliCorrections.map(row => [attendanceStatusLabel(row.status), String(row.jumlah)])),
        table('Catatan Perizinan Siswa', ['Tanggal', 'Alasan', 'Jam ke', 'Dihitung sebagai'], permits.map(row => [
          dateId(row.tanggal), display(row.alasan), display(row.jam_pelajaran, 'Seharian').replace(/[[\]"]/g, '').replaceAll(',', ', ') || 'Seharian',
          PERMISSION_COUNTED_AS(row.alasan),
        ])),
        table('Izin Keluar Komplek', ['Keluar', 'Kembali', 'Status', 'Dihitung sebagai'], exits.map(row => [
          dateTimeId(row.waktu_keluar), row.waktu_kembali ? dateTimeId(row.waktu_kembali) : 'Belum tercatat', display(row.status), 'Hadir (izin resmi)',
        ])),
      ],
      hasData: att.finalCount > 0 || att.belumFinal > 0 || permits.length > 0 || exits.length > 0,
    },
    {
      id: 'kedisiplinan', title: 'Kedisiplinan', description: 'Poin akumulasi, pelanggaran tahun ajaran ini, dan Surat Peringatan.',
      note: `Status memakai poin akumulasi seluruh pelanggaran yang sudah dipublikasikan (sama dengan dasar sanksi di modul Kedisiplinan/SP) dan SP yang pernah terbit: ${disciplineThresholdText(catalog.disciplineThresholds)}. Batas poin mengikuti Pengaturan Sanksi. Rincian pelanggaran di bawah hanya tahun ajaran ini.`,
      indicator: disciplineIndicatorItem,
      metrics: [metric('Poin akumulasi', signals.lifetimePoints, 'penentu status'), metric('Poin tahun ini', signals.disciplinePoints, `${signals.discipline.length} kasus`), metric('SP tertinggi', signals.highestSp ? `SP${signals.highestSp}` : 'Tidak ada'), metric('Kategori tahun ini', disciplineCategoryMap.size)],
      chart: ranking('Poin per kategori', disciplineCategoryMap, 'poin'),
      tables: [
        table('Pelanggaran', ['Tanggal', 'Kategori', 'Pelanggaran', 'Poin'], signals.discipline.map(row => [dateId(row.tanggal), display(row.kategori), display(row.nama_pelanggaran), String(row.poin)])),
        table('Surat Peringatan', ['Tanggal', 'Tingkat', 'Poin saat terbit'], signals.warningLetters.map(row => [dateId(row.tanggal_sp), display(row.level).toUpperCase(), display(row.total_poin)])),
      ],
      hasData: signals.discipline.length > 0 || signals.warningLetters.length > 0,
    },
    {
      id: 'bk', title: 'BK & Catatan Internal', informational: true,
      description: 'Layanan BK dan catatan guru. Informasi saja.',
      note: 'Tidak memengaruhi status kondisi. Hanya kategori dan metadata; narasi dan isi rencana tindak lanjut tidak ditampilkan.',
      metrics: [metric('Layanan BK', bkRecords.length), metric('Ada rencana tindak lanjut', bkWithPlan), metric('Bidang', bkCategoryMap.size), metric('Catatan guru', notes.length)],
      chart: ranking('Layanan per bidang', bkCategoryMap, 'layanan'),
      tables: [
        table('Layanan BK', ['Tanggal', 'Bidang', 'Topik', 'Rencana Tindak Lanjut'], bkRecords.map(row => [dateId(row.created_at), display(row.bidang), display(row.topik), asNumber(row.ada_tindak_lanjut) ? 'Ada' : 'Belum ada'])),
        table('Catatan Internal Guru', ['Tanggal', 'Mata Pelajaran', 'Pencatat'], notes.map(row => [dateId(row.created_at), display(row.mapel_nama_snapshot), display(row.pencatat_nama_snapshot)])),
      ],
      hasData: bkRecords.length > 0 || notes.length > 0,
    },
    {
      id: 'akademik', title: 'Akademik', informational: true,
      description: 'Rapor, nilai harian, TKA, psikotes, dan rencana lanjutan. Informasi saja.',
      metrics: [
        metric('Rata-rata rapor', rdmSummary.rows.length ? (rdmSummary.rows.reduce((s, r) => s + (r.average || 0), 0) / rdmSummary.rows.length).toLocaleString('id-ID', { maximumFractionDigits: 1 }) : '-'),
        metric('Mapel perlu dicek', `${rdmSummary.problematic}/${rdmSummary.total}`),
        metric('Penilaian harian', dailyGrades.length),
        metric('Minat jurusan', student.minat_jurusan),
      ],
      chart: rdmSummary.rows.some(row => row.average !== null) ? {
        kind: 'ranking', title: 'Rata-rata rapor per mapel (terendah di atas)', max: 100,
        items: rdmSummary.rows.filter(row => row.average !== null).sort((a, b) => a.average! - b.average!).map(row => ({
          label: row.subject, value: row.average!, display: row.average!.toLocaleString('id-ID', { maximumFractionDigits: 1 }), warn: row.problematic,
        })),
      } : undefined,
      tables: [
        table('Nilai Rapor', ['Mata Pelajaran', 'Semester 1', 'Semester 2', 'Rata-rata', 'Keterangan'], rdmSummary.rows.map(row => [
          row.subject, display(row.semester1), display(row.semester2), row.average === null ? '-' : row.average.toLocaleString('id-ID', { maximumFractionDigits: 1 }), row.reason,
        ])),
        table('Nilai Harian', ['Tanggal', 'Mata Pelajaran', 'Penilaian', 'Nilai', 'KKM', 'Ketuntasan'], dailyGrades.map(row => [
          dateId(row.tanggal), display(row.nama_mapel), display(row.judul), display(row.nilai), display(row.kkm),
          row.kkm === null || row.kkm === undefined ? '-' : asNumber(row.nilai) >= asNumber(row.kkm) ? 'Tuntas' : 'Belum tuntas',
        ])),
        table('Psikotes', ['Aspek', 'Hasil'], psychology ? [
          ['IQ', `${display(psychology.iq_score)} / ${display(psychology.iq_klasifikasi)}`], ['RIASEC', display(psychology.riasec)],
          ['MBTI', display(psychology.mbti)], ['Gaya belajar', display(psychology.gaya_belajar)], ['Rekomendasi jurusan', display(psychology.rekom_jurusan)],
        ] : []),
        table('TKA', ['Semester', 'B. Indonesia', 'Matematika', 'B. Inggris', 'Pilihan 1', 'Pilihan 2'], tka.map(row => [
          display(row.semester), display(row.nilai_bind), display(row.nilai_mat), display(row.nilai_bing),
          `${display(row.mapel_pilihan1)}: ${display(row.nilai_pilihan1)}`, `${display(row.mapel_pilihan2)}: ${display(row.nilai_pilihan2)}`,
        ])),
        table('Rencana Lanjutan', ['Jenis', 'Keterangan', 'Status'], [
          ...futurePlans.map(row => ['Rencana pascalulus', display(row.kategori).replaceAll('_', ' '), 'Tercatat']),
          ...university.map(row => ['Penerimaan PT', `${display(row.kampus_nama)} · ${display(row.program_studi)} (${display(row.jalur)})`, display(row.status)]),
        ]),
      ],
      hasData: rdmSummary.total > 0 || dailyGrades.length > 0 || Boolean(psychology) || tka.length > 0,
    },
    {
      id: 'program', title: 'Tahfidz & Ekstrakurikuler', informational: true, description: 'Capaian program pendukung. Informasi saja.',
      metrics: [metric('Juz tercatat', tahfidzMap.size), metric('Total setoran', tahfidzLogs.reduce((s, r) => s + asNumber(r.setoran), 0)), metric('Ekstrakurikuler', extracurricular.length), metric('Rekap absen ekskul', extracurricularAttendance.reduce((s, r) => s + asNumber(r.jumlah), 0))],
      chart: ranking('Ayat hafalan per juz', Array.from(tahfidzMap.values()).map(row => [`Juz ${row.juz}`, asNumber(row.ayat)] as [string, number]), 'ayat'),
      tables: [
        table('Tahfidz', ['Juz', 'Ayat', 'Setoran', 'Nilai'], Array.from(tahfidzMap.values()).map(row => [
          display(row.juz), String(asNumber(row.ayat)), String(asNumber(row.setoran)), display(tahfidzScores.find(n => String(n.juz) === String(row.juz))?.nilai),
        ])),
        table('Ekstrakurikuler', ['Kegiatan', 'Status', 'Nilai', 'Semester'], extracurricular.map(row => [display(row.nama), display(row.status), display(row.nilai), display(row.semester)])),
        table('Kehadiran Ekstrakurikuler', ['Kegiatan', 'Status', 'Jumlah'], extracurricularAttendance.map(row => [display(row.nama), display(row.status), String(asNumber(row.jumlah))])),
      ],
      hasData: tahfidzMap.size > 0 || extracurricular.length > 0,
    },
    {
      id: 'komunikasi', title: 'Komunikasi & Administrasi', informational: true, description: 'Komunikasi dengan orang tua dan surat terkait. Informasi saja.',
      note: 'Isi pesan dan lampiran tidak ditampilkan.',
      metrics: [metric('Notifikasi', parentNotifications.length), metric('Panggilan orang tua', parentSummons.length), metric('Catatan komunikasi', parentNotes.length), metric('Surat terkait', outgoingLetters.length)],
      tables: [
        table('Notifikasi Orang Tua', ['Tanggal', 'Jenis', 'Status'], parentNotifications.map(row => [dateId(row.created_at), display(row.type), row.is_read ? 'Dibaca' : 'Belum dibaca'])),
        table('Panggilan Orang Tua', ['Tanggal', 'Status', 'Respons'], parentSummons.map(row => [dateId(row.event_date || row.created_at), display(row.status), display(row.direspons)])),
        table('Catatan Komunikasi', ['Tanggal', 'Jenis', 'Pelaku'], parentNotes.map(row => [dateId(row.created_at), display(row.note_type), display(row.actor_type)])),
        table('Surat Keluar', ['Tanggal', 'Jenis Surat'], outgoingLetters.map(row => [dateId(row.created_at), display(row.jenis_surat)])),
      ],
      hasData: parentNotifications.length > 0 || parentSummons.length > 0 || parentNotes.length > 0 || outgoingLetters.length > 0,
    },
  ]

  return {
    student: { ...queueStudent, ...student, name: queueStudent.name, overallLabel: riskLabel(queueStudent.overall) },
    year, years: catalog.years, settings: catalog.settings, sections,
    completeness: sections.map(section => ({ domain: section.title, filled: section.hasData })), generatedAt: new Date().toISOString(),
  }
}
