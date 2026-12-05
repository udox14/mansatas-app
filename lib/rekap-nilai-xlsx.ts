import { createZip } from './zip'
import type { RekapExportReport, RekapExportSheet } from './rekap-nilai-export'

/**
 * Excel Rekap Nilai Akademik (multi-lembar, berstyle). OOXML ditulis langsung karena
 * SheetJS edisi komunitas tidak dapat menulis style — pola sama dengan lib/discipline-violation-xlsx.ts.
 */

const FONT = 'Calibri'
// Indeks cellXfs
const S = {
  DEFAULT: 0, TITLE: 1, SUBTITLE: 2, TH: 3, TD: 4, TD_CENTER: 5, NOTE: 6,
  NUM: 7, NUM_LOW: 8, AVG: 9, AVG_LOW: 10,
} as const

const BORDER = 'borderId="1" applyBorder="1"'
const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
  + `<numFmts count="1"><numFmt numFmtId="164" formatCode="0.##"/></numFmts>`
  + `<fonts count="6"><font><sz val="11"/><name val="${FONT}"/></font><font><b/><sz val="14"/><name val="${FONT}"/></font><font><sz val="11"/><color rgb="FF475569"/><name val="${FONT}"/></font><font><b/><sz val="11"/><name val="${FONT}"/></font><font><i/><sz val="10"/><color rgb="FF64748B"/><name val="${FONT}"/></font><font><b/><sz val="11"/><color rgb="FFB91C1C"/><name val="${FONT}"/></font></fonts>`
  + `<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5E7EB"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/><bgColor indexed="64"/></patternFill></fill></fills>`
  + `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>`
  + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="11">`
  + `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>`
  + `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="0" fontId="3" fillId="2" ${BORDER} xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="49" fontId="0" fillId="0" ${BORDER} xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>`
  + `<xf numFmtId="49" fontId="0" fillId="0" ${BORDER} xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>`
  + `<xf numFmtId="164" fontId="0" fillId="0" ${BORDER} xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="164" fontId="5" fillId="3" ${BORDER} xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="2" fontId="3" fillId="0" ${BORDER} xfId="0" applyNumberFormat="1" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="2" fontId="5" fillId="3" ${BORDER} xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`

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

/** Nama lembar Excel: maks 31 karakter, tanpa []:*?/\ dan unik. */
function uniqueSheetNames(sheets: RekapExportSheet[]) {
  const used = new Set<string>()
  return sheets.map((sheet) => {
    const base = sheet.name.replace(/[[\]:*?/\\']/g, ' ').trim().slice(0, 28) || 'Lembar'
    let name = base
    let i = 2
    while (used.has(name.toLowerCase())) name = `${base} ${i++}`
    used.add(name.toLowerCase())
    return name
  })
}

function sheetXml(sheet: RekapExportSheet, report: RekapExportReport, printedAt: string) {
  const headers = ['No', 'NISN', 'Nama Siswa', 'Kelas', ...sheet.valueHeaders, ...(sheet.showJumlah ? ['Jumlah'] : []), 'Rata-rata']
  const valueWidth = sheet.valueHeaders.some((h) => h.length > 12) ? 12 : 11
  const widths = [5, 13, 32, 10, ...sheet.valueHeaders.map(() => valueWidth), ...(sheet.showJumlah ? [10] : []), 11]
  const lastCol = widths.length - 1
  const firstValueCol = 4

  const cells = new Map<number, Map<number, Cell>>()
  const heights = new Map<number, number>()
  const merges: string[] = []
  const set = (row: number, col: number, v: CellValue, s: number) => {
    if (!cells.has(row)) cells.set(row, new Map())
    cells.get(row)!.set(col, { v, s })
  }
  const mergeRow = (row: number, v: CellValue, s: number) => {
    for (let c = 0; c <= lastCol; c++) set(row, c, c === 0 ? v : null, s)
    if (lastCol > 0) merges.push(`${ref(row, 0)}:${ref(row, lastCol)}`)
  }
  const low = (v: number | null) => v !== null && v < report.kkm

  let row = 1
  mergeRow(row, sheet.title, S.TITLE); heights.set(row, 24); row++
  mergeRow(row, sheet.subtitle, S.SUBTITLE); heights.set(row, 30); row++
  row++
  const headerRow = row
  headers.forEach((h, c) => set(row, c, h, S.TH))
  const longest = Math.max(...sheet.valueHeaders.map((h) => h.length), 8)
  heights.set(row, Math.min(75, Math.max(22, Math.ceil(longest / valueWidth) * 15 + 6)))
  row++

  for (const r of sheet.rows) {
    set(row, 0, r.no, S.TD_CENTER)
    set(row, 1, r.nisn, S.TD_CENTER)
    set(row, 2, r.nama, S.TD)
    set(row, 3, r.kelas, S.TD_CENTER)
    r.values.forEach((v, i) => set(row, firstValueCol + i, v, low(v) ? S.NUM_LOW : S.NUM))
    let col = firstValueCol + r.values.length
    if (sheet.showJumlah) set(row, col++, r.jumlah, S.NUM)
    set(row, col, r.rata, low(r.rata) ? S.AVG_LOW : S.AVG)
    row++
  }

  row++
  const notes = [`Jumlah siswa: ${sheet.rows.length}`, ...report.notes, `Dicetak: ${printedAt}`]
  for (const note of notes) { mergeRow(row, note, S.NOTE); row++ }

  const maxRow = row - 1
  const rowXml = Array.from(new Set([...cells.keys(), ...heights.keys()])).sort((a, b) => a - b).map((r) => {
    const rowCells = Array.from(cells.get(r)?.entries() || []).sort(([a], [b]) => a - b).map(([c, cell]) => cellXml(ref(r, c), cell)).join('')
    const height = heights.get(r)
    return `<row r="${r}"${height ? ` ht="${height}" customHeight="1"` : ''}>${rowCells}</row>`
  }).join('')
  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')
  const mergeXml = merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''
  const landscape = headers.length > 9
  return {
    headerRow,
    xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`
      + `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${ref(maxRow, lastCol)}"/>`
      + `<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane xSplit="3" ySplit="${headerRow}" topLeftCell="D${headerRow + 1}" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="D${headerRow + 1}" sqref="D${headerRow + 1}"/></sheetView></sheetViews>`
      + `<sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${rowXml}</sheetData>${mergeXml}`
      + `<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.2" footer="0.25"/>`
      + `<pageSetup paperSize="14" orientation="${landscape ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/>`
      + `<headerFooter><oddFooter>${xmlEscape(`&L&8Rekap Nilai Akademik&R&8Halaman &P dari &N`)}</oddFooter></headerFooter>`
      + `<ignoredErrors><ignoredError sqref="A1:${ref(maxRow, lastCol)}" numberStoredAsText="1"/></ignoredErrors></worksheet>`,
  }
}

export function buildRekapNilaiXlsx(report: RekapExportReport): Uint8Array {
  const printedAt = report.generatedAt.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' })
  const names = uniqueSheetNames(report.sheets)
  const built = report.sheets.map((sheet) => sheetXml(sheet, report, printedAt))

  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const encoder = new TextEncoder()
  const entries: Array<{ name: string; bytes: Uint8Array }> = []
  const add = (name: string, xml: string) => entries.push({ name, bytes: encoder.encode(xml) })

  add('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${built.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`)
  add('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`)
  const definedNames = built.map((b, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${xmlEscape(names[i])}'!$${b.headerRow}:$${b.headerRow}</definedName>`).join('')
  add('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}"><bookViews><workbookView/></bookViews><sheets>${names.map((n, i) => `<sheet name="${xmlEscape(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${definedNames}</definedNames></workbook>`)
  add('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${built.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${built.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`)
  add('xl/styles.xml', STYLES_XML)
  built.forEach((b, i) => add(`xl/worksheets/sheet${i + 1}.xml`, b.xml))
  return createZip(entries)
}
