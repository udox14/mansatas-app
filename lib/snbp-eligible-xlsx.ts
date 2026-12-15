import { createZip } from '@/lib/zip'
import { formatDateTimeWIB } from '@/lib/time'
import type { SnbpAnnouncementReportData, SnbpAnnouncementReportRow } from '@/lib/pdf/snbp-eligible-template'

const FONT = 'Calibri'

const S = {
  DEFAULT: 0,
  TITLE: 1,
  SUBTITLE: 2,
  TH: 3,
  TD: 4,
  TD_CENTER: 5,
  TD_NUM2: 6,
  TD_OK: 7,
  TD_NO: 8,
  TD_WAIT: 9,
  NOTE: 10,
  TD_WRAP: 11,
} as const

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
  + `<numFmts count="1"><numFmt numFmtId="164" formatCode="0.00"/></numFmts>`
  + `<fonts count="8">`
  + `<font><sz val="11"/><name val="${FONT}"/></font>`
  + `<font><b/><sz val="14"/><name val="${FONT}"/></font>`
  + `<font><sz val="10"/><color rgb="FF475569"/><name val="${FONT}"/></font>`
  + `<font><b/><sz val="11"/><name val="${FONT}"/></font>`
  + `<font><b/><sz val="10"/><color rgb="FF166534"/><name val="${FONT}"/></font>`
  + `<font><b/><sz val="10"/><color rgb="FF991B1B"/><name val="${FONT}"/></font>`
  + `<font><b/><sz val="10"/><color rgb="FF92400E"/><name val="${FONT}"/></font>`
  + `<font><i/><sz val="10"/><color rgb="FF64748B"/><name val="${FONT}"/></font>`
  + `</fonts>`
  + `<fills count="6">`
  + `<fill><patternFill patternType="none"/></fill>`
  + `<fill><patternFill patternType="gray125"/></fill>`
  + `<fill><patternFill patternType="solid"><fgColor rgb="FFE5E7EB"/><bgColor indexed="64"/></patternFill></fill>`
  + `<fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/><bgColor indexed="64"/></patternFill></fill>`
  + `<fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/><bgColor indexed="64"/></patternFill></fill>`
  + `<fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/><bgColor indexed="64"/></patternFill></fill>`
  + `</fills>`
  + `<borders count="2">`
  + `<border><left/><right/><top/><bottom/><diagonal/></border>`
  + `<border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border>`
  + `</borders>`
  + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`
  + `<cellXfs count="12">`
  + `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>`
  + `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="5" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="6" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`
  + `<xf numFmtId="0" fontId="7" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`
  + `<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`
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

function ref(row: number, col: number) {
  return `${colName(col)}${row}`
}

function xmlEscape(value: unknown) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function cellXml(r: string, cell: Cell) {
  if (cell.v === null || cell.v === '') return `<c r="${r}" s="${cell.s}"/>`
  if (typeof cell.v === 'number') return `<c r="${r}" s="${cell.s}"><v>${cell.v}</v></c>`
  return `<c r="${r}" s="${cell.s}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(cell.v)}</t></is></c>`
}

function buildWorksheetXml(params: {
  sheetName: string
  widths: number[]
  cells: Map<number, Map<number, Cell>>
  heights: Map<number, number>
  merges: string[]
  maxRow: number
  headerRow: number
}) {
  const lastCol = params.widths.length - 1
  const rowXml = Array.from(new Set([...params.cells.keys(), ...params.heights.keys()]))
    .sort((a, b) => a - b)
    .map((r) => {
      const rowCells = Array.from(params.cells.get(r)?.entries() || [])
        .sort(([a], [b]) => a - b)
        .map(([c, cell]) => cellXml(ref(r, c), cell))
        .join('')
      const height = params.heights.get(r)
      return `<row r="${r}"${height ? ` ht="${height}" customHeight="1"` : ''}>${rowCells}</row>`
    })
    .join('')

  const cols = params.widths
    .map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`)
    .join('')
  const mergeXml = params.merges.length
    ? `<mergeCells count="${params.merges.length}">${params.merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`
    : ''
  const footer = `<headerFooter><oddFooter>${xmlEscape(`&L&8${params.sheetName}&R&8Halaman &P dari &N`)}</oddFooter></headerFooter>`

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`
    + `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${ref(params.maxRow, lastCol)}"/>`
    + `<sheetViews><sheetView workbookViewId="0" showGridLines="1"><pane ySplit="${params.headerRow}" topLeftCell="A${params.headerRow + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${params.headerRow + 1}" sqref="A${params.headerRow + 1}"/></sheetView></sheetViews>`
    + `<sheetFormatPr defaultRowHeight="18"/><cols>${cols}</cols><sheetData>${rowXml}</sheetData>${mergeXml}`
    + `<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.2" footer="0.25"/>`
    + `<pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/>${footer}`
    + `<ignoredErrors><ignoredError sqref="A1:${ref(params.maxRow, lastCol)}" numberStoredAsText="1"/></ignoredErrors></worksheet>`
  )
}

function decisionLabel(decision: SnbpAnnouncementReportRow['parentDecision']) {
  if (decision === 'mengikuti') return 'Mengikuti'
  if (decision === 'tidak_mengikuti') return 'Tidak Mengikuti'
  return 'Belum Konfirmasi'
}

function statusStyle(decision: SnbpAnnouncementReportRow['parentDecision']) {
  if (decision === 'mengikuti') return S.TD_OK
  if (decision === 'tidak_mengikuti') return S.TD_NO
  return S.TD_WAIT
}

function noteForRow(row: SnbpAnnouncementReportRow) {
  const parts = [row.eligibilitySource === 'pengganti' ? 'Pengganti' : 'Kuota Utama']
  if (row.eligibilitySource === 'pengganti' && row.replacedSiswaNama) {
    parts.push(`Menggantikan ${row.replacedSiswaNama}`)
  }
  if (row.replacedBySiswaNama) {
    parts.push(`Digantikan oleh ${row.replacedBySiswaNama}`)
  }
  return parts.join(' · ')
}

export function buildSnbpEligibleXlsx(data: Omit<SnbpAnnouncementReportData, 'kopUrl' | 'baseUrl' | 'showToolbar'>): Uint8Array {
  // SHEET 1: Daftar Eligible SNBP
  const cells1 = new Map<number, Map<number, Cell>>()
  const heights1 = new Map<number, number>()
  const merges1: string[] = []
  const set1 = (row: number, col: number, v: CellValue, s: number) => {
    if (!cells1.has(row)) cells1.set(row, new Map())
    cells1.get(row)!.set(col, { v, s })
  }
  const merge1 = (r1: number, c1: number, r2: number, c2: number, v: CellValue, s: number) => {
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) set1(r, c, r === r1 && c === c1 ? v : null, s)
    }
    if (r1 !== r2 || c1 !== c2) merges1.push(`${ref(r1, c1)}:${ref(r2, c2)}`)
  }

  const headers1: string[] = ['No', 'Rank', 'NISN', 'Nama Lengkap', 'Kelas']
  const widths1: number[] = [6, 8, 15, 32, 14]
  if (data.includeNilai) {
    headers1.push('Rata-rata')
    widths1.push(12)
  }
  headers1.push('Keterangan')
  widths1.push(28)
  if (data.includeStatus) {
    headers1.push('Status Persetujuan Ortu', 'Nama Orang Tua')
    widths1.push(22, 24)
  }
  const lastCol1 = headers1.length - 1

  let r1 = 1
  merge1(r1, 0, r1, lastCol1, `PENGUMUMAN SISWA ELIGIBLE SNBP TAHUN ${data.tahunSnbp}`, S.TITLE)
  heights1.set(r1, 24)
  r1++
  merge1(
    r1,
    0,
    r1,
    lastCol1,
    `${data.tahapLabel} · Kuota ${data.kuotaPersen}% (dari ${data.kuotaPenuhPersen}%) · ${data.scopeLabel}`,
    S.SUBTITLE
  )
  heights1.set(r1, 18)
  r1++
  merge1(r1, 0, r1, lastCol1, data.catatanPengumuman, S.SUBTITLE)
  heights1.set(r1, 28)
  r1++
  r1++ // spacer

  const headerRow1 = r1
  headers1.forEach((h, c) => set1(r1, c, h, S.TH))
  heights1.set(r1, 24)
  r1++

  if (data.rows.length === 0) {
    merge1(r1, 0, r1, lastCol1, 'Tidak ada data siswa sesuai filter.', S.TD_CENTER)
    r1++
  } else {
    for (const row of data.rows) {
      let c = 0
      set1(r1, c++, row.no, S.TD_CENTER)
      set1(r1, c++, row.rank, S.TD_CENTER)
      set1(r1, c++, row.nisn || '-', S.TD_CENTER)
      set1(r1, c++, row.nama, S.TD)
      set1(r1, c++, row.kelas, S.TD_CENTER)
      if (data.includeNilai) {
        set1(r1, c++, Number(row.rata.toFixed(2)), S.TD_NUM2)
      }
      set1(r1, c++, noteForRow(row), S.TD_WRAP)
      if (data.includeStatus) {
        set1(r1, c++, decisionLabel(row.parentDecision), statusStyle(row.parentDecision))
        set1(r1, c++, row.parentName || '-', S.TD)
      }
      heights1.set(r1, 20)
      r1++
    }
  }

  r1++
  const notes1 = [
    `Batas konfirmasi / pengumpulan surat pernyataan: ${data.batasKonfirmasiLabel} ke ${data.tujuanPengumpulan}.`,
    `Dicetak pada: ${formatDateTimeWIB(data.generatedAt)} WIB · Sumber: ${data.sourceLabel}`,
  ]
  for (const n of notes1) {
    merge1(r1, 0, r1, lastCol1, n, S.NOTE)
    heights1.set(r1, 18)
    r1++
  }

  const sheet1Name = 'Daftar Eligible SNBP'
  const sheet1Xml = buildWorksheetXml({
    sheetName: sheet1Name,
    widths: widths1,
    cells: cells1,
    heights: heights1,
    merges: merges1,
    maxRow: r1 - 1,
    headerRow: headerRow1,
  })

  // SHEET 2: Rekap Per Kelas
  const cells2 = new Map<number, Map<number, Cell>>()
  const heights2 = new Map<number, number>()
  const merges2: string[] = []
  const set2 = (row: number, col: number, v: CellValue, s: number) => {
    if (!cells2.has(row)) cells2.set(row, new Map())
    cells2.get(row)!.set(col, { v, s })
  }
  const merge2 = (r1b: number, c1: number, r2b: number, c2: number, v: CellValue, s: number) => {
    for (let r = r1b; r <= r2b; r++) {
      for (let c = c1; c <= c2; c++) set2(r, c, r === r1b && c === c1 ? v : null, s)
    }
    if (r1b !== r2b || c1 !== c2) merges2.push(`${ref(r1b, c1)}:${ref(r2b, c2)}`)
  }

  const classMap = new Map<
    string,
    {
      kelas: string
      total: number
      utama: number
      pengganti: number
      mengikuti: number
      tidakMengikuti: number
      belum: number
    }
  >()

  for (const row of data.rows) {
    const key = row.kelas || '-'
    if (!classMap.has(key)) {
      classMap.set(key, {
        kelas: key,
        total: 0,
        utama: 0,
        pengganti: 0,
        mengikuti: 0,
        tidakMengikuti: 0,
        belum: 0,
      })
    }
    const stat = classMap.get(key)!
    stat.total++
    if (row.eligibilitySource === 'pengganti') stat.pengganti++
    else stat.utama++
    if (row.parentDecision === 'mengikuti') stat.mengikuti++
    else if (row.parentDecision === 'tidak_mengikuti') stat.tidakMengikuti++
    else stat.belum++
  }

  const classList = Array.from(classMap.values()).sort((a, b) =>
    a.kelas.localeCompare(b.kelas, 'id', { numeric: true, sensitivity: 'base' })
  )

  const widths2 = [6, 18, 14, 14, 13, 14, 16, 18]
  const headers2 = [
    'No',
    'Kelas',
    'Total Eligible',
    'Kuota Utama',
    'Pengganti',
    'Mengikuti',
    'Tidak Mengikuti',
    'Belum Konfirmasi',
  ]
  const lastCol2 = headers2.length - 1

  let r2 = 1
  merge2(r2, 0, r2, lastCol2, `REKAP PER KELAS ELIGIBLE SNBP ${data.tahunSnbp}`, S.TITLE)
  heights2.set(r2, 24)
  r2++
  merge2(r2, 0, r2, lastCol2, `${data.tahapLabel} · Kuota ${data.kuotaPersen}%`, S.SUBTITLE)
  heights2.set(r2, 18)
  r2++
  r2++

  const headerRow2 = r2
  headers2.forEach((h, c) => set2(r2, c, h, S.TH))
  heights2.set(r2, 24)
  r2++

  classList.forEach((item, idx) => {
    set2(r2, 0, idx + 1, S.TD_CENTER)
    set2(r2, 1, item.kelas, S.TD)
    set2(r2, 2, item.total, S.TD_CENTER)
    set2(r2, 3, item.utama, S.TD_CENTER)
    set2(r2, 4, item.pengganti, S.TD_CENTER)
    set2(r2, 5, item.mengikuti, S.TD_OK)
    set2(r2, 6, item.tidakMengikuti, S.TD_NO)
    set2(r2, 7, item.belum, S.TD_WAIT)
    heights2.set(r2, 20)
    r2++
  })

  if (classList.length === 0) {
    merge2(r2, 0, r2, lastCol2, 'Belum ada data rekap per kelas.', S.TD_CENTER)
    r2++
  }

  const sheet2Name = 'Rekap Per Kelas'
  const sheet2Xml = buildWorksheetXml({
    sheetName: sheet2Name,
    widths: widths2,
    cells: cells2,
    heights: heights2,
    merges: merges2,
    maxRow: r2 - 1,
    headerRow: headerRow2,
  })

  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const encoder = new TextEncoder()
  const entries: Array<{ name: string; bytes: Uint8Array }> = []
  const add = (name: string, xml: string) => entries.push({ name, bytes: encoder.encode(xml) })

  add(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`
  )
  add(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`
  )
  add(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}"><bookViews><workbookView/></bookViews><sheets><sheet name="${sheet1Name}" sheetId="1" r:id="rId1"/><sheet name="${sheet2Name}" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">'${sheet1Name}'!$${headerRow1}:$${headerRow1}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="1">'${sheet2Name}'!$${headerRow2}:$${headerRow2}</definedName></definedNames></workbook>`
  )
  add(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${REL}/styles" Target="styles.xml"/></Relationships>`
  )
  add('xl/styles.xml', STYLES_XML)
  add('xl/worksheets/sheet1.xml', sheet1Xml)
  add('xl/worksheets/sheet2.xml', sheet2Xml)

  return createZip(entries)
}
