'use client'

import { useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertTriangle, CheckCircle2, ChevronRight, RotateCcw, Search, Settings2, ShieldAlert, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { saveVerificationSettings, resetVerificationSettings } from './actions'
import { ATTENDANCE_FORMULAS, ATTENDANCE_FORMULA_LABELS, riskLabel, type AttendanceFormula, type RiskLevel, type VerificationThresholds } from './verification-core'
import type { VerificationQueueData, VerificationQueueStudent } from './verification-data'

type RiskFilter = 'masalah' | RiskLevel | 'all'

const RISK_STYLE: Record<RiskLevel, string> = {
  aman: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300',
  perhatian: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300',
  kritis: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300',
}
const RISK_TEXT: Record<RiskLevel, string> = {
  aman: 'text-emerald-700 dark:text-emerald-300',
  perhatian: 'text-amber-700 dark:text-amber-300',
  kritis: 'text-rose-700 dark:text-rose-300',
}
// Siswa paling bermasalah tampil paling atas.
const RISK_ORDER: Record<RiskLevel, number> = { kritis: 0, perhatian: 1, aman: 2 }
const DOMAIN_LABEL: Record<string, string> = { kehadiran: 'Kehadiran', kedisiplinan: 'Kedisiplinan' }

function RiskIcon({ level, className = 'h-4 w-4' }: { level: RiskLevel; className?: string }) {
  if (level === 'aman') return <CheckCircle2 className={className} />
  if (level === 'kritis') return <ShieldAlert className={className} />
  return <AlertTriangle className={className} />
}

function StudentPhoto({ student }: { student: VerificationQueueStudent }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="grid h-14 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
      {student.photoUrl && !failed
        ? <img src={student.photoUrl} alt={`Foto ${student.name}`} className="h-full w-full object-cover object-top" onError={() => setFailed(true)} />
        : <UserRound className="h-5 w-5 text-slate-400" />}
    </div>
  )
}

function capitalize(value: string) {
  const text = value.trim().toLowerCase()
  return text ? text[0].toUpperCase() + text.slice(1) : ''
}

export function VerificationQueueClient({ data, isSuperAdmin }: { data: VerificationQueueData; isSuperAdmin: boolean }) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  // Antrean adalah daftar intervensi: siswa Aman tetap bisa dilihat lewat filter, tetapi tidak tampil di awal.
  const [risk, setRisk] = useState<RiskFilter>('masalah')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const hasSelectedClass = Boolean(data.selectedClassId)
  const counts = useMemo(() => data.students.reduce(
    (result, student) => ({ ...result, [student.overall]: result[student.overall] + 1 }),
    { aman: 0, perhatian: 0, kritis: 0 },
  ), [data.students])
  const filters: { value: RiskFilter; label: string; count: number }[] = [
    { value: 'masalah', label: 'Perlu ditinjau', count: counts.kritis + counts.perhatian },
    { value: 'kritis', label: 'Kritis', count: counts.kritis },
    { value: 'perhatian', label: 'Perlu Perhatian', count: counts.perhatian },
    { value: 'aman', label: 'Aman', count: counts.aman },
    { value: 'all', label: 'Semua', count: data.students.length },
  ]
  const students = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return data.students
      .filter(student => {
        const matchesRisk = risk === 'all'
          ? true
          : risk === 'masalah'
            ? student.overall === 'perhatian' || student.overall === 'kritis'
            : student.overall === risk
        return matchesRisk && (!needle || student.name.toLowerCase().includes(needle) || student.nisn.toLowerCase().includes(needle) || (student.nis || '').toLowerCase().includes(needle))
      })
      .sort((a, b) => RISK_ORDER[a.overall] - RISK_ORDER[b.overall] || a.name.localeCompare(b.name, 'id'))
  }, [data.students, search, risk])
  const { settings, disciplineThresholds } = data
  const selectedClassName = data.classes.find(item => item.id === data.selectedClassId)?.name

  return <>
    <Card className="p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block sm:w-56">
          <span className="mb-1.5 block text-sm font-medium text-slate-600 dark:text-slate-300">Tahun ajaran</span>
          <Select value={data.selectedYear.name} onValueChange={value => router.push(`/dashboard/verifikasi-siswa?tahun=${encodeURIComponent(value)}`)}>
            <SelectTrigger><SelectValue placeholder="Tahun ajaran" /></SelectTrigger>
            <SelectContent>{data.years.map(year => <SelectItem key={year.name} value={year.name}>{year.name}{year.active ? ' · Aktif' : ''}</SelectItem>)}</SelectContent>
          </Select>
        </label>
        <label className="block sm:w-72">
          <span className="mb-1.5 block text-sm font-medium text-slate-600 dark:text-slate-300">Kelas</span>
          <Select value={data.selectedClassId || undefined} onValueChange={value => router.push(`/dashboard/verifikasi-siswa?tahun=${encodeURIComponent(data.selectedYear.name)}&kelas=${encodeURIComponent(value)}`)}>
            <SelectTrigger><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
            <SelectContent>{data.classes.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
          </Select>
        </label>
        {isSuperAdmin ? <Button variant="outline" onClick={() => setSettingsOpen(true)} className="gap-2 sm:ml-auto"><Settings2 className="h-4 w-4" />Ambang indikator</Button> : null}
      </div>
      <p className="mt-3 border-t border-slate-100 pt-3 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
        <strong className="font-semibold text-slate-800 dark:text-slate-100">Indikator kondisi saat ini, bukan keputusan kenaikan kelas.</strong>{' '}
        Kehadiran: perhatian di bawah {settings.attendanceWarning}%, kritis di bawah {settings.attendanceCritical}% ({ATTENDANCE_FORMULA_LABELS[settings.attendanceFormula].toLowerCase()}).
        {' '}Kedisiplinan: perhatian mulai {disciplineThresholds.perhatian} poin atau SP1, kritis mulai {disciplineThresholds.kritis} poin atau SP2.
      </p>
    </Card>

    {!hasSelectedClass ? (
      <Card className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
        <ShieldAlert className="h-8 w-8 text-slate-300" />
        <p className="font-semibold text-slate-700 dark:text-slate-200">Pilih kelas untuk memulai</p>
        <p className="max-w-md text-sm text-muted-foreground">Daftar siswa dan indikatornya dimuat setelah kelas dipilih.</p>
      </Card>
    ) : (
      <Card className="overflow-hidden">
        <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-bold text-foreground">Antrean {selectedClassName || 'kelas'}</h2>
            <span className="text-sm text-muted-foreground">{data.students.length} siswa</span>
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filter status siswa">
            {filters.map(item => {
              const active = risk === item.value
              return (
                <button key={item.value} type="button" aria-pressed={active} onClick={() => setRisk(item.value)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${active
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'}`}>
                  {item.label}
                  <span className={`rounded-full px-1.5 text-xs font-semibold tabular-nums ${active ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-800'}`}>{item.count}</span>
                </button>
              )
            })}
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={event => setSearch(event.target.value)} placeholder="Cari nama, NISN, atau NIS..." className="pl-9" />
          </div>
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {students.map(student => (
            <li key={student.id}>
              <Link href={`/dashboard/verifikasi-siswa/${student.id}?tahun=${encodeURIComponent(data.selectedYear.name)}`}
                className="group grid gap-3 p-4 transition hover:bg-slate-50 dark:hover:bg-slate-900/60 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_12rem] md:items-center md:gap-6">
                <div className="flex min-w-0 items-start gap-3 md:items-center">
                  <StudentPhoto student={student} />
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-100 md:truncate">{student.name}</p>
                    <p className="text-sm text-slate-500 md:truncate">
                      NISN {student.nisn}{student.nis ? ` · NIS ${student.nis}` : ''}{student.status ? ` · ${capitalize(student.status)}` : ''}
                    </p>
                    <Badge variant="outline" className={`mt-1.5 gap-1.5 whitespace-nowrap md:hidden ${RISK_STYLE[student.overall]}`}><RiskIcon level={student.overall} className="h-3.5 w-3.5" />{riskLabel(student.overall)}</Badge>
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  {student.indicators.map(item => (
                    <div key={item.domain} title={item.reason} className="min-w-0">
                      <dt className="text-slate-500">{DOMAIN_LABEL[item.domain] || item.domain}</dt>
                      <dd className={`flex items-center gap-1.5 font-semibold ${RISK_TEXT[item.level]}`}><RiskIcon level={item.level} className="h-4 w-4 shrink-0" />{item.label}</dd>
                      <dd className="truncate text-slate-600 dark:text-slate-300">{item.actual}</dd>
                    </div>
                  ))}
                </dl>
                <div className="hidden items-center justify-end gap-2 md:flex">
                  <Badge variant="outline" className={`gap-1.5 whitespace-nowrap px-3 py-1 text-sm ${RISK_STYLE[student.overall]}`}><RiskIcon level={student.overall} />{riskLabel(student.overall)}</Badge>
                  <ChevronRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            </li>
          ))}
          {!students.length ? (
            <li className="p-10 text-center text-sm text-slate-500">
              {search.trim()
                ? 'Tidak ada siswa yang cocok dengan pencarian.'
                : risk === 'masalah' ? 'Tidak ada siswa berstatus Perlu Perhatian atau Kritis di kelas ini.' : 'Tidak ada siswa dengan status ini.'}
            </li>
          ) : null}
        </ul>

        <p className="border-t border-slate-100 px-4 py-2.5 text-sm text-slate-500 dark:border-slate-800">
          Menampilkan {students.length} dari {data.students.length} siswa · urut Kritis, Perlu Perhatian, lalu Aman · tahun ajaran gabungan Semester 1–2
        </p>
      </Card>
    )}
    {isSuperAdmin ? <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} initial={data.settings} updatedAt={data.settingsUpdatedAt} /> : null}
  </>
}

function SettingsDialog({ open, onOpenChange, initial, updatedAt }: { open: boolean; onOpenChange: (open: boolean) => void; initial: VerificationThresholds; updatedAt: string | null }) {
  const router = useRouter()
  const [draft, setDraft] = useState(initial)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)
  const [pending, startTransition] = useTransition()
  const change = (key: 'attendanceWarning' | 'attendanceCritical', value: string) => setDraft(current => ({ ...current, [key]: Number(value) }))
  const submit = (reset = false) => startTransition(async () => {
    const result = reset ? await resetVerificationSettings() : await saveVerificationSettings(draft)
    if (result.error) setMessage({ text: result.error, error: true })
    else { setMessage({ text: reset ? 'Ambang dikembalikan ke default.' : 'Ambang berhasil disimpan.', error: false }); if (result.settings) setDraft(result.settings); router.refresh() }
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Ambang indikator verifikasi</DialogTitle>
          <DialogDescription>Pengaturan ini memengaruhi label kondisi, bukan menetapkan keputusan kenaikan.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Kehadiran perlu perhatian (%)
            <Input type="number" min="1" max="100" value={draft.attendanceWarning} onChange={e => change('attendanceWarning', e.target.value)} className="mt-1.5" />
          </label>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Kehadiran kritis (%)
            <Input type="number" min="0" max="99" value={draft.attendanceCritical} onChange={e => change('attendanceCritical', e.target.value)} className="mt-1.5" />
          </label>
          <div className="text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">Rumus persentase kehadiran
            <Select value={draft.attendanceFormula} onValueChange={value => setDraft(current => ({ ...current, attendanceFormula: value as AttendanceFormula }))}>
              <SelectTrigger className="mt-1.5" aria-label="Rumus persentase kehadiran"><SelectValue /></SelectTrigger>
              <SelectContent>{ATTENDANCE_FORMULAS.map(item => <SelectItem key={item} value={item}>{ATTENDANCE_FORMULA_LABELS[item]}</SelectItem>)}</SelectContent>
            </Select>
            <p className="mt-1.5 font-normal text-slate-500">Dihitung dari status absen harian akhir. Ambang poin kedisiplinan mengikuti Pengaturan Sanksi (SP1 = perhatian, SP2 = kritis).</p>
          </div>
        </div>
        <p className="text-sm text-slate-500">Terakhir diperbarui: {updatedAt ? new Date(updatedAt).toLocaleString('id-ID') : 'belum pernah; memakai default 90% / 80%, rumus Hadir ÷ hari terekap.'}</p>
        {message ? <p className={`text-sm font-semibold ${message.error ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}`}>{message.text}</p> : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={pending} onClick={() => submit(true)} className="gap-1.5"><RotateCcw className="h-4 w-4" />Reset</Button>
          <Button disabled={pending} onClick={() => submit(false)}>{pending ? 'Menyimpan...' : 'Simpan'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
