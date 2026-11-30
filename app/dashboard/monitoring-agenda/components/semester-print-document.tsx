// Dokumen cetak rekap kehadiran guru per semester (rekap + statistik).
// Dirender di preview dan disalin ke jendela cetak oleh TabCetak.
import { formatDateWIB, formatTimeWIB, nowWIB } from '@/lib/time'
import { PERFORMANCE_POLICY_LABELS, type PerformancePolicy } from '../print-summary'
import {
  isBelowThreshold,
  type SemesterMode,
  type SemesterMonth,
  type SemesterStatistics,
  type SemesterTeacherSummary,
} from '../semester-summary'

const FONT = 'Tahoma, Arial, sans-serif'
const GREEN = '#166534'
const cell = {
  border: '0.6pt solid #000',
  padding: '2.5pt 3pt',
  verticalAlign: 'middle' as const,
  lineHeight: 1.2,
  textAlign: 'center' as const,
}
const pageStyle = {
  width: '215mm',
  minHeight: '330mm',
  padding: '8mm 8mm 10mm',
  marginBottom: '5mm',
  background: '#fff',
  color: '#111827',
  fontFamily: FONT,
  boxShadow: '0 1px 4px rgba(15, 23, 42, 0.14)',
} as const

type Summary = {
  teachers: SemesterTeacherSummary[]
  total: SemesterStatistics['total']
  perBulan: Array<number | null>
}

type Props = {
  summary: Summary
  stats: SemesterStatistics
  months: SemesterMonth[]
  mode: SemesterMode
  threshold: number
  performancePolicy: PerformancePolicy
  periodLabel: string
  semesterText: string
  tahunText: string
  scopeLabel: string
  showStatistics: boolean
}

/** Nama guru selalu satu baris; nama sangat panjang diperkecil agar tidak terpotong. */
function nameCell(name: string, okLength = 30) {
  const overflow = name.length - okLength
  const fontSize = overflow <= 0 ? '9pt' : overflow <= 5 ? '8pt' : overflow <= 9 ? '7pt' : '6.5pt'
  return { textAlign: 'left' as const, whiteSpace: 'nowrap' as const, overflow: 'hidden', fontSize }
}

const fmtPct = (value: number | null) => value === null ? '-' : `${value}`
const fmtDecimal = (value: number) => String(value).replace('.', ',')

function Letterhead({ title, periodLabel, scopeLabel }: { title: string; periodLabel: string; scopeLabel?: string }) {
  return (
    <>
      {/* Raw img keeps the official letterhead reliable in the standalone print window. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/kopsurat.png" alt="Kop Surat" style={{ width: '100%', display: 'block', marginBottom: '8pt' }} />
      <div style={{ textAlign: 'center', marginBottom: '8pt', lineHeight: 1.35 }}>
        <div style={{ fontSize: '14pt', fontWeight: 700 }}>{title}</div>
        <div style={{ fontSize: '10pt', fontWeight: 600 }}>{periodLabel}</div>
        {scopeLabel ? <div style={{ fontSize: '10pt' }}>{scopeLabel}</div> : null}
      </div>
    </>
  )
}

function Footer() {
  const now = new Date().toISOString()
  const tanggal = formatDateWIB(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <div style={{ marginTop: '8pt', display: 'flex', justifyContent: 'space-between', gap: '8pt', fontSize: '7pt', color: '#475569' }}>
      <span>Dicetak pada {tanggal}, pukul {formatTimeWIB(now)}</span>
      <span>MANSATAS App {nowWIB().getUTCFullYear()}</span>
    </div>
  )
}

function Metric({ label, value, accent = '#163b2d' }: { label: string; value: string | number; accent?: string }) {
  return (
    <div style={{ flex: '1 1 0', minWidth: 0, border: '0.8pt solid #000', borderRadius: '5pt', padding: '6pt 4pt', textAlign: 'center' }}>
      <div style={{ fontSize: '7pt', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.25pt', fontWeight: 700 }}>{label}</div>
      <div style={{ marginTop: '2pt', fontSize: '14pt', lineHeight: 1.1, fontWeight: 700, color: accent }}>{value}</div>
    </div>
  )
}

function SectionTitle({ children, color = '#163b2d' }: { children: string; color?: string }) {
  return <div style={{ fontSize: '10pt', fontWeight: 700, color, borderBottom: '0.6pt solid #cbd5e1', paddingBottom: '2pt', margin: '10pt 0 5pt' }}>{children}</div>
}

function Bar({ label, value, max, text, color = GREEN, labelWidth = '16mm' }: { label: string; value: number; max: number; text: string; color?: string; labelWidth?: string }) {
  const width = max > 0 ? Math.max(value > 0 ? 1 : 0, Math.round(value / max * 100)) : 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '5pt', fontSize: '9pt', margin: '2.5pt 0' }}>
      <span style={{ width: labelWidth, flex: 'none' }}>{label}</span>
      <div style={{ flex: 1, height: '9pt', background: '#f1f5f9' }}>
        <div style={{ width: `${width}%`, height: '100%', background: color }} />
      </div>
      <span style={{ width: '22mm', flex: 'none', textAlign: 'right' }}>{text}</span>
    </div>
  )
}

export function SemesterPrintDocument({ summary, stats, months, mode, threshold, performancePolicy, periodLabel, semesterText, tahunText, scopeLabel, showStatistics }: Props) {
  const { teachers, total } = summary
  const komposisi = [
    { label: 'Hadir', value: stats.komposisi.hadir, color: GREEN },
    { label: 'Sakit', value: stats.komposisi.sakit, color: '#1d4ed8' },
    { label: 'Izin biasa', value: stats.komposisi.izinBiasa, color: '#0369a1' },
    { label: 'IS', value: stats.komposisi.izinSekolah, color: '#14b8a6' },
    { label: 'Alfa', value: stats.komposisi.alfa, color: '#b91c1c' },
  ]
  const maxSebaran = Math.max(1, ...stats.sebaran.map(item => item.count))
  const bandColors = [GREEN, '#65a30d', '#d97706', '#b91c1c']

  return (
    <div className="agenda-print-document" style={{ width: '215mm', background: '#e2e8f0', color: '#111827', fontFamily: FONT }}>
      <section className="agenda-print-page agenda-cover-page" style={pageStyle}>
        <div style={{ minHeight: '312mm', border: '1.7pt solid #b38b2e', outline: '0.7pt solid #166534', outlineOffset: '-5pt', padding: '20mm 15mm', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', textAlign: 'center', background: 'linear-gradient(180deg, #f8faf7 0%, #ffffff 50%, #f7f2e5 100%)' }}>
          <div style={{ width: '100%', height: '7pt', background: '#166534', borderBottom: '2pt solid #d4af37' }} />
          <div>
            {/* Raw img is required because this node is cloned into a standalone print window. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logokemenag.png" alt="Logo Kementerian Agama" style={{ width: '42mm', height: '42mm', objectFit: 'contain', display: 'block', margin: '0 auto 16mm' }} />
            <div style={{ color: '#166534', fontSize: '10pt', fontWeight: 700, letterSpacing: '2pt' }}>DOKUMEN RESMI</div>
            <div style={{ width: '42mm', borderTop: '1.2pt solid #d4af37', margin: '6mm auto 9mm' }} />
            <h1 style={{ margin: 0, fontSize: '21pt', lineHeight: 1.45, fontWeight: 700, color: '#163b2d', textTransform: 'uppercase' }}>
              Rekap Kehadiran Guru<br />MAN 1 Tasikmalaya<br />{semesterText}<br />{tahunText}
            </h1>
            {scopeLabel ? <div style={{ marginTop: '8mm', fontSize: '12pt', fontWeight: 700, color: '#475569' }}>{scopeLabel}</div> : null}
          </div>
          <div style={{ width: '100%' }}>
            <div style={{ fontSize: '13pt', fontWeight: 700, color: '#163b2d' }}>MADRASAH ALIYAH NEGERI 1 TASIKMALAYA</div>
            <div style={{ marginTop: '4pt', fontSize: '9pt', color: '#475569' }}>Kementerian Agama Republik Indonesia</div>
            <div style={{ width: '100%', height: '7pt', marginTop: '12mm', background: '#166534', borderTop: '2pt solid #d4af37' }} />
          </div>
        </div>
      </section>

      <section className="agenda-print-page agenda-summary-page agenda-stat-page" style={pageStyle}>
        <Letterhead title="REKAP KEHADIRAN GURU" periodLabel={periodLabel} scopeLabel={scopeLabel} />
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: '9pt' }}>
          <colgroup>
            <col style={{ width: '7mm' }} /><col /><col style={{ width: '13mm' }} /><col style={{ width: '11mm' }} />
            <col style={{ width: '11mm' }} /><col style={{ width: '10mm' }} /><col style={{ width: '8mm' }} /><col style={{ width: '10mm' }} /><col style={{ width: '17mm' }} />
            {months.map(month => <col key={month.key} style={{ width: '9.5mm' }} />)}
          </colgroup>
          <thead>
            <tr style={{ background: '#e8f1ec' }}>
              {['No', 'Nama Guru', 'Total Blok', 'Hadir', 'Sakit', 'Izin', 'IS', 'Alfa', 'Performa'].map(label => (
                <th key={label} rowSpan={2} style={{ ...cell, fontWeight: 700, padding: '2.5pt 1pt', overflow: 'hidden' }}>{label}</th>
              ))}
              <th colSpan={months.length} style={{ ...cell, fontWeight: 700 }}>Performa per bulan (%)</th>
            </tr>
            <tr style={{ background: '#e8f1ec' }}>
              {months.map(month => <th key={month.key} style={{ ...cell, fontWeight: 700 }}>{month.short}</th>)}
            </tr>
          </thead>
          <tbody>
            {teachers.map((teacher, index) => {
              const flagged = isBelowThreshold(mode, teacher.performa, threshold)
              return (
                <tr key={teacher.guruId} style={{ breakInside: 'avoid' }}>
                  <td style={cell}>{index + 1}</td>
                  <td style={{ ...cell, ...nameCell(teacher.guruNama), background: flagged ? '#fee2e2' : undefined }}>{teacher.guruNama}</td>
                  <td style={cell}>{teacher.totalBlok}</td>
                  <td style={cell}>{teacher.hadir}</td>
                  <td style={cell}>{teacher.sakit}</td>
                  <td style={cell}>{teacher.izin - teacher.izinSekolah}</td>
                  <td style={cell}>{teacher.izinSekolah}</td>
                  <td style={cell}>{teacher.alfa}</td>
                  <td style={{ ...cell, fontWeight: 700 }}>{teacher.performa}%</td>
                  {teacher.perBulan.map((value, i) => <td key={months[i].key} style={cell}>{fmtPct(value)}</td>)}
                </tr>
              )
            })}
            <tr style={{ background: '#f1f5f9', fontWeight: 700 }}>
              <td colSpan={2} style={cell}>TOTAL KESELURUHAN</td>
              <td style={cell}>{total.totalBlok}</td>
              <td style={cell}>{total.hadir}</td>
              <td style={cell}>{total.sakit}</td>
              <td style={cell}>{total.izin - total.izinSekolah}</td>
              <td style={cell}>{total.izinSekolah}</td>
              <td style={cell}>{total.alfa}</td>
              <td style={cell}>{total.performa}%</td>
              {summary.perBulan.map((value, i) => <td key={months[i].key} style={cell}>{fmtPct(value)}</td>)}
            </tr>
          </tbody>
        </table>
        <div style={{ marginTop: '5pt', fontSize: '8pt', color: '#475569' }}>
          <strong>IS = Izin Kepentingan Sekolah. Total izin = izin biasa + IS.</strong><br />
          <strong>Catatan performa:</strong> {PERFORMANCE_POLICY_LABELS[performancePolicy]}.
          {mode === 'pimpinan' ? <><br />Nama berlatar merah muda: performa di bawah {threshold}%.</> : null}
        </div>
        <Footer />
      </section>

      {showStatistics && (
        <section className="agenda-print-page agenda-stat-page" style={pageStyle}>
          <Letterhead title="STATISTIK KEHADIRAN GURU" periodLabel={periodLabel} scopeLabel={scopeLabel} />
          <div style={{ display: 'flex', gap: '5pt' }}>
            <Metric label="Total blok" value={total.totalBlok.toLocaleString('id-ID')} />
            <Metric label="Hadir" value={`${fmtDecimal(stats.komposisi.hadir)}%`} accent="#047857" />
            <Metric label="Rata-rata performa" value={`${total.performa}%`} />
            <Metric label={`Alfa (${fmtDecimal(stats.komposisi.alfa)}%)`} value={total.alfa} accent="#b91c1c" />
          </div>

          <SectionTitle>Performa rata-rata per bulan</SectionTitle>
          {months.map((month, i) => (
            <Bar key={month.key} label={month.label} value={stats.perBulan[i] ?? 0} max={100} text={stats.perBulan[i] === null ? '-' : `${stats.perBulan[i]}%`} labelWidth="20mm" />
          ))}

          <SectionTitle>Komposisi status kehadiran</SectionTitle>
          <div style={{ display: 'flex', height: '12pt', border: '0.6pt solid #000' }}>
            {komposisi.map(item => item.value > 0 ? <div key={item.label} style={{ width: `${item.value}%`, background: item.color }} /> : null)}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4pt 14pt', marginTop: '4pt', fontSize: '9pt' }}>
            {komposisi.map(item => (
              <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '4pt' }}>
                <span style={{ width: '8pt', height: '8pt', background: item.color, display: 'inline-block' }} />
                {item.label} {fmtDecimal(item.value)}%
              </span>
            ))}
          </div>

          <SectionTitle>Sebaran guru menurut performa</SectionTitle>
          {stats.sebaran.map((item, i) => (
            <Bar key={item.label} label={item.label} value={item.count} max={maxSebaran} text={`${item.count} guru`} color={bandColors[i]} labelWidth="28mm" />
          ))}

          <div style={{ display: 'grid', gridTemplateColumns: mode === 'pimpinan' ? '1fr 1fr' : '1fr', gap: '12pt' }}>
            <div>
              <SectionTitle>Performa tertinggi</SectionTitle>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9pt' }}>
                <tbody>
                  {stats.tertinggi.map((teacher, index) => (
                    <tr key={teacher.guruId}>
                      <td style={{ ...cell, width: '8mm' }}>{index + 1}</td>
                      <td style={{ ...cell, ...nameCell(teacher.guruNama) }}>{teacher.guruNama}</td>
                      <td style={{ ...cell, width: '16mm', fontWeight: 700 }}>{teacher.performa}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {mode === 'pimpinan' && (
              <div>
                <SectionTitle color="#b91c1c">{`Perlu perhatian (performa di bawah ${threshold}%)`}</SectionTitle>
                {stats.perhatian.length === 0
                  ? <div style={{ fontSize: '9pt', color: '#475569' }}>Tidak ada guru dengan performa di bawah {threshold}%.</div>
                  : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9pt' }}>
                      <tbody>
                        {stats.perhatian.map((teacher, index) => (
                          <tr key={teacher.guruId} style={{ breakInside: 'avoid' }}>
                            <td style={{ ...cell, width: '8mm' }}>{index + 1}</td>
                            <td style={{ ...cell, ...nameCell(teacher.guruNama, 36), background: '#fee2e2' }}>{teacher.guruNama}</td>
                            <td style={{ ...cell, width: '14mm', fontWeight: 700 }}>{teacher.performa}%</td>
                            <td style={{ ...cell, width: '16mm' }}>{teacher.alfa} alfa</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
              </div>
            )}
          </div>
          <Footer />
        </section>
      )}
    </div>
  )
}
