import { createZip } from './zip'
import { formatPrintedAt, formatTanggalCatat, type DisciplineViolationReport } from './discipline-violation-report'

/**
 * Excel Data Pelanggaran Siswa berformat siap cetak (judul, tabel bergaris, header abu-abu,
 * sel identitas siswa digabung vertikal). OOXML ditulis langsung karena SheetJS edisi
 * komunitas tidak dapat menulis style — pola sama dengan lib/attendance-xlsx.ts.
 */

const FONT = 'Calibri'
// Indeks cellXfs
const S = { DEFAULT: 0, TITLE: 1, SUBTITLE: 2, TH: 3, TD: 4, TD_CENTER: 5, TD_WRAP: 6, NOTE: 7, TD_SP: 8, TD_MUTED: 9 } as const

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
  + `<fonts count="5"><font><sz val="11"/><name val="${FONT}"/></font><font><b/><sz val="14"/><name val="${FONT}"/></font><font><sz val="11"/><color rgb="FF475569"/><name val="${FONT}"/></font><font><b/><sz val="11"/><name val="${FONT}"/></font><font><i/><sz val="10"/><color rgb="FF64748B"/><name val="${FONT}"/></font></fonts>`
  + `<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5E7EB"/><bgColor indexed="64"/></patternFill></fill></fills>`
  + `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>`
  + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10">`
  + `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>`
  + `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="49" fontId="3" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`

const HEADERS = ['No', 'NISN', 'Nama Siswa', 'Kelas', 'Pelanggaran', 'Tanggal Catat', 'Status SP']
const WIDTHS = [5, 14, 32, 9, 44, 15, 11]
const LAST_COL = WIDTHS.length - 1

type CellValue = string | number | null
type Cell = { v: CellValue; s: number }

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

function cellXml(r: string, cell: Cell) {
  if (cell.v === null || cell.v === '') return `<c r="${r}" s="${cell.s}"/>`
  if (typeof cell.v === 'number') return `<c r="${r}" s="${cell.s}"><v>${cell.v}</v></c>`
  return `<c r="${r}" s="${cell.s}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(cell.v)}</t></is></c>`
}

/** Perkiraan tinggi baris agar teks pelanggaran yang di-wrap tetap terbaca utuh. */
function rowHeightFor(text: string) {
  const lines = Math.max(1, Math.ceil(text.length / (WIDTHS[4] * 1.05)))
  return Math.max(18, lines * 15 + 3)
}

export function buildDisciplineViolationXlsx(report: DisciplineViolationReport): Uint8Array {
  const cells = new Map<number, Map<number, Cell>>()
  const heights = new Map<number, number>()
  const merges: string[] = []
  const set = (row: number, col: number, v: CellValue, s: number) => {
    if (!cells.has(row)) cells.set(row, new Map())
    cells.get(row)!.set(col, { v, s })
  }
  const mergeBlock = (r1: number, c1: number, r2: number, c2: number, v: CellValue, s: number) => {
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) set(r, c, r === r1 && c === c1 ? v : null, s)
    if (r1 !== r2 || c1 !== c2) merges.push(`${ref(r1, c1)}:${ref(r2, c2)}`)
  }

  let row = 1
  mergeBlock(row, 0, row, LAST_COL, 'DATA PELANGGARAN SISWA', S.TITLE); heights.set(row, 24); row++
  mergeBlock(row, 0, row, LAST_COL, `${report.scopeLabel} · ${report.periodLabel}`, S.SUBTITLE); heights.set(row, 18); row++
  row++
  const headerRow = row
  HEADERS.forEach((header, col) => set(row, col, header, S.TH))
  heights.set(row, 22)
  row++

  if (report.students.length === 0) {
    mergeBlock(row, 0, row, LAST_COL, 'Tidak ada data pelanggaran sesuai filter.', S.TD_MUTED)
    row++
  }

  for (const student of report.students) {
    const start = row
    const end = row + student.items.length - 1
    student.items.forEach((item, index) => {
      const r = start + index
      const text = item.pending ? `${item.pelanggaran} (menunggu verifikasi)` : item.pelanggaran
      set(r, 4, text, S.TD_WRAP)
      set(r, 5, formatTanggalCatat(item.tanggal), S.TD_CENTER)
      heights.set(r, rowHeightFor(text))
    })
    mergeBlock(start, 0, end, 0, student.no, S.TD_CENTER)
    mergeBlock(start, 1, end, 1, student.nisn, S.TD_CENTER)
    mergeBlock(start, 2, end, 2, student.nama, S.TD)
    mergeBlock(start, 3, end, 3, student.kelas, S.TD_CENTER)
    mergeBlock(start, 6, end, 6, student.statusSp, S.TD_SP)
    row = end + 1
  }

  row++
  const notes = [
    `Jumlah siswa: ${report.students.length} · Jumlah pelanggaran: ${report.totalPelanggaran}`,
    'Status SP dihitung dari total poin pelanggaran terverifikasi selama siswa bersekolah.',
    `Dicetak: ${formatPrintedAt(report.generatedAt)}`,
  ]
  for (const note of notes) { mergeBlock(row, 0, row, LAST_COL, note, S.NOTE); row++ }

  const maxRow = row - 1
  const rowXml = Array.from(new Set([...cells.keys(), ...heights.keys()])).sort((a, b) => a - b).map(r => {
    const rowCells = Array.from(cells.get(r)?.entries() || []).sort(([a], [b]) => a - b).map(([c, cell]) => cellXml(ref(r, c), cell)).join('')
    const height = heights.get(r)
    return `<row r="${r}"${height ? ` ht="${height}" customHeight="1"` : ''}>${rowCells}</row>`
  }).join('')
  const cols = WIDTHS.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join('')
  const mergeXml = merges.length ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''
  const sheetName = 'Data Pelanggaran'
  const footer = `<headerFooter><oddFooter>${xmlEscape(`&L&8${sheetName}&R&8Halaman &P dari &N`)}</oddFooter></headerFooter>`
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`
    + `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${ref(maxRow, LAST_COL)}"/>`
    + `<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="${headerRow}" topLeftCell="A${headerRow + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${headerRow + 1}" sqref="A${headerRow + 1}"/></sheetView></sheetViews>`
    + `<sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${rowXml}</sheetData>${mergeXml}`
    + `<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.2" footer="0.25"/>`
    + `<pageSetup paperSize="14" orientation="portrait" fitToWidth="1" fitToHeight="0"/>${footer}`
    + `<ignoredErrors><ignoredError sqref="A1:${ref(maxRow, LAST_COL)}" numberStoredAsText="1"/></ignoredErrors></worksheet>`

  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const encoder = new TextEncoder()
  const entries: Array<{ name: string; bytes: Uint8Array }> = []
  const add = (name: string, xml: string) => entries.push({ name, bytes: encoder.encode(xml) })
  add('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`)
  add('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`)
  add('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}"><bookViews><workbookView/></bookViews><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">'${sheetName}'!$${headerRow}:$${headerRow}</definedName></definedNames></workbook>`)
  add('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`)
  add('xl/styles.xml', STYLES_XML)
  add('xl/worksheets/sheet1.xml', sheetXml)
  return createZip(entries)
}
