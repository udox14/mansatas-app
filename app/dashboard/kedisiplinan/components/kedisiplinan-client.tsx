// Lokasi: app/dashboard/kedisiplinan/components/kedisiplinan-client.tsx
'use client'

import { useState, useMemo } from 'react'
import Script from 'next/script'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import {
  Search, PlusCircle, Trash2, Pencil, Image as ImageIcon, AlertTriangle,
  ShieldCheck, BookOpen, FileSpreadsheet, Download, Loader2, ChevronLeft,
  ChevronRight, User, X, ExternalLink, Printer
} from 'lucide-react'
import { FormModal } from './form-modal'
import { CetakPelanggaranDialog, type KelasOption } from './cetak-pelanggaran-dialog'
import { MasterModal } from './master-modal'
import {
  hapusPelanggaran,
  hapusMasterPelanggaran,
  importMasterPelanggaranMassal,
  type ImportPelanggaranCommitPayload,
  type ImportPelanggaranPreviewResult,
  previewImportPelanggaranMassal,
  commitImportPelanggaranMassal,
  type ImportPelanggaranPreviewRow,
  reviewPelanggaran,
  updateDisciplineClarification,
} from '../actions'
import type { SanksiConfig } from '@/lib/sanksi-service'
import { cn } from '@/lib/utils'
import { AvatarSiswa } from '@/components/ui/avatar-siswa'
import { todayWIB } from '@/lib/time'
import { ALL_DISCIPLINE_PERIODS, DisciplinePeriodSelect } from '@/components/dashboard/discipline-period-select'
import { summarizeDisciplinePoints, type DisciplineHistoryRecord } from '@/lib/discipline-history'

// ── Sanksi helpers ──────────────────────────────────────────
function getSanksiForPoin(poin: number, sanksiList: SanksiConfig[]): SanksiConfig | null {
  return [...sanksiList].sort((a, b) => b.poin_minimal - a.poin_minimal).find(s => poin >= s.poin_minimal) || null
}

function getSanksiStyle(urutan: number) {
  if (urutan === 1) return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800'
  if (urutan === 2) return 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800'
  if (urutan === 3) return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800'
  return 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800'
}

const AMAN_STYLE = 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800'
const MIGRATION_CUTOFF_DATE = '2026-05-01'

function isMigratedDisciplineRecord(tanggal: unknown) {
  if (typeof tanggal !== 'string') return false
  const text = tanggal.trim()
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}` < MIGRATION_CUTOFF_DATE
  const slash = text.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/)
  if (slash) return `${slash[3]}-${slash[2].padStart(2, '0')}-${slash[1].padStart(2, '0')}` < MIGRATION_CUTOFF_DATE
  return false
}

function getPelaporLabel(record: any, currentUser: any) {
  if (isMigratedDisciplineRecord(record?.tanggal)) return 'Migrasi Data'
  if (record?.diinput_oleh && record.diinput_oleh === currentUser?.id) return 'Anda'
  return record?.pelapor?.nama_lengkap || 'Sistem'
}
const naturalSorter = new Intl.Collator('id-ID', { numeric: true, sensitivity: 'base' })

function buildTanggalDate(year: number, month: number, day: number) {
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return date
}

function todayDateValue() {
  const [year, month, day] = todayWIB().split('-').map(Number)
  return buildTanggalDate(year, month, day) ?? new Date()
}

function chooseTanggalDate(year: number, month: number, day: number, swappedMonth?: number, swappedDay?: number) {
  const primary = buildTanggalDate(year, month, day)
  const swapped = swappedMonth && swappedDay ? buildTanggalDate(year, swappedMonth, swappedDay) : null
  const today = todayDateValue()

  if (primary && primary.getTime() <= today.getTime()) return primary
  if (swapped && swapped.getTime() <= today.getTime()) return swapped
  return null
}

function parseTanggalValue(raw: string | null | undefined) {
  const value = String(raw ?? '').trim()
  if (!value) return null

  const normalized = value.split(/[ T]/)[0]?.trim() || value
  const isoMatch = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (isoMatch) {
    const year = Number(isoMatch[1])
    const middle = Number(isoMatch[2])
    const last = Number(isoMatch[3])

    return chooseTanggalDate(year, middle, last, last, middle)
  }

  const fallback = new Date(value)
  if (Number.isNaN(fallback.getTime())) return null
  if (fallback.getTime() > todayDateValue().getTime()) return null
  return fallback
}

function getTanggalTimestamp(raw: string | null | undefined) {
  return parseTanggalValue(raw)?.getTime() ?? 0
}

function formatTanggalDisplay(raw: string | null | undefined, options?: Intl.DateTimeFormatOptions) {
  const parsed = parseTanggalValue(raw)
  if (!parsed) return raw || '-'

  return parsed.toLocaleDateString('id-ID', options ?? {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function getReviewResolvedCount(rows: ImportPelanggaranPreviewRow[]) {
  return rows.filter(row => row.blockingReasons.length === 0 && row.selectedSiswaId && row.selectedMasterId).length
}

function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>{label}</span>
        <span>{Math.round(value)}%</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div className="h-full bg-rose-600 transition-all duration-300" style={{ width: `${Math.max(4, Math.min(100, value))}%` }} />
      </div>
    </div>
  )
}

// ─── Modal Detail Kasus per Siswa ──────────────────────────────
function DetailKasusModal({
  group, lifetimePoin, taAktifId, sanksiList, isSuperAdmin, currentUser, isPending,
  onEdit, onHapus, onClose
}: {
  group: { siswa: DisciplineHistoryRecord['siswa']; kasus: DisciplineHistoryRecord[]; siswaId: string } | null
  lifetimePoin: Record<string, number>
  taAktifId?: string
  sanksiList: SanksiConfig[]
  isSuperAdmin: boolean
  currentUser: any
  isPending: boolean
  onEdit: (k: any) => void
  onHapus: (id: string) => void
  onClose: () => void
}) {
  if (!group) return null
  const totalPoinLifetime = lifetimePoin[group.siswaId] ?? 0
  const sanksi = getSanksiForPoin(totalPoinLifetime, sanksiList)
  const badgeStyle = sanksi ? getSanksiStyle(sanksi.urutan) : AMAN_STYLE
  const kelas = group.siswa.kelas
    ? `${group.siswa.kelas.tingkat}-${group.siswa.kelas.nomor_kelas}`
    : '-'

  const sortedKasus = [...group.kasus].sort(
    (a, b) => getTanggalTimestamp(b.tanggal) - getTanggalTimestamp(a.tanggal)
  )

  return (
    <Dialog open={!!group} onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-lg rounded-xl max-h-[90vh] flex flex-col p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-start gap-3">
            <AvatarSiswa fotoUrl={group.siswa.foto_url} nama={group.siswa.nama_lengkap || '?'} size="md" className="bg-gradient-to-br from-rose-400 to-pink-500 text-white font-black text-base" />
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-sm font-bold text-slate-800 dark:text-slate-200 dark:text-slate-100 leading-snug">
                {group.siswa.nama_lengkap}
              </DialogTitle>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Kelas {kelas}</p>
            </div>
            <button onClick={onClose} className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 dark:hover:bg-slate-800 transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-2.5 text-center">
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wide">Kasus semua periode</p>
              <p className="text-xl font-black text-slate-700 dark:text-slate-300 dark:text-slate-200">{group.kasus.length}</p>
              {taAktifId && <p className="text-[10px] text-slate-500">{group.kasus.filter(row => row.tahun_ajaran_id === taAktifId).length} di semester aktif</p>}
            </div>
            <div className="bg-rose-50 dark:bg-rose-900/20 rounded-lg p-2.5 text-center">
              <p className="text-[10px] text-rose-500 font-medium uppercase tracking-wide">Poin Seumur</p>
              <p className="text-xl font-black text-rose-600">{totalPoinLifetime}</p>
              <p className="text-[10px] text-rose-500">Dari catatan terbit</p>
            </div>
            <div className={cn('rounded-lg p-2.5 text-center border', badgeStyle)}>
              <p className="text-[10px] font-medium uppercase tracking-wide opacity-70">Sanksi</p>
              <p className="text-base font-black">{sanksi?.nama || 'Baik'}</p>
              {sanksi?.deskripsi && <p className="text-[9px] font-medium mt-0.5 opacity-70 truncate">{sanksi.deskripsi}</p>}
            </div>
          </div>
        </DialogHeader>

        {/* Kasus list */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {sortedKasus.map((k, i) => {
            const isOwner = k.diinput_oleh === currentUser.id
            const canEditThis = isOwner || isSuperAdmin
            return (
              <div key={k.id} className="border border-slate-100 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-900 hover:border-rose-200 dark:hover:border-rose-800 transition-colors">
                <div className="flex items-start gap-2.5">
                  {/* Nomor + poin */}
                  <div className="h-8 w-8 rounded-lg bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center font-black text-rose-600 dark:text-rose-400 text-[11px] border border-rose-200 dark:border-rose-800 shrink-0">
                    +{k.master_pelanggaran?.poin}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-rose-700 dark:text-rose-400 leading-snug">
                      {k.master_pelanggaran?.nama_pelanggaran}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                      {formatTanggalDisplay(k.tanggal)}
                      {k.jam_input ? ` • ${k.jam_input}` : ''}
                      {' · '}{k.periode}
                      {k.publication_status === 'pending' && ' · Menunggu verifikasi'}
                      {k.publication_status === 'rejected' && ' · Tidak diterbitkan'}
                    </p>
                    {k.keterangan && (
                      <p className="text-[11px] italic text-slate-500 dark:text-slate-400 mt-1.5 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 dark:border-slate-700">
                        &quot;{k.keterangan}&quot;
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        Pelapor: <span className="font-semibold text-slate-600 dark:text-slate-400 dark:text-slate-300">{getPelaporLabel(k, currentUser)}</span>
                      </span>
                      {k.foto_url && (
                        <a href={k.foto_url} target="_blank" rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-700 transition-colors">
                          <ImageIcon className="h-3 w-3" /> Bukti Foto
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                    </div>
                  </div>
                  {/* Aksi */}
                  <div className="flex gap-1 shrink-0">
                    {canEditThis && (
                      <button onClick={() => { onEdit(k); onClose() }}
                        disabled={isPending}
                        className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                        title="Edit">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {isSuperAdmin && (
                      <button onClick={() => onHapus(k.id)}
                        disabled={isPending}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors"
                        title="Hapus">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Component ──────────────────────────────────────────
export function KedisiplinanClient({
  currentUser, kasusList: allKasus, masterList, taAktifId, sanksiList = [], tingkatList = [], kelasList = [], reviewableRecordIds = [], clarifications = [], initialTab = 'riwayat', showTabNavigation = true
}: {
  currentUser: { id: string, role: string, roles?: string[], nama: string }
  kasusList: DisciplineHistoryRecord[]
  masterList: any[]
  taAktifId?: string
  sanksiList?: SanksiConfig[]
  tingkatList?: string[]
  kelasList?: KelasOption[]
  reviewableRecordIds?: string[]
  clarifications?: any[]
  initialTab?: 'riwayat' | 'kamus' | 'klarifikasi'
  showTabNavigation?: boolean
}) {
  const userRoles = currentUser.roles?.length ? currentUser.roles : [currentUser.role]
  const isSuperAdmin = userRoles.includes('super_admin')
  const canInput = userRoles.some(role => ['super_admin', 'admin_tu', 'wakamad', 'guru_bk', 'guru_piket', 'resepsionis', 'satpam', 'guru'].includes(role))
  const canManageMaster = userRoles.some(role => ['super_admin', 'wakamad', 'guru_bk'].includes(role))
  const canReviewAny = userRoles.some(role => ['super_admin', 'admin_tu', 'kepsek', 'wakamad', 'guru_bk', 'wali_kelas'].includes(role))
  const reviewableSet = useMemo(() => new Set(reviewableRecordIds), [reviewableRecordIds])

  const lifetimePoin = useMemo(() => summarizeDisciplinePoints(allKasus), [allKasus])
  const [isPending, setIsPending] = useState(false)

  // Filter & pagination
  const [search, setSearch] = useState('')
  const [filterPeriod, setFilterPeriod] = useState(ALL_DISCIPLINE_PERIODS)
  const [filterTingkat, setFilterTingkat] = useState('ALL')
  const [filterLevel, setFilterLevel] = useState('ALL')
  const [filterPublication, setFilterPublication] = useState('ALL')
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(1)

  // Modal states
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [isCetakOpen, setIsCetakOpen] = useState(false)
  const [editKasusData, setEditKasusData] = useState<any>(null)
  const [detailStudentId, setDetailStudentId] = useState<string | null>(null)
  const detailRecords = detailStudentId ? allKasus.filter(row => row.siswa_id === detailStudentId) : []
  const detailGroup = detailRecords.length ? { siswa: detailRecords[0].siswa, kasus: detailRecords, siswaId: detailRecords[0].siswa_id } : null

  // Master
  const [searchMaster, setSearchMaster] = useState('')
  const [isMasterModalOpen, setIsMasterModalOpen] = useState(false)
  const [editMasterData, setEditMasterData] = useState<any>(null)
  const [isImportingKamus, setIsImportingKamus] = useState(false)
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
  const [isPreviewingImport, setIsPreviewingImport] = useState(false)
  const [isCommittingImport, setIsCommittingImport] = useState(false)
  const [importPreviewRows, setImportPreviewRows] = useState<ImportPelanggaranPreviewRow[]>([])
  const [importOriginalRows, setImportOriginalRows] = useState<any[]>([])
  const [importSummary, setImportSummary] = useState<ImportPelanggaranPreviewResult['summary'] | null>(null)
  const [previewProgress, setPreviewProgress] = useState(0)
  const [commitProgress, setCommitProgress] = useState(0)
  const [clarificationRows, setClarificationRows] = useState(clarifications)
  const [clarificationResponses, setClarificationResponses] = useState<Record<string, string>>({})

  // ── Group kasus per siswa ─────────────────────────────────
  const tingkatOptions = useMemo(() => {
    const fromKasus = allKasus
      .map(k => k.siswa?.kelas?.tingkat)
      .filter((tingkat): tingkat is string | number => tingkat !== undefined && tingkat !== null && tingkat !== '')
      .map(String)

    return Array.from(new Set([...tingkatList, ...fromKasus]))
      .sort((a, b) => naturalSorter.compare(a, b))
  }, [allKasus, tingkatList])

  const filteredKasus = useMemo(() => {
    let result = allKasus.filter(row => filterPeriod === ALL_DISCIPLINE_PERIODS || row.tahun_ajaran_id === filterPeriod)
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(k =>
        k.siswa.nama_lengkap.toLowerCase().includes(q) ||
        k.master_pelanggaran?.nama_pelanggaran?.toLowerCase().includes(q) ||
        (k.siswa.kelas && `${k.siswa.kelas.tingkat}-${k.siswa.kelas.nomor_kelas}`.toLowerCase().includes(q))
      )
    }
    if (filterTingkat !== 'ALL') result = result.filter(k => k.siswa.kelas?.tingkat?.toString() === filterTingkat)
    if (filterPublication !== 'ALL') result = result.filter(k => (k.publication_status || 'published') === filterPublication)
    if (filterLevel !== 'ALL') {
      result = result.filter(k => {
        const lt = lifetimePoin[k.siswa_id] ?? 0
        const sanksi = getSanksiForPoin(lt, sanksiList)
        if (filterLevel === 'baik') return !sanksi
        return sanksi?.id === filterLevel
      })
    }
    result.sort((a, b) => getTanggalTimestamp(b.tanggal) - getTanggalTimestamp(a.tanggal))
    return result
  }, [allKasus, search, filterPeriod, filterTingkat, filterLevel, filterPublication, sanksiList, lifetimePoin])

  const totalPages = Math.max(1, Math.ceil(filteredKasus.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pagedKasus = filteredKasus.slice((safePage - 1) * pageSize, safePage * pageSize)

  const resetPage = () => setPage(1)

  // ── Hapus ────────────────────────────────────────────────
  const handleHapusKasus = async (id: string) => {
    if (!confirm('Yakin ingin menghapus catatan pelanggaran ini?')) return
    setIsPending(true)
    const res = await hapusPelanggaran(id)
    if (res.error) alert(res.error)
    setIsPending(false)
  }

  const handleHapusMaster = async (id: string) => {
    if (!confirm('Yakin ingin menghapus kamus pelanggaran ini?')) return
    setIsPending(true)
    const res = await hapusMasterPelanggaran(id)
    if (res.error) alert(res.error)
    setIsPending(false)
  }

  const handleReview = async (id: string, decision: 'published' | 'rejected') => {
    const note = decision === 'rejected' ? (prompt('Tuliskan alasan penolakan publikasi:') || '') : ''
    if (decision === 'rejected' && !note.trim()) return
    setIsPending(true)
    const result = await reviewPelanggaran(id, decision, note)
    if (result.error) alert(result.error)
    else {
      alert(result.success)
    }
    setIsPending(false)
  }

  const handleClarification = async (id: string, status: 'diproses' | 'selesai' | 'ditolak') => {
    const response = clarificationResponses[id] || ''
    const result = await updateDisciplineClarification(id, status, response)
    if (result.error) return alert(result.error)
    setClarificationRows(prev => prev.map(row => row.id === id ? {
      ...row,
      status,
      response_message: response || row.response_message,
    } : row))
    alert(result.success)
  }

  // ── Import Kamus ─────────────────────────────────────────
  const handleDownloadTemplateKamus = () => {
    const XLSX = (window as any).XLSX
    if (!XLSX) return alert('Library belum siap.')
    const data = [
      { NAMA_PELANGGARAN: 'Terlambat hadir lebih dari 15 menit', KATEGORI: 'Ringan', POIN: 5 },
      { NAMA_PELANGGARAN: 'Berambut panjang/gondrong (Putra)', KATEGORI: 'Sedang', POIN: 10 },
      { NAMA_PELANGGARAN: 'Membawa senjata tajam', KATEGORI: 'Berat', POIN: 100 },
    ]
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Kamus_Pelanggaran')
    XLSX.writeFile(wb, 'Template_Kamus_Pelanggaran.xlsx')
  }

  const handleFileUploadKamus = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsImportingKamus(true)
    const reader = new FileReader()
    reader.onload = async (event) => {
      try {
        const XLSX = (window as any).XLSX
        if (!XLSX) throw new Error('Library belum dimuat.')
        const workbook = XLSX.read(event.target?.result, { type: 'binary' })
        const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]])
        const result = await importMasterPelanggaranMassal(jsonData)
        if (result.error) alert(result.error)
        else alert(result.success)
      } catch { alert('Gagal membaca file Excel.') }
      finally { setIsImportingKamus(false); e.target.value = '' }
    }
    reader.readAsBinaryString(file)
  }

  const handleDownloadTemplateRiwayat = () => {
    const XLSX = (window as any).XLSX
    if (!XLSX) return alert('Library belum siap.')
    const data = [
      { TANGGAL_INPUT: '2026-05-10', JAM_INPUT: '07:15', NAMA: 'Ahmad Fauzi', PELANGGARAN: 'Terlambat hadir lebih dari 15 menit' },
      { TANGGAL_INPUT: '2026-05-10', JAM_INPUT: '08:40', NAMA: 'Budi Setiawan', PELANGGARAN: 'Berambut panjang/gondrong (Putra)' },
    ]
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Riwayat_Pelanggaran')
    XLSX.writeFile(wb, 'Template_Import_Riwayat_Pelanggaran.xlsx')
  }

  const handleImportPreviewFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsPreviewingImport(true)
    setPreviewProgress(8)
    const reader = new FileReader()
    reader.onload = async (event) => {
      let progressTimer: ReturnType<typeof setInterval> | null = null
      try {
        const XLSX = (window as any).XLSX
        if (!XLSX) throw new Error('Library belum dimuat.')
        setPreviewProgress(18)
        const workbook = XLSX.read(event.target?.result, { type: 'binary' })
        setPreviewProgress(35)
        const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { raw: false })
        setImportOriginalRows(jsonData as any[])
        progressTimer = setInterval(() => {
          setPreviewProgress(prev => (prev >= 88 ? prev : prev + 6))
        }, 250)
        const result = await previewImportPelanggaranMassal(jsonData as any)
        if ('error' in result) {
          alert(result.error)
        } else {
          setImportPreviewRows(result.reviewRows)
          setImportSummary(result.summary)
          setPreviewProgress(100)
        }
      } catch {
        alert('Gagal membaca file Excel.')
      } finally {
        if (progressTimer) clearInterval(progressTimer)
        setIsPreviewingImport(false)
        setTimeout(() => setPreviewProgress(0), 500)
        e.target.value = ''
      }
    }
    reader.readAsBinaryString(file)
  }

  const updatePreviewRow = (rowNumber: number, patch: Partial<ImportPelanggaranPreviewRow>) => {
    setImportPreviewRows(prev => prev.map(row => row.rowNumber === rowNumber ? { ...row, ...patch } : row))
  }

  const handleCommitImport = async () => {
    const readyCount = (importSummary?.ready ?? 0) + getReviewResolvedCount(importPreviewRows)
    if (readyCount === 0) {
      alert('Belum ada baris yang siap diimport.')
      return
    }
    setIsCommittingImport(true)
    setCommitProgress(10)
    const progressTimer = setInterval(() => {
      setCommitProgress(prev => (prev >= 90 ? prev : prev + 5))
    }, 250)
    const payload: ImportPelanggaranCommitPayload = {
      rows: importOriginalRows,
      overrides: importPreviewRows.map(row => ({
        rowNumber: row.rowNumber,
        selectedSiswaId: row.selectedSiswaId,
        selectedMasterId: row.selectedMasterId,
      })),
    }
    const result = await commitImportPelanggaranMassal(payload)
    clearInterval(progressTimer)
    setCommitProgress(100)
    if (result.error) alert(result.error)
    if (result.success) {
      alert(result.success)
      setImportPreviewRows([])
      setImportOriginalRows([])
      setImportSummary(null)
      setIsImportDialogOpen(false)
      window.location.reload()
    }
    setIsCommittingImport(false)
    setTimeout(() => setCommitProgress(0), 500)
  }

  const filteredMaster = masterList.filter(m =>
    m.nama_pelanggaran.toLowerCase().includes(searchMaster.toLowerCase())
  )
  const kategoriColor = (k: string) => {
    if (k === 'Ringan') return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
    if (k === 'Sedang') return 'bg-amber-50 text-amber-700 border-amber-200'
    return 'bg-rose-50 text-rose-700 border-rose-200'
  }

  return (
    <>
      <Script src="/vendor/xlsx-0.20.3.full.min.js" strategy="lazyOnload" />
      <div className="space-y-3">
        <Tabs key={initialTab} defaultValue={initialTab} className="space-y-3">
          {showTabNavigation && (
            <TabsList className={cn("bg-surface border border-surface rounded-lg w-full grid p-0.5 gap-0.5 h-auto", canManageMaster && canReviewAny ? 'grid-cols-3' : (canManageMaster || canReviewAny) ? 'grid-cols-2' : 'grid-cols-1')}>
              <TabsTrigger value="riwayat" className="py-2 rounded-md data-[state=active]:bg-rose-600 data-[state=active]:text-white text-xs sm:text-sm font-medium">
                Riwayat Pelanggaran
              </TabsTrigger>
              {canManageMaster && (
                <TabsTrigger value="kamus" className="py-2 rounded-md data-[state=active]:bg-slate-800 data-[state=active]:text-white text-xs sm:text-sm font-medium">
                  Kamus &amp; Poin
                </TabsTrigger>
              )}
              {canReviewAny && (
                <TabsTrigger value="klarifikasi" className="py-2 rounded-md data-[state=active]:bg-sky-700 data-[state=active]:text-white text-xs sm:text-sm font-medium">
                  Klarifikasi Ortu{clarificationRows.some(row => row.status === 'baru') ? ` (${clarificationRows.filter(row => row.status === 'baru').length})` : ''}
                </TabsTrigger>
              )}
            </TabsList>
          )}

          {/* ── TAB RIWAYAT ── */}
          <TabsContent value="riwayat" className="space-y-3 m-0">
            {/* TOOLBAR */}
            <div className="bg-surface border border-surface rounded-lg p-3 space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                  <Input
                    placeholder="Cari nama siswa / kelas..."
                    value={search}
                    onChange={e => { setSearch(e.target.value); resetPage() }}
                    className="pl-8 h-8 text-sm rounded-md"
                  />
                </div>
                <Button variant="outline" size="sm" className="h-8 px-3 text-xs rounded-md shrink-0" onClick={() => setIsCetakOpen(true)}>
                  <Printer className="h-3.5 w-3.5 mr-1" /> Cetak
                </Button>
                {isCetakOpen && (
                  <CetakPelanggaranDialog
                    kelasList={kelasList}
                    tingkatList={tingkatList}
                    hasActiveYear={Boolean(taAktifId)}
                    onClose={() => setIsCetakOpen(false)}
                  />
                )}
                {canInput && (
                  <div className="flex gap-2 shrink-0">
                    <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" className="h-8 px-3 text-xs rounded-md">
                          <FileSpreadsheet className="h-3.5 w-3.5 mr-1" /> Import
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-4xl rounded-xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader className="border-b pb-3">
                          <DialogTitle className="text-sm font-semibold">Import Riwayat Pelanggaran</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-3 pt-2">
                          <div className="flex flex-col md:flex-row md:items-center gap-2 justify-between bg-surface-2 border border-surface rounded-lg p-3">
                            <div className="text-xs text-slate-600 dark:text-slate-400 dark:text-slate-300">
                              Kolom wajib: <strong>TANGGAL_INPUT</strong>, <strong>JAM_INPUT</strong>, <strong>NAMA</strong>, <strong>PELANGGARAN</strong>
                            </div>
                            <Button size="sm" variant="outline" onClick={handleDownloadTemplateRiwayat} className="h-7 text-xs gap-1">
                              <Download className="h-3 w-3" />Template
                            </Button>
                          </div>

                          <Input type="file" accept=".xlsx,.xls" onChange={handleImportPreviewFile} disabled={isPreviewingImport || isCommittingImport} className="h-9 text-xs rounded-lg cursor-pointer" />
                          {isPreviewingImport && <ProgressBar value={previewProgress} label="Membaca file dan melakukan matching..." />}
                          {isCommittingImport && <ProgressBar value={commitProgress} label="Mengirim data import..." />}

                          {importSummary && (
                            <>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                <div className="rounded-lg border border-surface bg-surface p-3">
                                  <p className="text-[11px] text-slate-400 dark:text-slate-500 uppercase">Total</p>
                                  <p className="text-lg font-black text-slate-800 dark:text-slate-200 dark:text-slate-100">{importSummary.total}</p>
                                </div>
                                <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 p-3">
                                  <p className="text-[11px] text-emerald-600 uppercase">Siap Import</p>
                                  <p className="text-lg font-black text-emerald-700 dark:text-emerald-400">{importSummary.ready + getReviewResolvedCount(importPreviewRows)}</p>
                                </div>
                                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                                  <p className="text-[11px] text-amber-600 uppercase">Perlu Review</p>
                                  <p className="text-lg font-black text-amber-700">{importSummary.need_review}</p>
                                </div>
                                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                                  <p className="text-[11px] text-rose-600 uppercase">Terblokir</p>
                                  <p className="text-lg font-black text-rose-700">{importSummary.blocked}</p>
                                </div>
                              </div>

                              {importPreviewRows.length > 0 ? (
                              <div className="space-y-2">
                                {importPreviewRows.map(row => {
                                  const ready = row.blockingReasons.length === 0 && row.selectedSiswaId && row.selectedMasterId
                                  return (
                                    <div key={row.rowNumber} className="rounded-xl border border-surface bg-surface p-3 space-y-3">
                                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                                        <div>
                                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 dark:text-slate-100">Baris {row.rowNumber}</p>
                                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                            {row.tanggal_input || '-'} • {row.jam_input || '-'} • {row.nama || '(nama kosong)'} • {row.pelanggaran || '(pelanggaran kosong)'}
                                          </p>
                                        </div>
                                        <span className={cn(
                                          'text-[10px] font-bold px-2 py-1 rounded-full border w-fit',
                                          ready ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800'
                                            : row.blockingReasons.length > 0 ? 'bg-rose-50 text-rose-700 border-rose-200'
                                              : 'bg-amber-50 text-amber-700 border-amber-200'
                                        )}>
                                          {ready ? 'Siap import' : row.blockingReasons.length > 0 ? 'Terblokir' : 'Perlu review'}
                                        </span>
                                      </div>

                                      {row.blockingReasons.length > 0 && (
                                        <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 space-y-1">
                                          {row.blockingReasons.map(reason => <p key={reason}>{reason}</p>)}
                                        </div>
                                      )}

                                      {row.notices.length > 0 && (
                                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-700 space-y-1">
                                          {row.notices.map(note => <p key={note}>{note}</p>)}
                                        </div>
                                      )}

                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div className="space-y-1.5">
                                          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 dark:text-slate-300">Match siswa</label>
                                          <select
                                            value={row.selectedSiswaId}
                                            onChange={e => updatePreviewRow(row.rowNumber, { selectedSiswaId: e.target.value })}
                                            className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-800 bg-surface-2 px-3 text-xs"
                                          >
                                            <option value="">Pilih siswa...</option>
                                            {row.siswaOptions.map(option => (
                                              <option key={option.id} value={option.id}>
                                                {option.label} - {option.sublabel}
                                              </option>
                                            ))}
                                          </select>
                                        </div>
                                        <div className="space-y-1.5">
                                          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 dark:text-slate-300">Match pelanggaran</label>
                                          <select
                                            value={row.selectedMasterId}
                                            onChange={e => updatePreviewRow(row.rowNumber, { selectedMasterId: e.target.value })}
                                            className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-800 bg-surface-2 px-3 text-xs"
                                          >
                                            <option value="">Pilih pelanggaran...</option>
                                            {row.masterOptions.map(option => (
                                              <option key={option.id} value={option.id}>
                                                {option.label} - {option.sublabel}
                                              </option>
                                            ))}
                                          </select>
                                        </div>
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                              ) : (
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-sm text-emerald-700 dark:text-emerald-400">
                                  Semua baris sudah match otomatis. Tidak ada yang perlu direview.
                                </div>
                              )}

                              <div className="flex justify-end gap-2 pt-1">
                                <Button variant="outline" onClick={() => { setImportPreviewRows([]); setImportOriginalRows([]); setImportSummary(null) }} disabled={isCommittingImport} className="h-8 text-xs rounded-md">
                                  Reset Preview
                                </Button>
                                <Button onClick={handleCommitImport} disabled={isCommittingImport || (importSummary.ready + getReviewResolvedCount(importPreviewRows)) === 0} className="h-8 text-xs rounded-md bg-rose-600 hover:bg-rose-700 text-white">
                                  {isCommittingImport ? <><Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />Mengimport...</> : `Import ${importSummary.ready + getReviewResolvedCount(importPreviewRows)} baris siap`}
                                </Button>
                              </div>
                            </>
                          )}
                        </div>
                      </DialogContent>
                    </Dialog>

                    <Button
                      onClick={() => { setEditKasusData(null); setIsFormModalOpen(true) }}
                      size="sm"
                      className="h-8 px-3 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-md shrink-0"
                    >
                      <PlusCircle className="h-3.5 w-3.5 mr-1" /> Lapor
                    </Button>
                  </div>
                )}
              </div>

              {/* Filter row */}
              <div className="flex gap-2 flex-wrap">
                <DisciplinePeriodSelect records={allKasus} activeId={taAktifId} value={filterPeriod} onChange={value => { setFilterPeriod(value); resetPage() }} />
                <Select value={filterTingkat} onValueChange={v => { setFilterTingkat(v); resetPage() }}>
                  <SelectTrigger className="h-7 text-xs rounded flex-1 min-w-[90px]"><SelectValue placeholder="Tingkat" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Kelas</SelectItem>
                    {tingkatOptions.map(tingkat => (
                      <SelectItem key={tingkat} value={tingkat}>Kelas {tingkat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterLevel} onValueChange={v => { setFilterLevel(v); resetPage() }}>
                  <SelectTrigger className="h-7 text-xs rounded flex-1 min-w-[90px]"><SelectValue placeholder="Sanksi" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Level</SelectItem>
                    <SelectItem value="baik">Belum Ada Sanksi</SelectItem>
                    {sanksiList.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.nama}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterPublication} onValueChange={v => { setFilterPublication(v); resetPage() }}>
                  <SelectTrigger className="h-7 text-xs rounded flex-1 min-w-[110px]"><SelectValue placeholder="Publikasi" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Publikasi</SelectItem>
                    <SelectItem value="published">Terbit</SelectItem>
                    <SelectItem value="pending">Menunggu</SelectItem>
                    <SelectItem value="rejected">Ditolak</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={String(pageSize)} onValueChange={v => { setPageSize(Number(v)); resetPage() }}>
                  <SelectTrigger className="h-7 text-xs rounded w-[70px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 / hal</SelectItem>
                    <SelectItem value="20">20 / hal</SelectItem>
                    <SelectItem value="50">50 / hal</SelectItem>
                    <SelectItem value="100">100 / hal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Poin seumur hidup dijumlahkan dari catatan terbit di semua periode. Klik nama siswa untuk melihat rinciannya.</p>
            </div>

            {/* LIST */}
            {filteredKasus.length === 0 ? (
              <div className="bg-surface py-12 rounded-xl border border-surface text-center">
                <ShieldCheck className="h-8 w-8 text-emerald-400 mx-auto mb-2" />
                <p className="text-sm text-slate-400 dark:text-slate-500">Belum ada catatan pelanggaran.</p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {pagedKasus.map(kasus => {
                    const lt = lifetimePoin[kasus.siswa_id] ?? 0
                    const sanksi = getSanksiForPoin(lt, sanksiList)
                    const badgeStyle = sanksi ? getSanksiStyle(sanksi.urutan) : AMAN_STYLE
                    const kelas = kasus.siswa.kelas
                      ? `${kasus.siswa.kelas.tingkat}-${kasus.siswa.kelas.nomor_kelas}`
                      : '-'

                    return (
                      <div
                        key={kasus.id}
                        className="w-full bg-surface border border-surface rounded-xl px-4 py-3 flex items-center gap-3 hover:border-rose-200 dark:hover:border-rose-800 hover:bg-rose-50/20 dark:hover:bg-rose-900/10 transition-all text-left group"
                      >
                        {/* Avatar */}
                        <AvatarSiswa fotoUrl={kasus.siswa.foto_url} nama={kasus.siswa.nama_lengkap || '?'} size="md" className="bg-gradient-to-br from-rose-400 to-pink-500 text-white font-black" />

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button type="button" onClick={() => setDetailStudentId(kasus.siswa_id)} className="text-left text-sm font-bold text-slate-800 dark:text-slate-100 hover:underline" title="Buka riwayat siswa">
                              {kasus.siswa.nama_lengkap}
                            </button>
                            <span className={cn('text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full border', badgeStyle)}>
                              {sanksi?.nama || 'Baik'}
                            </span>
                            <span className={cn(
                              'text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border',
                              kasus.publication_status === 'pending' && 'bg-amber-50 text-amber-700 border-amber-200',
                              kasus.publication_status === 'rejected' && 'bg-slate-100 text-slate-600 border-slate-200',
                              (!kasus.publication_status || kasus.publication_status === 'published') && 'bg-sky-50 text-sky-700 border-sky-200',
                            )}>
                              {kasus.publication_status === 'pending' ? 'Menunggu verifikasi' : kasus.publication_status === 'rejected' ? 'Tidak diterbitkan' : 'Tampil di portal'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500">
                            Kelas {kelas} · {formatTanggalDisplay(kasus.tanggal, { day: 'numeric', month: 'short', year: 'numeric' })}{kasus.jam_input ? ` • ${kasus.jam_input}` : ''}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{kasus.periode}</p>
                          <p className="text-xs font-semibold text-rose-700 dark:text-rose-400 truncate mt-0.5">
                            {kasus.master_pelanggaran?.nama_pelanggaran}
                          </p>
                        </div>

                        {/* Poin TA ini */}
                        <div className="text-right shrink-0 hidden sm:block">
                          <p className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-medium">Poin</p>
                          <p className="text-base font-black text-rose-600">+{kasus.master_pelanggaran?.poin || 0}</p>
                        </div>

                        {/* Poin Lifetime */}
                        <div className="text-right shrink-0">
                          <p className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-medium" title="Jumlah poin dari catatan terbit di semua periode">Poin seumur</p>
                          <p className="text-base font-black text-rose-700">{lt}</p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {reviewableSet.has(kasus.id) && kasus.publication_status === 'pending' && (
                            <>
                              <button type="button" onClick={() => handleReview(kasus.id, 'published')} disabled={isPending} className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50" title="Terbitkan ke portal"><ShieldCheck className="h-3.5 w-3.5" /></button>
                              <button type="button" onClick={() => handleReview(kasus.id, 'rejected')} disabled={isPending} className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50" title="Tolak publikasi"><X className="h-3.5 w-3.5" /></button>
                            </>
                          )}
                          {(kasus.diinput_oleh === currentUser.id || isSuperAdmin) && (
                            <button
                              type="button"
                              onClick={() => { setEditKasusData(kasus); setIsFormModalOpen(true) }}
                              disabled={isPending}
                              className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                              title="Edit"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleHapusKasus(kasus.id)}
                              disabled={isPending}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors"
                              title="Hapus"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* PAGINATION */}
                <div className="flex items-center justify-between bg-surface border border-surface rounded-lg px-3 py-2 mt-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {filteredKasus.length} catatan · hal <span className="font-semibold">{safePage}</span>/{totalPages}
                  </p>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm"
                      onClick={() => setPage(1)}
                      disabled={safePage === 1}
                      className="h-7 w-7 p-0 text-xs rounded hidden sm:flex items-center justify-center">
                      «
                    </Button>
                    <Button variant="outline" size="sm"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={safePage === 1}
                      className="h-7 px-2.5 text-xs rounded flex items-center gap-1">
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Prev</span>
                    </Button>

                    {/* Page numbers */}
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum: number
                        if (totalPages <= 5) pageNum = i + 1
                        else if (safePage <= 3) pageNum = i + 1
                        else if (safePage >= totalPages - 2) pageNum = totalPages - 4 + i
                        else pageNum = safePage - 2 + i
                        return (
                          <button key={pageNum} onClick={() => setPage(pageNum)}
                            className={cn(
                              'h-7 w-7 text-xs rounded-md font-medium transition-colors',
                              pageNum === safePage
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            )}>
                            {pageNum}
                          </button>
                        )
                      })}
                    </div>

                    <Button variant="outline" size="sm"
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={safePage >= totalPages}
                      className="h-7 px-2.5 text-xs rounded flex items-center gap-1">
                      <span className="hidden sm:inline">Next</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="outline" size="sm"
                      onClick={() => setPage(totalPages)}
                      disabled={safePage >= totalPages}
                      className="h-7 w-7 p-0 text-xs rounded hidden sm:flex items-center justify-center">
                      »
                    </Button>
                  </div>
                </div>
              </>
            )}
          </TabsContent>

          {/* ── TAB KAMUS ── */}
          <TabsContent value="kamus" className="space-y-3 m-0">
              <div className="bg-surface border border-surface rounded-lg p-3 flex flex-wrap gap-2 items-center">
                <div className="relative flex-1 min-w-0" style={{ minWidth: '140px' }}>
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                  <Input placeholder="Cari pelanggaran..." value={searchMaster} onChange={e => setSearchMaster(e.target.value)} className="pl-8 h-8 text-sm rounded-md" />
                </div>
                {canManageMaster && <div className="flex gap-2 ml-auto">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 text-xs rounded-md">
                        <FileSpreadsheet className="h-3.5 w-3.5 mr-1" /> Import
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md rounded-xl">
                      <DialogHeader><DialogTitle className="text-base font-semibold">Import Kamus Pelanggaran</DialogTitle></DialogHeader>
                      <div className="space-y-3 py-3">
                        <div className="flex justify-between items-center bg-surface-2 p-2.5 rounded-lg border border-surface">
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 dark:text-slate-300">Download format:</span>
                          <Button size="sm" variant="outline" onClick={handleDownloadTemplateKamus} className="h-7 text-xs gap-1">
                            <Download className="h-3 w-3" />Template
                          </Button>
                        </div>
                        <div className="bg-surface-3 p-3 rounded-lg text-xs font-mono text-slate-600 dark:text-slate-400 dark:text-slate-300 space-y-0.5">
                          <p className="font-bold mb-1">Kolom:</p>
                          <p>1. NAMA_PELANGGARAN</p>
                          <p>2. KATEGORI (Ringan/Sedang/Berat)</p>
                          <p>3. POIN (angka)</p>
                        </div>
                        <Input type="file" accept=".xlsx,.xls" onChange={handleFileUploadKamus} disabled={isImportingKamus} className="h-9 text-xs rounded-lg cursor-pointer" />
                        {isImportingKamus && (
                          <div className="flex items-center text-xs font-medium text-slate-600 dark:text-slate-400 dark:text-slate-300 bg-surface-3 p-2.5 rounded-lg animate-pulse">
                            <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />Mengimport...
                          </div>
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button onClick={() => { setEditMasterData(null); setIsMasterModalOpen(true) }} size="sm" className="h-8 text-xs rounded-md bg-slate-800 hover:bg-slate-700 text-white">
                    <BookOpen className="h-3.5 w-3.5 mr-1" /> Tambah
                  </Button>
                </div>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredMaster.map(m => (
                  <div key={m.id} className="bg-surface border border-surface rounded-lg p-3 flex flex-col justify-between group hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <span className={cn("text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded border", kategoriColor(m.kategori))}>
                          {m.kategori}
                        </span>
                        <span className="text-base font-black text-slate-800 dark:text-slate-200 dark:text-slate-100">+{m.poin}</span>
                      </div>
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300 dark:text-slate-200 leading-snug">{m.nama_pelanggaran}</p>
                    </div>
                    {canManageMaster && <div className="flex justify-end gap-1 mt-2.5 pt-2 border-t border-surface-2 opacity-30 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => { setEditMasterData(m); setIsMasterModalOpen(true) }} className="p-1.5 rounded text-blue-600 hover:bg-blue-50">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => handleHapusMaster(m.id)} className="p-1.5 rounded text-rose-500 hover:bg-rose-50">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>}
                  </div>
                ))}
              </div>
          </TabsContent>

          <TabsContent value="klarifikasi" className="space-y-3 m-0">
              {clarificationRows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-surface py-12 text-center">
                  <ShieldCheck className="mx-auto h-8 w-8 text-emerald-400" />
                  <p className="mt-2 text-sm text-slate-500">Belum ada klarifikasi orang tua.</p>
                </div>
              ) : clarificationRows.map(row => (
                <div key={row.id} className="rounded-xl border border-surface bg-surface p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{row.siswa_nama}</p>
                      <p className="mt-0.5 text-xs font-semibold text-rose-700">{row.pelanggaran_nama_snapshot} · {row.pelanggaran_tanggal_snapshot}</p>
                    </div>
                    <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold uppercase text-sky-700">{row.status}</span>
                  </div>
                  <p className="mt-3 rounded-lg bg-surface-2 p-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{row.request_message}</p>
                  {row.response_message && <p className="mt-2 rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm leading-6 text-emerald-800"><strong>Jawaban:</strong> {row.response_message}</p>}
                  {canReviewAny && !['selesai', 'ditolak'].includes(row.status) && (
                    <div className="mt-3 space-y-2">
                      <textarea
                        value={clarificationResponses[row.id] || ''}
                        onChange={event => setClarificationResponses(prev => ({ ...prev, [row.id]: event.target.value.slice(0, 2000) }))}
                        rows={3}
                        placeholder="Jawaban akhir kepada orang tua..."
                        className="w-full rounded-lg border border-surface bg-surface-2 px-3 py-2 text-sm outline-none focus:border-sky-300"
                      />
                      <div className="flex flex-wrap gap-2">
                        {row.status === 'baru' && <Button type="button" variant="outline" size="sm" onClick={() => handleClarification(row.id, 'diproses')}>Tandai diproses</Button>}
                        <Button type="button" size="sm" onClick={() => handleClarification(row.id, 'selesai')} className="bg-emerald-600 text-white hover:bg-emerald-700">Selesaikan</Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => handleClarification(row.id, 'ditolak')} className="text-rose-600">Tolak</Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
          </TabsContent>
        </Tabs>

        {/* Modal: Form lapor/edit */}
        <FormModal
          isOpen={isFormModalOpen}
          onClose={() => { setIsFormModalOpen(false); setEditKasusData(null) }}
          editData={editKasusData}
          masterList={masterList}
        />

        {/* Modal: Detail kasus per siswa */}
        <DetailKasusModal
          group={detailGroup}
          lifetimePoin={lifetimePoin}
          taAktifId={taAktifId}
          sanksiList={sanksiList}
          isSuperAdmin={isSuperAdmin}
          currentUser={currentUser}
          isPending={isPending}
          onEdit={(k) => { setEditKasusData(k); setIsFormModalOpen(true) }}
          onHapus={handleHapusKasus}
          onClose={() => setDetailStudentId(null)}
        />

        {/* Modal: Master kamus */}
        <MasterModal isOpen={isMasterModalOpen} onClose={() => setIsMasterModalOpen(false)} editData={editMasterData} />
      </div>
    </>
  )
}
