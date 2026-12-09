'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronRight, FileText, Printer, ShieldAlert, UserRound } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { riskLabel, type RiskLevel } from '../verification-core'
import type { InsightChart, InsightSection, InsightTable, StudentInsightData } from '../verification-data'

// Warna status kehadiran dipakai konsisten di grafik dan legenda.
const SERIES_COLORS: Record<string, string> = { Hadir: '#059669', Sakit: '#0ea5e9', Izin: '#f59e0b', Alfa: '#e11d48' }
const FALLBACK_COLORS = ['#059669', '#2563eb', '#d97706', '#7c3aed']

const RISK_STYLE: Record<RiskLevel, string> = {
  aman: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-300',
  perhatian: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-300',
  kritis: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/35 dark:text-rose-300',
}

// Angka, persen, atau pecahan ("3/4") dirata-kanankan di tabel rincian.
const NUMERIC_CELL = /^(?:-|[\d.,]+(?:\s*\/\s*[\d.,]+)?\s*%?)$/

function RiskIcon({ level, className = 'h-4 w-4' }: { level: RiskLevel; className?: string }) {
  if (level === 'aman') return <CheckCircle2 className={className} />
  if (level === 'kritis') return <ShieldAlert className={className} />
  return <AlertTriangle className={className} />
}

function StudentPhoto({ data }: { data: StudentInsightData }) {
  const [failed, setFailed] = useState(false)
  const name = String(data.student.name || data.student.nama_lengkap || 'Siswa')
  return (
    <div className="relative h-28 w-[84px] shrink-0 overflow-hidden rounded-xl border-2 border-white/70 bg-white/15 shadow-xl md:h-32 md:w-24">
      {data.student.photoUrl && !failed ? (
        <img src={data.student.photoUrl} alt={`Foto ${name}`} className="h-full w-full object-cover object-top" onError={() => setFailed(true)} />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-1 text-white/80">
          <UserRound className="h-9 w-9" />
          <strong>{name.split(/\s+/).slice(0, 2).map(part => part[0]).join('')}</strong>
        </div>
      )}
    </div>
  )
}

export function StudentInsightClient({ data }: { data: StudentInsightData }) {
  const router = useRouter()
  const [selected, setSelected] = useState<InsightSection | null>(null)
  const overall = data.student.overall as RiskLevel
  const core = data.sections.filter(section => section.indicator)
  const empty = data.completeness.filter(item => !item.filled)
  const reportHref = `/dashboard/siswa/${data.student.id}/full-report?tahun=${encodeURIComponent(data.year.name)}`

  return (
    <div className="space-y-5 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/dashboard/verifikasi-siswa?tahun=${encodeURIComponent(data.year.name)}`} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300">
          <ArrowLeft className="h-4 w-4" />Kembali ke antrean
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild><Link href={`/dashboard/siswa/${data.student.id}`}><FileText className="mr-2 h-4 w-4" />Detail Siswa</Link></Button>
          <Button asChild className="bg-emerald-700 hover:bg-emerald-800"><Link href={reportHref}><Printer className="mr-2 h-4 w-4" />Cetak Full Report</Link></Button>
        </div>
      </div>

      <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
        <div className="flex flex-col gap-5 bg-slate-900 p-5 text-white md:flex-row md:items-center md:p-7">
          <div className="flex min-w-0 flex-1 items-center gap-4 md:gap-5">
            <StudentPhoto data={data} />
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-300">Insight & Verifikasi Siswa</p>
              <h1 className="mt-1.5 text-xl font-black leading-tight md:text-3xl">{String(data.student.name)}</h1>
              <p className="mt-1.5 text-sm text-slate-300">
                {String(data.student.className)} · NISN {String(data.student.nisn)}{data.student.nis ? ` · NIS ${String(data.student.nis)}` : ''}
              </p>
              <Badge variant="outline" className={`mt-3 gap-1.5 text-sm ${RISK_STYLE[overall]}`}><RiskIcon level={overall} />{riskLabel(overall)}</Badge>
            </div>
          </div>
          <label className="block md:w-56">
            <span className="mb-1.5 block text-xs font-semibold text-slate-400">Tahun ajaran</span>
            <Select value={data.year.name} onValueChange={value => router.push(`/dashboard/verifikasi-siswa/${data.student.id}?tahun=${encodeURIComponent(value)}`)}>
              <SelectTrigger className="w-full border-slate-600 bg-slate-800 text-white"><SelectValue placeholder="Tahun ajaran" /></SelectTrigger>
              <SelectContent>{data.years.map(year => <SelectItem key={year.name} value={year.name}>{year.name}{year.active ? ' · Aktif' : ''}</SelectItem>)}</SelectContent>
            </Select>
          </label>
        </div>
      </Card>

      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <strong className="text-slate-900 dark:text-white">Indikator kondisi saat ini, bukan keputusan kenaikan kelas.</strong>{' '}
        Status hanya ditentukan oleh Kehadiran dan Kedisiplinan; bagian lain bersifat informasi.
      </p>

      <section className="grid gap-3 sm:grid-cols-2">
        {core.map(section => <IndicatorCard key={section.id} section={section} onOpen={() => setSelected(section)} />)}
      </section>

      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
        <span className="font-semibold text-slate-900 dark:text-white">Kelengkapan data:</span>
        {data.completeness.length - empty.length} dari {data.completeness.length} bagian terisi
        {empty.length ? <span className="text-slate-500">· kosong: {empty.map(item => item.domain).join(', ')}</span> : null}
      </p>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        {data.sections.map(section => <SectionCard key={section.id} section={section} onOpen={() => setSelected(section)} />)}
      </div>

      <DetailModal section={selected} onOpenChange={open => { if (!open) setSelected(null) }} />
    </div>
  )
}

function IndicatorCard({ section, onOpen }: { section: InsightSection; onOpen: () => void }) {
  const indicator = section.indicator!
  return (
    <button type="button" onClick={onOpen} className={`rounded-xl border p-4 text-left transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${RISK_STYLE[indicator.level]}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold">{section.title}</span>
        <RiskIcon level={indicator.level} className="h-5 w-5" />
      </div>
      <p className="mt-1 text-xl font-black">{indicator.label}</p>
      <p className="mt-1 text-sm">{indicator.reason}</p>
      <dl className="mt-3 space-y-0.5 border-t border-current/15 pt-2 text-[13px]">
        <div><dt className="inline font-semibold">Aktual: </dt><dd className="inline">{indicator.actual}</dd></div>
        <div className="opacity-80"><dt className="inline font-semibold">Ambang: </dt><dd className="inline">{indicator.threshold}</dd></div>
      </dl>
    </button>
  )
}

function SectionCard({ section, onOpen }: { section: InsightSection; onOpen: () => void }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-foreground">{section.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{section.description}</p>
        </div>
        {section.indicator ? (
          <Badge variant="outline" className={`shrink-0 ${RISK_STYLE[section.indicator.level]}`}>{section.indicator.label}</Badge>
        ) : section.informational ? (
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">Informasi</span>
        ) : null}
      </div>

      {section.hasData ? (
        <>
          <dl className="grid grid-cols-2 border-y border-slate-100 dark:border-slate-800 sm:grid-cols-4">
            {section.metrics.map(item => (
              <div key={item.label} className="border-slate-100 px-4 py-3 even:border-l dark:border-slate-800 [&:nth-child(n+3)]:border-t sm:border-l sm:first:border-l-0 sm:[&:nth-child(n+3)]:border-t-0">
                <dt className="text-xs text-muted-foreground">{item.label}</dt>
                <dd className="mt-0.5 text-lg font-bold leading-snug text-foreground">{item.value}</dd>
                {item.hint ? <dd className="text-xs text-muted-foreground">{item.hint}</dd> : null}
              </div>
            ))}
          </dl>
          {section.chart ? <div className="px-4 pt-4"><ChartView chart={section.chart} /></div> : null}
        </>
      ) : (
        <p className="mx-4 rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-sm text-muted-foreground dark:border-slate-700">
          Belum ada data pada tahun ajaran ini.
        </p>
      )}

      <button type="button" onClick={onOpen} className="mt-3 flex w-full items-center justify-between border-t border-slate-100 px-4 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-slate-800 dark:text-emerald-300 dark:hover:bg-emerald-950/30">
        Lihat rincian <ChevronRight className="h-4 w-4" />
      </button>
    </Card>
  )
}

function ChartView({ chart }: { chart: InsightChart }) {
  return (
    <figure>
      <figcaption className="mb-2 text-sm font-semibold text-foreground">{chart.title}</figcaption>
      {chart.kind === 'ranking' ? <RankingList chart={chart} /> : <MonthlyBars chart={chart} />}
    </figure>
  )
}

function RankingList({ chart }: { chart: Extract<InsightChart, { kind: 'ranking' }> }) {
  const max = chart.max ?? Math.max(...chart.items.map(item => item.value), 1)
  return (
    <ul className="space-y-2">
      {chart.items.map(item => (
        <li key={item.label} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-slate-700 dark:text-slate-300" title={item.label}>{item.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <span className={`block h-full rounded-full ${item.warn ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${Math.max(2, Math.min(100, item.value / max * 100))}%` }} />
          </span>
          <span className={`min-w-[3rem] text-right font-semibold tabular-nums ${item.warn ? 'text-amber-700 dark:text-amber-300' : 'text-foreground'}`}>{item.display}</span>
        </li>
      ))}
    </ul>
  )
}

function MonthlyBars({ chart }: { chart: Extract<InsightChart, { kind: 'bar' }> }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chart.data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'rgba(148,163,184,.12)' }} />
          <Legend itemSorter={null} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13 }} />
          {chart.keys.map((key, index) => (
            <Bar key={key} dataKey={key} stackId={chart.stacked ? 'a' : undefined} fill={SERIES_COLORS[key] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length]} maxBarSize={36} isAnimationActive={false} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function DetailTable({ table }: { table: InsightTable }) {
  const numeric = table.headers.map((_, column) => {
    const values = table.rows.map(row => String(row[column] ?? '').trim()).filter(value => value && value !== '-')
    return values.length > 0 && values.every(value => NUMERIC_CELL.test(value))
  })
  // Kolom berisi teks pendek (bulan, tanggal, status) tidak dipatahkan agar tetap terbaca di layar HP.
  const short = table.headers.map((_, column) => table.rows.every(row => String(row[column] ?? '').length <= 18))
  return (
    <div>
      <h3 className="mb-2 text-sm font-bold text-foreground">{table.title} <span className="font-normal text-muted-foreground">({table.rows.length})</span></h3>
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900">
            <tr>{table.headers.map((header, column) => <th key={header} className={`whitespace-nowrap border-b border-slate-200 px-2.5 py-2 sm:px-3 font-semibold text-slate-600 dark:border-slate-800 dark:text-slate-300 ${numeric[column] ? 'text-right' : 'text-left'}`}>{header}</th>)}</tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                {row.map((cell, column) => <td key={column} className={`px-2.5 py-2 align-top sm:px-3 ${numeric[column] ? 'text-right tabular-nums' : ''} ${short[column] ? 'whitespace-nowrap' : ''}`}>{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function DetailModal({ section, onOpenChange }: { section: InsightSection | null; onOpenChange: (open: boolean) => void }) {
  const tables = section?.tables.filter(item => item.rows.length) || []
  return (
    <Dialog open={Boolean(section)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-hidden p-0">
        <DialogHeader className="border-b border-slate-200 p-5 text-left dark:border-slate-800">
          <DialogTitle>{section?.title}</DialogTitle>
          <DialogDescription>{section?.description}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[70vh] space-y-5 overflow-auto p-5">
          {section?.indicator ? (
            <div className={`rounded-xl border p-3 text-sm ${RISK_STYLE[section.indicator.level]}`}>
              <strong>{section.indicator.label}: </strong>{section.indicator.reason}
              <div className="mt-1">Aktual {section.indicator.actual} · {section.indicator.threshold}</div>
            </div>
          ) : null}
          {section?.note ? <p className="text-sm text-muted-foreground">{section.note}</p> : null}
          {tables.length ? tables.map(item => <DetailTable key={item.title} table={item} />) : (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">Tidak ada data pada tahun ajaran ini.</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
