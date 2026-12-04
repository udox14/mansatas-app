import { formatPrintedAt, formatTanggalCatat, type DisciplineViolationReport } from '@/lib/discipline-violation-report'

export type DisciplineViolationPdfData = DisciplineViolationReport & { kopUrl: string; baseUrl: string }

function esc(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, character => (
    character === '&' ? '&amp;' :
    character === '<' ? '&lt;' :
    character === '>' ? '&gt;' :
    character === '"' ? '&quot;' : '&#39;'
  ))
}

/** HTML siap render (Browser Rendering) untuk Data Pelanggaran Siswa, kertas F4 portrait. */
export function buildDisciplineViolationHtml(data: DisciplineViolationPdfData): string {
  const fontBase = data.baseUrl.replace(/\/$/, '')

  // Satu <tbody> per siswa agar blok siswa tidak terpotong antarhalaman bila muat.
  const bodies = data.students.map(student => {
    const span = student.items.length
    const rows = student.items.map((item, index) => {
      const identity = index === 0 ? `
        <td class="center" rowspan="${span}">${student.no}</td>
        <td class="center" rowspan="${span}">${esc(student.nisn)}</td>
        <td rowspan="${span}">${esc(student.nama)}</td>
        <td class="center" rowspan="${span}">${esc(student.kelas)}</td>` : ''
      const sp = index === 0 ? `<td class="center sp" rowspan="${span}">${esc(student.statusSp)}</td>` : ''
      const pending = item.pending ? ' <span class="pending">(menunggu verifikasi)</span>' : ''
      return `<tr>${identity}<td>${esc(item.pelanggaran)}${pending}</td><td class="center nowrap">${esc(formatTanggalCatat(item.tanggal))}</td>${sp}</tr>`
    }).join('')
    return `<tbody class="student">${rows}</tbody>`
  }).join('')

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Data Pelanggaran Siswa</title>
<style>
  @font-face { font-family:'Times New Roman'; src:url('${fontBase}/fonts/times.ttf') format('truetype'); font-weight:400; }
  @font-face { font-family:'Times New Roman'; src:url('${fontBase}/fonts/timesbd.ttf') format('truetype'); font-weight:700; }
  @page { size:215mm 330mm; margin:0 0 12mm; }
  * { box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  html, body { margin:0; padding:0; color:#000; background:#fff; font-family:'Times New Roman',serif; }
  .page { padding:0 14mm; }
  .letterhead { display:block; width:calc(100% + 28mm); margin:0 -14mm; }
  header { margin:6mm 0 4mm; text-align:center; }
  h1 { margin:0; font-size:14pt; text-decoration:underline; }
  .metadata { display:flex; justify-content:space-between; gap:8mm; margin-top:3mm; font-size:10pt; text-align:left; }
  table { width:100%; border-collapse:collapse; table-layout:fixed; font-size:10pt; }
  thead { display:table-header-group; }
  .continuation-spacer th { height:8mm; padding:0; border:0; background:#fff; }
  tbody.student { break-inside:avoid; page-break-inside:avoid; }
  tr { break-inside:avoid; page-break-inside:avoid; }
  th, td { border:1px solid #000; padding:1.6mm 2mm; vertical-align:middle; line-height:1.25; }
  th { text-align:center; font-weight:700; background:#e5e7eb; }
  .center { text-align:center; }
  .nowrap { white-space:nowrap; }
  .sp { font-weight:700; white-space:nowrap; }
  .pending { font-style:italic; color:#555; font-size:9pt; }
  .empty { text-align:center; padding:6mm; color:#555; }
  .summary { margin-top:4mm; font-size:9.5pt; line-height:1.5; }
  .summary p { margin:0; }
  .printed { margin-top:2mm; text-align:right; font-size:8.5pt; color:#444; }
</style>
</head>
<body>
  <div class="page">
    <img src="${esc(data.kopUrl)}" alt="Kop Surat" class="letterhead">
    <header>
      <h1>DATA PELANGGARAN SISWA</h1>
      <div class="metadata">
        <span>Cakupan: ${esc(data.scopeLabel)}</span>
        <span>Periode: ${esc(data.periodLabel)}</span>
      </div>
    </header>
    <table>
      <colgroup>
        <col style="width:9mm"><col style="width:23mm"><col style="width:44mm"><col style="width:15mm">
        <col><col style="width:23mm"><col style="width:19mm">
      </colgroup>
      <thead>
        <tr class="continuation-spacer" aria-hidden="true"><th colspan="7"></th></tr>
        <tr><th>No</th><th>NISN</th><th>Nama Siswa</th><th>Kelas</th><th>Pelanggaran</th><th>Tanggal Catat</th><th>Status SP</th></tr>
      </thead>
      ${bodies || '<tbody><tr><td colspan="7" class="empty">Tidak ada data pelanggaran sesuai filter.</td></tr></tbody>'}
    </table>
    <div class="summary">
      <p>Jumlah siswa: <strong>${data.students.length}</strong> · Jumlah pelanggaran: <strong>${data.totalPelanggaran}</strong></p>
      <p>Status SP dihitung dari total poin pelanggaran terverifikasi selama siswa bersekolah.</p>
    </div>
    <div class="printed">Dicetak pada ${esc(formatPrintedAt(data.generatedAt))}</div>
  </div>
</body>
</html>`
}
