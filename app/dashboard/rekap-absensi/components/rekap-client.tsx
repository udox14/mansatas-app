// Lokasi: app/dashboard/rekap-absensi/components/rekap-client.tsx
'use client'

import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { buildStudentAttendancePrintHtml, type StudentPrintStatus } from '@/lib/student-attendance-print'
import { reserveAttendancePrintWindow, printAttendanceDocument } from '@/lib/attendance-print-client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  ArrowLeft, CalendarDays, CalendarRange, ChevronDown, ChevronRight, ClipboardList, Clock,
  FileSpreadsheet, Loader2, Printer, Search, Settings2, User, UserRoundX, Users, type LucideIcon,
} from 'lucide-react'
import {
  getAbsensiHeatmap,
  getAbsensiPerKelas,
  getAbsensiPerKelasRentang,
  getAbsensiSiswaKelasHarian,
  getAbsensiSiswaKelasRentang,
  getCatatanAbsenOlehGuru,
  getCetakMonitoringSiswa,
  getCetakRekapKelas,
  getCetakRekapSiswa,
  getSiswaTidakHadir,
  getSiswaByKelas,
} from '../actions'
import { todayWIB, nowWIB, formatDateWIB, formatTimeWIB } from '@/lib/time'
import { attendanceSourceLabel, attendanceStatusCode, attendanceStatusLabel } from '@/lib/attendance-status'
import { downloadAttendanceWorkbook } from '@/lib/attendance-xlsx'

type FilterOpt = {
  liveOnly?: boolean
  angkatan: number[]
  kelas: Array<{ id: string; tingkat: number; label: string; wali_kelas_nama?: string | null }>
  siswa: any[]
}

type Mode = 'hari' | 'rentang'
type TabValue = 'kelas' | 'siswa' | 'tidak-hadir' | 'jam' | 'cetak'
type AbsencePeriod = 'hari' | 'minggu' | 'bulan' | 'semester' | 'rentang'
type AbsenceStatus = 'SEMUA' | 'SAKIT' | 'IZIN' | 'ALFA'
type PrintPaper = 'A4' | 'F4'
type PrintOrientation = 'portrait' | 'landscape'
type PrintStatusCode = 'H' | 'S' | 'I' | 'A' | 'B' | 'K' | 'BI' | 'BL'
type PrintKind = 'monitoring' | 'kelas' | 'siswa' | 'tidak-hadir' | 'catatan-guru'

const PRINT_STATUS_OPTIONS: Array<{ code: PrintStatusCode; label: string }> = [
  { code: 'H', label: 'Hadir' },
  { code: 'S', label: 'Sakit' },
  { code: 'I', label: 'Izin' },
  { code: 'A', label: 'Alfa' },
  { code: 'B', label: 'Bolos' },
  { code: 'K', label: 'Perlu keputusan wali' },
  { code: 'BI', label: 'Belum ada input' },
  { code: 'BL', label: 'Belum lengkap' },
]
const ALL_PRINT_STATUS_CODES = PRINT_STATUS_OPTIONS.map(item => item.code)
const DEFAULT_PRINT_STATUS_CODES: PrintStatusCode[] = ['S', 'I', 'A']
const DEFAULT_STUDENT_PRINT_STATUS_CODES: PrintStatusCode[] = ['S', 'I', 'A', 'B']
const PRINT_STATUS_STORAGE_KEY = 'mansatas_rekap_absensi_print_status_codes'

/** "Senin, 30 November 2026, pukul 10.18 WIB" untuk footer dokumen cetak. */
function printedAtLabel() {
  const now = new Date().toISOString()
  return `${formatDateWIB(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, pukul ${formatTimeWIB(now)}`
}

function normalizePrintStatusCodes(value: unknown): PrintStatusCode[] {
  if (!Array.isArray(value)) return DEFAULT_PRINT_STATUS_CODES
  const normalized = ALL_PRINT_STATUS_CODES.filter(code => value.some(item => item === code))
  return normalized.length > 0 ? normalized : DEFAULT_PRINT_STATUS_CODES
}

function getSelectedPrintStatusOptions(selectedCodes: PrintStatusCode[]) {
  return PRINT_STATUS_OPTIONS.filter(option => selectedCodes.includes(option.code))
}

/** Nama pada laporan dibuat ringkas agar tidak membungkus atau terpotong. */
function formatNamaCetak(value: unknown) {
  const words = String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(word => /^(muhammad|mohammad|mohamad|muhamad|mochammad)$/i.test(word.replace(/[.,]/g, '')) ? 'M.' : word)

  if (words.length === 0) return '-'

  const name = words.join(' ')
  // Pertahankan tiga bagian awal nama; bagian sesudahnya cukup memakai inisial.
  if (name.length <= 28 || words.length <= 3) return name

  // Gelar (S.Pd., M.Pd.I, S.Ag.) dipertahankan utuh; hanya nama biasa yang disingkat menjadi inisial.
  const tail = words.slice(3)
  const initials = tail.filter(word => !/[.,]/.test(word))
    .map(word => `${word.replace(/[^\p{L}\p{N}]/gu, '').charAt(0).toUpperCase()}.`)
    .filter(part => part !== '.')
    .join('')
  const titles = tail.filter(word => /[.,]/.test(word))
  return [...words.slice(0, 3), initials, ...titles].filter(Boolean).join(' ')
}

function printDimensions(paper: PrintPaper, orientation: PrintOrientation) {
  const base = paper === 'A4' ? { width: 210, height: 297 } : { width: 215, height: 330 }
  return orientation === 'portrait'
    ? { width: base.width, height: base.height }
    : { width: base.height, height: base.width }
}

interface Props {
  filterOptions: FilterOpt
}

const ST: Record<string, { label: string; cls: string; dot: string; short: string }> = {
  HADIR: { label: 'Hadir', short: 'H', dot: 'bg-emerald-500', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800' },
  SAKIT: { label: 'Sakit', short: 'S', dot: 'bg-amber-500', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  IZIN: { label: 'Izin', short: 'I', dot: 'bg-blue-500', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  ALFA: { label: 'Alfa', short: 'A', dot: 'bg-red-500', cls: 'bg-red-50 text-red-700 border-red-200' },
  BOLOS: { label: 'Bolos', short: 'B', dot: 'bg-yellow-500', cls: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  PARSIAL: { label: 'Bolos', short: 'B', dot: 'bg-yellow-500', cls: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  'PERLU KONFIRMASI WALI': { label: 'Perlu keputusan wali kelas', short: 'K', dot: 'bg-purple-500', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  PERLU_KONFIRMASI_WALI: { label: 'Perlu keputusan wali kelas', short: 'K', dot: 'bg-purple-500', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  'BELUM ADA INPUT': { label: 'Belum ada input', short: 'BI', dot: 'bg-slate-400', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
  BELUM_ADA_INPUT: { label: 'Belum ada input', short: 'BI', dot: 'bg-slate-400', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
  BELUM_ADA_DATA: { label: 'Belum lengkap', short: 'BL', dot: 'bg-slate-400', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
  KBM_EXCEPTION: { label: 'Kegiatan', short: 'EV', dot: 'bg-sky-500', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  '-': { label: '-', short: '-', dot: 'bg-slate-300', cls: 'bg-slate-50 text-slate-400 border-slate-200 dark:bg-slate-900 dark:text-slate-500 dark:border-slate-800' },
}

function today() {
  return todayWIB()
}

function monthStart() {
  const d = nowWIB()
  d.setUTCDate(1)
  return d.toISOString().split('T')[0]
}

function currentYear() {
  return nowWIB().getUTCFullYear()
}

function currentMonth() {
  return nowWIB().getUTCMonth() + 1
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function monthRange(year: number, month: number) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return {
    start: `${year}-${pad2(month)}-01`,
    end: `${year}-${pad2(month)}-${pad2(last)}`,
  }
}

function semesterRange(tahunAjaranStart: number, semester: 'ganjil' | 'genap') {
  if (semester === 'ganjil') {
    return {
      start: `${tahunAjaranStart}-07-01`,
      end: `${tahunAjaranStart}-12-31`,
      months: [7, 8, 9, 10, 11, 12],
      label: `Semester Ganjil ${tahunAjaranStart}/${tahunAjaranStart + 1}`,
    }
  }
  return {
    start: `${tahunAjaranStart + 1}-01-01`,
    end: `${tahunAjaranStart + 1}-06-30`,
    months: [1, 2, 3, 4, 5, 6],
    label: `Semester Genap ${tahunAjaranStart}/${tahunAjaranStart + 1}`,
  }
}

const MONTH_OPTIONS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

function fmtTgl(t: string) {
  if (!t) return '-'
  return new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtTglFull(t: string) {
  if (!t) return '-'
  return new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

function shiftDateISO(isoDate: string, offsetDays: number) {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  dt.setUTCDate(dt.getUTCDate() + offsetDays)
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
}

function statusStyle(status: string) {
  const style = ST[status] || ST.BELUM_ADA_DATA
  return { ...style, label: attendanceStatusLabel(status), short: attendanceStatusCode(status) }
}

function isSelectedPrintStatus(status: string | null | undefined, selectedCodes: PrintStatusCode[]) {
  return selectedCodes.includes(attendanceStatusCode(status) as PrintStatusCode)
}

function selectedStatusLegend(selectedCodes: PrintStatusCode[]) {
  return getSelectedPrintStatusOptions(selectedCodes)
    .map(item => `${item.code} ${item.label}`)
    .join('; ')
}

function weekRange(anchor: string) {
  const [year, month, day] = anchor.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  const dayOfWeek = date.getUTCDay() || 7
  const start = new Date(date)
  start.setUTCDate(date.getUTCDate() - dayOfWeek + 1)
  const toISO = (value: Date) => value.toISOString().slice(0, 10)
  return { start: toISO(start), end: toISO(new Date(start.getTime() + 6 * 86400000)) }
}

/** Kunci semester `TAHUN-ganjil|genap`, TAHUN = tahun awal tahun ajaran. */
function currentSemesterKey() {
  const year = currentYear()
  return currentMonth() >= 7 ? `${year}-ganjil` : `${year - 1}-genap`
}

function semesterKeyRange(key: string) {
  const [year, sem] = key.split('-')
  return semesterRange(Number(year), sem === 'genap' ? 'genap' : 'ganjil')
}

/** Semester berjalan dan tiga semester sebelumnya. */
function semesterKeyOptions() {
  const [startYear, startSem] = currentSemesterKey().split('-')
  let year = Number(startYear)
  let sem: 'ganjil' | 'genap' = startSem === 'genap' ? 'genap' : 'ganjil'
  const options: Array<{ value: string; label: string }> = []
  for (let i = 0; i < 4; i++) {
    const key = `${year}-${sem}`
    options.push({ value: key, label: semesterKeyRange(key).label })
    if (sem === 'genap') sem = 'ganjil'
    else { sem = 'genap'; year -= 1 }
  }
  return options
}

function SemesterSelect({ value, onChange, label = 'Semester', placeholder }: {
  value: string
  onChange: (key: string) => void
  label?: string
  placeholder?: string
}) {
  const options = useMemo(() => semesterKeyOptions(), [])
  return (
    <div>
      <Label className="text-xs text-slate-500">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="mt-1 h-9 w-[230px] text-sm"><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent>
          {options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const s = statusStyle(status)
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${s.cls}`}>{s.label}</span>
}

function StatusDot({ status }: { status: string }) {
  const s = statusStyle(status)
  return (
    <span title={s.label} className={`inline-flex min-w-8 items-center justify-center rounded-md border px-1.5 py-1 text-[10px] font-bold ${s.cls}`}>
      {s.short}
    </span>
  )
}

function ModeSwitch({ mode, setMode }: { mode: Mode; setMode: (mode: Mode) => void }) {
  return (
    <div className="flex w-full rounded-lg border bg-white p-0.5 sm:inline-flex sm:w-auto dark:bg-slate-900">
      {([
        ['hari', 'Per Hari'],
        ['rentang', 'Rentang Tanggal'],
      ] as const).map(([value, label]) => (
        <button
          key={value}
          type="button"
          onClick={() => setMode(value)}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:flex-none ${
            mode === value ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function AngkatanSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: number[] }) {
  return (
    <div className="w-full sm:w-auto">
      <Label className="text-xs text-slate-500">Tingkat</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="mt-1 h-9 w-full sm:w-[150px] text-sm"><SelectValue placeholder="Pilih tingkat" /></SelectTrigger>
        <SelectContent>
          {options.map(tingkat => <SelectItem key={tingkat} value={String(tingkat)}>Kelas {tingkat}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

function KelasSelect({ value, onChange, kelas }: { value: string; onChange: (v: string) => void; kelas: FilterOpt['kelas'] }) {
  return (
    <div className="w-full sm:w-auto">
      <Label className="text-xs text-slate-500">Kelas</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="mt-1 h-9 w-full sm:min-w-[180px] text-sm"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
        <SelectContent>
          {kelas.map(k => <SelectItem key={k.id} value={k.id}>{k.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

function SummaryChips({ item }: { item: any }) {
  const chips = [
    ['Hadir', item.hadir, 'text-emerald-700 bg-emerald-50 border-emerald-200'],
    ['Sakit', item.sakit, 'text-amber-700 bg-amber-50 border-amber-200'],
    ['Izin', item.izin, 'text-blue-700 bg-blue-50 border-blue-200'],
    ['Alfa', item.alfa, 'text-red-700 bg-red-50 border-red-200'],
    ['Bolos', item.bolos, 'text-yellow-700 bg-yellow-50 border-yellow-200'],
    ['Perlu keputusan wali kelas', item.perlu_konfirmasi_wali, 'text-purple-700 bg-purple-50 border-purple-200'],
    ['Belum ada input', item.belum_ada_input, 'text-slate-600 bg-slate-100 border-slate-200'],
    ['Belum lengkap', item.belum_ada_data, 'text-slate-600 bg-slate-100 border-slate-200'],
  ]
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map(([label, value, cls]) => (
        Number(value) > 0 ? (
          <span key={label as string} className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${cls}`}>
            {label}: {value}
          </span>
        ) : null
      ))}
    </div>
  )
}

export function RekapAbsensiClient({ filterOptions }: Props) {
  const initialTingkat = String(filterOptions.angkatan?.[0] || 10)
  const [activeTab, setActiveTab] = useState<TabValue>('kelas')
  const [jumpToSiswa, setJumpToSiswa] = useState<any>(null)

  const goToSiswaFromKelas = (payload: any) => {
    setJumpToSiswa(payload)
    setActiveTab('siswa')
  }

  if (filterOptions.liveOnly) return <TabKelas filterOptions={filterOptions} initialTingkat={initialTingkat} onOpenKelas={() => {}} />

  return (
    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabValue)} className="space-y-3">
      <TabsList className="flex h-auto w-full max-w-3xl justify-start gap-0.5 overflow-x-auto p-1 sm:grid sm:grid-cols-5 sm:gap-0">
        <TabsTrigger value="kelas" className="min-w-max px-3 text-xs sm:min-w-0 sm:px-2 sm:text-sm"><Users className="mr-1 hidden h-3.5 w-3.5 sm:inline" />Per Kelas</TabsTrigger>
        <TabsTrigger value="siswa" className="min-w-max px-3 text-xs sm:min-w-0 sm:px-2 sm:text-sm"><User className="mr-1 hidden h-3.5 w-3.5 sm:inline" />Per Siswa</TabsTrigger>
        <TabsTrigger value="tidak-hadir" className="min-w-max px-3 text-xs sm:min-w-0 sm:px-2 sm:text-sm"><UserRoundX className="mr-1 hidden h-3.5 w-3.5 sm:inline" />Tidak Hadir</TabsTrigger>
        <TabsTrigger value="jam" className="min-w-max px-3 text-xs sm:min-w-0 sm:px-2 sm:text-sm"><Clock className="mr-1 hidden h-3.5 w-3.5 sm:inline" />Per Jam</TabsTrigger>
        <TabsTrigger value="cetak" className="min-w-max px-3 text-xs sm:min-w-0 sm:px-2 sm:text-sm"><Printer className="mr-1 hidden h-3.5 w-3.5 sm:inline" />Cetak</TabsTrigger>
      </TabsList>

      <TabsContent value="kelas"><TabKelas filterOptions={filterOptions} initialTingkat={initialTingkat} onOpenKelas={goToSiswaFromKelas} /></TabsContent>
      <TabsContent value="siswa"><TabSiswa filterOptions={filterOptions} initialJump={jumpToSiswa} onBack={() => setActiveTab('kelas')} /></TabsContent>
      <TabsContent value="tidak-hadir"><TabTidakHadir filterOptions={filterOptions} initialTingkat={initialTingkat} /></TabsContent>
      <TabsContent value="jam"><TabJam filterOptions={filterOptions} initialTingkat={initialTingkat} /></TabsContent>
      <TabsContent value="cetak"><TabCetak filterOptions={filterOptions} initialTingkat={initialTingkat} /></TabsContent>
    </Tabs>
  )
}

function TabTidakHadir({ filterOptions, initialTingkat }: { filterOptions: FilterOpt; initialTingkat: string }) {
  const [period, setPeriod] = useState<AbsencePeriod>('hari')
  const [status, setStatus] = useState<AbsenceStatus>('SEMUA')
  const [tingkat, setTingkat] = useState(initialTingkat)
  const [kelasId, setKelasId] = useState('all')
  const [tanggal, setTanggal] = useState(today())
  const [bulan, setBulan] = useState(today().slice(0, 7))
  const [semesterKey, setSemesterKey] = useState(currentSemesterKey())
  const [tglMulai, setTglMulai] = useState(monthStart())
  const [tglSelesai, setTglSelesai] = useState(today())
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const kelasByTingkat = useMemo(
    () => filterOptions.kelas.filter(kelas => kelas.tingkat === Number(tingkat)),
    [filterOptions.kelas, tingkat],
  )
  const activeRange = useMemo(() => {
    if (period === 'hari') return { start: tanggal, end: tanggal }
    if (period === 'minggu') return weekRange(tanggal)
    if (period === 'bulan') {
      const [year, month] = bulan.split('-').map(Number)
      return monthRange(year, month)
    }
    if (period === 'semester') return semesterKeyRange(semesterKey)
    return { start: tglMulai, end: tglSelesai }
  }, [bulan, period, semesterKey, tanggal, tglMulai, tglSelesai])

  const load = async () => {
    setLoading(true)
    try {
      setResult(await getSiswaTidakHadir({
        tglMulai: activeRange.start,
        tglSelesai: activeRange.end,
        status,
        tingkat: Number(tingkat),
        kelasId: kelasId === 'all' ? undefined : kelasId,
      }))
    } catch (error) {
      console.error('Gagal memuat daftar siswa tidak hadir:', error)
      setResult({ error: 'Gagal memuat daftar siswa tidak hadir. Silakan coba lagi.', data: [] })
    } finally {
      setLoading(false)
    }
  }

  const statusFilters: Array<{ value: AbsenceStatus; label: string; active: string }> = [
    { value: 'SEMUA', label: 'Semua', active: 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900' },
    { value: 'SAKIT', label: 'Sakit', active: 'bg-amber-500 text-white' },
    { value: 'IZIN', label: 'Izin', active: 'bg-blue-600 text-white' },
    { value: 'ALFA', label: 'Alfa', active: 'bg-red-600 text-white' },
  ]

  return (
    <div className="space-y-3">
      <div className="rounded-lg border bg-white p-4 dark:bg-slate-900">
        <div className="flex flex-col gap-3">
          <div>
            <Label className="text-xs text-slate-500">Status ketidakhadiran</Label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {statusFilters.map(filter => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => { setStatus(filter.value); setResult(null) }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    status === filter.value ? filter.active : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end max-sm:[&_input]:w-full max-sm:[&_[role=combobox]]:w-full">
            <div>
              <Label className="text-xs text-slate-500">Periode</Label>
              <Select value={period} onValueChange={(value) => { setPeriod(value as AbsencePeriod); setResult(null) }}>
                <SelectTrigger className="mt-1 h-9 w-[145px] text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="hari">Per Hari</SelectItem>
                  <SelectItem value="minggu">Per Minggu</SelectItem>
                  <SelectItem value="bulan">Per Bulan</SelectItem>
                  <SelectItem value="semester">Per Semester</SelectItem>
                  <SelectItem value="rentang">Rentang Tanggal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <AngkatanSelect value={tingkat} onChange={(value) => { setTingkat(value); setKelasId('all'); setResult(null) }} options={filterOptions.angkatan} />
            <div>
              <Label className="text-xs text-slate-500">Kelas</Label>
              <Select value={kelasId} onValueChange={(value) => { setKelasId(value); setResult(null) }}>
                <SelectTrigger className="mt-1 h-9 min-w-[170px] text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua kelas</SelectItem>
                  {kelasByTingkat.map(kelas => <SelectItem key={kelas.id} value={kelas.id}>{kelas.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {period === 'hari' && (
              <div><Label className="text-xs text-slate-500">Tanggal</Label><Input type="date" value={tanggal} onChange={event => { setTanggal(event.target.value); setResult(null) }} className="mt-1 h-9 w-[155px] text-sm" /></div>
            )}
            {period === 'minggu' && (
              <div>
                <Label className="text-xs text-slate-500">Pilih tanggal dalam minggu</Label>
                <Input type="date" value={tanggal} onChange={event => { setTanggal(event.target.value); setResult(null) }} className="mt-1 h-9 w-[185px] text-sm" />
              </div>
            )}
            {period === 'bulan' && (
              <div><Label className="text-xs text-slate-500">Bulan</Label><Input type="month" value={bulan} onChange={event => { setBulan(event.target.value); setResult(null) }} className="mt-1 h-9 w-[155px] text-sm" /></div>
            )}
            {period === 'semester' && (
              <SemesterSelect value={semesterKey} onChange={key => { setSemesterKey(key); setResult(null) }} />
            )}
            {period === 'rentang' && (
              <>
                <div><Label className="text-xs text-slate-500">Dari</Label><Input type="date" value={tglMulai} onChange={event => { setTglMulai(event.target.value); setResult(null) }} className="mt-1 h-9 w-[155px] text-sm" /></div>
                <div><Label className="text-xs text-slate-500">Sampai</Label><Input type="date" value={tglSelesai} onChange={event => { setTglSelesai(event.target.value); setResult(null) }} className="mt-1 h-9 w-[155px] text-sm" /></div>
              </>
            )}
            <Button onClick={load} disabled={loading || !tingkat} size="sm" className="w-full bg-indigo-600 text-white hover:bg-indigo-700 sm:ml-auto sm:w-auto">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Search className="mr-1 h-4 w-4" />Tampilkan</>}
            </Button>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Menampilkan Sakit, Izin, dan Alfa pada {fmtTgl(activeRange.start)}{activeRange.start !== activeRange.end ? ` s/d ${fmtTgl(activeRange.end)}` : ''}. Rentang maksimal 6 bulan (1 semester).
        </p>
      </div>

      {result?.error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{result.error}</div>}

      {result && !result.error && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ['Total kejadian', result.summary?.total || 0, 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'],
              ['Sakit', result.summary?.sakit || 0, 'border-amber-200 bg-amber-50 text-amber-800'],
              ['Izin', result.summary?.izin || 0, 'border-blue-200 bg-blue-50 text-blue-800'],
              ['Alfa', result.summary?.alfa || 0, 'border-red-200 bg-red-50 text-red-800'],
            ].map(([label, value, classes]) => (
              <div key={label as string} className={`rounded-lg border px-3 py-2.5 ${classes}`}>
                <p className="text-[11px] font-medium">{label}</p>
                <p className="mt-0.5 text-xl font-bold leading-none">{value}</p>
              </div>
            ))}
          </div>

          {(result.data || []).length > 0 ? (
            <>
              <div className="space-y-2 md:hidden">
                {result.data.map((row: any) => (
                  <div key={`${row.siswa_id}-${row.tanggal}`} className="rounded-lg border bg-white p-3 dark:bg-slate-900">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-50">{row.nama_lengkap}</p>
                        <p className="text-xs text-slate-500">{row.kelas_label} · {row.nisn || 'NISN -'}</p>
                      </div>
                      <StatusBadge status={row.status} />
                    </div>
                    <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-200">{row.hariNama}, {fmtTgl(row.tanggal)}</p>
                    {row.keterangan && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{row.keterangan}</p>}
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto rounded-lg border bg-white dark:bg-slate-900 md:block">
                <table className="min-w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800">
                    <tr>
                      {['No', 'Tanggal', 'Nama Siswa', 'Kelas', 'NISN', 'Status', 'Keterangan'].map(header => <th key={header} className="whitespace-nowrap px-3 py-2.5">{header}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {result.data.map((row: any, index: number) => (
                      <tr key={`${row.siswa_id}-${row.tanggal}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-3 py-2.5 text-slate-400">{index + 1}</td>
                        <td className="whitespace-nowrap px-3 py-2.5"><p className="font-semibold text-slate-700 dark:text-slate-200">{fmtTgl(row.tanggal)}</p><p className="text-[10px] text-slate-500">{row.hariNama}</p></td>
                        <td className="min-w-[220px] px-3 py-2.5 font-semibold text-slate-800 dark:text-slate-100">{row.nama_lengkap}</td>
                        <td className="whitespace-nowrap px-3 py-2.5">{row.kelas_label}</td>
                        <td className="px-3 py-2.5 text-slate-500">{row.nisn || '-'}</td>
                        <td className="px-3 py-2.5"><StatusBadge status={row.status} /></td>
                        <td className="min-w-[240px] px-3 py-2.5 text-slate-600 dark:text-slate-300">{row.keterangan || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-dashed bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
              Tidak ada siswa dengan status yang dipilih pada periode ini.
            </div>
          )}
        </>
      )}

      {!result && !loading && (
        <div className="rounded-lg border border-dashed bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
          Atur periode dan status, lalu klik Tampilkan.
        </div>
      )}
    </div>
  )
}

function TabKelas({ filterOptions, initialTingkat, onOpenKelas }: {
  filterOptions: FilterOpt
  initialTingkat: string
  onOpenKelas: (payload: any) => void
}) {
  const [mode, setMode] = useState<Mode>('hari')
  const [view, setView] = useState<'harian' | 'saat-ini'>('saat-ini')
  const [tingkat, setTingkat] = useState(initialTingkat)
  const [tanggal, setTanggal] = useState(today())
  const [tglMulai, setTglMulai] = useState(monthStart())
  const [tglSelesai, setTglSelesai] = useState(today())
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [info, setInfo] = useState('')

  const load = async () => {
    setLoading(true)
    setInfo('')
    try {
      const result = mode === 'hari'
        ? await getAbsensiPerKelas(tanggal, Number(tingkat), view)
        : await getAbsensiPerKelasRentang(Number(tingkat), tglMulai, tglSelesai)
      if (result.error) setInfo(result.error)
      else if ((result as any).calendarStatus && !(result as any).calendarStatus.isEffective) setInfo(`Tanggal ini tidak efektif pembelajaran: ${(result as any).calendarStatus.reason || 'tidak dihitung dalam rekap.'}`)
      setData(result.data || [])
    } catch (error) {
      console.error('Gagal memuat rekap per kelas:', error)
      setInfo('Gagal memuat rekap absensi. Silakan coba lagi.')
      setData([])
    } finally {
      setLoading(false)
    }
  }

  const followUpItems = data.filter(item => !item.live && (
    Number(item.belum_ada_input || 0) > 0 || Number(item.belum_ada_data || 0) > 0 || Number(item.perlu_konfirmasi_wali || 0) > 0
  ))

  return (
    <div className="space-y-3">
      <div className="rounded-lg border bg-white p-4 dark:bg-slate-900">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end max-sm:[&_input]:w-full max-sm:[&_[role=combobox]]:w-full">
          {!filterOptions.liveOnly && <ModeSwitch mode={mode} setMode={(m) => { setMode(m); setData([]); setInfo('') }} />}
          <AngkatanSelect value={tingkat} onChange={(v) => { setTingkat(v); setData([]) }} options={filterOptions.angkatan} />
          {mode === 'hari' && !filterOptions.liveOnly && <div>
            <Label className="text-xs text-slate-500">Data kehadiran</Label>
            <Select value={view} onValueChange={(value: 'harian' | 'saat-ini') => { setView(value); setData([]) }}>
              <SelectTrigger className="mt-1 h-9 w-[190px]"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="saat-ini">Kehadiran Saat Ini</SelectItem><SelectItem value="harian">Rekap Harian</SelectItem></SelectContent>
            </Select>
          </div>}
          {mode === 'hari' ? (
            <div className="grid grid-cols-[2.25rem_minmax(0,1fr)_2.25rem] items-end gap-2 sm:flex">
              <Button variant="outline" size="sm" onClick={() => setTanggal(prev => shiftDateISO(prev, -1))} className="h-9 w-9 p-0"><ChevronRight className="h-4 w-4 rotate-180" /></Button>
              <div><Label className="text-xs text-slate-500">Tanggal</Label><Input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} className="mt-1 h-9 w-[155px] text-sm" /></div>
              <Button variant="outline" size="sm" onClick={() => setTanggal(prev => shiftDateISO(prev, 1))} className="h-9 w-9 p-0"><ChevronRight className="h-4 w-4" /></Button>
            </div>
          ) : (
            <>
              <div><Label className="text-xs text-slate-500">Dari</Label><Input type="date" value={tglMulai} onChange={e => setTglMulai(e.target.value)} className="mt-1 h-9 w-[155px] text-sm" /></div>
              <div><Label className="text-xs text-slate-500">Sampai</Label><Input type="date" value={tglSelesai} onChange={e => setTglSelesai(e.target.value)} className="mt-1 h-9 w-[155px] text-sm" /></div>
            </>
          )}
          <Button onClick={load} disabled={loading || !tingkat} size="sm" className="w-full bg-indigo-600 text-white hover:bg-indigo-700 sm:ml-auto sm:w-auto">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Search className="mr-1 h-4 w-4" />Tampilkan</>}
          </Button>
        </div>
        <p className="text-xs text-slate-500">
          {mode === 'hari' ? view === 'saat-ini' ? 'Data sementara untuk pembagian MBG. Jika jam berjalan belum diabsen, memakai jam sebelumnya yang sudah diinput. Klik Tampilkan untuk memperbarui.' : `Monitoring kelas pada ${fmtTglFull(tanggal)}.` : 'Rentang tanggal maksimal 6 bulan (1 semester), ditampilkan sebagai ringkasan per kelas.'}
        </p>
      </div>

      {info && <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{info}</div>}

      {followUpItems.length > 0 && (
        <div className="rounded-lg border border-purple-200 bg-purple-50 p-4 text-purple-900">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-sm font-bold">Tindak lanjut data absensi</p>
              <p className="mt-0.5 text-xs text-purple-700">
                Untuk wali kelas, staff tata usaha, dan admin. Cek kelas berikut lalu koordinasikan absensi guru/piket atau tetapkan keputusan wali kelas.
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-purple-700">
              {followUpItems.length} kelas perlu dicek
            </span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {followUpItems.map(item => (
              <button
                key={`follow-up-${item.kelas_id}`}
                type="button"
                onClick={() => onOpenKelas({
                  source: 'follow-up',
                  mode,
                  kelasId: item.kelas_id,
                  kelasLabel: item.label,
                  tanggal,
                  tglMulai,
                  tglSelesai,
                })}
                className="rounded-md border border-purple-200 bg-white px-3 py-2 text-left text-xs shadow-sm transition-colors hover:border-purple-400"
              >
                <p className="font-bold text-slate-900">{item.label}</p>
                <p className="mt-1 text-purple-700">
                  Belum lengkap: {item.belum_ada_data || 0}
                  {Number(item.belum_ada_input || 0) > 0 ? ` • Belum input: ${item.belum_ada_input}` : ''}
                  {Number(item.perlu_konfirmasi_wali || 0) > 0 ? ` • Keputusan wali: ${item.perlu_konfirmasi_wali}` : ''}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {data.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((k) => {
            const total = mode === 'hari' ? k.total : k.total_status
            return (
              <button
                key={k.kelas_id}
                disabled={filterOptions.liveOnly}
                onClick={() => onOpenKelas({
                  source: 'kelas',
                  mode,
                  kelasId: k.kelas_id,
                  kelasLabel: k.label,
                  tanggal,
                  tglMulai,
                  tglSelesai,
                })}
                className="rounded-lg border bg-white p-4 text-left transition-colors hover:border-indigo-300 active:scale-[0.99] dark:bg-slate-900"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-slate-900 dark:text-slate-50">{k.label}</p>
                    <p className="text-xs text-slate-500">{mode === 'hari' ? `${k.total} siswa` : `${k.total_siswa} siswa, ${k.total_hari_efektif} hari efektif`}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-black text-slate-900 dark:text-slate-50">{k.live ? k.jam_acuan ? k.hadir : '—' : `${k.persentase_hadir}%`}</p>
                    <p className="text-[10px] text-slate-400">{k.live ? 'siswa hadir' : 'kehadiran'}</p>
                  </div>
                </div>
                <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${k.persentase_hadir}%` }} />
                </div>
                <SummaryChips item={k} />
                {k.live && <p className="mt-3 text-xs font-medium text-slate-600 dark:text-slate-300">{k.jam_acuan ? `Data sementara · Acuan jam ${k.jam_acuan}` : 'Belum diabsen sampai jam berjalan'}</p>}
                {!filterOptions.liveOnly && <p className="mt-3 text-[11px] text-slate-400">Klik untuk melihat detail per siswa.</p>}
              </button>
            )
          })}
        </div>
      ) : !loading && (
        <div className="rounded-lg border border-dashed bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
          Pilih angkatan dan klik Tampilkan.
        </div>
      )}
    </div>
  )
}

function TabSiswa({ filterOptions, initialJump, onBack }: {
  filterOptions: FilterOpt
  initialJump: any
  onBack: () => void
}) {
  const [appliedJump, setAppliedJump] = useState<any>(null)
  const [mode, setMode] = useState<Mode>('hari')
  const [kelasId, setKelasId] = useState('')
  const [tanggal, setTanggal] = useState(today())
  const [tglMulai, setTglMulai] = useState(monthStart())
  const [tglSelesai, setTglSelesai] = useState(today())
  const [result, setResult] = useState<any>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!initialJump || initialJump === appliedJump) return
    setAppliedJump(initialJump)
    setMode(initialJump.mode)
    setKelasId(initialJump.kelasId)
    setTanggal(initialJump.tanggal)
    setTglMulai(initialJump.tglMulai)
    setTglSelesai(initialJump.tglSelesai)
    setResult(null)
    setExpanded(null)
    setLoading(true)
    void (async () => {
      try {
        const data = initialJump.mode === 'hari'
          ? await getAbsensiSiswaKelasHarian(initialJump.kelasId, initialJump.tanggal)
          : await getAbsensiSiswaKelasRentang(initialJump.kelasId, initialJump.tglMulai, initialJump.tglSelesai)
        setResult(data)
      } catch (error) {
        console.error('Gagal memuat detail siswa dari kelas:', error)
        setResult({ error: 'Gagal memuat detail siswa. Silakan coba lagi.', rows: [], slots: [] })
      } finally {
        setLoading(false)
      }
    })()
  }, [initialJump, appliedJump])

  const kelasList = filterOptions.kelas
  const kelasLabel = kelasList.find(k => k.id === kelasId)?.label || initialJump?.kelasLabel || ''

  const load = async () => {
    if (!kelasId) return
    setLoading(true)
    setExpanded(null)
    try {
      const data = mode === 'hari'
        ? await getAbsensiSiswaKelasHarian(kelasId, tanggal)
        : await getAbsensiSiswaKelasRentang(kelasId, tglMulai, tglSelesai)
      setResult(data)
    } catch (error) {
      console.error('Gagal memuat rekap per siswa:', error)
      setResult({ error: 'Gagal memuat rekap per siswa. Silakan coba lagi.', rows: [], slots: [] })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      {initialJump && (
        <Button variant="outline" size="sm" onClick={onBack} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" /> Kembali ke daftar kelas
        </Button>
      )}

      <div className="rounded-lg border bg-white p-4 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end max-sm:[&_input]:w-full max-sm:[&_[role=combobox]]:w-full">
          <ModeSwitch mode={mode} setMode={(m) => { setMode(m); setResult(null) }} />
          <KelasSelect value={kelasId} onChange={(v) => { setKelasId(v); setResult(null) }} kelas={kelasList} />
          {mode === 'hari' ? (
            <div><Label className="text-xs text-slate-500">Tanggal</Label><Input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} className="mt-1 h-9 w-[155px] text-sm" /></div>
          ) : (
            <>
              <div><Label className="text-xs text-slate-500">Dari</Label><Input type="date" value={tglMulai} onChange={e => setTglMulai(e.target.value)} className="mt-1 h-9 w-[155px] text-sm" /></div>
              <div><Label className="text-xs text-slate-500">Sampai</Label><Input type="date" value={tglSelesai} onChange={e => setTglSelesai(e.target.value)} className="mt-1 h-9 w-[155px] text-sm" /></div>
            </>
          )}
          <Button onClick={load} disabled={loading || !kelasId} size="sm" className="w-full bg-indigo-600 text-white hover:bg-indigo-700 sm:ml-auto sm:w-auto">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Search className="mr-1 h-4 w-4" />Tampilkan</>}
          </Button>
        </div>
      </div>

      {result?.error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{result.error}</div>}

      {result && !result.error && mode === 'hari' && (
        <div className="rounded-lg border bg-white dark:bg-slate-900">
          <div className="border-b px-4 py-3">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-50">Kelas {kelasLabel}</p>
            <p className="text-xs text-slate-500">{fmtTglFull(tanggal)}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800">
                <tr>
                  <th className="w-10 px-3 py-2">No</th>
                  <th className="min-w-[220px] px-3 py-2">Nama Siswa</th>
                  <th className="px-3 py-2">NISN</th>
                  {(result.slots || []).map((slot: any) => (
                    <th key={slot.id} className="min-w-[92px] px-2 py-2 text-center align-top">
                      <span className="block font-semibold">Jam {slot.id}</span>
                      <span className="mt-0.5 block text-[10px] font-mono font-semibold leading-tight text-slate-500">
                        {slot.kode_mapel || slot.nama_mapel || '-'}
                      </span>
                    </th>
                  ))}
                  <th className="min-w-[150px] px-3 py-2">Status Harian</th>
                  <th className="min-w-[240px] px-3 py-2">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(result.rows || []).map((row: any, idx: number) => (
                  <tr key={row.siswa_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-3 py-2 text-slate-400">{idx + 1}</td>
                    <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-100">{row.nama_lengkap}</td>
                    <td className="px-3 py-2 text-slate-500">{row.nisn || '-'}</td>
                    {row.cells.map((cell: any) => <td key={cell.jam_ke} className="px-2 py-2 text-center"><StatusDot status={cell.status} /></td>)}
                    <td className="px-3 py-2"><StatusBadge status={row.status_harian} /><p className="mt-1 text-[10px] text-slate-500">{row.is_daily_final ? 'Rekap setelah KBM' : 'Rekap sementara'} · {row.submitted_blok}/{row.total_blok} blok berdata</p>{row.pending_blok > 0 && <p className="text-[10px] text-slate-500">{row.pending_blok} blok belum diinput</p>}</td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{row.status_reason && <p className="mb-1 text-slate-500">{row.status_reason}</p>}{row.keterangan || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result && !result.error && mode === 'rentang' && (
        <div className="rounded-lg border bg-white dark:bg-slate-900">
          <div className="border-b px-4 py-3">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-50">Kelas {kelasLabel}</p>
            <p className="text-xs text-slate-500">{fmtTgl(tglMulai)} s/d {fmtTgl(tglSelesai)}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800">
                <tr>
                  {['No', 'Nama Siswa', 'NISN', 'Hari Efektif', 'Hadir', 'Sakit', 'Izin', 'Alfa', 'Bolos', 'Perlu keputusan wali kelas', 'Belum ada input', 'Belum lengkap', 'Kehadiran'].map(h => (
                    <th key={h} className="whitespace-nowrap px-3 py-2">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {(result.rows || []).map((row: any, idx: number) => (
                  <Fragment key={row.siswa_id}>
                    <tr key={row.siswa_id} onClick={() => setExpanded(expanded === row.siswa_id ? null : row.siswa_id)} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-3 py-2 text-slate-400">{idx + 1}</td>
                      <td className="min-w-[220px] px-3 py-2 font-semibold text-slate-800 dark:text-slate-100">
                        <span className="inline-flex items-center gap-1">{expanded === row.siswa_id ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}{row.nama_lengkap}</span>
                      </td>
                      <td className="px-3 py-2 text-slate-500">{row.nisn || '-'}</td>
                      <td className="px-3 py-2">{row.total_hari_efektif}</td>
                      <td className="px-3 py-2 text-emerald-700">{row.hadir}</td>
                      <td className="px-3 py-2 text-amber-700">{row.sakit}</td>
                      <td className="px-3 py-2 text-blue-700">{row.izin}</td>
                      <td className="px-3 py-2 text-red-700">{row.alfa}</td>
                      <td className="px-3 py-2 text-yellow-700">{row.bolos}</td>
                      <td className="px-3 py-2 text-purple-700">{row.perlu_konfirmasi_wali}</td>
                      <td className="px-3 py-2 text-slate-500">{row.belum_ada_input || 0}</td>
                      <td className="px-3 py-2 text-slate-500">{row.belum_ada_data}</td>
                      <td className="px-3 py-2 font-bold">{row.persentase_hadir}%</td>
                    </tr>
                    {expanded === row.siswa_id && (
                      <tr key={`${row.siswa_id}-detail`}>
                        <td colSpan={13} className="bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
                          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                            {row.days.map((day: any) => (
                              <div key={day.tanggal} className="rounded-lg border bg-white p-3 dark:bg-slate-900">
                                <div className="mb-2 flex items-center justify-between gap-2">
                                  <div>
                                    <p className="text-xs font-semibold">{day.hariNama}, {fmtTgl(day.tanggal)}</p>
                                    <p className="text-[10px] text-slate-500">{day.isDailyFinal ? 'Rekap setelah KBM' : 'Rekap sementara'} · {day.submittedBlok}/{day.totalBlok} blok berdata</p>
                                  </div>
                                  <StatusBadge status={day.statusHari} />
                                </div>
                                <p className="mb-1 text-[11px] text-slate-500">{day.statusReason}</p>
                                {day.detail?.length > 0 && (
                                  <p className="text-[11px] text-slate-600">{day.detail.map((d: any) => `${d.nama_mapel} jam ${d.jam_ke_mulai}-${d.jam_ke_selesai}: ${statusStyle(d.status).label}`).join(' | ')}</p>
                                )}
                                {day.keterangan && <p className="mt-1 text-[11px] text-amber-700">{day.keterangan}</p>}
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!result && !loading && (
        <div className="rounded-lg border border-dashed bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
          Pilih kelas dan klik Tampilkan.
        </div>
      )}
    </div>
  )
}

function TabJam({ filterOptions, initialTingkat }: { filterOptions: FilterOpt; initialTingkat: string }) {
  const [tingkat, setTingkat] = useState(initialTingkat)
  const [tanggal, setTanggal] = useState(today())
  const [result, setResult] = useState<any>(null)
  const [selected, setSelected] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    setSelected(null)
    try {
      setResult(await getAbsensiHeatmap(Number(tingkat), tanggal))
    } catch (error) {
      console.error('Gagal memuat heatmap absensi:', error)
      setResult({ error: 'Gagal memuat heatmap absensi. Silakan coba lagi.', data: [], slots: [] })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-lg border bg-white p-4 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end max-sm:[&_input]:w-full max-sm:[&_[role=combobox]]:w-full">
          <AngkatanSelect value={tingkat} onChange={(v) => { setTingkat(v); setResult(null) }} options={filterOptions.angkatan} />
          <div><Label className="text-xs text-slate-500">Tanggal</Label><Input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} className="mt-1 h-9 w-[155px] text-sm" /></div>
          <Button onClick={load} disabled={loading || !tingkat} size="sm" className="w-full bg-indigo-600 text-white hover:bg-indigo-700 sm:ml-auto sm:w-auto">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Search className="mr-1 h-4 w-4" />Tampilkan Heatmap</>}
          </Button>
        </div>
      </div>

      {result?.error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{result.error}</div>}

      {result && !result.error && (
        <div className="rounded-lg border bg-white p-4 dark:bg-slate-900">
          <div className="mb-3">
            <p className="text-sm font-bold">Heatmap kelas-jam</p>
            <p className="text-xs text-slate-500">{result.hariNama}, {fmtTglFull(tanggal)}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 dark:bg-slate-800">
                  <th className="sticky left-0 z-10 min-w-[140px] bg-slate-50 px-3 py-2 text-left dark:bg-slate-800">Kelas</th>
                  {(result.slots || []).map((slot: any) => <th key={slot.id} className="min-w-[80px] px-2 py-2 text-center">Jam {slot.id}<br /><span className="font-normal">{slot.mulai}</span></th>)}
                </tr>
              </thead>
              <tbody className="divide-y">
                {(result.data || []).map((kelas: any) => (
                  <tr key={kelas.kelas_id}>
                    <td className="sticky left-0 bg-white px-3 py-2 font-semibold dark:bg-slate-900">{kelas.label}</td>
                    {kelas.cells.map((cell: any) => {
                      const cls = cell.exception ? 'bg-sky-50 text-sky-700 border-sky-200' : cell.bermasalah > 4 ? 'bg-red-100 text-red-800 border-red-200' : cell.bermasalah > 0 ? 'bg-amber-100 text-amber-800 border-amber-200' : cell.belum_ada_data > 0 ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      return (
                        <td key={cell.jam_ke} className="p-1.5 text-center">
                          <button onClick={() => setSelected({ kelas, cell })} className={`w-full rounded-md border px-2 py-2 text-xs font-bold ${cls}`}>
                            {cell.exception ? 'Event' : cell.bermasalah > 0 ? `${cell.bermasalah} siswa` : cell.belum_ada_data > 0 ? 'Belum data' : 'Aman'}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="rounded-lg border bg-white p-4 dark:bg-slate-900">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold">{selected.kelas.label} - Jam {selected.cell.jam_ke}</p>
              <p className="text-xs text-slate-500">
                {selected.cell.exception
                  ? selected.cell.exception.label
                  : `${selected.cell.bermasalah} siswa bermasalah, ${selected.cell.belum_ada_data} belum ada data`}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setSelected(null)}>Tutup</Button>
          </div>
          {selected.cell.exception ? (
            <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-700">
              {selected.cell.exception.catatan || 'Slot ini dikecualikan dari kewajiban KBM.'}
            </div>
          ) : selected.cell.detail.length > 0 ? (
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {selected.cell.detail.map((d: any) => (
                <div key={`${d.siswa_id}-${d.jam_ke}`} className="rounded-lg border bg-slate-50 p-3 dark:bg-slate-800">
                  <p className="text-xs font-semibold">{d.nama_lengkap}</p>
                  <p className="text-[11px] text-slate-500">{d.nisn || '-'} - {d.nama_mapel || '-'}</p>
                  <div className="mt-2 flex items-center gap-2"><StatusBadge status={d.status} />{d.catatan && <span className="text-[11px] text-amber-700">{d.catatan}</span>}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Tidak ada siswa bermasalah pada sel ini.</p>
          )}
        </div>
      )}
    </div>
  )
}

function TabCetak({ filterOptions, initialTingkat }: { filterOptions: FilterOpt; initialTingkat: string }) {
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)
  const [printKind, setPrintKind] = useState<PrintKind>('monitoring')
  const [catatanMode, setCatatanMode] = useState<'kelas' | 'siswa'>('kelas')
  const [mode, setMode] = useState<Mode>('hari')
  const [absencePeriod, setAbsencePeriod] = useState<AbsencePeriod>('hari')
  const [absenceMonth, setAbsenceMonth] = useState(today().slice(0, 7))
  const [absenceSemester, setAbsenceSemester] = useState(currentSemesterKey())
  // Isi cepat Dari/Sampai dengan satu semester (Per Kelas rentang & Per Siswa).
  const [rangeSemester, setRangeSemester] = useState('')
  const [collectiveStatusCodes, setCollectiveStatusCodes] = useState<PrintStatusCode[]>(DEFAULT_PRINT_STATUS_CODES)
  const [studentStatusCodes, setStudentStatusCodes] = useState<PrintStatusCode[]>(DEFAULT_STUDENT_PRINT_STATUS_CODES)
  const printStatusCodes = printKind === 'siswa' ? studentStatusCodes : collectiveStatusCodes
  const setPrintStatusCodes = printKind === 'siswa' ? setStudentStatusCodes : setCollectiveStatusCodes
  const [printStatusPreferencesLoaded, setPrintStatusPreferencesLoaded] = useState(false)
  const [showPrintStatusOptions, setShowPrintStatusOptions] = useState(false)
  const [monitoringMode, setMonitoringMode] = useState<'bulanan' | 'semester'>('bulanan')
  const [tingkat, setTingkat] = useState(initialTingkat)
  const [kelasId, setKelasId] = useState('')
  // Cakupan cetak: satu kelas atau seluruh kelas pada tingkat terpilih.
  const [cakupan, setCakupan] = useState<'kelas' | 'tingkat'>('kelas')
  const [tanggal, setTanggal] = useState(today())
  const [tglMulai, setTglMulai] = useState(monthStart())
  const [tglSelesai, setTglSelesai] = useState(today())
  const [bulan, setBulan] = useState(String(currentMonth()))
  const [tahun, setTahun] = useState(String(currentYear()))
  const [tahunAjaranStart, setTahunAjaranStart] = useState(String(currentMonth() >= 7 ? currentYear() : currentYear() - 1))
  const [semester, setSemester] = useState<'ganjil' | 'genap'>('ganjil')
  const [siswaKelasId, setSiswaKelasId] = useState('')
  const [siswaList, setSiswaList] = useState<any[]>([])
  const [siswaId, setSiswaId] = useState('')
  const [previewHtml, setPreviewHtml] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [paper, setPaper] = useState<PrintPaper>('F4')
  const [orientation, setOrientation] = useState<PrintOrientation>('portrait')
  const [loading, setLoading] = useState(false)
  const busy = useRef(false)
  const studentRequest = useRef(0)
  const [loadingStudents, setLoadingStudents] = useState(false)
  const isMobile = typeof window !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(window.navigator.userAgent)
  const orientationHint: string | null = printKind === 'monitoring'
    ? (monitoringMode === 'bulanan'
      ? 'Portrait otomatis; kolom nama dipadatkan agar hingga 27 tanggal tetap satu halaman.'
      : 'Landscape otomatis agar nama dan seluruh bulan muat dalam satu lembar.')
    : printKind === 'kelas' && mode === 'hari'
      ? 'Portrait otomatis; satu kelas dicetak dalam satu daftar.'
      : null
  const resolvedOrientation: PrintOrientation = printKind === 'monitoring'
    ? (monitoringMode === 'bulanan' ? 'portrait' : 'landscape')
    : printKind === 'kelas' && mode === 'hari' ? 'portrait' : orientation

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PRINT_STATUS_STORAGE_KEY)
      if (raw) setCollectiveStatusCodes(normalizePrintStatusCodes(JSON.parse(raw)))
    } catch {
      // Abaikan cache yang tidak tersedia atau rusak; gunakan default.
    } finally {
      setPrintStatusPreferencesLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!printStatusPreferencesLoaded) return
    try {
      window.localStorage.setItem(PRINT_STATUS_STORAGE_KEY, JSON.stringify(collectiveStatusCodes))
    } catch {
      // Browser dapat menolak localStorage dalam mode private atau kebijakan tertentu.
    }
  }, [collectiveStatusCodes, printStatusPreferencesLoaded])

  const supportsTingkat = printKind === 'monitoring' || printKind === 'kelas' || printKind === 'tidak-hadir'
    || (printKind === 'catatan-guru' && catatanMode === 'kelas')
  const perTingkat = supportsTingkat && cakupan === 'tingkat'
  const targetKelasId = perTingkat ? undefined : kelasId
  const configKey = JSON.stringify([selectedChoice, cakupan, catatanMode, mode, absencePeriod, absenceMonth, absenceSemester, printStatusCodes, tingkat, kelasId, tanggal, tglMulai, tglSelesai, bulan, tahun, tahunAjaranStart, semester, siswaId, paper, resolvedOrientation])
  useEffect(() => {
    setPreviewHtml(null)
    setError(null)
  }, [configKey])

  const kelasByTingkat = useMemo(() => filterOptions.kelas
    .filter(k => k.tingkat === Number(tingkat))
    .sort((a, b) => KELAS_COLLATOR.compare(a.label, b.label)), [filterOptions.kelas, tingkat])
  const absenceRange = useMemo(() => {
    if (absencePeriod === 'hari') return { start: tanggal, end: tanggal }
    if (absencePeriod === 'minggu') return /^\d{4}-\d{2}-\d{2}$/.test(tanggal) ? weekRange(tanggal) : { start: '', end: '' }
    if (absencePeriod === 'bulan') {
      const [year, month] = absenceMonth.split('-').map(Number)
      return monthRange(year, month)
    }
    if (absencePeriod === 'semester') return semesterKeyRange(absenceSemester)
    return { start: tglMulai, end: tglSelesai }
  }, [absenceMonth, absencePeriod, absenceSemester, tanggal, tglMulai, tglSelesai])
  const printableStatusOptions = printKind === 'tidak-hadir' || printKind === 'catatan-guru'
    ? PRINT_STATUS_OPTIONS.filter(option => ['S', 'I', 'A'].includes(option.code))
    : PRINT_STATUS_OPTIONS
  const printStatusSummary = useMemo(() => {
    const selected = printableStatusOptions.filter(option => printStatusCodes.includes(option.code))
    if (selected.length === printableStatusOptions.length) return 'Semua status'
    return selected.map(option => option.label).join(', ')
  }, [printStatusCodes, printableStatusOptions])
  const togglePrintStatus = (code: PrintStatusCode) => {
    setPrintStatusCodes(current => {
      if (current.includes(code)) {
        const selectedVisibleCount = printableStatusOptions.filter(option => current.includes(option.code)).length
        return selectedVisibleCount <= 1 ? current : current.filter(item => item !== code)
      }
      return [...current, code]
    })
    setPreviewHtml(null)
  }

  const setCatatanPrintMode = (nextMode: 'kelas' | 'siswa') => {
    setCatatanMode(nextMode)
    setPreviewHtml(null)
    setSiswaId('')
    setSiswaList([])
    if (nextMode === 'siswa' && kelasId) void loadSiswa(kelasId)
  }

  const loadSiswa = async (id: string) => {
    const request = ++studentRequest.current
    setSiswaKelasId(id)
    setSiswaId('')
    setSiswaList([])
    setPreviewHtml(null)
    if (!id) {
      setLoadingStudents(false)
      return
    }
    setLoadingStudents(true)
    setError(null)
    try {
      const res = await getSiswaByKelas(id)
      if (request !== studentRequest.current) return
      if (res.error) throw new Error(res.error)
      setSiswaList(res.data || [])
    } catch {
      if (request === studentRequest.current) setError('Gagal memuat daftar siswa. Pilih kelas kembali untuk mencoba lagi.')
    } finally {
      if (request === studentRequest.current) setLoadingStudents(false)
    }
  }

  const load = async () => {
    let nextPrintData: any = null
    if (printKind === 'monitoring') {
      if (monitoringMode === 'bulanan') {
        const yearNum = Number(tahun)
        const monthNum = Number(bulan)
        const range = monthRange(yearNum, monthNum)
        nextPrintData = await getCetakMonitoringSiswa({
          kelasId: targetKelasId,
          tingkat: Number(tingkat),
          mode: 'bulanan',
          tglMulai: range.start,
          tglSelesai: range.end,
          months: [monthNum],
          labelPeriode: `${MONTH_OPTIONS[monthNum - 1]} ${yearNum}`,
        })
      } else {
        const range = semesterRange(Number(tahunAjaranStart), semester)
        nextPrintData = await getCetakMonitoringSiswa({
          kelasId: targetKelasId,
          tingkat: Number(tingkat),
          mode: 'semester',
          tglMulai: range.start,
          tglSelesai: range.end,
          months: range.months,
          labelPeriode: range.label,
        })
      }
    } else if (printKind === 'kelas') {
      nextPrintData = await getCetakRekapKelas({
        mode,
        tanggal,
        tglMulai,
        tglSelesai,
        kelasId: targetKelasId,
        tingkat: Number(tingkat),
      })
    } else if (printKind === 'tidak-hadir') {
      nextPrintData = await getSiswaTidakHadir({
        tglMulai: absenceRange.start,
        tglSelesai: absenceRange.end,
        status: 'SEMUA',
        tingkat: Number(tingkat),
        kelasId: targetKelasId,
      })
    } else if (printKind === 'catatan-guru') {
      nextPrintData = await getCatatanAbsenOlehGuru({
        tglMulai: absenceRange.start,
        tglSelesai: absenceRange.end,
        statuses: printStatusCodes.flatMap(code => {
          if (code === 'S') return ['SAKIT' as const]
          if (code === 'I') return ['IZIN' as const]
          if (code === 'A') return ['ALFA' as const]
          return []
        }),
        tingkat: Number(tingkat),
        kelasId: targetKelasId,
        siswaId: catatanMode === 'siswa' ? siswaId : undefined,
      })
    } else if (siswaId) {
      nextPrintData = await getCetakRekapSiswa(siswaId, tglMulai, tglSelesai)
    }

    const loadError = nextPrintData?.error || nextPrintData?.rekap?.error
    if (loadError) throw new Error(loadError)
    if (!nextPrintData) throw new Error('Data cetak tidak tersedia.')
    return nextPrintData
  }

  const buildDocument = (data: any) => {
    if (printKind === 'siswa') {
      const statusKeys = { H: 'HADIR', S: 'SAKIT', I: 'IZIN', A: 'ALFA', B: 'BOLOS', K: 'PERLU KONFIRMASI WALI', BI: 'BELUM ADA INPUT', BL: 'BELUM_ADA_DATA' } as const
      return buildStudentAttendancePrintHtml({
        result: data.rekap, waliKelas: data.waliKelas, startDate: tglMulai, endDate: tglSelesai,
        statuses: new Set<StudentPrintStatus>(printStatusCodes.map(code => statusKeys[code])),
        paper, orientation: resolvedOrientation, origin: window.location.origin,
      })
    }
    // Render directly from the returned data; no dependency on a preview or React state timing.
    const container = document.createElement('div')
    const root = createRoot(container)
    let body = ''
    try {
      flushSync(() => root.render(
        printKind === 'monitoring' ? <PrintMonitoringSiswa data={data} paper={paper} orientation={resolvedOrientation} selectedStatusCodes={printStatusCodes} />
          : printKind === 'kelas' ? <PrintKelas data={data} mode={mode} tanggal={tanggal} tglMulai={tglMulai} tglSelesai={tglSelesai} paper={paper} orientation={resolvedOrientation} selectedStatusCodes={printStatusCodes} />
            : printKind === 'tidak-hadir' ? <PrintTidakHadir data={data} groupByKelas={perTingkat} tglMulai={absenceRange.start} tglSelesai={absenceRange.end} paper={paper} orientation={resolvedOrientation} selectedStatusCodes={printStatusCodes} />
              : <PrintCatatanAbsenGuru data={data} groupByKelas={perTingkat} tglMulai={absenceRange.start} tglSelesai={absenceRange.end} paper={paper} orientation={resolvedOrientation} selectedStatusCodes={printStatusCodes} />
      ))
      container.querySelectorAll('img').forEach(img => { img.src = new URL(img.getAttribute('src') || '', window.location.origin).href })
      body = container.innerHTML
    } finally {
      root.unmount()
    }
    const title = printChoices.find(choice => choice.id === selectedChoice)?.label || 'Rekap Absensi'
    return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${title}</title><style>
@page { size: ${printDimensions(paper, resolvedOrientation).width}mm ${printDimensions(paper, resolvedOrientation).height}mm; margin: 0; }
html, body { margin: 0; padding: 0; background: #fff; color: #000; }
* { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
.page-break { break-before: page; page-break-before: always; }
thead { display: table-header-group; }
tr { break-inside: avoid; page-break-inside: avoid; }
</style></head><body>${body}</body></html>`
  }

  const handleExcel = async (data: any) => {
    const period = printKind === 'monitoring'
      ? (monitoringMode === 'bulanan' ? `${tahun}-${pad2(Number(bulan))}` : `${tahunAjaranStart}-${semester}`)
      : printKind === 'tidak-hadir' || printKind === 'catatan-guru' ? `${absenceRange.start}_${absenceRange.end}`
      : printKind === 'kelas' && mode === 'hari' ? tanggal : `${tglMulai}_${tglSelesai}`
    await downloadAttendanceWorkbook({
      kind: printKind,
      mode,
      data,
      selectedStatusCodes: printStatusCodes,
      paper,
      orientation: resolvedOrientation,
      groupByKelas: perTingkat,
      filename: printKind === 'catatan-guru'
        ? `catatan-absen-oleh-guru-${perTingkat ? `kelas-${tingkat}` : catatanMode}-${period}`
        : `rekap-absensi-${printKind}${perTingkat ? `-kelas-${tingkat}` : ''}-${period}`,
      periodLabel: printKind === 'monitoring'
        ? (monitoringMode === 'bulanan' ? `${MONTH_OPTIONS[Number(bulan) - 1]} ${tahun}` : semesterRange(Number(tahunAjaranStart), semester).label)
        : printKind === 'tidak-hadir' || printKind === 'catatan-guru' ? `${fmtTgl(absenceRange.start)}${absenceRange.start !== absenceRange.end ? ` s/d ${fmtTgl(absenceRange.end)}` : ''}`
        : printKind === 'kelas' && mode === 'hari' ? fmtTglFull(tanggal) : `${fmtTgl(tglMulai)} s/d ${fmtTgl(tglSelesai)}`,
    })
  }

  const needsStudent = printKind === 'siswa' || (printKind === 'catatan-guru' && catatanMode === 'siswa')
  const ready = Boolean(selectedChoice && (printKind === 'siswa' ? siswaKelasId : perTingkat ? tingkat : kelasId) && (!needsStudent || siswaId))
  const performAction = async (action: 'print' | 'preview' | 'excel') => {
    if (busy.current || loadingStudents || !ready) return
    const range = printKind === 'monitoring'
      ? monitoringMode === 'bulanan' ? monthRange(Number(tahun), Number(bulan)) : semesterRange(Number(tahunAjaranStart), semester)
      : printKind === 'tidak-hadir' || printKind === 'catatan-guru' ? absenceRange
        : printKind === 'kelas' && mode === 'hari' ? { start: tanggal, end: tanggal } : { start: tglMulai, end: tglSelesai }
    if (!range.start || !range.end || range.start > range.end || !/^\d{4}-\d{2}-\d{2}$/.test(range.start) || !/^\d{4}-\d{2}-\d{2}$/.test(range.end)) {
      setError('Pilih periode yang valid. Tanggal akhir harus sama atau setelah tanggal awal.')
      return
    }
    busy.current = true
    setLoading(true)
    setError(null)
    let printWindow: Window | null = null
    try {
      if (action === 'print') printWindow = reserveAttendancePrintWindow()
      const data = await load()
      if (action === 'excel') await handleExcel(data)
      else {
        const html = buildDocument(data)
        if (action === 'preview') setPreviewHtml(html)
        else await printAttendanceDocument(html, printWindow)
      }
    } catch (error) {
      printWindow?.close()
      setError(error instanceof Error ? error.message : 'Gagal memuat data cetak. Silakan coba lagi.')
    } finally {
      busy.current = false
      setLoading(false)
    }
  }
  const printChoices: Array<{ id: string; label: string; description: string; icon: LucideIcon; kind: PrintKind; monitoringMode?: 'bulanan' | 'semester' }> = [
    { id: 'bulanan', label: 'Rekap Bulanan', description: 'Kehadiran seluruh siswa dalam satu kelas selama satu bulan.', icon: CalendarDays, kind: 'monitoring', monitoringMode: 'bulanan' },
    { id: 'semester', label: 'Rekap Semester', description: 'Ringkasan kehadiran siswa per bulan selama satu semester.', icon: CalendarRange, kind: 'monitoring', monitoringMode: 'semester' },
    { id: 'kelas', label: 'Per Kelas', description: 'Rekap siswa sekelas untuk satu hari atau rentang tanggal.', icon: Users, kind: 'kelas' },
    { id: 'siswa', label: 'Per Siswa', description: 'Laporan kehadiran satu siswa lengkap dengan rincian harian.', icon: User, kind: 'siswa' },
    { id: 'tidak-hadir', label: 'Daftar Tidak Hadir', description: 'Daftar siswa sakit, izin, dan alfa pada periode yang dipilih.', icon: UserRoundX, kind: 'tidak-hadir' },
    { id: 'catatan-guru', label: 'Catatan Absen oleh Guru', description: 'Catatan guru saat mengabsen, untuk satu kelas atau satu siswa.', icon: ClipboardList, kind: 'catatan-guru' },
  ]

  if (!selectedChoice) return (
    <section className="space-y-6" aria-labelledby="attendance-print-menu-title">
      <div className="space-y-1 border-b pb-4">
        <h2 id="attendance-print-menu-title" className="text-base font-semibold text-slate-900 dark:text-slate-50 sm:text-lg">Cetak Rekap Absensi</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Pilih dokumen absensi yang akan dicetak.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Jenis cetak">
        {printChoices.map(choice => {
          const Icon = choice.icon
          return (
            <Card key={choice.id} className="group overflow-hidden shadow-none transition-shadow hover:shadow-md">
            <Button type="button" variant="ghost" aria-label={choice.label} aria-describedby={`attendance-print-description-${choice.id}`}
              className="h-full w-full items-start justify-start whitespace-normal rounded-xl p-5 text-left transition-all [&_svg]:size-5 hover:bg-accent/50 active:scale-[0.98]"
              onClick={() => {
                setSelectedChoice(choice.id)
                setPrintKind(choice.kind)
                if (choice.monitoringMode) setMonitoringMode(choice.monitoringMode)
                setOrientation('portrait')
                setCakupan('kelas')
                setKelasId('')
                setSiswaKelasId('')
                setSiswaId('')
                setSiswaList([])
                setPreviewHtml(null)
                setError(null)
                setShowPrintStatusOptions(false)
                if (choice.kind === 'siswa') setStudentStatusCodes([...DEFAULT_STUDENT_PRINT_STATUS_CODES])
                if (choice.kind === 'tidak-hadir' || choice.kind === 'catatan-guru') {
                  setCollectiveStatusCodes(current => {
                    const absent = current.filter(code => ['S', 'I', 'A'].includes(code))
                    return absent.length ? absent : DEFAULT_PRINT_STATUS_CODES
                  })
                }
              }}>
              <span className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 transition-colors group-hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:group-hover:bg-indigo-950">
                  <Icon aria-hidden="true" className="size-5 text-indigo-500 dark:text-indigo-400" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="mb-1 block text-sm font-bold text-card-foreground">{choice.label}</span>
                  <span id={`attendance-print-description-${choice.id}`} className="block text-xs font-normal leading-snug text-muted-foreground">{choice.description}</span>
                </span>
              </span>
            </Button>
            </Card>
          )
        })}
      </div>
    </section>
  )

  const selectedPrint = printChoices.find(choice => choice.id === selectedChoice)!
  return (
    <section className="space-y-6" aria-labelledby="attendance-print-view-title">
      <div className="flex items-center gap-3 border-b pb-4">
        <Button type="button" variant="ghost" size="icon" aria-label="Kembali ke menu cetak" title="Kembali ke menu cetak" disabled={loading || loadingStudents}
          onClick={() => {
            setSelectedChoice(null)
            setPreviewHtml(null)
            setError(null)
            setShowPrintStatusOptions(false)
          }}
          className="shrink-0 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800">
          <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        </Button>
        <div className="min-w-0">
          <h2 id="attendance-print-view-title" className="text-base font-semibold text-slate-900 dark:text-slate-50 sm:text-lg">{selectedPrint.label}</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{selectedPrint.description}</p>
        </div>
      </div>
      <Card className="shadow-none">
        <CardContent className="p-5">
      <fieldset aria-label={`Konfigurasi ${selectedPrint.label}`} disabled={loading || loadingStudents} inert={loading || loadingStudents} className="min-w-0">
        <div className="mb-4 space-y-3 max-sm:[&_input]:w-full max-sm:[&_[role=combobox]]:w-full">
        {(printKind === 'kelas' || printKind === 'catatan-guru' || supportsTingkat) && (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {printKind === 'kelas' && (
            <div role="group" aria-label="Periode rekap kelas" className="flex w-full gap-1 rounded-lg bg-muted p-1 sm:w-auto">
              {([['hari', 'Per Hari'], ['rentang', 'Rentang Tanggal']] as const).map(([value, label]) => (
                <Button key={value} type="button" size="sm" variant={mode === value ? 'secondary' : 'ghost'} aria-pressed={mode === value}
                  onClick={() => { setMode(value); setPreviewHtml(null) }} className="flex-1 sm:flex-none">{label}</Button>
              ))}
            </div>
          )}
          {printKind === 'catatan-guru' && (
            <div role="group" aria-label="Cakupan catatan guru" className="flex w-full gap-1 rounded-lg bg-muted p-1 sm:w-auto">
              {([['kelas', 'Per Kelas'], ['siswa', 'Per Siswa']] as const).map(([value, label]) => (
                <Button key={value} type="button" size="sm" variant={catatanMode === value ? 'secondary' : 'ghost'} aria-pressed={catatanMode === value}
                  onClick={() => setCatatanPrintMode(value)} className="flex-1 sm:flex-none">
                  {label}
                </Button>
              ))}
            </div>
          )}
          {supportsTingkat && (
            <div role="group" aria-label="Cakupan cetak" className="flex w-full gap-1 rounded-lg bg-muted p-1 sm:w-auto">
              {([['kelas', 'Satu Kelas'], ['tingkat', `Semua Kelas ${tingkat}`]] as const).map(([value, label]) => (
                <Button key={value} type="button" size="sm" variant={cakupan === value ? 'secondary' : 'ghost'} aria-pressed={cakupan === value}
                  onClick={() => { setCakupan(value); setPreviewHtml(null) }} className="flex-1 sm:flex-none">
                  {label}
                </Button>
              ))}
            </div>
          )}
        </div>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
          {printKind === 'kelas' || printKind === 'monitoring' || printKind === 'tidak-hadir' || printKind === 'catatan-guru' ? (
            <>
              <div className="w-full sm:w-auto">
                <AngkatanSelect value={tingkat} onChange={(v) => {
                  setTingkat(v)
                  setKelasId('')
                  setSiswaId('')
                  setSiswaList([])
                  setPreviewHtml(null)
                }} options={filterOptions.angkatan} />
              </div>
              {!perTingkat && <div>
                <Label className="text-xs text-slate-500">Kelas</Label>
                <Select value={kelasId} onValueChange={(v) => {
                  setKelasId(v)
                  setPreviewHtml(null)
                  if (printKind === 'catatan-guru') {
                    setSiswaId('')
                    setSiswaList([])
                    if (catatanMode === 'siswa') void loadSiswa(v)
                  }
                }}>
                  <SelectTrigger className="mt-1 h-9 w-[170px] text-sm"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
                  <SelectContent>
                    {kelasByTingkat.map(k => <SelectItem key={k.id} value={k.id}>{k.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>}
              {printKind === 'catatan-guru' && catatanMode === 'siswa' && (
                <div>
                  <Label className="text-xs text-slate-500">Siswa</Label>
                  <Select value={siswaId} onValueChange={(v) => { setSiswaId(v); setPreviewHtml(null) }} disabled={!kelasId}>
                    <SelectTrigger className="mt-1 h-9 w-[210px] text-sm"><SelectValue placeholder="Pilih siswa" /></SelectTrigger>
                    <SelectContent>{siswaList.map(s => <SelectItem key={s.id} value={s.id}>{s.nama_lengkap}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
            </>
          ) : (
            <>
              <KelasSelect value={siswaKelasId} onChange={loadSiswa} kelas={filterOptions.kelas} />
              <div>
                <Label className="text-xs text-slate-500">Siswa</Label>
                <Select value={siswaId} onValueChange={(v) => { setSiswaId(v); setPreviewHtml(null) }}>
                  <SelectTrigger className="mt-1 h-9 min-w-[220px] text-sm"><SelectValue placeholder="Pilih siswa" /></SelectTrigger>
                  <SelectContent>
                    {siswaList.map(s => <SelectItem key={s.id} value={s.id}>{s.nama_lengkap}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
          {printKind === 'monitoring' ? (
            monitoringMode === 'bulanan' ? (
              <>
                <div>
                  <Label className="text-xs text-slate-500">Bulan</Label>
                  <Select value={bulan} onValueChange={(v) => { setBulan(v); setPreviewHtml(null) }}>
                    <SelectTrigger className="mt-1 h-9 w-[135px] text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {MONTH_OPTIONS.map((label, idx) => <SelectItem key={label} value={String(idx + 1)}>{label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs text-slate-500">Tahun</Label><Input type="number" value={tahun} onChange={e => { setTahun(e.target.value); setPreviewHtml(null) }} className="mt-1 h-9 w-[105px] text-sm" /></div>
              </>
            ) : (
              <>
                <div><Label className="text-xs text-slate-500">Awal TA</Label><Input type="number" value={tahunAjaranStart} onChange={e => { setTahunAjaranStart(e.target.value); setPreviewHtml(null) }} className="mt-1 h-9 w-[105px] text-sm" /></div>
                <div>
                  <Label className="text-xs text-slate-500">Semester</Label>
                  <Select value={semester} onValueChange={(v) => { setSemester(v as any); setPreviewHtml(null) }}>
                    <SelectTrigger className="mt-1 h-9 w-[135px] text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ganjil">Ganjil</SelectItem>
                      <SelectItem value="genap">Genap</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )
          ) : printKind === 'tidak-hadir' || printKind === 'catatan-guru' ? (
            <>
              <div>
                <Label className="text-xs text-slate-500">Periode</Label>
                <Select value={absencePeriod} onValueChange={(value) => { setAbsencePeriod(value as AbsencePeriod); setPreviewHtml(null) }}>
                  <SelectTrigger className="mt-1 h-9 w-[145px] text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hari">Per Hari</SelectItem>
                    <SelectItem value="minggu">Per Minggu</SelectItem>
                    <SelectItem value="bulan">Per Bulan</SelectItem>
                    <SelectItem value="semester">Per Semester</SelectItem>
                    <SelectItem value="rentang">Rentang Tanggal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {absencePeriod === 'hari' && (
                <div><Label className="text-xs text-slate-500">Tanggal</Label><Input type="date" value={tanggal} onChange={e => { setTanggal(e.target.value); setPreviewHtml(null) }} className="mt-1 h-9 w-[155px] text-sm" /></div>
              )}
              {absencePeriod === 'minggu' && (
                <div><Label className="text-xs text-slate-500">Tanggal dalam minggu</Label><Input type="date" value={tanggal} onChange={e => { setTanggal(e.target.value); setPreviewHtml(null) }} className="mt-1 h-9 w-[180px] text-sm" /></div>
              )}
              {absencePeriod === 'bulan' && (
                <div><Label className="text-xs text-slate-500">Bulan</Label><Input type="month" value={absenceMonth} onChange={e => { setAbsenceMonth(e.target.value); setPreviewHtml(null) }} className="mt-1 h-9 w-[155px] text-sm" /></div>
              )}
              {absencePeriod === 'semester' && (
                <SemesterSelect value={absenceSemester} onChange={key => { setAbsenceSemester(key); setPreviewHtml(null) }} />
              )}
              {absencePeriod === 'rentang' && (
                <>
                  <div><Label className="text-xs text-slate-500">Dari</Label><Input type="date" value={tglMulai} onChange={e => { setTglMulai(e.target.value); setPreviewHtml(null) }} className="mt-1 h-9 w-[155px] text-sm" /></div>
                  <div><Label className="text-xs text-slate-500">Sampai</Label><Input type="date" value={tglSelesai} onChange={e => { setTglSelesai(e.target.value); setPreviewHtml(null) }} className="mt-1 h-9 w-[155px] text-sm" /></div>
                </>
              )}
            </>
          ) : printKind === 'kelas' && mode === 'hari' ? (
            <div><Label className="text-xs text-slate-500">Tanggal</Label><Input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} className="mt-1 h-9 w-[155px] text-sm" /></div>
          ) : (
            <>
              <SemesterSelect
                label="Isi 1 semester"
                placeholder="Pilih (opsional)"
                value={rangeSemester}
                onChange={key => {
                  const range = semesterKeyRange(key)
                  setRangeSemester(key); setTglMulai(range.start); setTglSelesai(range.end)
                }}
              />
              <div><Label className="text-xs text-slate-500">Dari</Label><Input type="date" value={tglMulai} onChange={e => { setTglMulai(e.target.value); setRangeSemester('') }} className="mt-1 h-9 w-[155px] text-sm" /></div>
              <div><Label className="text-xs text-slate-500">Sampai</Label><Input type="date" value={tglSelesai} onChange={e => { setTglSelesai(e.target.value); setRangeSemester('') }} className="mt-1 h-9 w-[155px] text-sm" /></div>
            </>
          )}
          <div>
            <Label className="text-xs text-slate-500">Kertas</Label>
            <Select value={paper} onValueChange={(v) => setPaper(v as PrintPaper)}>
              <SelectTrigger className="mt-1 h-9 w-[105px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="A4">A4</SelectItem><SelectItem value="F4">F4</SelectItem></SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-slate-500">Orientasi</Label>
            <Select value={resolvedOrientation} onValueChange={(v) => setOrientation(v as PrintOrientation)} disabled={orientationHint !== null}>
              <SelectTrigger className="mt-1 h-9 w-[135px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="portrait">Portrait</SelectItem><SelectItem value="landscape">Landscape</SelectItem></SelectContent>
            </Select>
          </div>
        </div>
        </div>
        <Dialog open={showPrintStatusOptions} onOpenChange={setShowPrintStatusOptions}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Atur Status Cetak</DialogTitle>
            </DialogHeader>
            <p className="text-xs text-slate-500">Status aktif: {printStatusSummary}</p>
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-[11px] text-slate-500">{printKind === 'siswa' ? 'Hanya hari dengan status terpilih yang dicetak.' : 'Status yang tidak dipilih tidak akan ditampilkan sebagai kolom.'}</p>
              <Button type="button" variant="ghost" size="sm" onClick={() => { setPrintStatusCodes(printableStatusOptions.map(option => option.code)); setPreviewHtml(null) }}>Semua</Button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {printableStatusOptions.map(option => (
                <Label key={option.code} htmlFor={`attendance-print-status-${option.code}`} className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs">
                  <Checkbox id={`attendance-print-status-${option.code}`} checked={printStatusCodes.includes(option.code)} onCheckedChange={() => togglePrintStatus(option.code)} />
                  {option.label}
                </Label>
              ))}
            </div>
          </DialogContent>
        </Dialog>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Button type="button" onClick={() => setShowPrintStatusOptions(true)} size="sm" variant="outline" className="w-full sm:w-auto">
            <Settings2 className="mr-1 h-4 w-4" />Status Cetak
          </Button>
          <Button type="button" onClick={() => performAction('print')} disabled={!ready} size="sm" className="w-full bg-indigo-600 text-white hover:bg-indigo-700 sm:w-auto">
            <Printer className="mr-1 h-4 w-4" />{isMobile ? 'Simpan PDF' : 'Cetak'}
          </Button>
          <Button type="button" onClick={() => performAction('preview')} disabled={!ready} size="sm" variant="outline" className="w-full sm:w-auto">
            <Search className="mr-1 h-4 w-4" />Pratinjau
          </Button>
          <Button type="button" onClick={() => performAction('excel')} disabled={!ready} size="sm" variant="outline" className="w-full sm:w-auto">
            <FileSpreadsheet className="mr-1 h-4 w-4" />Download Excel
          </Button>
        </div>
      </fieldset>
        </CardContent>
      </Card>
      {(loading || loadingStudents) && <p role="status" className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />{loadingStudents ? 'Memuat daftar siswa...' : 'Menyiapkan dokumen...'}</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {previewHtml && <div className="space-y-2 rounded-lg border bg-white p-3">
        <h3 className="text-sm font-semibold text-slate-800">Pratinjau cetakan</h3>
        <iframe title="Pratinjau cetakan absensi" srcDoc={previewHtml} sandbox="allow-same-origin" className="h-[70vh] w-full rounded border bg-white" />
      </div>}
    </section>
  )
}

const KELAS_COLLATOR = new Intl.Collator('id', { numeric: true, sensitivity: 'base' })

/** Kelompokkan baris per kelas mengikuti urutan alami kelas dari server (10-1, 10-2, ..., 10-10). */
function groupRowsByKelas(rows: any[], kelasOrder: string[] | undefined) {
  const groups = new Map<string, any[]>()
  for (const label of kelasOrder || []) groups.set(label, [])
  for (const row of rows) {
    const label = row.kelas_label || '-'
    if (!groups.has(label)) groups.set(label, [])
    groups.get(label)!.push(row)
  }
  return Array.from(groups.entries())
    .filter(([, items]) => items.length > 0)
    .sort(([a], [b]) => KELAS_COLLATOR.compare(a, b))
}

type GroupedPrintPage = { kelasLabel: string | null; rows: any[]; groupRows: any[]; pageInGroup: number; pagesInGroup: number; offset: number }

/** Pecah baris menjadi halaman; bila per tingkat, tiap kelas mulai di halaman baru dengan nomor urut sendiri. */
function paginateRows(rows: any[], perPage: number, groupByKelas: boolean, kelasOrder?: string[]): GroupedPrintPage[] {
  const groups: Array<[string | null, any[]]> = groupByKelas ? groupRowsByKelas(rows, kelasOrder) : [[null, rows]]
  if (groups.length === 0) groups.push([null, []])
  return groups.flatMap(([kelasLabel, groupRows]) => {
    const pagesInGroup = Math.max(1, Math.ceil(groupRows.length / perPage))
    return Array.from({ length: pagesInGroup }, (_, pageInGroup) => ({
      kelasLabel, groupRows, pageInGroup, pagesInGroup, offset: pageInGroup * perPage,
      rows: groupRows.slice(pageInGroup * perPage, (pageInGroup + 1) * perPage),
    }))
  })
}

function absentSummary(rows: any[]) {
  return rows.reduce((total: Record<string, number>, row: any) => {
    total.total += 1
    const code = attendanceStatusCode(row.status)
    if (code === 'S') total.sakit += 1
    if (code === 'I') total.izin += 1
    if (code === 'A') total.alfa += 1
    return total
  }, { total: 0, sakit: 0, izin: 0, alfa: 0 })
}

const PRINT_FONT = '"Book Antiqua", "Palatino Linotype", Palatino, "Times New Roman", serif'
const PRINT_BORDER = '0.6pt solid #000'

const ATTENDANCE_CODES = ['H', 'S', 'I', 'A', 'B', 'K', 'BI', 'BL'] as const

function compactStatusTotals(totals: Record<string, number> | undefined, selectedStatusCodes: PrintStatusCode[]) {
  return ATTENDANCE_CODES
    .filter(code => selectedStatusCodes.includes(code))
    .map(code => `${code}:${totals?.[code] || 0}`)
    .join(' ')
}

function printStatusCount(row: Record<string, any>, code: PrintStatusCode) {
  switch (code) {
    case 'H': return row.hadir ?? 0
    case 'S': return row.sakit ?? 0
    case 'I': return row.izin ?? 0
    case 'A': return row.alfa ?? 0
    case 'B': return row.bolos ?? row.parsial ?? 0
    case 'K': return row.perlu_konfirmasi_wali ?? 0
    case 'BI': return row.belum_ada_input ?? 0
    case 'BL': return row.belum_ada_data ?? 0
  }
}

function printablePageStyle(paper: PrintPaper, orientation: PrintOrientation) {
  const dimensions = printDimensions(paper, orientation)
  return {
    width: `${dimensions.width}mm`,
    minHeight: `${dimensions.height}mm`,
    padding: '8mm 7mm 10mm 7mm',
    boxSizing: 'border-box' as const,
    backgroundColor: '#fff',
    color: '#000',
  }
}

function PrintMonitoringSiswa({ data, paper, orientation, selectedStatusCodes }: {
  data: any
  paper: PrintPaper
  orientation: PrintOrientation
  selectedStatusCodes: PrintStatusCode[]
}) {
  if (data?.error) {
    return <div style={{ color: '#b91c1c', fontSize: 12 }}>{data.error}</div>
  }
  const sections = data.sections || []
  // Rekap bulanan memakai portrait dan maksimal 27 tanggal per halaman.
  const maxDates = 27
  const pages = sections.flatMap((section: any) => {
    if (section.mode !== 'bulanan' || (section.dates || []).length <= maxDates) return [section]
    const dates = section.dates || []
    const result: any[] = []
    for (let start = 0; start < dates.length; start += maxDates) {
      const pageDates = dates.slice(start, start + maxDates)
      const dateSet = new Set(pageDates)
      result.push({
        ...section,
        labelPeriode: `${section.labelPeriode} (${start + 1}-${Math.min(start + maxDates, dates.length)})`,
        dates: pageDates,
        rows: (section.rows || []).map((row: any) => {
          const cells = (row.cells || []).filter((cell: any) => dateSet.has(cell.tanggal))
          const totals = Object.fromEntries(ATTENDANCE_CODES.map(code => [code, cells.filter((cell: any) => cell.mark === code).length]))
          return { ...row, cells, totals }
        }),
      })
    }
    return result
  })
  return (
    <>
      {pages.map((section: any, idx: number) => (
        <MonitoringPrintPage key={`${section.kelas?.id || 'kelas'}-${idx}`} section={section} pageBreak={idx > 0} paper={paper} orientation={orientation} selectedStatusCodes={selectedStatusCodes} />
      ))}
    </>
  )
}

function MonitoringPrintPage({ section, pageBreak, paper, orientation, selectedStatusCodes }: {
  section: any
  pageBreak: boolean
  paper: PrintPaper
  orientation: PrintOrientation
  selectedStatusCodes: PrintStatusCode[]
}) {
  const mode = section.mode as 'bulanan' | 'semester'
  const rows = section.rows || []
  const dates = section.dates || []
  const months = section.months || []
  const namaKelas = section.kelas?.label || '-'
  const title = `REKAP ABSENSI KELAS ${namaKelas}`
  const selectedStatusOptions = getSelectedPrintStatusOptions(selectedStatusCodes)
  const selectedStatusColumnCount = Math.max(selectedStatusOptions.length, 1)
  const subtitle = mode === 'bulanan'
    ? `BULAN ${String(section.labelPeriode || '').toUpperCase()}`
    : String(section.labelPeriode || '').toUpperCase()
  const dateColWidth = orientation === 'portrait'
    ? (paper === 'F4' ? '3.5mm' : '3.3mm')
    : (paper === 'F4' ? '3.6mm' : '3mm')
  const nameColWidth = orientation === 'portrait' ? '60mm' : '90mm'

  return (
    <div
      className={pageBreak ? 'page-break' : ''}
      style={{
        ...printablePageStyle(paper, orientation),
        fontFamily: PRINT_FONT,
        fontSize: '8pt',
        pageBreakBefore: pageBreak ? 'always' : 'auto',
      }}
    >
      <div style={{ width: '165mm', maxWidth: '100%', margin: '0 auto 5pt' }}>
        <img src="/kopsurat.png" alt="Kop Surat" style={{ width: '100%', display: 'block' }} />
      </div>

      <div style={{ textAlign: 'center', marginBottom: '5pt', lineHeight: 1.35 }}>
        <div style={{ fontSize: '11pt', fontWeight: 700 }}>{title}</div>
        <div style={{ fontSize: '10pt', fontWeight: 700 }}>{subtitle}</div>
      </div>

      {mode === 'bulanan' ? (
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontFamily: PRINT_FONT }}>
          <colgroup>
            <col style={{ width: '18pt' }} />
            <col style={{ width: '42pt' }} />
            <col style={{ width: nameColWidth }} />
            <col style={{ width: '18pt' }} />
            {dates.map((tanggal: string) => <col key={tanggal} style={{ width: dateColWidth }} />)}
            {selectedStatusOptions.length > 0
              ? selectedStatusOptions.map(option => <col key={option.code} style={{ width: option.code.length === 1 ? '17pt' : '20pt' }} />)
              : <col />}
          </colgroup>
          <thead>
            <tr>
              <th rowSpan={2} style={printTh}>Urut</th>
              <th rowSpan={2} style={printTh}>NIS</th>
              <th rowSpan={2} style={{ ...printTh, letterSpacing: '2pt' }}>Nama</th>
              <th rowSpan={2} style={printTh}>JK</th>
              <th colSpan={dates.length || 1} style={printTh}>Tanggal</th>
              <th colSpan={selectedStatusColumnCount} style={printTh}>Jumlah</th>
            </tr>
            <tr>
              {dates.length > 0
                ? dates.map((tanggal: string) => <th key={tanggal} style={{ ...printTh, fontSize: '7pt', padding: '1pt 0' }}>{Number(tanggal.slice(8, 10))}</th>)
                : <th style={printTh}>-</th>}
              {selectedStatusOptions.length > 0
                ? selectedStatusOptions.map(option => <th key={option.code} style={printTh}>{option.code}</th>)
                : <th style={printTh}>-</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row: any) => (
              <tr key={row.siswa_id} style={{ height: '16pt' }}>
                <td style={{ ...printTd, textAlign: 'center' }}>{row.urut}</td>
                <td style={{ ...printTd, textAlign: 'center' }}>{row.nis}</td>
                <td style={{ ...printTd, fontSize: '8pt', paddingLeft: '4pt' }}>{formatNamaCetak(row.nama_lengkap)}</td>
                <td style={{ ...printTd, textAlign: 'center' }}>{row.jenis_kelamin}</td>
                {(row.cells || []).map((cell: any) => <td key={cell.tanggal} style={{ ...printTd, textAlign: 'center' }}>{selectedStatusCodes.includes(cell.mark) ? cell.mark : ''}</td>)}
                {dates.length === 0 && <td style={printTd} />}
                {selectedStatusOptions.length > 0
                  ? selectedStatusOptions.map(option => <td key={option.code} style={{ ...printTd, textAlign: 'center' }}>{row.totals?.[option.code] || 0}</td>)
                  : <td style={{ ...printTd, textAlign: 'center' }}>-</td>}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <SemesterClassTable section={section} paper={paper} orientation={orientation} selectedStatusCodes={selectedStatusCodes} />
      )}

      <div style={{ marginTop: '5pt', fontSize: '7pt' }}>
        Legenda: {selectedStatusLegend(selectedStatusCodes)}.
      </div>

      <div style={{ marginTop: '8pt', display: 'flex', justifyContent: 'space-between', fontSize: '8pt' }}>
        <span>Dicetak pada: {printedAtLabel()}</span>
        <span>Wali Kelas: {section.kelas?.wali_kelas_nama ? formatNamaCetak(section.kelas.wali_kelas_nama) : '................................'}</span>
      </div>
    </div>
  )
}

function SemesterClassTable({ section, paper, orientation, selectedStatusCodes }: {
  section: any
  paper: PrintPaper
  orientation: PrintOrientation
  selectedStatusCodes: PrintStatusCode[]
}) {
  const rows = section.rows || []
  const months = section.months || []
  const codes = getSelectedPrintStatusOptions(selectedStatusCodes).map(option => option.code)
  const n = Math.max(codes.length, 1)
  const startYear = Number(String(section.tglMulai || '').slice(0, 4)) || currentYear()
  const startMonth = Number(String(section.tglMulai || '').slice(5, 7)) || 1
  const isFuture = (month: number) => `${month < startMonth ? startYear + 1 : startYear}-${pad2(month)}-01` > today()

  // Lebar kolom angka disesuaikan jumlah status agar kolom nama tetap lega (min. 45 mm).
  const contentWidth = printDimensions(paper, orientation).width - 14
  const codeWidth = Math.max(3.4, Math.min(8, (contentWidth - 31 - 45) / ((months.length + 1) * n)))
  const cellFont = codeWidth >= 7 ? '7.5pt' : codeWidth >= 5.5 ? '6.5pt' : '5.5pt'
  const numCell = { ...printTd, textAlign: 'center' as const, fontSize: cellFont, padding: '1pt 0' }
  const head = { ...printTh, fontSize: '7pt', padding: '1pt 0' }

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontFamily: PRINT_FONT }}>
      <colgroup>
        <col style={{ width: '8mm' }} />
        <col style={{ width: '16mm' }} />
        <col />
        <col style={{ width: '7mm' }} />
        {Array.from({ length: (months.length + 1) * n }, (_, i) => <col key={i} style={{ width: `${codeWidth}mm` }} />)}
      </colgroup>
      <thead>
        <tr>
          <th rowSpan={2} style={printTh}>Urut</th>
          <th rowSpan={2} style={printTh}>NIS</th>
          <th rowSpan={2} style={{ ...printTh, letterSpacing: '2pt' }}>Nama</th>
          <th rowSpan={2} style={printTh}>JK</th>
          {months.map((month: any) => (
            <th key={month.month} colSpan={n} style={{ ...head, backgroundColor: isFuture(month.month) ? '#e5e7eb' : '#fff' }}>{month.label}</th>
          ))}
          <th colSpan={n} style={{ ...head, fontSize: '7.5pt' }}>TOTAL</th>
        </tr>
        <tr>
          {[...months, { month: 0 }].flatMap((month: any) => codes.map(code => (
            <th key={`${month.month}-${code}`} style={{ ...head, backgroundColor: month.month && isFuture(month.month) ? '#e5e7eb' : '#fff' }}>{code}</th>
          )))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row: any) => (
          <tr key={row.siswa_id} style={{ height: '14pt' }}>
            <td style={{ ...printTd, textAlign: 'center' }}>{row.urut}</td>
            <td style={{ ...printTd, textAlign: 'center' }}>{row.nis}</td>
            <td style={{ ...printTd, fontSize: '8pt', paddingLeft: '4pt' }}>{formatNamaCetak(row.nama_lengkap)}</td>
            <td style={{ ...printTd, textAlign: 'center' }}>{row.jenis_kelamin}</td>
            {(row.monthTotals || []).flatMap((item: any) => codes.map(code => (
              <td key={`${item.month}-${code}`} style={{ ...numCell, backgroundColor: isFuture(item.month) ? '#f3f4f6' : undefined }}>
                {isFuture(item.month) || !item[code] ? '' : item[code]}
              </td>
            )))}
            {codes.map(code => <td key={`total-${code}`} style={{ ...numCell, fontWeight: 700 }}>{row.semesterTotal?.[code] || 0}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function DailyClassTable({ section, selectedStatusCodes }: { section: any; selectedStatusCodes: PrintStatusCode[] }) {
  const rows: any[] = section.rows || []
  if (rows.length === 0) {
    const reason = section.calendarStatus?.reason
    return (
      <p style={{ border: PRINT_BORDER, padding: '10pt', fontSize: '10pt', textAlign: 'center' }}>
        {section.error || `Tidak ada kegiatan belajar pada tanggal ini${reason ? ` (${reason})` : ''}.`}
      </p>
    )
  }
  const counts = new Map<string, number>()
  for (const row of rows) counts.set(attendanceStatusCode(row.status_harian), (counts.get(attendanceStatusCode(row.status_harian)) || 0) + 1)
  const summary = PRINT_STATUS_OPTIONS
    .filter(option => ['H', 'S', 'I', 'A'].includes(option.code) || (counts.get(option.code) || 0) > 0)
    .map(option => `${option.label} ${counts.get(option.code) || 0}`)
    .join('  ·  ')
  const th = { ...printTh, fontSize: '9pt', padding: '3pt', backgroundColor: '#eee' }
  const td = { ...printTd, fontSize: '9pt', padding: '2pt 4pt', whiteSpace: 'normal' as const }

  return (
    <>
      <p style={{ marginBottom: '6pt', fontSize: '9.5pt' }}>Jumlah siswa {rows.length}  ·  {summary}</p>
      <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontFamily: PRINT_FONT }}>
        <colgroup>
          <col style={{ width: '24pt' }} /><col style={{ width: '34%' }} /><col style={{ width: '70pt' }} /><col style={{ width: '70pt' }} /><col />
        </colgroup>
        <thead>
          <tr>{['No', 'Nama Siswa', 'NISN', 'Status', 'Keterangan'].map(h => <th key={h} style={th}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const shown = isSelectedPrintStatus(row.status_harian, selectedStatusCodes)
            return (
              <tr key={row.siswa_id}>
                <td style={{ ...td, textAlign: 'center' }}>{i + 1}</td>
                <td style={{ ...td, whiteSpace: 'nowrap', overflow: 'hidden' }}>{formatNamaCetak(row.nama_lengkap)}</td>
                <td style={{ ...td, textAlign: 'center' }}>{row.nisn || '-'}</td>
                <td style={{ ...td, textAlign: 'center' }}>{shown ? attendanceStatusLabel(row.status_harian) : ''}</td>
                <td style={td}>{shown ? row.keterangan || '' : ''}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

const printTh = {
  border: PRINT_BORDER,
  padding: '1.5pt 1pt',
  fontFamily: PRINT_FONT,
  fontSize: '8pt',
  fontWeight: 700,
  textAlign: 'center' as const,
  verticalAlign: 'middle' as const,
  lineHeight: 1.05,
  backgroundColor: '#fff',
}

const printTd = {
  border: PRINT_BORDER,
  padding: '1pt 1.5pt',
  fontFamily: PRINT_FONT,
  fontSize: '8pt',
  verticalAlign: 'middle' as const,
  lineHeight: 1.05,
  overflow: 'hidden',
  whiteSpace: 'nowrap' as const,
  fontWeight: 400,
}

function PrintHeader({ title, subtitle, orientation }: { title: string; subtitle: string; orientation: PrintOrientation }) {
  return (
    <div>
      <img
        src="/kopsurat.png"
        alt="Kop Surat"
        style={{
          width: orientation === 'landscape' ? '165mm' : '100%',
          maxWidth: '100%',
          display: 'block',
          margin: orientation === 'landscape' ? '0 auto 12px' : '0 0 12px',
        }}
      />
      <div style={{ textAlign: 'center', marginBottom: 12 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, textTransform: 'uppercase', margin: 0 }}>{title}</h2>
        <p style={{ fontSize: 12, margin: '4px 0', color: '#444' }}>{subtitle}</p>
      </div>
    </div>
  )
}

function PrintKelas({ data, mode, tanggal, tglMulai, tglSelesai, paper, orientation, selectedStatusCodes }: any) {
  const sections = data.sections || []
  const pages = sections
  return (
    <>
      {pages.map((section: any, idx: number) => (
        <div key={`${section.kelas?.id || 'kelas'}-${idx}`} className={idx > 0 ? 'page-break' : ''} style={printablePageStyle(paper, orientation)}>
          <PrintHeader
            title="Rekap Absensi Siswa Per Kelas"
            subtitle={`Kelas ${section.kelas?.label || '-'} | ${mode === 'hari' ? fmtTglFull(tanggal) : `${fmtTgl(tglMulai)} s/d ${fmtTgl(tglSelesai)}`}${section.slotPart ? ` | ${section.slotPart}` : ''}`}
            orientation={orientation}
          />
          {mode === 'hari' ? (
            <DailyClassTable section={section} selectedStatusCodes={selectedStatusCodes} />
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
              <thead>
                <tr>
                  {[
                    'No', 'Nama Siswa', 'NISN', 'Hari Efektif',
                    ...getSelectedPrintStatusOptions(selectedStatusCodes).map(option => option.label),
                    'Kehadiran',
                  ].map(h => (
                    <th key={h} style={{ border: '1px solid #000', padding: 4, background: '#eee' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(section.rows || []).map((row: any, i: number) => (
                  <tr key={row.siswa_id}>
                    <td style={{ border: '1px solid #000', padding: 4, textAlign: 'center' }}>{i + 1}</td>
                    <td style={{ border: '1px solid #000', padding: 4 }}>{formatNamaCetak(row.nama_lengkap)}</td>
                    <td style={{ border: '1px solid #000', padding: 4 }}>{row.nisn || '-'}</td>
                    <td style={{ border: '1px solid #000', padding: 4, textAlign: 'center' }}>{row.total_hari_efektif}</td>
                    {getSelectedPrintStatusOptions(selectedStatusCodes).map(option => (
                      <td key={option.code} style={{ border: '1px solid #000', padding: 4, textAlign: 'center' }}>
                        {printStatusCount(row, option.code)}
                      </td>
                    ))}
                    <td style={{ border: '1px solid #000', padding: 4, textAlign: 'center' }}>{row.persentase_hadir}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p style={{ marginTop: 6, fontSize: 9 }}>Legenda: {selectedStatusLegend(selectedStatusCodes)}.</p>
          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 10, breakInside: 'avoid' }}>
            <span style={{ fontSize: 9 }}>Dicetak pada {printedAtLabel()}</span>
            {mode === 'hari' && (
              <div style={{ textAlign: 'center' }}>
                <div>Wali Kelas,</div>
                <div style={{ height: '36pt' }} />
                <div style={{ fontWeight: 700, borderTop: '1pt solid #000', paddingTop: 2 }}>{section.kelas?.wali_kelas_nama ? section.kelas.wali_kelas_nama : '................................'}</div>
              </div>
            )}
          </div>
        </div>
      ))}
    </>
  )
}

function PrintTidakHadir({ data, groupByKelas = false, tglMulai, tglSelesai, paper, orientation, selectedStatusCodes }: {
  data: any
  groupByKelas?: boolean
  tglMulai: string
  tglSelesai: string
  paper: PrintPaper
  orientation: PrintOrientation
  selectedStatusCodes: PrintStatusCode[]
}) {
  if (data?.error) return <div style={{ color: '#b91c1c', fontSize: 12 }}>{data.error}</div>

  const rows = (data?.data || []).filter((row: any) => isSelectedPrintStatus(row.status, selectedStatusCodes))
  const perPage = orientation === 'landscape' ? 25 : 20
  const pages = paginateRows(rows, perPage, groupByKelas, data?.kelasOrder)
  const statusLabel = selectedStatusLegend(selectedStatusCodes)
  const periode = `${fmtTgl(tglMulai)}${tglMulai !== tglSelesai ? ` s/d ${fmtTgl(tglSelesai)}` : ''}`
  const summaryItemsFor = (groupRows: any[]): Array<{ label: string; value: number }> => {
    const summary = absentSummary(groupRows)
    return [
      { label: 'Total kejadian', value: summary.total || 0 },
      ...[
        { code: 'S' as PrintStatusCode, label: 'Sakit', value: summary.sakit || 0 },
        { code: 'I' as PrintStatusCode, label: 'Izin', value: summary.izin || 0 },
        { code: 'A' as PrintStatusCode, label: 'Alfa', value: summary.alfa || 0 },
      ].filter(item => selectedStatusCodes.includes(item.code)),
    ]
  }

  return (
    <>
      {pages.map((page, pageIndex) => {
        const pageRows = page.rows
        return (
        <div key={pageIndex} className={pageIndex > 0 ? 'page-break' : ''} style={printablePageStyle(paper, orientation)}>
          <PrintHeader
            title="Daftar Siswa Tidak Hadir"
            subtitle={`${page.kelasLabel ? `Kelas ${page.kelasLabel} | ` : ''}${periode} | Status: ${statusLabel}${page.pagesInGroup > 1 ? ` | Halaman ${page.pageInGroup + 1}/${page.pagesInGroup}` : ''}`}
            orientation={orientation}
          />
          {page.pageInGroup === 0 && (
            <div style={{ display: 'flex', gap: '8pt', marginBottom: '10pt', fontSize: '9pt' }}>
              {summaryItemsFor(page.groupRows).map(item => (
                <div key={item.label} style={{ border: PRINT_BORDER, padding: '4pt 8pt', minWidth: '62pt' }}>
                  <div style={{ fontSize: '7pt' }}>{item.label}</div>
                  <div style={{ fontWeight: 700, fontSize: '12pt', lineHeight: 1.1 }}>{item.value}</div>
                </div>
              ))}
            </div>
          )}
          {pageRows.length > 0 ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: '9pt' }}>
              <colgroup>
                <col style={{ width: '28pt' }} />
                <col style={{ width: '68pt' }} />
                <col style={{ width: '25%' }} />
                <col style={{ width: '55pt' }} />
                <col style={{ width: '72pt' }} />
                <col style={{ width: '55pt' }} />
                <col />
              </colgroup>
              <thead>
                <tr>
                  {['No', 'Tanggal', 'Nama Siswa', 'Kelas', 'NISN', 'Status', 'Keterangan'].map(header => (
                    <th key={header} style={{ ...printTh, padding: '4pt 3pt', backgroundColor: '#eee' }}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row: any, index: number) => (
                  <tr key={`${row.siswa_id}-${row.tanggal}`}>
                    <td style={{ ...printTd, textAlign: 'center' }}>{page.offset + index + 1}</td>
                    <td style={{ ...printTd, textAlign: 'center', whiteSpace: 'normal' }}>{fmtTgl(row.tanggal)}<br /><span style={{ fontSize: '7pt' }}>{row.hariNama}</span></td>
                    <td style={{ ...printTd, whiteSpace: 'normal' }}>{formatNamaCetak(row.nama_lengkap)}</td>
                    <td style={{ ...printTd, textAlign: 'center', whiteSpace: 'normal' }}>{row.kelas_label}</td>
                    <td style={{ ...printTd, textAlign: 'center' }}>{row.nisn || '-'}</td>
                    <td style={{ ...printTd, textAlign: 'center' }}>{attendanceStatusLabel(row.status)}</td>
                    <td style={{ ...printTd, whiteSpace: 'normal' }}>{row.keterangan || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ border: PRINT_BORDER, padding: '10pt', fontSize: '10pt', textAlign: 'center' }}>Tidak ada data siswa tidak hadir pada periode dan status yang dipilih.</p>
          )}
          <div style={{ marginTop: '18pt', display: 'flex', justifyContent: 'space-between', fontSize: '9pt' }}>
            <span>Dicetak pada: {printedAtLabel()}</span>
            <span>Mengetahui, Wali Kelas / Petugas</span>
          </div>
        </div>
        )
      })}
    </>
  )
}

function PrintCatatanAbsenGuru({ data, groupByKelas = false, tglMulai, tglSelesai, paper, orientation, selectedStatusCodes }: {
  data: any
  groupByKelas?: boolean
  tglMulai: string
  tglSelesai: string
  paper: PrintPaper
  orientation: PrintOrientation
  selectedStatusCodes: PrintStatusCode[]
}) {
  if (data?.error) return <div style={{ color: '#b91c1c', fontSize: 12 }}>{data.error}</div>

  const rows = (data?.data || []).filter((row: any) => isSelectedPrintStatus(row.status, selectedStatusCodes))
  const isPerSiswa = data?.scope?.mode === 'siswa'
  const perPage = orientation === 'landscape' ? 18 : 12
  const pages = paginateRows(rows, perPage, groupByKelas && !isPerSiswa, data?.kelasOrder)
  const scopeLabelFor = (kelasLabel: string | null) => isPerSiswa ? 'Per Siswa' : `Per Kelas: ${kelasLabel || data?.scope?.kelas_label || '-'}`
  const periode = `${fmtTgl(tglMulai)}${tglMulai !== tglSelesai ? ` s/d ${fmtTgl(tglSelesai)}` : ''}`
  const summaryItemsFor = (groupRows: any[]) => {
    const summary = absentSummary(groupRows)
    return [
      { code: null, label: 'Total catatan', value: summary.total },
      { code: 'S', label: 'Sakit', value: summary.sakit },
      { code: 'I', label: 'Izin', value: summary.izin },
      { code: 'A', label: 'Alfa', value: summary.alfa },
    ].filter(item => item.code === null || selectedStatusCodes.includes(item.code as PrintStatusCode))
  }

  return (
    <>
      {pages.map((page, pageIndex) => {
        const pageRows = page.rows
        return (
        <div key={pageIndex} className={pageIndex > 0 ? 'page-break' : ''} style={printablePageStyle(paper, orientation)}>
          <PrintHeader
            title="Catatan Absen oleh Guru"
            subtitle={`${scopeLabelFor(page.kelasLabel)} | ${periode} | Status: ${selectedStatusLegend(selectedStatusCodes)}${page.pagesInGroup > 1 ? ` | Halaman ${page.pageInGroup + 1}/${page.pagesInGroup}` : ''}`}
            orientation={orientation}
          />
          {isPerSiswa && pageIndex === 0 && (
            <table style={{ marginBottom: '10pt', borderCollapse: 'collapse', fontSize: '9pt' }}>
              <tbody>
                <tr><td style={{ padding: '1.5pt 10pt 1.5pt 0' }}>Nama Siswa</td><td style={{ padding: '1.5pt 0', fontWeight: 700 }}>: {formatNamaCetak(data.scope.siswa?.nama_lengkap)}</td></tr>
                <tr><td style={{ padding: '1.5pt 10pt 1.5pt 0' }}>Kelas</td><td style={{ padding: '1.5pt 0' }}>: {data.scope.kelas_label || '-'}</td></tr>
                <tr><td style={{ padding: '1.5pt 10pt 1.5pt 0' }}>NISN</td><td style={{ padding: '1.5pt 0' }}>: {data.scope.siswa?.nisn || '-'}</td></tr>
              </tbody>
            </table>
          )}
          {page.pageInGroup === 0 && (
            <div style={{ display: 'flex', gap: '8pt', marginBottom: '10pt', fontSize: '9pt' }}>
              {summaryItemsFor(page.groupRows).map(item => (
                <div key={item.label} style={{ border: PRINT_BORDER, padding: '4pt 8pt', minWidth: '62pt' }}>
                  <div style={{ fontSize: '7pt' }}>{item.label}</div>
                  <div style={{ fontWeight: 700, fontSize: '12pt', lineHeight: 1.1 }}>{item.value}</div>
                </div>
              ))}
            </div>
          )}
          {pageRows.length > 0 ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: orientation === 'landscape' ? '8pt' : '7pt' }}>
              <colgroup>
                <col style={{ width: '24pt' }} />
                <col style={{ width: isPerSiswa ? '62pt' : '58pt' }} />
                {!isPerSiswa && <col style={{ width: '14%' }} />}
                {!isPerSiswa && <col style={{ width: '48pt' }} />}
                {!isPerSiswa && <col style={{ width: '62pt' }} />}
                <col style={{ width: '44pt' }} />
                <col style={{ width: isPerSiswa ? '17%' : '12%' }} />
                <col style={{ width: '38pt' }} />
                <col style={{ width: isPerSiswa ? '20%' : '13%' }} />
                <col />
              </colgroup>
              <thead>
                <tr>
                  {['No', 'Tanggal', ...(!isPerSiswa ? ['Nama Siswa', 'Kelas', 'NISN'] : []), 'Status', 'Mata Pelajaran', 'Jam', 'Guru Penginput', 'Catatan'].map(header => (
                    <th key={header} style={{ ...printTh, padding: '3pt 2pt', backgroundColor: '#eee' }}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row: any, index: number) => (
                  <tr key={row.id || `${row.siswa_id}-${row.tanggal}-${row.jam_ke_mulai}`}>
                    <td style={{ ...printTd, textAlign: 'center' }}>{page.offset + index + 1}</td>
                    <td style={{ ...printTd, textAlign: 'center', whiteSpace: 'normal' }}>{fmtTgl(row.tanggal)}{!isPerSiswa && <><br /><span style={{ fontSize: '6pt' }}>{row.hariNama}</span></>}</td>
                    {!isPerSiswa && <td style={{ ...printTd, whiteSpace: 'normal' }}>{formatNamaCetak(row.nama_lengkap)}</td>}
                    {!isPerSiswa && <td style={{ ...printTd, textAlign: 'center', whiteSpace: 'normal' }}>{row.kelas_label}</td>}
                    {!isPerSiswa && <td style={{ ...printTd, textAlign: 'center' }}>{row.nisn || '-'}</td>}
                    <td style={{ ...printTd, textAlign: 'center' }}>{attendanceStatusLabel(row.status)}</td>
                    <td style={{ ...printTd, whiteSpace: 'normal' }}>{row.nama_mapel || '-'}</td>
                    <td style={{ ...printTd, textAlign: 'center' }}>{row.jam_ke_mulai === row.jam_ke_selesai ? row.jam_ke_mulai : `${row.jam_ke_mulai}-${row.jam_ke_selesai}`}</td>
                    <td style={{ ...printTd, whiteSpace: 'normal' }}>{formatNamaCetak(row.guru_nama)}</td>
                    <td style={{ ...printTd, whiteSpace: 'normal' }}>{row.catatan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ border: PRINT_BORDER, padding: '10pt', fontSize: '10pt', textAlign: 'center' }}>Tidak ada catatan absen oleh guru pada periode dan status yang dipilih.</p>
          )}
          <div style={{ marginTop: '18pt', display: 'flex', justifyContent: 'space-between', fontSize: '9pt' }}>
            <span>Dicetak pada: {printedAtLabel()}</span>
            <span>Mengetahui, Wali Kelas / Petugas</span>
          </div>
        </div>
        )
      })}
    </>
  )
}
