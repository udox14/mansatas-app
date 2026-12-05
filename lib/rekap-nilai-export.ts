// lib/rekap-nilai-export.ts
// Logika murni export Rekap Nilai Akademik ke Excel: validasi parameter terhadap data yang
// SUDAH dibatasi sesuai akses user (getRekapNilaiTabel), lalu menyusun lembar + urutan.

export const EXPORT_SEMESTER_KEYS = ['nilai_smt1', 'nilai_smt2', 'nilai_smt3', 'nilai_smt4', 'nilai_smt5', 'nilai_smt6'] as const

export const EXPORT_SEMESTER_SHORT: Record<string, string> = {
  nilai_smt1: 'Kls 10 Smt 1',
  nilai_smt2: 'Kls 10 Smt 2',
  nilai_smt3: 'Kls 11 Smt 1',
  nilai_smt4: 'Kls 11 Smt 2',
  nilai_smt5: 'Kls 12 Smt 1',
  nilai_smt6: 'Kls 12 Smt 2',
}

export const NO_KELAS_ID = '__none__'
const MAX_IDS = 3000

export type RekapExportScope = 'all' | 'kelas' | 'siswa'
export type RekapExportUrut = 'nama' | 'nilai_desc' | 'nilai_asc'

export type RekapExportParams = {
  semesters: string[]
  scope: RekapExportScope
  kelasIds: string[]
  siswaIds: string[]
  mapel: string | null // null = semua mapel yang dapat diakses
  urut: RekapExportUrut
  perKelas: boolean
  kkm: number
}

export type RekapExportSiswa = {
  id: string
  nisn: string | null
  nama_lengkap: string
  kelas_id: string | null
  tingkat: number | null
  nomor_kelas: string | null
  kelompok: string | null
  nilai: Record<string, Record<string, number>>
}

export type RekapExportSource = {
  siswa: RekapExportSiswa[]
  mapelOrder: string[]
  scopedToTeachingAssignments: boolean
}

export type RekapExportRow = {
  no: number
  nisn: string
  nama: string
  kelas: string
  values: Array<number | null>
  jumlah: number | null
  rata: number | null
}

export type RekapExportSheet = {
  name: string
  title: string
  subtitle: string
  /** Header kolom nilai (setelah No/NISN/Nama/Kelas). */
  valueHeaders: string[]
  showJumlah: boolean
  rows: RekapExportRow[]
}

export type RekapExportReport = {
  sheets: RekapExportSheet[]
  kkm: number
  notes: string[]
  generatedAt: Date
  filenameHint: string
}

const collator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' })

export function kelasLabelOf(s: Pick<RekapExportSiswa, 'kelas_id' | 'tingkat' | 'nomor_kelas' | 'kelompok'>) {
  if (!s.kelas_id) return 'Tanpa Kelas'
  const kelompok = s.kelompok && s.kelompok !== 'UMUM' ? ` ${s.kelompok}` : ''
  return `${s.tingkat}-${s.nomor_kelas}${kelompok}`
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return Array.from(new Set(value.filter((v): v is string => typeof v === 'string' && v.trim() !== '').map((v) => v.trim())))
}

/** Validasi bentuk parameter (tanpa melihat data). */
export function parseRekapExportParams(body: unknown): RekapExportParams | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'Parameter export tidak valid.' }
  const raw = body as Record<string, unknown>

  const semesters = asStringArray(raw.semesters).filter((k) => (EXPORT_SEMESTER_KEYS as readonly string[]).includes(k))
  if (semesters.length === 0) return { error: 'Pilih minimal satu semester.' }
  semesters.sort((a, b) => EXPORT_SEMESTER_KEYS.indexOf(a as any) - EXPORT_SEMESTER_KEYS.indexOf(b as any))

  const scope = raw.scope
  if (scope !== 'all' && scope !== 'kelas' && scope !== 'siswa') return { error: 'Cakupan siswa tidak valid.' }
  const kelasIds = asStringArray(raw.kelasIds)
  const siswaIds = asStringArray(raw.siswaIds)
  if (kelasIds.length > MAX_IDS || siswaIds.length > MAX_IDS) return { error: 'Pilihan terlalu banyak.' }
  if (scope === 'kelas' && kelasIds.length === 0) return { error: 'Pilih minimal satu kelas.' }
  if (scope === 'siswa' && siswaIds.length === 0) return { error: 'Pilih minimal satu siswa.' }

  const mapel = typeof raw.mapel === 'string' && raw.mapel.trim() ? raw.mapel.trim() : null

  const urut = raw.urut
  if (urut !== 'nama' && urut !== 'nilai_desc' && urut !== 'nilai_asc') return { error: 'Urutan tidak valid.' }

  const kkmNum = Number(raw.kkm)
  const kkm = Number.isFinite(kkmNum) ? Math.min(100, Math.max(0, kkmNum)) : 77

  return { semesters, scope, kelasIds, siswaIds, mapel, urut, perKelas: raw.perKelas !== false, kkm }
}

function round2(v: number) {
  return Math.round(v * 100) / 100
}

function mean(values: number[]): number | null {
  return values.length ? round2(values.reduce((a, b) => a + b, 0) / values.length) : null
}

/**
 * Susun laporan export. `source` WAJIB berasal dari getRekapNilaiTabel() agar batasan akses
 * (kelas & mapel yang diajar guru) tetap berlaku — parameter dari klien hanya bisa
 * mempersempit data, tidak bisa memperluas.
 */
export function buildRekapNilaiExport(
  source: RekapExportSource,
  params: RekapExportParams,
  generatedAt = new Date(),
): RekapExportReport | { error: string } {
  // Urutan kelas mengikuti urutan data (tingkat, kelompok, nomor).
  const kelasOrder = new Map<string, number>()
  for (const s of source.siswa) {
    const key = s.kelas_id || NO_KELAS_ID
    if (!kelasOrder.has(key)) kelasOrder.set(key, kelasOrder.size)
  }

  let selected = source.siswa
  if (params.scope === 'kelas') {
    const wanted = new Set(params.kelasIds)
    selected = selected.filter((s) => wanted.has(s.kelas_id || NO_KELAS_ID))
  } else if (params.scope === 'siswa') {
    const wanted = new Set(params.siswaIds)
    selected = selected.filter((s) => wanted.has(s.id))
  }
  if (selected.length === 0) return { error: 'Tidak ada siswa yang dapat diakses sesuai pilihan.' }

  // Mapel yang boleh diexport = yang memang terlihat oleh user.
  const visibleMapel = new Set(source.mapelOrder)
  for (const s of source.siswa) for (const n of Object.values(s.nilai)) for (const m of Object.keys(n)) visibleMapel.add(m)
  if (params.mapel && !visibleMapel.has(params.mapel)) {
    return { error: 'Mata pelajaran tidak tersedia untuk akun Anda.' }
  }

  const mapelLabel = params.mapel ?? 'Semua mata pelajaran'
  const semesterLabel = params.semesters.map((k) => EXPORT_SEMESTER_SHORT[k]).join(', ')
  const urutLabel = params.urut === 'nama' ? 'Nama A–Z' : params.urut === 'nilai_desc' ? 'Nilai tertinggi' : 'Nilai terendah'
  const groupLabel = params.perKelas ? ', dikelompokkan per kelas' : ''

  type Draft = Omit<RekapExportRow, 'no'> & { kelasKey: string }
  const finalize = (drafts: Draft[]): RekapExportRow[] => {
    drafts.sort((a, b) => {
      if (params.perKelas && a.kelasKey !== b.kelasKey) {
        return (kelasOrder.get(a.kelasKey) ?? 0) - (kelasOrder.get(b.kelasKey) ?? 0)
      }
      if (params.urut !== 'nama') {
        if (a.rata === null && b.rata !== null) return 1
        if (b.rata === null && a.rata !== null) return -1
        if (a.rata !== null && b.rata !== null && a.rata !== b.rata) {
          return params.urut === 'nilai_desc' ? b.rata - a.rata : a.rata - b.rata
        }
      }
      return collator.compare(a.nama, b.nama)
    })
    let no = 0
    let lastKelas = ''
    return drafts.map(({ kelasKey, ...row }) => {
      if (params.perKelas && kelasKey !== lastKelas) { no = 0; lastKelas = kelasKey }
      return { ...row, no: ++no }
    })
  }

  const base = (s: RekapExportSiswa) => ({
    nisn: s.nisn ? String(s.nisn) : '',
    nama: s.nama_lengkap,
    kelas: kelasLabelOf(s),
    kelasKey: s.kelas_id || NO_KELAS_ID,
  })

  const sheets: RekapExportSheet[] = []
  const subtitle = `${mapelLabel} · ${semesterLabel} · Urut: ${urutLabel}${groupLabel}`

  if (params.mapel) {
    // Satu mapel: satu lembar, kolom = semester terpilih, nilai urut = rata-rata semester.
    const mapel = params.mapel
    const drafts: Draft[] = []
    for (const s of selected) {
      const values = params.semesters.map((k) => {
        const v = s.nilai[k]?.[mapel]
        return typeof v === 'number' ? v : null
      })
      const filled = values.filter((v): v is number => v !== null)
      if (filled.length === 0) continue
      drafts.push({ ...base(s), values, jumlah: round2(filled.reduce((a, b) => a + b, 0)), rata: mean(filled) })
    }
    sheets.push({
      name: 'Nilai',
      title: `REKAP NILAI ${mapel.toUpperCase()}`,
      subtitle,
      valueHeaders: params.semesters.map((k) => EXPORT_SEMESTER_SHORT[k]),
      showJumlah: false,
      rows: finalize(drafts),
    })
  } else {
    // Semua mapel: satu lembar per semester (+ Ringkasan bila > 1 semester).
    const summaryValues = new Map<string, Array<number | null>>()
    params.semesters.forEach((semKey, semIndex) => {
      const present = new Set<string>()
      for (const s of selected) for (const m of Object.keys(s.nilai[semKey] || {})) present.add(m)
      const cols = [
        ...source.mapelOrder.filter((m) => present.has(m)),
        ...Array.from(present).filter((m) => !source.mapelOrder.includes(m)).sort(collator.compare),
      ]
      const drafts: Draft[] = []
      for (const s of selected) {
        const n = s.nilai[semKey] || {}
        const values = cols.map((m) => (typeof n[m] === 'number' ? n[m] : null))
        const filled = values.filter((v): v is number => v !== null)
        if (filled.length === 0) continue
        const rata = mean(filled)
        drafts.push({ ...base(s), values, jumlah: round2(filled.reduce((a, b) => a + b, 0)), rata })
        if (!summaryValues.has(s.id)) summaryValues.set(s.id, params.semesters.map(() => null))
        summaryValues.get(s.id)![semIndex] = rata
      }
      if (cols.length === 0) return
      sheets.push({
        name: EXPORT_SEMESTER_SHORT[semKey],
        title: `REKAP NILAI ${EXPORT_SEMESTER_SHORT[semKey].replace('Kls', 'KELAS').replace('Smt', 'SEMESTER').toUpperCase()}`,
        subtitle,
        valueHeaders: cols,
        showJumlah: true,
        rows: finalize(drafts),
      })
    })

    if (params.semesters.length > 1 && summaryValues.size > 0) {
      const drafts: Draft[] = []
      for (const s of selected) {
        const values = summaryValues.get(s.id)
        if (!values) continue
        const filled = values.filter((v): v is number => v !== null)
        drafts.push({ ...base(s), values, jumlah: null, rata: mean(filled) })
      }
      sheets.unshift({
        name: 'Ringkasan',
        title: 'RINGKASAN RATA-RATA NILAI PER SEMESTER',
        subtitle,
        valueHeaders: params.semesters.map((k) => `Rata ${EXPORT_SEMESTER_SHORT[k]}`),
        showJumlah: false,
        rows: finalize(drafts),
      })
    }
  }

  if (sheets.every((sheet) => sheet.rows.length === 0)) {
    return { error: 'Belum ada nilai untuk pilihan semester, siswa, dan mata pelajaran tersebut.' }
  }

  const notes = [
    params.mapel
      ? 'Rata-rata = rata-rata nilai mapel ini pada semester terpilih.'
      : 'Rata-rata = rata-rata seluruh mapel pada semester tersebut; di Ringkasan = rata-rata dari rata-rata semester.',
    `Sel merah = nilai di bawah KKM (${params.kkm}). Siswa tanpa nilai pada pilihan ini tidak ditampilkan.`,
  ]
  if (source.scopedToTeachingAssignments) {
    notes.push('Data dibatasi pada mata pelajaran dan kelas yang Anda ajar pada tahun ajaran aktif.')
  }

  const scopeHint = params.scope === 'siswa'
    ? (selected.length === 1 ? selected[0].nama_lengkap : `${selected.length}_Siswa`)
    : params.scope === 'kelas'
      ? (params.kelasIds.length === 1 ? kelasLabelOf(selected[0]) : `${params.kelasIds.length}_Kelas`)
      : 'Semua'

  return {
    sheets: sheets.filter((sheet) => sheet.rows.length > 0),
    kkm: params.kkm,
    notes,
    generatedAt,
    filenameHint: [scopeHint, params.mapel ?? 'Semua_Mapel'].join('_'),
  }
}

export function rekapNilaiExportFilename(report: RekapExportReport) {
  const date = report.generatedAt.toISOString().slice(0, 10)
  const safe = report.filenameHint.replace(/[^A-Za-z0-9-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80)
  return `Rekap_Nilai_${safe}_${date}.xlsx`
}
