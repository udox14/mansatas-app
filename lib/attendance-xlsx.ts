import { attendanceSourceLabel, attendanceStatusLabel } from './attendance-status'
import { createZip } from './zip'

/**
 * Ekspor Excel Rekap Absensi dengan format setara dokumen cetak (PDF):
 * kop surat, judul, tabel bergaris dengan header abu-abu, legenda, dan tanda
 * tangan wali kelas. SheetJS edisi komunitas tidak dapat menulis style, sehingga
 * OOXML ditulis langsung (pola yang sama dengan laporan Komite/Agenda Kelas).
 */

export type AttendanceExportKind = 'monitoring' | 'kelas' | 'siswa' | 'tidak-hadir' | 'catatan-guru'
type PrintStatusCode = 'H' | 'S' | 'I' | 'A' | 'B' | 'K' | 'BI' | 'BL'
const ALL_STATUS_CODES: PrintStatusCode[] = ['H', 'S', 'I', 'A', 'B', 'K', 'BI', 'BL']
const STATUS_LABELS: Record<PrintStatusCode, string> = {
  H: 'Hadir', S: 'Sakit', I: 'Izin', A: 'Alfa', B: 'Bolos', K: 'Perlu keputusan wali', BI: 'Belum ada input', BL: 'Belum lengkap',
}
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export type AttendanceKopImage = { data: Uint8Array; widthPx: number; heightPx: number }

export type AttendanceWorkbookInput = {
  kind: AttendanceExportKind
  mode?: 'hari' | 'rentang'
  data: any
  filename: string
  periodLabel?: string
  selectedStatusCodes?: PrintStatusCode[]
  paper?: 'A4' | 'F4'
  orientation?: 'portrait' | 'landscape'
  /** Daftar Tidak Hadir / Catatan Guru per tingkat: satu sheet per kelas. */
  groupByKelas?: boolean
  kop?: AttendanceKopImage | null
  generatedAt?: Date
}

function selectedCodes(codes?: PrintStatusCode[]) {
  const list = codes?.length ? codes : ALL_STATUS_CODES
  return ALL_STATUS_CODES.filter(code => list.includes(code))
}

function statusCode(status: string | null | undefined): PrintStatusCode {
  const label = attendanceStatusLabel(status || '').toUpperCase()
  if (label === 'HADIR') return 'H'
  if (label === 'SAKIT') return 'S'
  if (label === 'IZIN') return 'I'
  if (label === 'ALFA') return 'A'
  if (label.includes('BOLOS')) return 'B'
  if (label.includes('KEPUTUSAN')) return 'K'
  if (label.includes('BELUM ADA INPUT')) return 'BI'
  return 'BL'
}

function formatNamaCetak(value: unknown) {
  const words = String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(word => /^(muhammad|mohammad|mohamad|muhamad|mochammad)$/i.test(word.replace(/[.,]/g, '')) ? 'M.' : word)

  if (words.length === 0) return '-'
  const name = words.join(' ')
  if (name.length <= 28 || words.length <= 3) return name
  // Gelar (S.Pd., M.Pd.I, S.Ag.) dipertahankan utuh; hanya nama biasa yang disingkat menjadi inisial.
  const tail = words.slice(3)
  const initials = tail.filter(word => !/[.,]/.test(word))
    .map(word => `${word.replace(/[^\p{L}\p{N}]/gu, '').charAt(0).toUpperCase()}.`)
    .filter(part => part !== '.')
    .join('')
  const titles = tail.filter(word => /[.,]/.test(word))
  return [...words.slice(0, 3), initials, ...titles].filter(Boolean).join(' ')
}

const kelasCollator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' })

function legendText(codes: PrintStatusCode[]) {
  return `Legenda: ${codes.map(code => `${code} = ${STATUS_LABELS[code]}`).join('; ')}`
}

function fmtTgl(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return value || '-'
  return new Date(value + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function printedAt(date: Date) {
  const day = date.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const time = date.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })
  return `${day}, pukul ${time} WIB`
}

function signDate(date: Date) {
  return date.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' })
}

// ---------------------------------------------------------------------------
// Style sheet (indeks cellXfs)
// ---------------------------------------------------------------------------
const S = {
  DEFAULT: 0, TITLE: 1, SUBTITLE: 2, TH: 3, TD: 4, TD_CENTER: 5, TD_WRAP: 6, TD_BOLD: 7,
  NOTE: 8, NOTE_RIGHT: 9, TD_MUTED: 10, TH_MUTED: 11, TD_PERCENT: 12, LABEL: 13, LABEL_BOLD: 14,
  CENTER: 15, CENTER_BOLD: 16, TEXT: 17,
} as const

const FONT = 'Book Antiqua'
const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0&quot;%&quot;"/></numFmts><fonts count="6"><font><sz val="10"/><name val="${FONT}"/></font><font><b/><sz val="10"/><name val="${FONT}"/></font><font><b/><sz val="13"/><name val="${FONT}"/></font><font><b/><sz val="11"/><name val="${FONT}"/></font><font><sz val="9"/><name val="${FONT}"/></font><font><b/><u/><sz val="10"/><name val="${FONT}"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEEEEE"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF3F4F6"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5E7EB"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="18">`
  + `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>`
  + `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" shrinkToFit="1"/></xf>`
  + `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`
  + `<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`
  + `</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`

// ---------------------------------------------------------------------------
// Sheet builder
// ---------------------------------------------------------------------------
type CellValue = string | number | null
type Cell = { v: CellValue; s: number }

class Sheet {
  readonly cells = new Map<number, Map<number, Cell>>()
  readonly merges: string[] = []
  readonly heights = new Map<number, number>()
  printTitles: [number, number] | null = null
  kopHeightPt = 0
  row = 1

  constructor(
    readonly name: string,
    readonly widths: number[],
    readonly orientation: 'portrait' | 'landscape',
    readonly paper: 'A4' | 'F4',
  ) {}

  get lastCol() { return this.widths.length - 1 }

  set(row: number, col: number, v: CellValue, s: number = S.DEFAULT) {
    if (!this.cells.has(row)) this.cells.set(row, new Map())
    this.cells.get(row)!.set(col, { v, s })
  }

  /** Gabung sel; style diterapkan ke semua sel agar border gabungan utuh. */
  merged(row1: number, col1: number, row2: number, col2: number, v: CellValue, s: number = S.DEFAULT) {
    for (let r = row1; r <= row2; r++) for (let c = col1; c <= col2; c++) this.set(r, c, r === row1 && c === col1 ? v : null, s)
    if (row1 !== row2 || col1 !== col2) this.merges.push(`${ref(row1, col1)}:${ref(row2, col2)}`)
  }

  /** Satu baris penuh selebar tabel. */
  line(v: CellValue, s: number = S.TEXT, height?: number) {
    this.merged(this.row, 0, this.row, this.lastCol, v, s)
    if (height) this.heights.set(this.row, height)
    this.row += 1
  }

  skip(count = 1) { this.row += count }
}

function colName(index: number) {
  let name = ''
  let n = index + 1
  while (n > 0) {
    const rem = (n - 1) % 26
    name = String.fromCharCode(65 + rem) + name
    n = Math.floor((n - 1) / 26)
  }
  return name
}

function ref(row: number, col: number) { return `${colName(col)}${row}` }

function xmlEscape(value: unknown) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

/** Lebar kolom Excel (karakter) ke milimeter. */
function colWidthMm(width: number) { return ((width * 7 + 5) * 25.4) / 96 }

const KOP_MAX_WIDTH_MM = 165

/** Kop surat, judul, dan subjudul di atas tabel. */
function writeHeading(sheet: Sheet, kop: AttendanceKopImage | null | undefined, title: string, subtitles: string[]) {
  if (kop && kop.widthPx > 0 && kop.heightPx > 0) {
    const tableWidth = sheet.widths.reduce((sum, w) => sum + colWidthMm(w), 0)
    const widthMm = Math.min(KOP_MAX_WIDTH_MM, tableWidth)
    const heightMm = widthMm * (kop.heightPx / kop.widthPx)
    sheet.kopHeightPt = Math.round(((heightMm * 72) / 25.4 + 4) * 10) / 10
    sheet.line(null, S.DEFAULT, sheet.kopHeightPt)
  }
  sheet.line(title.toUpperCase(), S.TITLE, 20)
  for (const subtitle of subtitles.filter(Boolean)) sheet.line(subtitle, S.SUBTITLE, 17)
  sheet.skip()
}

type HeaderCell = { label: string; colSpan?: number; rowSpan?: number; style?: number }

/** Header tabel (1–2 baris) dengan dukungan rowSpan/colSpan; diulang di tiap halaman cetak. */
function writeTableHeader(sheet: Sheet, rows: HeaderCell[][], height = 18) {
  const start = sheet.row
  const occupied = new Set<string>()
  rows.forEach((cells, rowOffset) => {
    const r = start + rowOffset
    let c = 0
    for (const cell of cells) {
      while (occupied.has(`${r}:${c}`)) c++
      const colSpan = cell.colSpan || 1
      const rowSpan = cell.rowSpan || 1
      sheet.merged(r, c, r + rowSpan - 1, c + colSpan - 1, cell.label, cell.style ?? S.TH)
      for (let rr = r; rr < r + rowSpan; rr++) for (let cc = c; cc < c + colSpan; cc++) occupied.add(`${rr}:${cc}`)
      c += colSpan
    }
    sheet.heights.set(r, height)
  })
  sheet.row = start + rows.length
  sheet.printTitles = [start, sheet.row - 1]
}

function writeRow(sheet: Sheet, values: Array<[CellValue, number]>, height?: number) {
  values.forEach(([v, s], c) => sheet.set(sheet.row, c, v, s))
  if (height) sheet.heights.set(sheet.row, height)
  sheet.row += 1
}

function writeEmptyTableRow(sheet: Sheet, message: string) {
  sheet.merged(sheet.row, 0, sheet.row, sheet.lastCol, message, S.TD_CENTER)
  sheet.heights.set(sheet.row, 22)
  sheet.row += 1
}

/** Kolom tanda tangan wali kelas di sisi kanan, seperti dokumen cetak. */
function writeSignature(sheet: Sheet, waliKelas: string | null | undefined, generatedAt: Date, withDate = true, label = 'Wali Kelas,') {
  const span = Math.max(1, Math.min(4, Math.ceil(sheet.widths.length / 3)))
  const c1 = Math.max(0, sheet.lastCol - span + 1)
  sheet.skip()
  if (withDate) {
    sheet.merged(sheet.row, c1, sheet.row, sheet.lastCol, `Tasikmalaya, ${signDate(generatedAt)}`, S.CENTER)
    sheet.row += 1
  }
  sheet.merged(sheet.row, c1, sheet.row, sheet.lastCol, label, S.CENTER)
  sheet.row += 1
  sheet.heights.set(sheet.row, 42)
  sheet.row += 1
  sheet.merged(sheet.row, c1, sheet.row, sheet.lastCol, waliKelas ? formatNamaCetak(waliKelas) : '................................', S.CENTER_BOLD)
  sheet.row += 1
}

/** Kotak ringkasan (label di atas, angka di bawah) seperti kartu ringkasan PDF. */
function writeSummaryBoxes(sheet: Sheet, items: Array<{ label: string; value: number }>) {
  const span = Math.max(1, Math.floor(sheet.widths.length / Math.max(items.length, 1)))
  let c = 0
  for (const item of items) {
    const end = Math.min(sheet.lastCol, c + span - 1)
    sheet.merged(sheet.row, c, sheet.row, end, item.label, S.TH)
    sheet.merged(sheet.row + 1, c, sheet.row + 1, end, item.value, S.TD_BOLD)
    c = end + 1
    if (c > sheet.lastCol) break
  }
  sheet.heights.set(sheet.row, 18)
  sheet.heights.set(sheet.row + 1, 20)
  sheet.row += 3
}

// ---------------------------------------------------------------------------
// Konten per jenis laporan
// ---------------------------------------------------------------------------
type BuildContext = { codes: PrintStatusCode[]; input: AttendanceWorkbookInput; generatedAt: Date; paper: 'A4' | 'F4' }

function monitoringSheet(ctx: BuildContext, section: any, name: string) {
  const { codes, input } = ctx
  const rows: any[] = section.rows || []
  const label = section.kelas?.label || '-'
  if (section.mode === 'bulanan') {
    const dates: string[] = section.dates || []
    const sheet = new Sheet(name, [5, 10, 36, 4, ...dates.map(() => 3.3), ...codes.map(() => 4.3)], 'portrait', ctx.paper)
    writeHeading(sheet, input.kop, `Rekap Absensi Kelas ${label}`, [`BULAN ${String(section.labelPeriode || input.periodLabel || '').toUpperCase()}`])
    writeTableHeader(sheet, [
      [{ label: 'Urut', rowSpan: 2 }, { label: 'NIS', rowSpan: 2 }, { label: 'Nama', rowSpan: 2 }, { label: 'JK', rowSpan: 2 },
        { label: 'Tanggal', colSpan: Math.max(dates.length, 1) }, { label: 'Jumlah', colSpan: Math.max(codes.length, 1) }],
      [...(dates.length ? dates.map(tanggal => ({ label: String(Number(tanggal.slice(8, 10))) })) : [{ label: '-' }]),
        ...codes.map(code => ({ label: code }))],
    ], 16)
    if (rows.length === 0) writeEmptyTableRow(sheet, 'Tidak ada siswa pada kelas ini.')
    for (const row of rows) {
      const marks = new Map<string, string>((row.cells || []).map((cell: any) => [cell.tanggal, cell.mark]))
      writeRow(sheet, [
        [row.urut, S.TD_CENTER], [row.nis, S.TD_CENTER], [formatNamaCetak(row.nama_lengkap), S.TD], [row.jenis_kelamin || '', S.TD_CENTER],
        ...dates.map(tanggal => {
          const mark = marks.get(tanggal) as PrintStatusCode | undefined
          return [mark && codes.includes(mark) ? mark : '', S.TD_CENTER] as [CellValue, number]
        }),
        ...codes.map(code => [row.totals?.[code] || 0, S.TD_CENTER] as [CellValue, number]),
      ], 15)
    }
    sheet.line(legendText(codes), S.NOTE, 15)
    writeFooterLine(sheet, ctx, section.kelas?.wali_kelas_nama)
    return sheet
  }

  // Semester: total per bulan per status + total semester.
  const months: Array<{ month: number; label: string }> = section.months || []
  const startYear = Number(String(section.tglMulai || '').slice(0, 4)) || new Date().getFullYear()
  const startMonth = Number(String(section.tglMulai || '').slice(5, 7)) || 1
  const todayIso = ctx.generatedAt.toISOString().slice(0, 10)
  const isFuture = (month: number) => `${month < startMonth ? startYear + 1 : startYear}-${String(month).padStart(2, '0')}-01` > todayIso
  const n = Math.max(codes.length, 1)
  const sheet = new Sheet(name, [5, 10, 36, 4, ...Array.from({ length: (months.length + 1) * n }, () => 4.3)], 'landscape', ctx.paper)
  writeHeading(sheet, input.kop, `Rekap Absensi Kelas ${label}`, [String(section.labelPeriode || input.periodLabel || '').toUpperCase()])
  writeTableHeader(sheet, [
    [{ label: 'Urut', rowSpan: 2 }, { label: 'NIS', rowSpan: 2 }, { label: 'Nama', rowSpan: 2 }, { label: 'JK', rowSpan: 2 },
      ...months.map(month => ({ label: month.label, colSpan: n, style: isFuture(month.month) ? S.TH_MUTED : S.TH })),
      { label: 'TOTAL', colSpan: n }],
    [...months, { month: 0, label: '' }].flatMap(month => codes.map(code => ({ label: code, style: month.month && isFuture(month.month) ? S.TH_MUTED : S.TH }))),
  ], 16)
  if (rows.length === 0) writeEmptyTableRow(sheet, 'Tidak ada siswa pada kelas ini.')
  for (const row of rows) {
    writeRow(sheet, [
      [row.urut, S.TD_CENTER], [row.nis, S.TD_CENTER], [formatNamaCetak(row.nama_lengkap), S.TD], [row.jenis_kelamin || '', S.TD_CENTER],
      ...(row.monthTotals || []).flatMap((item: any) => codes.map(code => (
        isFuture(item.month) ? [null, S.TD_MUTED] : [item[code] || null, S.TD_CENTER]
      ) as [CellValue, number])),
      ...codes.map(code => [row.semesterTotal?.[code] || 0, S.TD_BOLD] as [CellValue, number]),
    ], 15)
  }
  sheet.line(legendText(codes), S.NOTE, 15)
  writeFooterLine(sheet, ctx, section.kelas?.wali_kelas_nama)
  return sheet
}

/** Baris kaki: tanggal cetak di kiri, wali kelas di kanan (format Rekap Bulanan/Semester). */
function writeFooterLine(sheet: Sheet, ctx: BuildContext, waliKelas: string | null | undefined) {
  sheet.skip()
  const mid = Math.floor(sheet.lastCol / 2)
  sheet.merged(sheet.row, 0, sheet.row, mid, `Dicetak pada: ${printedAt(ctx.generatedAt)}`, S.NOTE)
  sheet.merged(sheet.row, mid + 1, sheet.row, sheet.lastCol, `Wali Kelas: ${waliKelas ? formatNamaCetak(waliKelas) : '................................'}`, S.NOTE_RIGHT)
  sheet.row += 1
}

function kelasSheet(ctx: BuildContext, section: any, name: string) {
  const { codes, input } = ctx
  const rows: any[] = section.rows || []
  const label = section.kelas?.label || '-'
  const periode = input.mode === 'hari' ? (input.periodLabel || section.tanggal || '') : (input.periodLabel || `${fmtTgl(section.tglMulai)} s/d ${fmtTgl(section.tglSelesai)}`)

  if (input.mode === 'rentang') {
    const sheet = new Sheet(name, [5, 32, 13, 9, ...codes.map(() => 8), 11], ctx.input.orientation || 'portrait', ctx.paper)
    writeHeading(sheet, input.kop, 'Rekap Absensi Siswa Per Kelas', [`Kelas ${label} | ${periode}`])
    writeTableHeader(sheet, [[
      { label: 'No' }, { label: 'Nama Siswa' }, { label: 'NISN' }, { label: 'Hari Efektif' },
      ...codes.map(code => ({ label: STATUS_LABELS[code] })), { label: 'Kehadiran' },
    ]], 30)
    if (rows.length === 0) writeEmptyTableRow(sheet, section.error || 'Tidak ada data siswa.')
    const countOf = (row: any, code: PrintStatusCode) => ({
      H: row.hadir, S: row.sakit, I: row.izin, A: row.alfa, B: row.bolos ?? row.parsial, K: row.perlu_konfirmasi_wali, BI: row.belum_ada_input, BL: row.belum_ada_data,
    }[code] ?? 0)
    rows.forEach((row, index) => writeRow(sheet, [
      [index + 1, S.TD_CENTER], [formatNamaCetak(row.nama_lengkap), S.TD], [row.nisn || '-', S.TD_CENTER], [row.total_hari_efektif ?? 0, S.TD_CENTER],
      ...codes.map(code => [countOf(row, code) || 0, S.TD_CENTER] as [CellValue, number]),
      [Number(row.persentase_hadir) || 0, S.TD_PERCENT],
    ], 15))
    sheet.line(legendText(codes), S.NOTE, 15)
    sheet.line(`Dicetak pada: ${printedAt(ctx.generatedAt)}`, S.NOTE, 15)
    return sheet
  }

  // Per hari: status harian + status tiap jam pelajaran.
  const slots: Array<{ id: number; kode_mapel?: string | null }> = section.slots?.length
    ? section.slots
    : Array.from(new Set(rows.flatMap((row: any) => (row.cells || []).map((cell: any) => Number(cell.jam_ke))))).sort((a, b) => a - b).map(id => ({ id }))
  const sheet = new Sheet(name, [5, 30, 13, ...slots.map(() => 5.5), 14, 34, 12, 10, 16, 9, 40], 'landscape', ctx.paper)
  writeHeading(sheet, input.kop, 'Rekap Absensi Siswa Per Kelas', [`Kelas ${label} | ${periode}`])
  if (rows.length > 0) {
    const counts = new Map<PrintStatusCode, number>()
    for (const row of rows) counts.set(statusCode(row.status_harian), (counts.get(statusCode(row.status_harian)) || 0) + 1)
    const summary = ALL_STATUS_CODES
      .filter(code => ['H', 'S', 'I', 'A'].includes(code) || (counts.get(code) || 0) > 0)
      .map(code => `${STATUS_LABELS[code]} ${counts.get(code) || 0}`).join('  ·  ')
    sheet.line(`Jumlah siswa ${rows.length}  ·  ${summary}`, S.TEXT, 16)
    sheet.skip()
  }
  writeTableHeader(sheet, [[
    { label: 'No' }, { label: 'Nama Siswa' }, { label: 'NISN' },
    ...slots.map(slot => ({ label: slot.kode_mapel ? `J${slot.id}\n${slot.kode_mapel}` : `J${slot.id}` })),
    { label: 'Status Harian' }, { label: 'Keterangan' }, { label: 'Tahap Rekap' }, { label: 'Blok Belum Diinput' },
    { label: 'Sumber' }, { label: 'Blok Disubmit' }, { label: 'Alasan' },
  ]], 30)
  if (rows.length === 0) {
    const reason = section.calendarStatus?.reason
    writeEmptyTableRow(sheet, section.error || `Tidak ada kegiatan belajar pada tanggal ini${reason ? ` (${reason})` : ''}.`)
  }
  rows.forEach((row, index) => {
    const visible = codes.includes(statusCode(row.status_harian))
    const cellByJam = new Map<number, any>((row.cells || []).map((cell: any) => [Number(cell.jam_ke), cell]))
    writeRow(sheet, [
      [index + 1, S.TD_CENTER], [formatNamaCetak(row.nama_lengkap), S.TD], [row.nisn || '-', S.TD_CENTER],
      ...slots.map(slot => {
        const cell = cellByJam.get(Number(slot.id))
        if (!cell || cell.status === '-' || cell.status === 'KBM_EXCEPTION') return [cell?.status === 'KBM_EXCEPTION' ? '—' : '', S.TD_MUTED] as [CellValue, number]
        const code = statusCode(cell.status)
        return [codes.includes(code) ? code : '', S.TD_CENTER] as [CellValue, number]
      }),
      [visible ? attendanceStatusLabel(row.status_harian) : '', S.TD_CENTER],
      [visible ? row.keterangan || '' : '', S.TD_WRAP],
      [row.is_daily_final ? 'Setelah KBM' : 'Sementara', S.TD_CENTER],
      [row.pending_blok || 0, S.TD_CENTER],
      [visible ? attendanceSourceLabel(row.sumber_status) : '', S.TD_CENTER],
      [visible ? `${row.submitted_blok || 0}/${row.total_blok || 0}` : '', S.TD_CENTER],
      [visible ? row.status_reason || '' : '', S.TD_WRAP],
    ])
  })
  sheet.line(legendText(codes), S.NOTE, 15)
  sheet.line(`Dicetak pada: ${printedAt(ctx.generatedAt)}`, S.NOTE, 15)
  writeSignature(sheet, section.kelas?.wali_kelas_nama, ctx.generatedAt, false)
  return sheet
}

function siswaSheet(ctx: BuildContext, data: any) {
  const { codes, input } = ctx
  const rekap = data?.rekap || {}
  const days: any[] = (rekap.days || []).filter((day: any) => codes.includes(statusCode(day.statusHari)))
  const sheet = new Sheet('Rekap Siswa', [5, 12, 15, 16, 46, 12, 10, 16, 9, 8, 38], input.orientation || 'landscape', ctx.paper)
  writeHeading(sheet, input.kop, 'Rekap Kehadiran Siswa', [`Periode: ${input.periodLabel || `${rekap.tglMulai || ''} s/d ${rekap.tglSelesai || ''}`}`])

  const info: Array<[string, string]> = [
    ['Nama Siswa', rekap.siswa?.nama || '-'],
    ['NISN', rekap.siswa?.nisn || '-'],
    ['NIS Lokal', rekap.siswa?.nis_lokal || '-'],
    ['Kelas', rekap.siswa?.kelas || '-'],
    ['Total Hari Efektif', `${rekap.totalHari ?? (rekap.days || []).length} hari`],
  ]
  for (const [label, value] of info) {
    sheet.merged(sheet.row, 0, sheet.row, 2, label, S.LABEL)
    sheet.merged(sheet.row, 3, sheet.row, sheet.lastCol, `: ${value}`, label === 'Nama Siswa' ? S.LABEL_BOLD : S.LABEL)
    sheet.row += 1
  }
  sheet.skip()

  const summary = rekap.summary || {}
  writeSummaryBoxes(sheet, [
    { label: 'Hadir', value: summary.hadir ?? 0 },
    { label: 'Sakit', value: summary.sakit ?? 0 },
    { label: 'Izin', value: summary.izin ?? 0 },
    { label: 'Alfa', value: summary.alfa ?? 0 },
    { label: 'Bolos', value: summary.parsial ?? summary.bolos ?? 0 },
    ...[
      { label: 'Perlu Keputusan Wali', value: summary.perlu_konfirmasi_wali ?? 0 },
      { label: 'Belum Ada Input', value: summary.belum_ada_input ?? 0 },
      { label: 'Belum Lengkap', value: summary.belum_ada_data ?? 0 },
    ].filter(item => item.value > 0),
  ])

  writeTableHeader(sheet, [[
    { label: 'No' }, { label: 'Hari' }, { label: 'Tanggal' }, { label: 'Status' }, { label: 'Keterangan' },
    { label: 'Tahap Rekap' }, { label: 'Blok Belum Diinput' }, { label: 'Sumber' }, { label: 'Blok Disubmit' }, { label: 'Blok Hadir' }, { label: 'Alasan' },
  ]], 30)
  if (days.length === 0) writeEmptyTableRow(sheet, 'Tidak ada hari dengan status yang dipilih pada periode ini.')
  days.forEach((day, index) => writeRow(sheet, [
    [index + 1, S.TD_CENTER], [day.hariNama || '', S.TD_CENTER], [fmtTgl(day.tanggal), S.TD_CENTER],
    [attendanceStatusLabel(day.statusHari), S.TD_CENTER], [day.keterangan || '', S.TD_WRAP],
    [day.isDailyFinal ? 'Setelah KBM' : 'Sementara', S.TD_CENTER], [day.pendingBlok || 0, S.TD_CENTER],
    [attendanceSourceLabel(day.sumberStatus), S.TD_CENTER], [`${day.submittedBlok || 0}/${day.totalBlok || 0}`, S.TD_CENTER],
    [day.blokHadir ?? 0, S.TD_CENTER], [day.statusReason || '', S.TD_WRAP],
  ]))
  sheet.line(`Dicetak pada: ${printedAt(ctx.generatedAt)}`, S.NOTE, 15)
  writeSignature(sheet, data?.waliKelas, ctx.generatedAt)
  return sheet
}

function groupedRows(ctx: BuildContext, rows: any[]) {
  if (!ctx.input.groupByKelas) return [[null, rows]] as Array<[string | null, any[]]>
  const groups = new Map<string, any[]>()
  for (const label of ctx.input.data?.kelasOrder || []) groups.set(label, [])
  for (const row of rows) {
    const label = row.kelas_label || '-'
    if (!groups.has(label)) groups.set(label, [])
    groups.get(label)!.push(row)
  }
  const result = Array.from(groups.entries()).filter(([, items]) => items.length > 0).sort(([a], [b]) => kelasCollator.compare(a, b))
  return result.length ? result : [[null, []]] as Array<[string | null, any[]]>
}

function absentSummaryItems(rows: any[], codes: PrintStatusCode[], totalLabel: string) {
  const count = (code: PrintStatusCode) => rows.filter(row => statusCode(row.status) === code).length
  return [
    { label: totalLabel, value: rows.length },
    ...(['S', 'I', 'A'] as PrintStatusCode[]).filter(code => codes.includes(code)).map(code => ({ label: STATUS_LABELS[code], value: count(code) })),
  ]
}

function tidakHadirSheets(ctx: BuildContext): Sheet[] {
  const { codes, input } = ctx
  const rows = (input.data?.data || []).filter((row: any) => codes.includes(statusCode(row.status)))
  const used = new Set<string>()
  return groupedRows(ctx, rows).map(([kelasLabel, groupRows]) => {
    const sheet = new Sheet(uniqueSheetName(kelasLabel || 'Tidak Hadir', used), [5, 13, 9, 35, 9, 13, 9, 44], input.orientation || 'portrait', ctx.paper)
    writeHeading(sheet, input.kop, 'Daftar Siswa Tidak Hadir', [
      `${kelasLabel ? `Kelas ${kelasLabel} | ` : ''}${input.periodLabel || ''} | Status: ${codes.map(code => STATUS_LABELS[code]).join(', ')}`,
    ])
    writeSummaryBoxes(sheet, absentSummaryItems(groupRows, codes, 'Total kejadian'))
    writeTableHeader(sheet, [[
      { label: 'No' }, { label: 'Tanggal' }, { label: 'Hari' }, { label: 'Nama Siswa' }, { label: 'Kelas' }, { label: 'NISN' }, { label: 'Status' }, { label: 'Keterangan' },
    ]], 20)
    if (groupRows.length === 0) writeEmptyTableRow(sheet, 'Tidak ada data siswa tidak hadir pada periode dan status yang dipilih.')
    groupRows.forEach((row: any, index: number) => writeRow(sheet, [
      [index + 1, S.TD_CENTER], [fmtTgl(row.tanggal), S.TD_CENTER], [row.hariNama || '', S.TD_CENTER], [formatNamaCetak(row.nama_lengkap), S.TD],
      [row.kelas_label || '-', S.TD_CENTER], [row.nisn || '-', S.TD_CENTER], [attendanceStatusLabel(row.status), S.TD_CENTER], [row.keterangan || '-', S.TD_WRAP],
    ]))
    sheet.line(`Dicetak pada: ${printedAt(ctx.generatedAt)}`, S.NOTE, 15)
    writeSignature(sheet, null, ctx.generatedAt, true, 'Mengetahui, Wali Kelas / Petugas')
    return sheet
  })
}

function catatanGuruSheets(ctx: BuildContext): Sheet[] {
  const { codes, input } = ctx
  const scope = input.data?.scope
  const isPerSiswa = scope?.mode === 'siswa'
  const rows = (input.data?.data || []).filter((row: any) => codes.includes(statusCode(row.status)))
  const used = new Set<string>()
  const widths = isPerSiswa ? [5, 13, 9, 9, 24, 7, 26, 46] : [5, 13, 9, 28, 9, 13, 9, 22, 7, 24, 40]
  return groupedRows(ctx, rows).map(([kelasLabel, groupRows]) => {
    const sheet = new Sheet(uniqueSheetName(kelasLabel || 'Catatan Absen oleh Guru', used), widths, input.orientation || 'landscape', ctx.paper)
    const scopeLabel = isPerSiswa
      ? `Per Siswa: ${formatNamaCetak(scope?.siswa?.nama_lengkap)} - Kelas ${scope?.kelas_label || '-'}`
      : `Per Kelas: ${kelasLabel || scope?.kelas_label || '-'}`
    writeHeading(sheet, input.kop, 'Catatan Absen oleh Guru', [`${scopeLabel} | ${input.periodLabel || ''}`])
    writeSummaryBoxes(sheet, absentSummaryItems(groupRows, codes, 'Total catatan'))
    writeTableHeader(sheet, [[
      { label: 'No' }, { label: 'Tanggal' }, { label: 'Hari' },
      ...(isPerSiswa ? [] : [{ label: 'Nama Siswa' }, { label: 'Kelas' }, { label: 'NISN' }]),
      { label: 'Status' }, { label: 'Mata Pelajaran' }, { label: 'Jam Pelajaran' }, { label: 'Guru Penginput' }, { label: 'Catatan' },
    ]], 30)
    if (groupRows.length === 0) writeEmptyTableRow(sheet, 'Tidak ada catatan absen oleh guru pada periode dan status yang dipilih.')
    groupRows.forEach((row: any, index: number) => writeRow(sheet, [
      [index + 1, S.TD_CENTER], [fmtTgl(row.tanggal), S.TD_CENTER], [row.hariNama || '', S.TD_CENTER],
      ...(isPerSiswa ? [] : [[formatNamaCetak(row.nama_lengkap), S.TD], [row.kelas_label || '-', S.TD_CENTER], [row.nisn || '-', S.TD_CENTER]] as Array<[CellValue, number]>),
      [attendanceStatusLabel(row.status), S.TD_CENTER], [row.nama_mapel || '-', S.TD_WRAP],
      [row.jam_ke_mulai === row.jam_ke_selesai ? String(row.jam_ke_mulai) : `${row.jam_ke_mulai}-${row.jam_ke_selesai}`, S.TD_CENTER],
      [formatNamaCetak(row.guru_nama), S.TD_WRAP], [row.catatan || '', S.TD_WRAP],
    ]))
    sheet.line(`Dicetak pada: ${printedAt(ctx.generatedAt)}`, S.NOTE, 15)
    return sheet
  })
}

function uniqueSheetName(raw: string, used: Set<string>) {
  const base = raw.replace(/[\\/?*:[\]]/g, ' ').trim().slice(0, 31) || 'Rekap'
  let name = base
  let suffix = 2
  while (used.has(name)) {
    const tail = `-${suffix++}`
    name = `${base.slice(0, 31 - tail.length)}${tail}`
  }
  used.add(name)
  return name
}

function buildSheets(input: AttendanceWorkbookInput): Sheet[] {
  const ctx: BuildContext = {
    codes: selectedCodes(input.selectedStatusCodes),
    input,
    generatedAt: input.generatedAt ?? new Date(),
    paper: input.paper || 'F4',
  }
  const used = new Set<string>()
  if (input.kind === 'monitoring') {
    return (input.data?.sections || []).map((section: any) => monitoringSheet(ctx, section, uniqueSheetName(section.kelas?.label || 'Monitoring', used)))
  }
  if (input.kind === 'kelas') {
    return (input.data?.sections || []).map((section: any) => kelasSheet(ctx, section, uniqueSheetName(section.kelas?.label || 'Kelas', used)))
  }
  if (input.kind === 'tidak-hadir') return tidakHadirSheets(ctx)
  if (input.kind === 'catatan-guru') return catatanGuruSheets(ctx)
  return [siswaSheet(ctx, input.data)]
}

// ---------------------------------------------------------------------------
// OOXML
// ---------------------------------------------------------------------------
const PAPER = { A4: { code: 9, width: 210, height: 297 }, F4: { code: 14, width: 215, height: 330 } } as const

function cellXml(r: string, cell: Cell) {
  if (cell.v === null || cell.v === '') return `<c r="${r}" s="${cell.s}"/>`
  if (typeof cell.v === 'number') return `<c r="${r}" s="${cell.s}"><v>${cell.v}</v></c>`
  return `<c r="${r}" s="${cell.s}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(cell.v)}</t></is></c>`
}

function worksheetXml(sheet: Sheet, hasKop: boolean) {
  const rowNumbers = Array.from(new Set([...sheet.cells.keys(), ...sheet.heights.keys()])).sort((a, b) => a - b)
  const maxRow = Math.max(1, ...rowNumbers)
  const rows = rowNumbers.map(r => {
    const cells = Array.from(sheet.cells.get(r)?.entries() || []).sort(([a], [b]) => a - b).map(([c, cell]) => cellXml(ref(r, c), cell)).join('')
    const height = sheet.heights.get(r)
    return `<row r="${r}"${height ? ` ht="${height}" customHeight="1"` : ''}>${cells}</row>`
  }).join('')
  const cols = sheet.widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join('')
  const merges = sheet.merges.length ? `<mergeCells count="${sheet.merges.length}">${sheet.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''
  const footer = `<headerFooter><oddFooter>${xmlEscape(`&L&8 ${sheet.name}&R&8 Halaman &P dari &N`)}</oddFooter></headerFooter>`
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`
    + `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${ref(maxRow, sheet.lastCol)}"/>`
    + `<sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/>`
    + `<cols>${cols}</cols><sheetData>${rows}</sheetData>${merges}`
    + `<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.4" bottom="0.55" header="0.2" footer="0.25"/>`
    + `<pageSetup paperSize="${PAPER[sheet.paper].code}" orientation="${sheet.orientation}" fitToWidth="1" fitToHeight="0"/>${footer}`
    + `<ignoredErrors><ignoredError sqref="A1:${ref(maxRow, sheet.lastCol)}" numberStoredAsText="1"/></ignoredErrors>`
    + `${hasKop ? '<drawing r:id="rId1"/>' : ''}</worksheet>`
}

function kopDrawingXml(sheet: Sheet, kop: AttendanceKopImage) {
  const EMU_PER_MM = 36000
  const tableWidth = sheet.widths.reduce((sum, w) => sum + colWidthMm(w), 0)
  const widthMm = Math.min(KOP_MAX_WIDTH_MM, tableWidth)
  const heightMm = widthMm * (kop.heightPx / kop.widthPx)
  // Posisikan kop di tengah lebar tabel.
  let offsetMm = Math.max(0, (tableWidth - widthMm) / 2)
  let col = 0
  while (col < sheet.lastCol && offsetMm >= colWidthMm(sheet.widths[col])) {
    offsetMm -= colWidthMm(sheet.widths[col])
    col += 1
  }
  const emu = (mm: number) => Math.round(mm * EMU_PER_MM)
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">`
    + `<xdr:oneCellAnchor><xdr:from><xdr:col>${col}</xdr:col><xdr:colOff>${emu(offsetMm)}</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>${emu(0.5)}</xdr:rowOff></xdr:from>`
    + `<xdr:ext cx="${emu(widthMm)}" cy="${emu(heightMm)}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Kop Surat"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>`
    + `<xdr:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>`
    + `<xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`
}

/** Bangun file .xlsx (bytes) dengan format setara dokumen cetak. */
export function buildAttendanceXlsx(input: AttendanceWorkbookInput): Uint8Array {
  const sheets = buildSheets(input)
  if (sheets.length === 0) throw new Error('Tidak ada data untuk diekspor.')
  const kop = input.kop && input.kop.widthPx > 0 && input.kop.heightPx > 0 ? input.kop : null
  const encoder = new TextEncoder()
  const entries: Array<{ name: string; bytes: Uint8Array }> = []
  const add = (name: string, xml: string) => entries.push({ name, bytes: encoder.encode(xml) })
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

  add('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${kop ? '<Default Extension="png" ContentType="image/png"/>' : ''}<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>${kop ? `<Override PartName="/xl/drawings/drawing${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>` : ''}`).join('')}</Types>`)
  add('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`)
  const definedNames = sheets.map((sheet, i) => sheet.printTitles
    ? `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${xmlEscape(sheet.name.replace(/'/g, "''"))}'!$${sheet.printTitles[0]}:$${sheet.printTitles[1]}</definedName>`
    : '').join('')
  add('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}"><bookViews><workbookView/></bookViews><sheets>${sheets.map((sheet, i) => `<sheet name="${xmlEscape(sheet.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${definedNames ? `<definedNames>${definedNames}</definedNames>` : ''}</workbook>`)
  add('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`)
  add('xl/styles.xml', STYLES_XML)
  sheets.forEach((sheet, i) => {
    const hasKop = Boolean(kop && sheet.kopHeightPt > 0)
    add(`xl/worksheets/sheet${i + 1}.xml`, worksheetXml(sheet, hasKop))
    if (kop) {
      // Drawing tetap dibuat per sheet agar Content_Types konsisten; kop dipasang bila ruangnya disiapkan.
      add(`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hasKop ? `<Relationship Id="rId1" Type="${REL}/drawing" Target="../drawings/drawing${i + 1}.xml"/>` : ''}</Relationships>`)
      add(`xl/drawings/drawing${i + 1}.xml`, kopDrawingXml(sheet, kop))
      add(`xl/drawings/_rels/drawing${i + 1}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/image" Target="../media/kopsurat.png"/></Relationships>`)
    }
  })
  if (kop) entries.push({ name: 'xl/media/kopsurat.png', bytes: kop.data })
  return createZip(entries)
}

/** Ukuran PNG dibaca dari header IHDR; tidak perlu decode gambar. */
function pngSize(data: Uint8Array) {
  if (data.length < 24 || data[0] !== 0x89 || data[1] !== 0x50 || data[2] !== 0x4e || data[3] !== 0x47) return null
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  return { widthPx: view.getUint32(16), heightPx: view.getUint32(20) }
}

let kopCache: Promise<AttendanceKopImage | null> | null = null

/** Kop surat yang sama dengan dokumen cetak. Bila gagal dimuat, Excel tetap dibuat tanpa kop. */
export function loadAttendanceKop(url = '/kopsurat.png') {
  if (!kopCache) {
    kopCache = (async () => {
      try {
        const response = await fetch(url, { cache: 'force-cache' })
        if (!response.ok) return null
        const data = new Uint8Array(await response.arrayBuffer())
        const size = pngSize(data)
        return size ? { data, ...size } : null
      } catch {
        return null
      }
    })()
    kopCache.then(result => { if (!result) kopCache = null })
  }
  return kopCache
}

export async function downloadAttendanceWorkbook(input: AttendanceWorkbookInput) {
  const kop = input.kop === undefined ? await loadAttendanceKop() : input.kop
  const bytes = buildAttendanceXlsx({ ...input, kop })
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const blob = new Blob([copy.buffer], { type: XLSX_MIME })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = input.filename.endsWith('.xlsx') ? input.filename : `${input.filename}.xlsx`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
