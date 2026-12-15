import { formatDateTimeWIB, formatDateWIB } from '@/lib/time'
import type { SnbpEligibilitySource, SnbpParentDecision } from '@/lib/snbp-announcement'

function esc(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) =>
    character === '&'
      ? '&amp;'
      : character === '<'
        ? '&lt;'
        : character === '>'
          ? '&gt;'
          : character === '"'
            ? '&quot;'
            : '&#39;'
  )
}

export type SnbpAnnouncementReportRow = {
  no: number
  rank: number
  nisn: string
  nama: string
  kelas: string
  rata: number
  eligibilitySource: SnbpEligibilitySource
  replacedSiswaNama?: string | null
  replacedBySiswaNama?: string | null
  parentDecision: SnbpParentDecision
  parentName?: string | null
  confirmedAt?: string | null
}

export type SnbpAnnouncementReportData = {
  kopUrl: string
  baseUrl: string
  tahunSnbp: number
  kuotaPersen: number
  kuotaPenuhPersen: number
  tahapLabel: string
  catatanPengumuman: string
  batasKonfirmasiLabel: string
  tujuanPengumpulan: string
  scopeLabel: string
  sourceLabel: string
  includeNilai: boolean
  includeStatus: boolean
  generatedAt: Date
  rows: SnbpAnnouncementReportRow[]
  showToolbar?: boolean
}

function decisionLabel(decision: SnbpParentDecision): string {
  if (decision === 'mengikuti') return 'Mengikuti'
  if (decision === 'tidak_mengikuti') return 'Tidak Mengikuti'
  return 'Belum Konfirmasi'
}

function sourceNote(row: SnbpAnnouncementReportRow): string {
  const parts: string[] = []
  parts.push(row.eligibilitySource === 'pengganti' ? 'Pengganti' : 'Kuota Utama')
  if (row.eligibilitySource === 'pengganti' && row.replacedSiswaNama) {
    parts.push(`Menggantikan ${row.replacedSiswaNama}`)
  }
  if (row.replacedBySiswaNama) {
    parts.push(`Digantikan oleh ${row.replacedBySiswaNama}`)
  }
  return parts.join(' · ')
}

function toolbarHtml(title: string) {
  return `
    <div class="no-print toolbar">
      <div class="toolbar-info">
        <strong>Pratinjau Cetak: ${esc(title)}</strong>
        <span>Gunakan tombol Cetak / Simpan PDF di kanan (pilih ukuran kertas A4).</span>
      </div>
      <button type="button" onclick="window.print()" class="print-btn">Cetak / Simpan PDF</button>
    </div>
  `
}

const TOOLBAR_CSS = `
  .toolbar { position:sticky; top:0; z-index:10; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 18px; background:#0f172a; color:#f8fafc; font-family:system-ui,-apple-system,sans-serif; font-size:13px; border-bottom:1px solid #334155; }
  .toolbar-info { display:flex; flex-direction:column; gap:2px; }
  .toolbar-info span { font-size:11px; color:#cbd5e1; }
  .print-btn { cursor:pointer; border:0; border-radius:6px; background:#059669; color:#fff; font-weight:600; padding:8px 14px; font-size:12px; }
  .print-btn:hover { background:#047857; }
  @media print { .no-print { display:none !important; } }
`

export function buildSnbpEligibleAnnouncementHtml(data: SnbpAnnouncementReportData): string {
  const fontBase = data.baseUrl.replace(/\/$/, '')
  const totalCols = 6 + (data.includeNilai ? 1 : 0) + (data.includeStatus ? 1 : 0)

  const summaryCounts = {
    total: data.rows.length,
    mengikuti: data.rows.filter((r) => r.parentDecision === 'mengikuti').length,
    tidakMengikuti: data.rows.filter((r) => r.parentDecision === 'tidak_mengikuti').length,
    belum: data.rows.filter((r) => r.parentDecision === 'belum').length,
  }

  const rowsHtml = data.rows
    .map((row) => {
      const statusBadgeClass =
        row.parentDecision === 'mengikuti'
          ? 'st-ok'
          : row.parentDecision === 'tidak_mengikuti'
            ? 'st-no'
            : 'st-wait'
      return `
        <tr>
          <td class="center">${row.no}</td>
          <td class="center">${row.rank}</td>
          <td class="center nowrap">${esc(row.nisn || '-')}</td>
          <td>${esc(row.nama)}</td>
          <td class="center nowrap">${esc(row.kelas)}</td>
          ${data.includeNilai ? `<td class="right nowrap">${row.rata.toFixed(2).replace('.', ',')}</td>` : ''}
          <td class="small">${esc(sourceNote(row))}</td>
          ${
            data.includeStatus
              ? `<td class="center"><span class="badge ${statusBadgeClass}">${esc(decisionLabel(row.parentDecision))}</span></td>`
              : ''
          }
        </tr>
      `
    })
    .join('')

  const printedDate = formatDateWIB(data.generatedAt, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const printedTimestamp = formatDateTimeWIB(data.generatedAt)

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Pengumuman Eligible SNBP ${data.tahunSnbp}</title>
<style>
  @font-face { font-family:'Times New Roman'; src:url('${fontBase}/fonts/times.ttf') format('truetype'); font-weight:400; }
  @font-face { font-family:'Times New Roman'; src:url('${fontBase}/fonts/timesbd.ttf') format('truetype'); font-weight:700; }
  @page { size:210mm 297mm; margin:0 0 12mm; }
  * { box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  html, body { margin:0; padding:0; color:#000; background:#fff; font-family:'Times New Roman',serif; }
  .page { max-width:210mm; margin:0 auto; padding:0 14mm 10mm; }
  .letterhead { display:block; width:calc(100% + 28mm); margin:0 -14mm; }
  header { margin:5mm 0 4mm; text-align:center; }
  h1 { margin:0; font-size:13.5pt; letter-spacing:0.3px; text-decoration:underline; }
  .subtitle { margin-top:2mm; font-size:10.5pt; font-weight:700; }
  .notice { margin:3mm 0 4mm; border:1px solid #333; background:#f8fafc; padding:2.5mm 3.5mm; font-size:9.5pt; line-height:1.4; }
  .notice p { margin:0; }
  .notice p + p { margin-top:1.2mm; }
  .meta { display:flex; justify-content:space-between; gap:8mm; margin-bottom:2.5mm; font-size:9.5pt; }
  table { width:100%; border-collapse:collapse; font-size:9.5pt; }
  thead { display:table-header-group; }
  .continuation-spacer th { height:6mm; padding:0; border:0; background:#fff; }
  tr { break-inside:avoid; page-break-inside:avoid; }
  th, td { border:1px solid #111; padding:1.5mm 2mm; vertical-align:middle; line-height:1.25; }
  th { text-align:center; font-weight:700; background:#e5e7eb; }
  .center { text-align:center; }
  .right { text-align:right; font-variant-numeric:tabular-nums; }
  .nowrap { white-space:nowrap; }
  .small { font-size:8.8pt; }
  .badge { display:inline-block; padding:0.5mm 2mm; border-radius:3px; font-size:8.5pt; font-weight:700; white-space:nowrap; }
  .st-ok { background:#dcfce7; color:#166534; }
  .st-no { background:#fee2e2; color:#991b1b; }
  .st-wait { background:#fef3c7; color:#92400e; }
  .empty { text-align:center; padding:8mm; color:#555; }
  .summary { margin-top:3.5mm; font-size:9.5pt; line-height:1.45; }
  .signature { margin-top:7mm; display:flex; justify-content:flex-end; font-size:10pt; break-inside:avoid; page-break-inside:avoid; }
  .signature-box { width:72mm; line-height:1.45; }
  .signature-space { height:18mm; }
  .printed { margin-top:4mm; text-align:right; font-size:8.2pt; color:#555; }
  ${TOOLBAR_CSS}
</style>
</head>
<body>
  ${data.showToolbar ? toolbarHtml(`Pengumuman Eligible SNBP ${data.tahunSnbp}`) : ''}
  <div class="page">
    <img src="${esc(data.kopUrl)}" alt="Kop Surat" class="letterhead">
    <header>
      <h1>PENGUMUMAN SISWA ELIGIBLE SNBP TAHUN ${esc(data.tahunSnbp)}</h1>
      <div class="subtitle">${esc(data.tahapLabel)} · Kuota ${esc(data.kuotaPersen)}% (dari Kuota Penuh ${esc(data.kuotaPenuhPersen)}%)</div>
    </header>
    <div class="notice">
      <p><strong>Keterangan:</strong> ${esc(data.catatanPengumuman)}</p>
      <p><strong>Konfirmasi Orang Tua / Surat Pernyataan:</strong> Paling lambat tanggal <strong>${esc(data.batasKonfirmasiLabel)}</strong> melalui Portal Orang Tua atau diserahkan ke <strong>${esc(data.tujuanPengumpulan)}</strong>.</p>
    </div>
    <div class="meta">
      <span>Cakupan: <strong>${esc(data.scopeLabel)}</strong></span>
      <span>Sumber: <strong>${esc(data.sourceLabel)}</strong></span>
    </div>
    <table>
      <thead>
        <tr class="continuation-spacer" aria-hidden="true"><th colspan="${totalCols}"></th></tr>
        <tr>
          <th style="width:9mm">No</th>
          <th style="width:12mm">Rank</th>
          <th style="width:24mm">NISN</th>
          <th>Nama Siswa</th>
          <th style="width:20mm">Kelas</th>
          ${data.includeNilai ? '<th style="width:18mm">Rata-rata</th>' : ''}
          <th style="width:36mm">Keterangan</th>
          ${data.includeStatus ? '<th style="width:28mm">Status Ortu</th>' : ''}
        </tr>
      </thead>
      <tbody>
        ${rowsHtml || `<tr><td colspan="${totalCols}" class="empty">Tidak ada data siswa sesuai filter.</td></tr>`}
      </tbody>
    </table>
    <div class="summary">
      <strong>Rekapitulasi:</strong> Total ${summaryCounts.total} siswa
      ${data.includeStatus ? ` · Mengikuti: ${summaryCounts.mengikuti} · Tidak Mengikuti: ${summaryCounts.tidakMengikuti} · Belum Konfirmasi: ${summaryCounts.belum}` : ''}
    </div>
    <div class="signature">
      <div class="signature-box">
        <div>Tasikmalaya, ${esc(printedDate)}</div>
        <div>Mengetahui,</div>
        <div>Kepala Madrasah / Tim Kurikulum</div>
        <div class="signature-space"></div>
        <div><strong>( ................................................ )</strong></div>
      </div>
    </div>
    <div class="printed">Dicetak pada ${esc(printedTimestamp)} WIB</div>
  </div>
</body>
</html>`
}

export type SnbpStatementPdfData = {
  kopUrl: string
  baseUrl: string
  tahunSnbp: number
  namaSiswa: string
  nisn: string
  kelasNama: string
  studentPhone: string
  parentName: string
  parentAddress: string
  parentPhone: string
  decision: SnbpParentDecision
  declineReason?: string | null
  confirmedAt?: string | null
  batasKonfirmasiLabel: string
  tujuanPengumpulan: string
  generatedAt: Date
  showToolbar?: boolean
}

export function buildSnbpStatementHtml(data: SnbpStatementPdfData): string {
  const fontBase = data.baseUrl.replace(/\/$/, '')
  const printedDate = formatDateWIB(data.generatedAt, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const choiceHtml =
    data.decision === 'mengikuti'
      ? `( <strong><u>Mengikuti</u></strong> / <s>Tidak Mengikuti</s> )*`
      : data.decision === 'tidak_mengikuti'
        ? `( <s>Mengikuti</s> / <strong><u>Tidak Mengikuti</u></strong> )*`
        : `( Mengikuti / Tidak Mengikuti )*`

  const confirmedNotice = data.confirmedAt
    ? `<div class="digital-stamp">Terkonfirmasi secara digital melalui Portal Orang Tua MANSATAS pada <strong>${esc(formatDateTimeWIB(data.confirmedAt))} WIB</strong>.</div>`
    : ''

  const declineLine =
    data.decision === 'tidak_mengikuti' && data.declineReason
      ? `<div class="reason-box"><strong>Alasan tidak mengikuti:</strong> ${esc(data.declineReason)}</div>`
      : ''

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Surat Pernyataan SNBP ${esc(data.tahunSnbp)} - ${esc(data.namaSiswa)}</title>
<style>
  @font-face { font-family:'Times New Roman'; src:url('${fontBase}/fonts/times.ttf') format('truetype'); font-weight:400; }
  @font-face { font-family:'Times New Roman'; src:url('${fontBase}/fonts/timesbd.ttf') format('truetype'); font-weight:700; }
  @page { size:210mm 297mm; margin:0 0 10mm; }
  * { box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  html, body { margin:0; padding:0; color:#000; background:#fff; font-family:'Times New Roman',serif; font-size:11.5pt; line-height:1.45; }
  .page { max-width:210mm; margin:0 auto; padding:0 18mm 10mm; }
  .letterhead { display:block; width:calc(100% + 36mm); margin:0 -18mm; }
  h1 { margin:6mm 0 5mm; text-align:center; font-size:14pt; font-weight:700; text-decoration:underline; letter-spacing:0.3px; }
  .lead { margin:2.5mm 0 1.5mm; }
  table.bio { width:100%; border-collapse:collapse; margin-bottom:3mm; }
  table.bio td { padding:1.2mm 0; vertical-align:top; }
  table.bio td.lbl { width:38mm; }
  table.bio td.sep { width:5mm; text-align:center; }
  table.bio td.val { border-bottom:1px dotted #666; padding-bottom:0.8mm; }
  .para { margin:3.5mm 0; text-align:justify; }
  .reason-box { margin:2mm 0 3mm; padding:2mm 3mm; border:1px solid #cbd5e1; background:#f8fafc; font-size:10.5pt; }
  .signatures { margin-top:7mm; display:flex; justify-content:space-between; align-items:flex-start; gap:10mm; break-inside:avoid; page-break-inside:avoid; }
  .sig-col { width:68mm; }
  .sig-space { height:20mm; position:relative; }
  .materai { position:absolute; left:0; top:2.5mm; width:24mm; height:14mm; border:1px solid #333; display:flex; flex-direction:column; align-items:center; justify-content:center; font-size:8pt; line-height:1.2; color:#222; }
  .sig-name { border-bottom:1px dotted #444; padding-bottom:0.8mm; min-height:5.5mm; font-weight:700; }
  .digital-stamp { margin-top:4mm; border:1px solid #16a34a; background:#f0fdf4; color:#14532d; padding:2mm 3mm; font-size:9.5pt; border-radius:4px; }
  .notes { margin-top:5mm; font-size:10pt; line-height:1.45; }
  .notes p { margin:0.8mm 0; }
  ${TOOLBAR_CSS}
</style>
</head>
<body>
  ${data.showToolbar ? toolbarHtml(`Surat Pernyataan SNBP ${data.tahunSnbp}`) : ''}
  <div class="page">
    <img src="${esc(data.kopUrl)}" alt="Kop Surat" class="letterhead">
    <h1>SURAT PERNYATAAN SNBP ${esc(data.tahunSnbp)}</h1>

    <p class="lead">Yang bertanda tangan di bawah ini :</p>
    <table class="bio">
      <tr><td class="lbl">Nama</td><td class="sep">:</td><td class="val">${esc(data.namaSiswa)}</td></tr>
      <tr><td class="lbl">NISN</td><td class="sep">:</td><td class="val">${esc(data.nisn || '-')}</td></tr>
      <tr><td class="lbl">Kelas</td><td class="sep">:</td><td class="val">${esc(data.kelasNama)}</td></tr>
      <tr><td class="lbl">No. HP (Aktif)</td><td class="sep">:</td><td class="val">${esc(data.studentPhone || '-')}</td></tr>
    </table>

    <p class="lead">Orang tua dari siswa yang bernama:</p>
    <table class="bio">
      <tr><td class="lbl">Nama Orang tua</td><td class="sep">:</td><td class="val">${esc(data.parentName || '-')}</td></tr>
      <tr><td class="lbl">Alamat Orang tua</td><td class="sep">:</td><td class="val">${esc(data.parentAddress || '-')}</td></tr>
      <tr><td class="lbl">No. HP (aktif)</td><td class="sep">:</td><td class="val">${esc(data.parentPhone || '-')}</td></tr>
    </table>

    <p class="para">
      Dengan ini menyatakan ${choiceHtml} seleksi <strong>SNBP tahun ${esc(data.tahunSnbp)}</strong> dan apabila diterima di PTN dan Prodi pilihan, Kami sanggup Daftar ulang dan tidak akan mengundurkan diri dengan alasan apapun.
    </p>
    ${declineLine}
    <p class="para">
      Demikian surat pernyataan ini saya buat dalam keadaan sadar dan tanpa ada paksaan dari pihak manapun.
    </p>

    <div class="signatures">
      <div class="sig-col">
        <div>Mengetahui,</div>
        <div>Orangtua / Wali,</div>
        <div class="sig-space"></div>
        <div class="sig-name">${esc(data.parentName || '')}</div>
      </div>
      <div class="sig-col">
        <div>Tasikmalaya, ${esc(printedDate)}</div>
        <div>Yang membuat pernyataan,</div>
        <div class="sig-space">
          <div class="materai"><span>MATERAI</span><span>10000</span></div>
        </div>
        <div class="sig-name">${esc(data.namaSiswa)}</div>
      </div>
    </div>

    ${confirmedNotice}

    <div class="notes">
      <p><strong>Catatan :</strong></p>
      <p>* Lingkari salah satu mengikuti atau tidak mengikuti sesuai yang Anda pilih.</p>
      <p><strong>Surat pernyataan ini harap dikumpulkan selambat-lambatnya pada tgl ${esc(data.batasKonfirmasiLabel)} ke ${esc(data.tujuanPengumpulan)}.</strong></p>
    </div>
  </div>
</body>
</html>`
}
