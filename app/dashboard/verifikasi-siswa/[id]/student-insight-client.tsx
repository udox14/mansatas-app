'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle, ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, FileText, Maximize2, MonitorPlay, Printer, ShieldAlert, UserRound, X,
} from 'lucide-react'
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
const NO_DATA_STYLE = 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
/** Indikator tanpa data tampil netral, bukan hijau, agar tidak terbaca "Aman". */
function indicatorStyle(indicator: { level: RiskLevel; noData?: boolean }): string {
  return indicator.noData ? NO_DATA_STYLE : RISK_STYLE[indicator.level]
}
const RISK_TEXT: Record<RiskLevel, string> = {
  aman: 'text-emerald-700 dark:text-emerald-300',
  perhatian: 'text-amber-700 dark:text-amber-300',
  kritis: 'text-rose-700 dark:text-rose-300',
}

// Angka, persen, atau pecahan ("3/4") dirata-kanankan di tabel rincian.
const NUMERIC_CELL = /^(?:-|[\d.,]+(?:\s*\/\s*[\d.,]+)?\s*%?)$/

type Size = 'normal' | 'large'

function RiskIcon({ level, className = 'h-4 w-4' }: { level: RiskLevel; className?: string }) {
  if (level === 'aman') return <CheckCircle2 className={className} />
  if (level === 'kritis') return <ShieldAlert className={className} />
  return <AlertTriangle className={className} />
}

function studentName(data: StudentInsightData) {
  return String(data.student.name || data.student.nama_lengkap || 'Siswa')
}

function StudentPhoto({ data }: { data: StudentInsightData }) {
  const [failed, setFailed] = useState(false)
  const name = studentName(data)
  return (
    <div className="h-24 w-[72px] shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 sm:h-28 sm:w-[84px]">
      {data.student.photoUrl && !failed ? (
        <img src={data.student.photoUrl} alt={`Foto ${name}`} className="h-full w-full object-cover object-top" onError={() => setFailed(true)} />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-1 text-slate-400">
          <UserRound className="h-8 w-8" />
          <strong className="text-sm text-slate-500">{name.split(/\s+/).slice(0, 2).map(part => part[0]).join('')}</strong>
        </div>
      )}
    </div>
  )
}

export function StudentInsightClient({ data }: { data: StudentInsightData }) {
  const router = useRouter()
  const [selected, setSelected] = useState<InsightSection | null>(null)
  const [presenting, setPresenting] = useState<number | null>(null)
  const core = data.sections.filter(section => section.indicator)
  const empty = data.completeness.filter(item => !item.filled)
  const reportHref = `/dashboard/siswa/${data.student.id}/full-report?tahun=${encodeURIComponent(data.year.name)}`
  const present = (section: InsightSection) => setPresenting(data.sections.indexOf(section))

  return (
    <div className="space-y-5 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/dashboard/verifikasi-siswa?tahun=${encodeURIComponent(data.year.name)}`} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300">
          <ArrowLeft className="h-4 w-4" />Kembali ke antrean
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setPresenting(0)} className="hidden lg:inline-flex"><MonitorPlay className="mr-2 h-4 w-4" />Presentasi</Button>
          <Button variant="outline" asChild><Link href={`/dashboard/siswa/${data.student.id}`}><FileText className="mr-2 h-4 w-4" />Detail Siswa</Link></Button>
          <Button asChild className="bg-emerald-700 hover:bg-emerald-800"><Link href={reportHref}><Printer className="mr-2 h-4 w-4" />Cetak Full Report</Link></Button>
        </div>
      </div>

      <StudentHero data={data} core={core} onYearChange={value => router.push(`/dashboard/verifikasi-siswa/${data.student.id}?tahun=${encodeURIComponent(value)}`)} />

      <section className="grid gap-3 sm:grid-cols-2">
        {core.map(section => <IndicatorCard key={section.id} section={section} onOpen={() => setSelected(section)} />)}
      </section>

      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
        <span className="font-semibold text-slate-900 dark:text-white">Kelengkapan data:</span>
        {data.completeness.length - empty.length} dari {data.completeness.length} bagian terisi
        {empty.length ? <span className="text-slate-500">· kosong: {empty.map(item => item.domain).join(', ')}</span> : null}
      </p>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        {data.sections.map(section => (
          <SectionCard key={section.id} section={section} onOpen={() => setSelected(section)} onPresent={() => present(section)} />
        ))}
      </div>

      <DetailModal section={selected} onOpenChange={open => { if (!open) setSelected(null) }} />
      {presenting !== null ? (
        <PresentationView data={data} index={presenting} onIndexChange={setPresenting} onClose={() => setPresenting(null)} />
      ) : null}
    </div>
  )
}

function StudentHero({ data, core, onYearChange }: { data: StudentInsightData; core: InsightSection[]; onYearChange: (value: string) => void }) {
  const overall = data.student.overall as RiskLevel
  const status = String(data.student.status || '')
  return (
    <Card className="overflow-hidden border-slate-200 p-0 dark:border-slate-800">
      <div className="flex flex-col md:flex-row">
        <div className="flex min-w-0 flex-1 items-center gap-4 p-4 sm:gap-5 sm:p-6">
          <StudentPhoto data={data} />
          <div className="min-w-0">
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Insight & Verifikasi Siswa</p>
            <h1 className="mt-0.5 text-xl font-bold leading-tight text-slate-900 dark:text-white sm:text-2xl">{studentName(data)}</h1>
            <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
              <div><dt className="sr-only">Kelas</dt><dd className="font-semibold text-slate-800 dark:text-slate-100">{String(data.student.className)}</dd></div>
              <div><dt className="inline text-slate-500">NISN </dt><dd className="inline">{String(data.student.nisn)}</dd></div>
              {data.student.nis ? <div><dt className="inline text-slate-500">NIS </dt><dd className="inline">{String(data.student.nis)}</dd></div> : null}
              {status ? <div><dt className="sr-only">Status siswa</dt><dd className="capitalize">{status.toLowerCase()}</dd></div> : null}
            </dl>
            <label className="mt-3 flex flex-col items-start gap-1 text-sm text-slate-500 sm:flex-row sm:items-center sm:gap-2">
              Tahun ajaran
              <Select value={data.year.name} onValueChange={onYearChange}>
                <SelectTrigger className="h-8 w-auto min-w-[9.5rem] gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"><SelectValue placeholder="Tahun ajaran" /></SelectTrigger>
                <SelectContent>{data.years.map(year => <SelectItem key={year.name} value={year.name}>{year.name}{year.active ? ' · Aktif' : ''}</SelectItem>)}</SelectContent>
              </Select>
            </label>
          </div>
        </div>

        <div className={`border-t p-4 sm:p-6 md:w-80 md:border-l md:border-t-0 ${RISK_STYLE[overall]}`}>
          <p className="text-sm font-medium opacity-80">Status kondisi</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold"><RiskIcon level={overall} className="h-6 w-6" />{riskLabel(overall)}</p>
          <ul className="mt-3 space-y-1 text-sm">
            {core.map(section => (
              <li key={section.id} className="flex items-center justify-between gap-3">
                <span className="opacity-80">{section.title.split(' & ')[0]}</span>
                <span className="font-semibold">{section.indicator!.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs opacity-75">Indikator kondisi saat ini, bukan keputusan kenaikan kelas.</p>
        </div>
      </div>
    </Card>
  )
}

function IndicatorCard({ section, onOpen }: { section: InsightSection; onOpen: () => void }) {
  const indicator = section.indicator!
  return (
    <button type="button" onClick={onOpen} className={`rounded-xl border p-4 text-left transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${indicatorStyle(indicator)}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold">{section.title}</span>
        <RiskIcon level={indicator.level} className="h-5 w-5" />
      </div>
      <p className="mt-1 text-xl font-black">{indicator.label}</p>
      <p className="mt-1 text-sm">{indicator.reason}</p>
      <IndicatorFacts section={section} className="mt-3 border-t border-current/15 pt-2 text-[13px]" />
    </button>
  )
}

function IndicatorFacts({ section, className }: { section: InsightSection; className?: string }) {
  const indicator = section.indicator!
  return (
    <dl className={`space-y-0.5 ${className ?? ''}`}>
      <div><dt className="inline font-semibold">Aktual: </dt><dd className="inline">{indicator.actual}</dd></div>
      <div className="opacity-80"><dt className="inline font-semibold">Ambang: </dt><dd className="inline">{indicator.threshold}</dd></div>
    </dl>
  )
}

function SectionBadge({ section, size = 'normal' }: { section: InsightSection; size?: Size }) {
  if (section.indicator) {
    return <Badge variant="outline" className={`shrink-0 ${size === 'large' ? 'px-3 py-1 text-base' : ''} ${indicatorStyle(section.indicator)}`}>{section.indicator.label}</Badge>
  }
  if (!section.informational) return null
  return <span className={`shrink-0 rounded-full bg-slate-100 font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400 ${size === 'large' ? 'px-3 py-1 text-base' : 'px-2 py-0.5 text-xs'}`}>Informasi</span>
}

function MetricGrid({ section, size = 'normal' }: { section: InsightSection; size?: Size }) {
  if (size === 'large') {
    return (
      <dl className="grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-4">
        {section.metrics.map(item => (
          <div key={item.label} className="border-l-4 border-emerald-600 pl-4">
            <dt className="text-base text-muted-foreground">{item.label}</dt>
            <dd className="mt-1 text-4xl font-bold leading-tight text-foreground">{item.value}</dd>
            {item.hint ? <dd className="mt-0.5 text-base text-muted-foreground">{item.hint}</dd> : null}
          </div>
        ))}
      </dl>
    )
  }
  return (
    <dl className="grid grid-cols-2 border-y border-slate-100 dark:border-slate-800 sm:grid-cols-4">
      {section.metrics.map(item => (
        <div key={item.label} className="border-slate-100 px-4 py-3 even:border-l dark:border-slate-800 [&:nth-child(n+3)]:border-t sm:border-l sm:first:border-l-0 sm:[&:nth-child(n+3)]:border-t-0">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="mt-0.5 text-lg font-bold leading-snug text-foreground">{item.value}</dd>
          {item.hint ? <dd className="text-xs text-muted-foreground">{item.hint}</dd> : null}
        </div>
      ))}
    </dl>
  )
}

function SectionCard({ section, onOpen, onPresent }: { section: InsightSection; onOpen: () => void; onPresent: () => void }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-foreground">{section.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{section.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <SectionBadge section={section} />
          <button type="button" onClick={onPresent} title="Tampilkan layar penuh" aria-label={`Tampilkan ${section.title} layar penuh`}
            className="hidden h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 lg:inline-flex">
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {section.hasData ? (
        <>
          <MetricGrid section={section} />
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

function ChartView({ chart, size = 'normal' }: { chart: InsightChart; size?: Size }) {
  return (
    <figure>
      <figcaption className={`mb-2 font-semibold text-foreground ${size === 'large' ? 'mb-4 text-xl' : 'text-sm'}`}>{chart.title}</figcaption>
      {chart.kind === 'ranking' ? <RankingList chart={chart} size={size} /> : <MonthlyBars chart={chart} size={size} />}
    </figure>
  )
}

function RankingList({ chart, size = 'normal' }: { chart: Extract<InsightChart, { kind: 'ranking' }>; size?: Size }) {
  const max = chart.max ?? Math.max(...chart.items.map(item => item.value), 1)
  const large = size === 'large'
  return (
    <ul className={large ? 'space-y-3' : 'space-y-2'}>
      {chart.items.map(item => (
        <li key={item.label} className={`grid items-center gap-3 ${large ? 'grid-cols-[minmax(0,16rem)_1fr_auto] text-lg' : 'grid-cols-[minmax(0,9rem)_1fr_auto] text-sm'}`}>
          <span className="truncate text-slate-700 dark:text-slate-300" title={item.label}>{item.label}</span>
          <span className={`overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${large ? 'h-4' : 'h-2.5'}`}>
            <span className={`block h-full rounded-full ${item.warn ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${Math.max(2, Math.min(100, item.value / max * 100))}%` }} />
          </span>
          <span className={`min-w-[3rem] text-right font-semibold tabular-nums ${item.warn ? 'text-amber-700 dark:text-amber-300' : 'text-foreground'}`}>{item.display}</span>
        </li>
      ))}
    </ul>
  )
}

function MonthlyBars({ chart, size = 'normal' }: { chart: Extract<InsightChart, { kind: 'bar' }>; size?: Size }) {
  const large = size === 'large'
  const fontSize = large ? 16 : 12
  return (
    <div className={large ? 'h-[36vh] min-h-[280px]' : 'h-56'}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chart.data} margin={{ top: 4, right: 4, left: large ? -8 : -24, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="name" fontSize={fontSize} tickLine={false} axisLine={false} />
          <YAxis fontSize={fontSize} allowDecimals={false} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'rgba(148,163,184,.12)' }} />
          <Legend itemSorter={null} iconType="circle" iconSize={large ? 12 : 8} wrapperStyle={{ fontSize: large ? 17 : 13 }} />
          {chart.keys.map((key, index) => (
            <Bar key={key} dataKey={key} stackId={chart.stacked ? 'a' : undefined} fill={SERIES_COLORS[key] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length]} maxBarSize={large ? 72 : 36} isAnimationActive={false} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function DetailTable({ table, size = 'normal' }: { table: InsightTable; size?: Size }) {
  const large = size === 'large'
  const numeric = table.headers.map((_, column) => {
    const values = table.rows.map(row => String(row[column] ?? '').trim()).filter(value => value && value !== '-')
    return values.length > 0 && values.every(value => NUMERIC_CELL.test(value))
  })
  // Kolom berisi teks pendek (bulan, tanggal, status) tidak dipatahkan agar tetap terbaca di layar HP.
  const short = table.headers.map((_, column) => table.rows.every(row => String(row[column] ?? '').length <= 18))
  const cell = large ? 'px-4 py-2.5' : 'px-2.5 py-2 sm:px-3'
  return (
    <div>
      <h3 className={`mb-2 font-bold text-foreground ${large ? 'text-lg' : 'text-sm'}`}>{table.title} <span className="font-normal text-muted-foreground">({table.rows.length})</span></h3>
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className={`w-full border-collapse ${large ? 'text-base' : 'text-sm'}`}>
          <thead className="bg-slate-50 dark:bg-slate-900">
            <tr>{table.headers.map((header, column) => <th key={header} className={`whitespace-nowrap border-b border-slate-200 font-semibold text-slate-600 dark:border-slate-800 dark:text-slate-300 ${cell} ${numeric[column] ? 'text-right' : 'text-left'}`}>{header}</th>)}</tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                {row.map((cellValue, column) => <td key={column} className={`align-top ${cell} ${numeric[column] ? 'text-right tabular-nums' : ''} ${short[column] ? 'whitespace-nowrap' : ''}`}>{cellValue}</td>)}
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
            <div className={`rounded-xl border p-3 text-sm ${indicatorStyle(section.indicator)}`}>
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

/**
 * Mode presentasi: satu bagian per layar, layar penuh browser bila diizinkan.
 * Navigasi: ← / → (atau PageUp / PageDown) pindah bagian, Esc keluar.
 */
function PresentationView({ data, index, onIndexChange, onClose }: {
  data: StudentInsightData; index: number; onIndexChange: (index: number) => void; onClose: () => void
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const total = data.sections.length
  const section = data.sections[index]
  const tables = section.tables.filter(item => item.rows.length)
  const go = useCallback((next: number) => { if (next >= 0 && next < total) onIndexChange(next) }, [onIndexChange, total])
  // Disimpan di ref agar efek layar penuh hanya berjalan sekali, tidak keluar-masuk saat pindah bagian.
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose }, [onClose])

  // Masuk layar penuh saat dibuka; bila pengguna keluar dari layar penuh (mis. Esc), tutup juga mode presentasi.
  useEffect(() => {
    const element = rootRef.current
    let entered = false
    if (element?.requestFullscreen && !document.fullscreenElement) {
      element.requestFullscreen().then(() => { entered = true }).catch(() => undefined)
    }
    const onFullscreenChange = () => { if (entered && !document.fullscreenElement) closeRef.current() }
    document.addEventListener('fullscreenchange', onFullscreenChange)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.body.style.overflow = previousOverflow
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); go(index + 1) }
      else if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); go(index - 1) }
      else if (event.key === 'Escape') closeRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, index])

  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }) }, [index])

  return (
    <div ref={rootRef} role="dialog" aria-modal="true" aria-label={`Presentasi ${section.title}`} className="fixed inset-0 z-[80] flex flex-col bg-white text-foreground dark:bg-slate-950">
      <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-8 py-3 dark:border-slate-800">
        <p className="min-w-0 truncate text-base text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-white">{studentName(data)}</span> · {String(data.student.className)} · Tahun Ajaran {data.year.name}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Bagian sebelumnya"><ChevronLeft className="h-5 w-5" /></Button>
          <span className="min-w-[4rem] text-center text-base font-semibold tabular-nums">{index + 1} / {total}</span>
          <Button variant="outline" size="icon" onClick={() => go(index + 1)} disabled={index === total - 1} aria-label="Bagian berikutnya"><ChevronRight className="h-5 w-5" /></Button>
          <Button variant="ghost" onClick={onClose} className="ml-2 gap-2"><X className="h-5 w-5" />Keluar</Button>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl space-y-8 px-10 py-8">
          <div className="flex items-start justify-between gap-6">
            <div>
              <h2 className="text-4xl font-bold">{section.title}</h2>
              <p className="mt-2 text-xl text-muted-foreground">{section.description}</p>
            </div>
            <SectionBadge section={section} size="large" />
          </div>

          {section.indicator ? (
            <div className={`rounded-2xl border p-5 ${indicatorStyle(section.indicator)}`}>
              <p className="flex items-center gap-3 text-2xl font-bold"><RiskIcon level={section.indicator.level} className="h-7 w-7" />{section.indicator.label}<span className="text-xl font-normal">— {section.indicator.reason}</span></p>
              <IndicatorFacts section={section} className="mt-3 text-lg" />
            </div>
          ) : null}

          {section.hasData ? (
            <>
              <MetricGrid section={section} size="large" />
              {section.chart ? <ChartView chart={section.chart} size="large" /> : null}
              {section.note ? <p className="text-lg text-muted-foreground">{section.note}</p> : null}
              {tables.length ? (
                <div className="grid items-start gap-8 xl:grid-cols-2">
                  {tables.map(item => <DetailTable key={item.title} table={item} size="large" />)}
                </div>
              ) : null}
            </>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-xl text-muted-foreground">Belum ada data pada tahun ajaran ini.</p>
          )}
        </div>
      </div>

      <footer className="border-t border-slate-200 px-8 py-2 text-center text-sm text-muted-foreground dark:border-slate-800">
        ← → pindah bagian · Esc keluar · <span className={RISK_TEXT[data.student.overall as RiskLevel]}>Status kondisi: {riskLabel(data.student.overall as RiskLevel)}</span>
      </footer>
    </div>
  )
}
