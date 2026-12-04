import { formatDisciplinePeriod, getActiveDisciplineYear, loadPublishedDisciplineTotals } from './discipline-history'
import { formatKelasSnapshot } from './riwayat-kelas'
import { loadSanksiList, type SanksiConfig } from './sanksi-service'

/**
 * Laporan cetak/ekspor Data Pelanggaran Siswa (modul Kedisiplinan).
 * Satu siswa = satu kelompok; setiap pelanggaran = satu baris tersendiri.
 * Status SP mengikuti total poin terverifikasi seumur sekolah (sama dengan tab Monitoring).
 */

export type DisciplineExportScope =
  | { kind: 'all' }
  | { kind: 'tingkat'; tingkat: string }
  | { kind: 'kelas'; kelasId: string }

export type DisciplineExportPeriod =
  | { kind: 'aktif' }
  | { kind: 'semua' }
  | { kind: 'rentang'; dari: string; sampai: string }

export type DisciplineStudentSort = 'kelas' | 'nama' | 'poin' | 'jumlah'
export type DisciplineItemSort = 'lama' | 'baru'
export type DisciplineExportSort = { siswa: DisciplineStudentSort; tanggal: DisciplineItemSort }

export const DEFAULT_DISCIPLINE_SORT: DisciplineExportSort = { siswa: 'kelas', tanggal: 'lama' }

export type DisciplineExportParams = {
  scope: DisciplineExportScope
  period: DisciplineExportPeriod
  sort: DisciplineExportSort
}

export type DisciplineViolationItem = { pelanggaran: string; tanggal: string; poin: number; pending: boolean }

export type DisciplineViolationStudent = {
  no: number
  siswaId: string
  nisn: string
  nama: string
  kelas: string
  totalPoin: number
  statusSp: string
  items: DisciplineViolationItem[]
}

export type DisciplineViolationReport = {
  scopeLabel: string
  periodLabel: string
  students: DisciplineViolationStudent[]
  totalPelanggaran: number
  generatedAt: Date
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const SAFE_ID_RE = /^[^\u0000-\u001f]{1,100}$/

function isValidDate(value: string) {
  if (!DATE_RE.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/** Validasi parameter dari query string. Mengembalikan pesan error bila tidak valid. */
export function parseDisciplineExportParams(params: URLSearchParams): DisciplineExportParams | { error: string } {
  const scopeRaw = params.get('scope') || 'all'
  let scope: DisciplineExportScope
  if (scopeRaw === 'all') scope = { kind: 'all' }
  else if (scopeRaw === 'tingkat') {
    const tingkat = params.get('tingkat')?.trim() || ''
    if (!/^\d{1,2}$/.test(tingkat)) return { error: 'Tingkat wajib dipilih.' }
    scope = { kind: 'tingkat', tingkat }
  } else if (scopeRaw === 'kelas') {
    const kelasId = params.get('kelasId')?.trim() || ''
    if (!SAFE_ID_RE.test(kelasId)) return { error: 'Kelas wajib dipilih.' }
    scope = { kind: 'kelas', kelasId }
  } else return { error: 'Cakupan cetak tidak valid.' }

  const periodRaw = params.get('periode') || 'aktif'
  let period: DisciplineExportPeriod
  if (periodRaw === 'aktif') period = { kind: 'aktif' }
  else if (periodRaw === 'semua') period = { kind: 'semua' }
  else if (periodRaw === 'rentang') {
    const dari = params.get('dari') || ''
    const sampai = params.get('sampai') || ''
    if (!isValidDate(dari) || !isValidDate(sampai)) return { error: 'Rentang tanggal wajib diisi dengan benar.' }
    if (dari > sampai) return { error: 'Tanggal awal tidak boleh melebihi tanggal akhir.' }
    period = { kind: 'rentang', dari, sampai }
  } else return { error: 'Periode cetak tidak valid.' }

  const siswaSort = params.get('urut') || DEFAULT_DISCIPLINE_SORT.siswa
  if (!['kelas', 'nama', 'poin', 'jumlah'].includes(siswaSort)) return { error: 'Urutan siswa tidak valid.' }
  const tanggalSort = params.get('urutTanggal') || DEFAULT_DISCIPLINE_SORT.tanggal
  if (tanggalSort !== 'lama' && tanggalSort !== 'baru') return { error: 'Urutan tanggal tidak valid.' }

  return {
    scope,
    period,
    sort: { siswa: siswaSort as DisciplineStudentSort, tanggal: tanggalSort },
  }
}

export function getSanksiForPoin(poin: number, sanksiList: SanksiConfig[]): SanksiConfig | null {
  return [...sanksiList].sort((a, b) => b.poin_minimal - a.poin_minimal).find(s => poin >= s.poin_minimal) || null
}

export function formatTanggalCatat(value: string) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return value || '-'
  return new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]))
    .toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

function formatLongDate(value: string) {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

const collator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' })

export type DisciplineViolationRawRow = {
  siswa_id: string
  nisn: string | null
  nama_lengkap: string
  kelas_id: string | null
  tingkat: string | number | null
  nomor_kelas: string | number | null
  kelompok: string | null
  tanggal: string
  created_at: string | null
  nama_pelanggaran: string
  poin: number | null
  publication_status: string
}

/**
 * Kelompokkan baris mentah per siswa lalu urutkan sesuai pilihan:
 * kelas alami → nama (default), nama, total poin terbanyak, atau jumlah pelanggaran terbanyak.
 * Pelanggaran tiap siswa diurutkan menurut tanggal catat (terlama/terbaru dulu).
 */
export function groupDisciplineViolations(
  rows: DisciplineViolationRawRow[],
  totals: Record<string, number>,
  sanksiList: SanksiConfig[],
  sort: DisciplineExportSort = DEFAULT_DISCIPLINE_SORT,
): DisciplineViolationStudent[] {
  const map = new Map<string, { row: DisciplineViolationRawRow; items: Array<DisciplineViolationItem & { createdAt: string }> }>()
  for (const row of rows) {
    if (row.publication_status !== 'published' && row.publication_status !== 'pending') continue
    const entry = map.get(row.siswa_id) ?? { row, items: [] }
    entry.items.push({
      pelanggaran: row.nama_pelanggaran || 'Pelanggaran tidak tersedia',
      tanggal: row.tanggal,
      poin: Number(row.poin) || 0,
      pending: row.publication_status === 'pending',
      createdAt: row.created_at || '',
    })
    map.set(row.siswa_id, entry)
  }

  type Group = { row: DisciplineViolationRawRow; items: unknown[] }
  const byKelas = (a: Group, b: Group) => {
    const ta = Number(a.row.tingkat ?? 99), tb = Number(b.row.tingkat ?? 99)
    if (ta !== tb) return ta - tb
    return collator.compare(String(a.row.nomor_kelas ?? ''), String(b.row.nomor_kelas ?? ''))
      || collator.compare(a.row.kelompok || '', b.row.kelompok || '')
  }
  const byNama = (a: Group, b: Group) => collator.compare(a.row.nama_lengkap || '', b.row.nama_lengkap || '')
  const poinOf = (g: Group) => Number(totals[g.row.siswa_id] ?? 0)

  const groups = Array.from(map.values()).filter(group => group.items.length > 0)
  groups.sort((a, b) => {
    if (sort.siswa === 'nama') return byNama(a, b) || byKelas(a, b)
    if (sort.siswa === 'poin') return poinOf(b) - poinOf(a) || byKelas(a, b) || byNama(a, b)
    if (sort.siswa === 'jumlah') return b.items.length - a.items.length || byKelas(a, b) || byNama(a, b)
    return byKelas(a, b) || byNama(a, b)
  })
  const direction = sort.tanggal === 'baru' ? -1 : 1

  return groups.map((group, index) => {
    const totalPoin = Number(totals[group.row.siswa_id] ?? 0)
    const sanksi = getSanksiForPoin(totalPoin, sanksiList)
    const items = group.items
      .sort((a, b) => direction * (a.tanggal.localeCompare(b.tanggal) || a.createdAt.localeCompare(b.createdAt)))
      .map(({ createdAt: _createdAt, ...item }) => item)
    return {
      no: index + 1,
      siswaId: group.row.siswa_id,
      nisn: String(group.row.nisn ?? '').trim() || '-',
      nama: group.row.nama_lengkap || '-',
      kelas: group.row.tingkat != null ? formatKelasSnapshot(group.row.tingkat, group.row.nomor_kelas, group.row.kelompok) : '-',
      totalPoin,
      statusSp: sanksi?.nama || 'Belum SP',
      items,
    }
  })
}

export async function getDisciplineViolationReport(
  db: D1Database,
  params: DisciplineExportParams,
  now = new Date(),
): Promise<DisciplineViolationReport> {
  const filters = [`sp.publication_status IN ('published', 'pending')`, `s.status = 'aktif'`]
  const bindings: string[] = []
  let scopeLabel = 'Semua siswa'

  if (params.scope.kind === 'tingkat') {
    filters.push('CAST(k.tingkat AS TEXT) = ?')
    bindings.push(params.scope.tingkat)
    scopeLabel = `Tingkat ${params.scope.tingkat}`
  } else if (params.scope.kind === 'kelas') {
    filters.push('s.kelas_id = ?')
    bindings.push(params.scope.kelasId)
    const kelas = await db.prepare('SELECT tingkat, nomor_kelas, kelompok FROM kelas WHERE id = ?')
      .bind(params.scope.kelasId)
      .first<{ tingkat: string | number; nomor_kelas: string | number; kelompok: string | null }>()
    if (!kelas) throw new Error('Kelas tidak ditemukan.')
    scopeLabel = `Kelas ${formatKelasSnapshot(kelas.tingkat, kelas.nomor_kelas, kelas.kelompok)}`
  }

  let periodLabel = 'Semua riwayat'
  if (params.period.kind === 'aktif') {
    const ta = await getActiveDisciplineYear(db)
    if (!ta) throw new Error('Tahun ajaran aktif belum diatur.')
    filters.push('sp.tahun_ajaran_id = ?')
    bindings.push(ta.id)
    periodLabel = formatDisciplinePeriod(ta.nama, ta.semester)
  } else if (params.period.kind === 'rentang') {
    filters.push('substr(sp.tanggal, 1, 10) BETWEEN ? AND ?')
    bindings.push(params.period.dari, params.period.sampai)
    periodLabel = `${formatLongDate(params.period.dari)} s.d. ${formatLongDate(params.period.sampai)}`
  }

  const [rowsResult, totals, sanksiList] = await Promise.all([
    db.prepare(`
      SELECT sp.siswa_id, s.nisn, s.nama_lengkap, s.kelas_id, k.tingkat, k.nomor_kelas, k.kelompok,
        sp.tanggal, sp.created_at, sp.publication_status,
        COALESCE(sp.nama_pelanggaran_snapshot, mp.nama_pelanggaran, 'Pelanggaran tidak tersedia') AS nama_pelanggaran,
        COALESCE(sp.poin_snapshot, mp.poin, 0) AS poin
      FROM siswa_pelanggaran sp
      JOIN siswa s ON s.id = sp.siswa_id
      LEFT JOIN kelas k ON k.id = s.kelas_id
      LEFT JOIN master_pelanggaran mp ON mp.id = sp.master_pelanggaran_id
      WHERE ${filters.join(' AND ')}
    `).bind(...bindings).all<DisciplineViolationRawRow>(),
    loadPublishedDisciplineTotals(db),
    loadSanksiList(db),
  ])

  const students = groupDisciplineViolations(rowsResult.results || [], totals, sanksiList, params.sort)
  return {
    scopeLabel,
    periodLabel,
    students,
    totalPelanggaran: students.reduce((sum, student) => sum + student.items.length, 0),
    generatedAt: now,
  }
}

export function disciplineExportFilename(report: DisciplineViolationReport, ext: 'pdf' | 'xlsx') {
  const scope = report.scopeLabel.replace(/[^a-zA-Z0-9-]+/g, '_').replace(/^_+|_+$/g, '')
  return `Data_Pelanggaran_Siswa_${scope || 'Semua'}.${ext}`
}

export function formatPrintedAt(date: Date) {
  return date.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' })
}
