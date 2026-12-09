'use client'

/* eslint-disable @next/next/no-img-element -- raw img keeps arbitrary R2 URLs and print clones reliable */

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckSquare, Printer, RotateCcw, ShieldAlert, Square, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { printHtmlNative } from '@/lib/native-print'
import type { FullReportData, FullReportSectionId, ReportSection } from './report-data'

const SECTION_LABELS: Record<FullReportSectionId, string> = {
  identitas: 'Identitas & Riwayat',
  akademik: 'Akademik & Minat',
  kehadiran: 'Kehadiran & Izin',
  kedisiplinan: 'Kedisiplinan',
  bk_catatan: 'BK & Catatan Internal',
  program: 'Tahfidz & Ekstrakurikuler',
  komunikasi: 'Komunikasi & Administrasi',
}

function display(value: unknown) {
  return value === null || value === undefined || value === '' ? '-' : String(value)
}

function dateId(value: string | null | undefined) {
  if (!value) return '-'
  const source = value.slice(0, 10)
  const parsed = new Date(`${source}T00:00:00`)
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

function address(student: Record<string, any>) {
  return [
    student.alamat_lengkap,
    student.rt ? `RT ${student.rt}` : null,
    student.rw ? `RW ${student.rw}` : null,
    student.desa_kelurahan,
    student.kecamatan,
    student.kabupaten_kota,
    student.provinsi,
    student.kode_pos,
  ].filter(Boolean).join(', ') || '-'
}

function EmptyData() {
  return <div className="report-empty">Tidak ada data pada periode yang dipilih.</div>
}

// Angka, persen, pecahan ("3/4"), atau tanda kosong — dirata-kanankan agar mudah dibandingkan.
const NUMERIC_CELL = /^(?:-|[\d.,]+(?:\s*\/\s*[\d.,]+)?\s*%?)$/

function numericColumns(table: ReportSection['tables'][number]) {
  return table.headers.map((_, column) => {
    const values = table.rows.map(row => String(row[column] ?? '').trim()).filter(value => value && value !== '-')
    return values.length > 0 && values.every(value => NUMERIC_CELL.test(value))
  })
}

function ReportTableView({ table }: { table: ReportSection['tables'][number] }) {
  const numeric = numericColumns(table)
  // Tabel pendek dijaga utuh dalam satu halaman; tabel panjang boleh terpotong dengan header berulang.
  return (
    <figure className={`table-block${table.rows.length <= 12 ? ' keep-together' : ''}`}>
      <figcaption>{table.title}</figcaption>
      <div className="table-scroll">
        <table>
          <thead><tr>{table.headers.map((header, column) => <th key={header} className={numeric[column] ? 'num' : undefined}>{header}</th>)}</tr></thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={`${table.title}-${rowIndex}`}>{row.map((cell, column) => <td key={column} className={numeric[column] ? 'num' : undefined}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}

function ReportSectionView({ section, index }: { section: ReportSection; index: number }) {
  const tables = section.tables.filter(table => table.rows.length > 0)
  return (
    <section className="report-section">
      <div className="section-intro">
        <header className="section-heading">
          <h2><span>{index}.</span> {section.title}</h2>
          <p>{section.description}</p>
        </header>

        <dl className="metric-grid">
          {section.metrics.map(metric => (
            <div className="metric-item" key={metric.label}>
              <dt>{metric.label}</dt>
              <dd>{metric.value}{metric.detail ? <small> {metric.detail}</small> : null}</dd>
            </div>
          ))}
        </dl>
      </div>

      {!tables.length ? <EmptyData /> : tables.map(table => <ReportTableView key={table.title} table={table} />)}
    </section>
  )
}

function SignatureBlock({
  role,
  signer,
  locationDate,
}: {
  role: string
  signer: FullReportData['principal']
  locationDate?: string
}) {
  return (
    <div className="signature-block">
      <p>{locationDate || '\u00a0'}</p>
      <p>{role},</p>
      <div className="signature-space">
        {signer?.signature_url ? <img data-report-image src={signer.signature_url} alt={`Tanda tangan ${role}`} /> : null}
      </div>
      <strong>{signer?.nama || '........................................................'}</strong>
      <span>NIP. {signer?.nip || '........................................................'}</span>
    </div>
  )
}

export function FullReportClient({ report }: { report: FullReportData }) {
  const router = useRouter()
  const allIds = useMemo(() => report.sections.map(section => section.id), [report.sections])
  const [selected, setSelected] = useState<Set<FullReportSectionId>>(() => new Set(allIds))
  const [photoFailed, setPhotoFailed] = useState(false)
  const [printing, setPrinting] = useState(false)

  const visibleSections = report.sections.filter(section => selected.has(section.id))
  const generated = new Date(report.generatedAt).toLocaleString('id-ID', {
    dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta',
  })
  const printDate = new Date(report.generatedAt).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
  })

  function toggle(id: FullReportSectionId) {
    setSelected(current => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function changePeriod(value: string) {
    const href = value === 'all'
      ? `/dashboard/siswa/${report.student.id}/full-report`
      : `/dashboard/siswa/${report.student.id}/full-report?periode=${encodeURIComponent(value)}`
    router.replace(href)
  }

  async function waitForImages() {
    const images = Array.from(document.querySelectorAll<HTMLImageElement>('[data-report-image]'))
    await Promise.all(images.map(image => image.complete
      ? Promise.resolve()
      : new Promise<void>(resolve => {
          const timer = window.setTimeout(resolve, 3500)
          image.addEventListener('load', () => { window.clearTimeout(timer); resolve() }, { once: true })
          image.addEventListener('error', () => { window.clearTimeout(timer); resolve() }, { once: true })
        })))
  }

  async function handlePrint() {
    if (!visibleSections.length) return
    const printWindow = window.open('', '_blank')
    setPrinting(true)
    try {
      await waitForImages()
      const paper = document.querySelector<HTMLElement>('.report-paper')
      if (!paper) throw new Error('Dokumen laporan tidak ditemukan.')
      const styles = Array.from(document.querySelectorAll('style')).map(style => style.outerHTML).join('')
      const html = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Full Report Siswa</title>${styles}</head><body><div class="full-report-shell">${paper.outerHTML}</div></body></html>`
      const nativeStarted = await printHtmlNative(html, `Full Report - ${report.student.nama_lengkap}`)
      if (nativeStarted) {
        printWindow?.close()
        return
      }
      if (!printWindow) {
        window.alert('Popup diblokir browser. Izinkan popup untuk mencetak laporan.')
        return
      }
      printWindow.document.open()
      printWindow.document.write(html)
      printWindow.document.close()
      const popupImages = Array.from(printWindow.document.images)
      await Promise.all(popupImages.map(image => image.complete
        ? Promise.resolve()
        : new Promise<void>(resolve => {
            image.onload = () => resolve()
            image.onerror = () => resolve()
          })))
      printWindow.focus()
      printWindow.print()
    } catch {
      printWindow?.close()
      window.alert('Laporan gagal disiapkan untuk dicetak. Silakan muat ulang halaman dan coba lagi.')
    } finally {
      setPrinting(false)
    }
  }

  const metricOf = (id: FullReportSectionId, label: string) =>
    report.sections.find(section => section.id === id)?.metrics.find(metric => metric.label === label)
  const executive = [
    metricOf('akademik', 'Rata-rata Nilai Rapor'),
    metricOf('kehadiran', 'Tingkat Kehadiran'),
    metricOf('kedisiplinan', 'Akumulasi Poin'),
    metricOf('kedisiplinan', 'Tingkat Sanksi'),
  ].filter(Boolean)

  return (
    <div className="full-report-shell">
      <div className="report-toolbar print-hidden">
        <div className="toolbar-top">
          <Link href={`/dashboard/siswa/${report.student.id}`} className="back-link">
            <ArrowLeft className="h-4 w-4" /> Kembali ke Buku Induk
          </Link>
          <div className="toolbar-actions">
            <Button variant="outline" size="sm" onClick={() => setSelected(new Set(allIds))} className="gap-1.5">
              <CheckSquare className="h-4 w-4" /> Pilih Semua
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSelected(new Set())} className="gap-1.5">
              <Square className="h-4 w-4" /> Kosongkan
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setSelected(new Set(allIds)); changePeriod('all') }} className="gap-1.5">
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
            <Button size="sm" disabled={printing || !visibleSections.length} onClick={handlePrint} className="gap-1.5 bg-emerald-700 hover:bg-emerald-800">
              <Printer className="h-4 w-4" /> {printing ? 'Menyiapkan...' : 'Cetak / Simpan PDF'}
            </Button>
          </div>
        </div>

        <div className="toolbar-config">
          <label>
            <span>Periode laporan</span>
            <select value={report.period?.id || 'all'} onChange={event => changePeriod(event.target.value)}>
              <option value="all">Seluruh Riwayat</option>
              {report.periods.map(period => <option key={period.id} value={period.id}>{period.label}</option>)}
            </select>
          </label>
          <fieldset>
            <legend>Bagian yang dicetak ({selected.size}/{allIds.length})</legend>
            <div className="section-options">
              {allIds.map(id => (
                <label key={id} className={selected.has(id) ? 'selected' : ''}>
                  <input type="checkbox" checked={selected.has(id)} onChange={() => toggle(id)} />
                  {SECTION_LABELS[id]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        {!visibleSections.length ? <p className="toolbar-warning">Pilih minimal satu bagian sebelum mencetak.</p> : null}
      </div>

      <main className="report-paper">
        <header className="official-header">
          <img data-report-image src="/kopsurat.png" alt="Kop MAN 1 Tasikmalaya" />
        </header>

        <div className="confidential"><ShieldAlert /> RAHASIA — DOKUMEN INTERNAL</div>
        <div className="report-title">
          <h1>Laporan Lengkap Perkembangan Siswa</h1>
          <p>Periode: {report.period?.label || 'Seluruh Riwayat'}</p>
        </div>

        <section className="student-identity">
          <div className="student-photo">
            {report.student.foto_url && !photoFailed ? (
              <img
                data-report-image
                src={report.student.foto_url}
                alt={`Foto ${report.student.nama_lengkap}`}
                onError={() => setPhotoFailed(true)}
              />
            ) : (
              <div className="photo-placeholder">
                <UserRound />
                <strong>{display(report.student.nama_lengkap).split(/\s+/).slice(0, 2).map(part => part[0]).join('')}</strong>
                <span>Foto belum tersedia</span>
              </div>
            )}
          </div>
          <div className="identity-content">
            <h2>{display(report.student.nama_lengkap)}</h2>
            <div className="identity-grid">
              <dl><dt>NISN / NIS</dt><dd>{display(report.student.nisn)} / {display(report.student.nis_lokal)}</dd></dl>
              <dl><dt>Kelas / Status</dt><dd>{report.className} / {display(report.student.status).toUpperCase()}</dd></dl>
              <dl><dt>Tempat, Tanggal Lahir</dt><dd>{display(report.student.tempat_lahir)}, {dateId(report.student.tanggal_lahir)}</dd></dl>
              <dl><dt>Jenis Kelamin / Agama</dt><dd>{report.student.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki'} / {display(report.student.agama)}</dd></dl>
              <dl><dt>Orang Tua</dt><dd>{display(report.student.nama_ayah)} / {display(report.student.nama_ibu)}</dd></dl>
              <dl><dt>Kontak</dt><dd>{display(report.student.nomor_whatsapp)}</dd></dl>
              <dl className="wide"><dt>Alamat</dt><dd>{address(report.student)}</dd></dl>
            </div>
          </div>
        </section>

        <section className="executive-summary">
          <h2>Ringkasan Eksekutif</h2>
          <div className="executive-grid">
            {executive.map(metric => metric ? (
              <div key={metric.label}><span>{metric.label}</span><strong>{metric.value}</strong></div>
            ) : null)}
          </div>
          <div className="contents-list">
            <strong>Bagian laporan:</strong>
            <ol>{visibleSections.map(section => <li key={section.id}>{section.title}</li>)}</ol>
          </div>
        </section>

        {visibleSections.map((section, index) => <ReportSectionView key={section.id} section={section} index={index + 1} />)}

        <section className="report-approval">
          <h2>Pengesahan</h2>
          <p>Laporan ini dicetak dari data terkini Sistem Informasi Manajemen MAN 1 Tasikmalaya untuk penggunaan internal yang berwenang.</p>
          <div className="signature-grid">
            <SignatureBlock role="Kepala Madrasah" signer={report.principal} />
            <SignatureBlock role="Wali Kelas" signer={report.homeroom} locationDate={`Tasikmalaya, ${printDate}`} />
          </div>
        </section>

        <footer className="report-footer">
          Dicetak melalui MANSATAS App • {generated} WIB • Data bersifat rahasia
        </footer>
      </main>

      <style jsx global>{`
        .full-report-shell{min-height:100vh;background:#e8edf2;padding:24px;color:#111;font-family:Arial,Helvetica,sans-serif}
        .report-toolbar{max-width:1120px;margin:0 auto 20px;background:#fff;border:1px solid #d9e1e8;border-radius:16px;padding:16px;box-shadow:0 8px 30px rgba(15,23,42,.08)}
        .toolbar-top,.toolbar-actions,.toolbar-config,.section-options{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.toolbar-top{justify-content:space-between}.back-link{display:inline-flex;align-items:center;gap:6px;color:#475569;font-size:13px;font-weight:700}.toolbar-config{align-items:flex-start;margin-top:16px;padding-top:14px;border-top:1px solid #e2e8f0}.toolbar-config>label{min-width:250px}.toolbar-config span,.toolbar-config legend{display:block;margin-bottom:6px;color:#64748b;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.05em}.toolbar-config select{height:38px;width:100%;border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:0 10px;font-size:13px}.toolbar-config fieldset{min-width:0;flex:1}.section-options label{display:flex;align-items:center;gap:6px;border:1px solid #dbe3ea;border-radius:999px;padding:7px 10px;color:#64748b;font-size:11px;font-weight:700;cursor:pointer}.section-options label.selected{border-color:#86bfa5;background:#eef8f2;color:#12623f}.toolbar-warning{margin-top:10px;color:#b42318;font-size:12px;font-weight:700}

        /* ---------- Kertas laporan (layar & cetak) ---------- */
        .report-paper{box-sizing:border-box;width:210mm;min-height:297mm;margin:0 auto;background:#fff;padding:12mm 15mm 12mm;color:#111;font-size:11pt;line-height:1.45;box-shadow:0 12px 40px rgba(15,23,42,.13);-webkit-print-color-adjust:exact;print-color-adjust:exact}
        .report-paper,.report-paper *{box-sizing:border-box}
        .report-paper img{filter:grayscale(1)}
        .official-header img{display:block;width:100%;height:auto;max-height:36mm;object-fit:contain}

        .confidential{display:flex;align-items:center;justify-content:center;gap:5px;margin:4mm auto 0;width:max-content;border:1px solid #111;padding:2px 10px;font-size:10pt;font-weight:700;letter-spacing:.1em}.confidential svg{width:13px;height:13px}
        .report-title{text-align:center;margin:3mm 0 6mm}.report-title h1{margin:0;text-transform:uppercase;font-family:"Times New Roman",Times,serif;font-size:17pt;letter-spacing:.04em}.report-title p{margin:1.5mm 0 0;font-size:11pt}

        .student-identity{display:grid;grid-template-columns:30mm 1fr;gap:6mm;border:1px solid #111;padding:4.5mm;break-inside:avoid}
        .student-photo{width:30mm;height:40mm;border:1px solid #111;overflow:hidden}.student-photo>img{width:100%;height:100%;object-fit:cover;object-position:center top}
        .photo-placeholder{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.photo-placeholder svg{width:14mm;height:14mm}.photo-placeholder strong{font-size:14pt}.photo-placeholder span{margin-top:1.5mm;font-size:10pt}
        .identity-content h2{margin:0 0 3mm;font-family:"Times New Roman",Times,serif;font-size:16pt;border-bottom:1.5pt solid #111;padding-bottom:1.5mm}
        .identity-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2mm 6mm}.identity-grid dl{display:grid;grid-template-columns:32mm minmax(0,1fr);column-gap:2mm;margin:0;font-size:10.5pt}.identity-grid dl.wide{grid-column:1/-1}.identity-grid dt{color:#444}.identity-grid dd{margin:0;font-weight:700;overflow-wrap:anywhere}

        .executive-summary{margin-top:6mm;break-inside:avoid}
        .executive-summary>h2,.report-approval>h2{margin:0 0 2.5mm;font-family:"Times New Roman",Times,serif;text-transform:uppercase;font-size:13pt;letter-spacing:.03em;border-bottom:1.5pt solid #111;padding-bottom:1.2mm}
        .executive-grid{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border:1px solid #111}.executive-grid>div{padding:2.5mm 3mm;border-left:1px solid #111}.executive-grid>div:first-child{border-left:0}
        .executive-grid span{display:block;font-size:10pt;color:#444;text-transform:uppercase;letter-spacing:.03em}.executive-grid strong{display:block;margin-top:.8mm;font-size:15pt}
        .contents-list{margin-top:3mm;font-size:10.5pt}.contents-list ol{display:grid;grid-template-columns:1fr 1fr;margin:1mm 0 0;padding-left:5mm;gap:.6mm 6mm}

        /* Bagian mengalir tanpa halaman baru paksa; judul selalu ikut bersama isinya. */
        .report-section{margin-top:8mm}
        .section-intro{break-inside:avoid}
        .section-heading{border-bottom:1.5pt solid #111;padding-bottom:1.5mm;margin-bottom:3mm}
        .section-heading h2{margin:0;font-family:"Times New Roman",Times,serif;font-size:14pt;text-transform:uppercase;letter-spacing:.02em}.section-heading h2 span{display:inline-block;min-width:6mm}
        .section-heading p{margin:1mm 0 0;font-size:10pt;color:#333}

        .metric-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:0 0 4mm;border-top:1px solid #111;border-left:1px solid #111}
        .metric-item{padding:2mm 2.5mm;border-right:1px solid #111;border-bottom:1px solid #111;min-width:0}
        .metric-item dt{font-size:10pt;color:#444;text-transform:uppercase;letter-spacing:.03em}
        .metric-item dd{margin:.6mm 0 0;font-size:12pt;font-weight:700;overflow-wrap:anywhere}.metric-item dd small{font-size:10pt;font-weight:400;color:#444}

        .table-block{margin:0 0 4.5mm}
        .table-block.keep-together{break-inside:avoid}
        .table-block figcaption{margin:0 0 1.5mm;font-size:11pt;font-weight:700;break-after:avoid}
        .table-scroll{overflow-x:auto}
        .table-block table{width:100%;border-collapse:collapse;font-size:10.5pt;line-height:1.4}
        .table-block thead{display:table-header-group}
        .table-block tr{break-inside:avoid}
        .table-block th,.table-block td{border:.75pt solid #555;padding:1.6mm 2.2mm;vertical-align:top;text-align:left;overflow-wrap:anywhere}
        .table-block th{background:#e9e9e9;font-weight:700;font-size:10pt}
        .table-block tbody tr:nth-child(even) td{background:#f6f6f6}
        .table-block .num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;width:1%}
        .report-empty{border:1px dashed #777;padding:3mm;text-align:center;color:#444;font-size:10pt;font-style:italic}

        .report-approval{margin-top:10mm;break-inside:avoid}.report-approval>p{font-size:11pt;line-height:1.5;margin:0}
        .signature-grid{display:grid;grid-template-columns:1fr 1fr;gap:20mm;margin-top:6mm}.signature-block{font-size:11pt}.signature-block p{margin:0 0 1mm}
        .signature-space{height:22mm;position:relative}.signature-space img{display:block;max-height:22mm;max-width:45mm;object-fit:contain;filter:grayscale(1) contrast(1.4)}
        .signature-block strong,.signature-block span{display:block}.signature-block strong{text-decoration:underline}
        .report-footer{margin-top:10mm;border-top:1px solid #111;padding-top:2mm;text-align:center;font-size:10pt;color:#333;break-inside:avoid}

        @media screen and (max-width:900px){.full-report-shell{padding:10px}.report-paper{width:100%;padding:18px}.toolbar-actions{width:100%}.toolbar-actions>*{flex:1}.student-identity{grid-template-columns:100px 1fr}.student-photo{width:100px;height:133px}.identity-grid{grid-template-columns:1fr}.identity-grid dl.wide{grid-column:auto}.executive-grid,.metric-grid{grid-template-columns:1fr 1fr}.executive-grid>div{border-left:0;border-top:1px solid #111}}

        @page{size:A4 portrait;margin:12mm 14mm 14mm;
          @bottom-left{content:"Laporan Lengkap Perkembangan Siswa — Rahasia";font:10pt Arial,Helvetica,sans-serif;color:#444}
          @bottom-right{content:"Halaman " counter(page) " dari " counter(pages);font:10pt Arial,Helvetica,sans-serif;color:#444}
        }
        @media print{
          html,body{margin:0!important;padding:0!important;background:#fff!important}
          .print-hidden{display:none!important}
          .full-report-shell{padding:0!important;background:#fff!important}
          .report-paper{width:auto;min-height:0;margin:0;padding:0;box-shadow:none!important}
          .table-scroll{overflow:visible!important}
        }
      `}</style>
    </div>
  )
}
