// Lokasi: app/dashboard/analitik/components/analitik-client.tsx
'use client'

import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Download,
  FileSpreadsheet,
  GraduationCap,
  LineChart,
  ListOrdered,
  Loader2,
  Megaphone,
  Printer,
  RotateCcw,
  Search,
  Settings2,
  SlidersHorizontal,
  TableProperties,
  Users,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataPagination } from '@/components/ui/data-pagination'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/layout/page-header'
import {
  filterAndSortAnalitik,
  formatInteger,
  formatScore,
  getActiveMapelPerSmt,
  getShortMapelLabel,
  type AnalitikNilaiRekap,
  type AnalitikPengaturan,
  type AnalitikSiswaComputed,
  type AnalitikStatusFilter,
  type AnalitikTab,
} from '@/lib/analitik-kelulusan'
import type {
  AnalitikScopeContext,
  SnbpAnnouncementBundle,
  SnbpCandidateRow,
} from '@/lib/snbp-announcement-shared'
import { CetakPengumumanDialog } from './cetak-pengumuman-dialog'
import { DetailSiswaSheet } from './detail-siswa-sheet'
import { ImportNilaiDialog } from './import-nilai-dialog'
import { PengaturanSheet, type PengaturanSubTab } from './pengaturan-sheet'
import { PublikasiSnbpDialog } from './publikasi-snbp-dialog'
import { TabPersetujuanOrtuSnbp } from './tab-persetujuan-ortu-snbp'

type MapelOption = {
  id: string
  nama_mapel: string
  kode_mapel: string | null
}

export type AnalitikGlobalSummary = {
  totalSiswa: number
  kuotaPersen: number
  kuotaCount: number
  kuota40Persen: number
  cutoffSnbp: number | null
  siswaDenganNilaiSnbp: number
  siswaDenganNilaiSpan: number
  avgAngkatanSnbp: number | null
  avgAngkatanSpan: number | null
  avgAngkatanIjazah: number | null
}

type ViewMode = 'ranking' | 'rincian'

export function AnalitikClient({
  precomputedStudents,
  globalSummary,
  pengaturan,
  mapelList,
  kodeByMapel,
  scopeInfo,
  snbpBundle,
  replacementCandidates,
}: {
  precomputedStudents: AnalitikSiswaComputed[]
  globalSummary: AnalitikGlobalSummary
  pengaturan: AnalitikPengaturan
  mapelList: MapelOption[]
  kodeByMapel: Record<string, string>
  scopeInfo: AnalitikScopeContext
  snbpBundle: SnbpAnnouncementBundle
  replacementCandidates: SnbpCandidateRow[]
}) {
  const { canManage, canAssignReplacement, mode: scopeMode, isBkOrWaliOnly } = scopeInfo
  const isScoped = scopeMode === 'scoped'

  const [activeTab, setActiveTab] = useState<AnalitikTab>(
    isBkOrWaliOnly ? 'persetujuan' : 'snbp'
  )
  const [viewMode, setViewMode] = useState<ViewMode>('ranking')
  const [filterKelas, setFilterKelas] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<AnalitikStatusFilter>('ALL')
  const [filterSemester, setFilterSemester] = useState<string>('ALL')
  const [searchTerm, setSearchTerm] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<number | 'semua'>(20)

  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const [pengaturanOpen, setPengaturanOpen] = useState(false)
  const [pengaturanTab, setPengaturanTab] = useState<PengaturanSubTab>('snbp')
  const [pengaturanSession, setPengaturanSession] = useState(0)

  const [importOpen, setImportOpen] = useState(false)
  const [importSession, setImportSession] = useState(0)

  const [publikasiOpen, setPublikasiOpen] = useState(false)
  const [publikasiSession, setPublikasiSession] = useState(0)

  const [cetakOpen, setCetakOpen] = useState(false)
  const [cetakSession, setCetakSession] = useState(0)

  const [selectedSiswa, setSelectedSiswa] = useState<AnalitikSiswaComputed | null>(null)

  const openPengaturan = (tab: PengaturanSubTab) => {
    setPengaturanTab(tab)
    setPengaturanSession((k) => k + 1)
    setPengaturanOpen(true)
  }

  const openImport = () => {
    setImportSession((k) => k + 1)
    setImportOpen(true)
  }

  const openPublikasi = () => {
    setPublikasiSession((k) => k + 1)
    setPublikasiOpen(true)
  }

  const openCetak = () => {
    setCetakSession((k) => k + 1)
    setCetakOpen(true)
  }

  const kelasOptions = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>()
    for (const s of precomputedStudents) {
      if (!s.kelas_id) continue
      const existing = map.get(s.kelas_id)
      if (existing) {
        existing.count += 1
      } else {
        map.set(s.kelas_id, { label: s.namaKelas, count: 1 })
      }
    }
    return Array.from(map.entries())
      .map(([id, info]) => ({ id, ...info }))
      .sort((a, b) => a.label.localeCompare(b.label, 'id', { numeric: true, sensitivity: 'base' }))
  }, [precomputedStudents])

  const classScopedData = useMemo(
    () =>
      filterAndSortAnalitik(precomputedStudents, {
        kelasId: filterKelas,
        searchTerm: '',
        activeTab,
        statusFilter: 'ALL',
      }),
    [precomputedStudents, filterKelas, activeTab]
  )

  const finalFilteredData = useMemo(
    () =>
      filterAndSortAnalitik(precomputedStudents, {
        kelasId: filterKelas,
        searchTerm,
        activeTab,
        statusFilter,
      }),
    [precomputedStudents, filterKelas, searchTerm, activeTab, statusFilter]
  )

  const totalPages =
    pageSize === 'semua'
      ? 1
      : Math.max(1, Math.ceil(finalFilteredData.length / pageSize))
  const safePage = Math.min(page, totalPages)

  const paginatedData = useMemo(() => {
    if (pageSize === 'semua') return finalFilteredData
    const start = (safePage - 1) * pageSize
    return finalFilteredData.slice(start, start + pageSize)
  }, [finalFilteredData, pageSize, safePage])

  const arraySemester = useMemo(
    () =>
      filterSemester === 'ALL'
        ? ([1, 2, 3, 4, 5] as const)
        : ([Number(filterSemester)] as const),
    [filterSemester]
  )

  const activeMapelSNBPPerSmt = useMemo(
    () => getActiveMapelPerSmt(classScopedData, pengaturan.mapel_snbp),
    [classScopedData, pengaturan.mapel_snbp]
  )

  const activeMapelSPANPerSmt = useMemo(
    () => getActiveMapelPerSmt(classScopedData, pengaturan.mapel_span),
    [classScopedData, pengaturan.mapel_span]
  )

  const handleTabChange = (next: string) => {
    const tab = next as AnalitikTab
    setActiveTab(tab)
    if (tab === 'ijazah' || tab === 'persetujuan') {
      setViewMode('ranking')
    }
    setPage(1)
  }

  const handleKelasChange = (value: string) => {
    setFilterKelas(value)
    setPage(1)
  }

  const handleStatusChange = (value: string) => {
    setStatusFilter(value as AnalitikStatusFilter)
    setPage(1)
  }

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    setPage(1)
  }

  const handleResetFilters = () => {
    setFilterKelas('ALL')
    setStatusFilter('ALL')
    setFilterSemester('ALL')
    setSearchTerm('')
    setPage(1)
  }

  const hasActiveFilters =
    filterKelas !== 'ALL' ||
    (activeTab === 'snbp' && statusFilter !== 'ALL') ||
    (viewMode === 'rincian' &&
      (activeTab === 'snbp' || activeTab === 'span') &&
      filterSemester !== 'ALL') ||
    searchTerm.trim() !== ''

  const showUnconfiguredNotice =
    canManage &&
    activeTab !== 'persetujuan' &&
    ((activeTab === 'span' && pengaturan.mapel_span.length === 0) ||
      ((activeTab === 'snbp' || activeTab === 'ijazah') && pengaturan.mapel_snbp.length === 0))

  const handleExportExcel = async () => {
    if (activeTab === 'persetujuan') return
    setExportError(null)
    setIsExporting(true)

    try {
      const XLSX = await import('xlsx')
      const exportSource = filterAndSortAnalitik(precomputedStudents, {
        kelasId: filterKelas,
        searchTerm: '',
        activeTab,
        statusFilter,
      })

      if (activeTab === 'snbp' && viewMode === 'ranking') {
        const rows = exportSource.map((s) => ({
          'Ranking Global': s.rankSnbp,
          NISN: s.nisn || '-',
          'Nama Lengkap': s.nama_lengkap,
          Kelas: s.namaKelas,
          'Jumlah Nilai': s.jumlahSnbp,
          'Rata-rata SNBP': s.rataSnbp,
          'Status SNBP': s.isEligibleSnbp
            ? `ELIGIBLE (${globalSummary.kuotaPersen}%)`
            : 'Reguler',
        }))
        const ws = XLSX.utils.json_to_sheet(rows)
        ws['!cols'] = [
          { wch: 14 },
          { wch: 15 },
          { wch: 30 },
          { wch: 14 },
          { wch: 14 },
          { wch: 16 },
          { wch: 20 },
        ]
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, 'Laporan_SNBP')
        XLSX.writeFile(wb, 'MANSATAS_Laporan_SNBP.xlsx')
        return
      }

      if (activeTab === 'span' && viewMode === 'ranking') {
        const rows = exportSource.map((s) => ({
          'Ranking Global SPAN': s.rankSpan,
          NISN: s.nisn || '-',
          'Nama Lengkap': s.nama_lengkap,
          Kelas: s.namaKelas,
          'Jumlah Nilai SPAN': s.jumlahSpan,
          'Rata-rata SPAN': s.rataSpan,
        }))
        const ws = XLSX.utils.json_to_sheet(rows)
        ws['!cols'] = [
          { wch: 18 },
          { wch: 15 },
          { wch: 30 },
          { wch: 14 },
          { wch: 18 },
          { wch: 16 },
        ]
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, 'Laporan_SPAN')
        XLSX.writeFile(wb, 'MANSATAS_Laporan_SPAN.xlsx')
        return
      }

      if (activeTab === 'ijazah') {
        const rows = exportSource.map((s) => ({
          'Ranking Global Ijazah': s.rankIjazah,
          NISN: s.nisn || '-',
          'Nama Lengkap': s.nama_lengkap,
          Kelas: s.namaKelas,
          [`Rata-rata Rapor (${pengaturan.bobot_rapor}%)`]: s.rataSnbp,
          [`Nilai UM (${pengaturan.bobot_um}%)`]: s.rataUM,
          'Nilai Akhir Ijazah': s.nilaiAkhir,
        }))
        const ws = XLSX.utils.json_to_sheet(rows)
        ws['!cols'] = [
          { wch: 20 },
          { wch: 15 },
          { wch: 30 },
          { wch: 14 },
          { wch: 22 },
          { wch: 18 },
          { wch: 18 },
        ]
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, 'Laporan_IJAZAH')
        XLSX.writeFile(wb, 'MANSATAS_Laporan_IJAZAH.xlsx')
        return
      }

      const isSnbp = activeTab === 'snbp'
      const activeMapelObj = getActiveMapelPerSmt(
        exportSource,
        isSnbp ? pengaturan.mapel_snbp : pengaturan.mapel_span
      )

      const wsData: (string | number)[][] = []
      const merges: Array<{ s: { r: number; c: number }; e: { r: number; c: number } }> = []
      const baseHeaders = [
        'Rank',
        'NISN',
        'Nama Lengkap',
        'Kelas',
        isSnbp ? 'Status Kelayakan' : 'Jalur',
        'Jumlah Nilai',
        'Rata-rata',
      ]

      const row1: (string | number)[] = [...baseHeaders]
      let currentCol = baseHeaders.length

      for (const smt of [1, 2, 3, 4, 5] as const) {
        row1.push(`Semester ${smt}`)
        const mapels = activeMapelObj[smt]
        const colSpan = Math.max(1, mapels.length)
        for (let i = 1; i < colSpan; i++) row1.push('')
        merges.push({ s: { r: 0, c: currentCol }, e: { r: 0, c: currentCol + colSpan - 1 } })
        currentCol += colSpan
      }
      wsData.push(row1)

      const row2: (string | number)[] = Array(baseHeaders.length).fill('')
      for (let i = 0; i < baseHeaders.length; i++) {
        merges.push({ s: { r: 0, c: i }, e: { r: 1, c: i } })
      }
      for (const smt of [1, 2, 3, 4, 5] as const) {
        const mapels = activeMapelObj[smt]
        if (mapels.length === 0) {
          row2.push('-')
        } else {
          for (const mp of mapels) row2.push(mp)
        }
      }
      wsData.push(row2)

      for (const s of exportSource) {
        const statusStr = isSnbp ? (s.isEligibleSnbp ? 'ELIGIBLE' : 'Reguler') : 'SPAN-PTKIN'
        const rowData: (string | number)[] = [
          isSnbp ? s.rankSnbp : s.rankSpan,
          s.nisn || '-',
          s.nama_lengkap,
          s.namaKelas,
          statusStr,
          isSnbp ? s.jumlahSnbp : s.jumlahSpan,
          isSnbp ? s.rataSnbp : s.rataSpan,
        ]

        for (const smt of [1, 2, 3, 4, 5] as const) {
          const mapels = activeMapelObj[smt]
          if (mapels.length === 0) {
            rowData.push('')
          } else {
            const key = `nilai_smt${smt}` as keyof AnalitikNilaiRekap
            for (const mp of mapels) {
              const rawVal = s.rekap_nilai_akademik?.[key]?.[mp]
              rowData.push(
                typeof rawVal === 'number' && Number.isFinite(rawVal) && rawVal > 0 ? rawVal : ''
              )
            }
          }
        }
        wsData.push(rowData)
      }

      const ws = XLSX.utils.aoa_to_sheet(wsData)
      ws['!merges'] = merges
      ws['!cols'] = [
        { wch: 7 },
        { wch: 15 },
        { wch: 28 },
        { wch: 14 },
        { wch: 15 },
        { wch: 13 },
        { wch: 12 },
      ]

      const tipeSuffix = isSnbp ? 'DETAIL' : 'DETAIL_SPAN'
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, `Format_${tipeSuffix}`)
      XLSX.writeFile(wb, `MANSATAS_PDSS_${tipeSuffix}.xlsx`)
    } catch {
      setExportError('Gagal membuat file Excel. Silakan coba lagi.')
    } finally {
      setIsExporting(false)
    }
  }

  const avgCardConfig = useMemo(() => {
    if (activeTab === 'span') {
      return {
        label: 'Rata-rata SPAN-PTKIN',
        value: formatScore(globalSummary.avgAngkatanSpan),
        subtext:
          globalSummary.siswaDenganNilaiSpan > 0
            ? `${globalSummary.siswaDenganNilaiSpan} siswa ada nilai SPAN`
            : 'Belum ada data nilai SPAN',
      }
    }
    if (activeTab === 'ijazah') {
      return {
        label: 'Rata-rata Nilai Ijazah',
        value: formatScore(globalSummary.avgAngkatanIjazah),
        subtext: `Rapor ${pengaturan.bobot_rapor}% · UM ${pengaturan.bobot_um}%`,
      }
    }
    if (activeTab === 'persetujuan') {
      return {
        label: 'Ortu Setuju SNBP',
        value: snbpBundle.config.is_published
          ? `${snbpBundle.summary.mengikuti} / ${snbpBundle.summary.total}`
          : '–',
        subtext: snbpBundle.config.is_published
          ? `${snbpBundle.summary.tidakMengikuti} menolak · ${snbpBundle.summary.belum} belum`
          : 'Menunggu publikasi pengumuman',
      }
    }
    return {
      label: 'Rata-rata SNBP',
      value: formatScore(globalSummary.avgAngkatanSnbp),
      subtext:
        globalSummary.siswaDenganNilaiSnbp > 0
          ? `${globalSummary.siswaDenganNilaiSnbp} siswa ada nilai SNBP`
          : 'Belum ada data nilai SNBP',
    }
  }, [activeTab, globalSummary, pengaturan.bobot_rapor, pengaturan.bobot_um, snbpBundle])

  const siswaDenganNilaiCount =
    activeTab === 'span'
      ? globalSummary.siswaDenganNilaiSpan
      : globalSummary.siswaDenganNilaiSnbp

  const exportButtonLabel =
    activeTab === 'snbp'
      ? viewMode === 'rincian'
        ? 'Export PDSS'
        : 'Export SNBP'
      : activeTab === 'span'
        ? viewMode === 'rincian'
          ? 'Export SPAN Detail'
          : 'Export SPAN'
        : 'Export Ijazah'

  const activeMapelPerSmt =
    activeTab === 'span' ? activeMapelSPANPerSmt : activeMapelSNBPPerSmt

  const { config: annConfig, summary: annSummary } = snbpBundle

  return (
    <div className="space-y-4">
      <PageHeader
        title="Analitik Kelulusan & SNBP"
        description="Pemeringkatan kelas 12, pengumuman eligible SNBP, persetujuan orang tua, SPAN-PTKIN, dan simulasi ijazah."
        icon={LineChart}
        iconColor="text-emerald-600"
      >
        {(annConfig.is_published || canManage) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openCetak}
            className="h-9 gap-1.5 text-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Pengumuman
          </Button>
        )}
        {canManage && (
          <>
            <Button
              type="button"
              variant={annConfig.is_published ? 'outline' : 'default'}
              size="sm"
              onClick={openPublikasi}
              className={`h-9 gap-1.5 text-xs ${
                annConfig.is_published
                  ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              <Megaphone className="h-3.5 w-3.5" />
              {annConfig.is_published
                ? `Pengumuman (${annConfig.kuota_persen}%)`
                : 'Publikasi SNBP'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openImport}
              className="h-9 gap-1.5 text-xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Import Nilai
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                openPengaturan(
                  activeTab === 'span' ? 'span' : activeTab === 'ijazah' ? 'bobot' : 'snbp'
                )
              }
              className="h-9 gap-1.5 text-xs"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Pengaturan
            </Button>
          </>
        )}
      </PageHeader>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Siswa Kelas 12"
          value={formatInteger(globalSummary.totalSiswa)}
          subtext={
            isScoped
              ? `${precomputedStudents.length} siswa di kelas binaan Anda`
              : `${formatInteger(siswaDenganNilaiCount)} sudah memiliki nilai`
          }
          icon={<Users className="h-4 w-4 text-slate-400" />}
        />
        <KpiCard
          label={`Kuota SNBP (${globalSummary.kuotaPersen}%)`}
          value={`${formatInteger(globalSummary.kuotaCount)} siswa`}
          subtext={
            globalSummary.cutoffSnbp !== null
              ? `Batas ≥ ${formatScore(globalSummary.cutoffSnbp)} · penuh ${annConfig.kuota_penuh_persen}% (${globalSummary.kuota40Persen})`
              : `Dari kuota penuh ${annConfig.kuota_penuh_persen}% (${globalSummary.kuota40Persen} siswa)`
          }
          icon={<Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
          accent="emerald"
        />
        <KpiCard
          label={avgCardConfig.label}
          value={avgCardConfig.value}
          subtext={avgCardConfig.subtext}
          icon={
            activeTab === 'persetujuan' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <BarChart3 className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            )
          }
        />
        <div
          onClick={
            canManage
              ? () =>
                  openPengaturan(
                    activeTab === 'span' ? 'span' : activeTab === 'ijazah' ? 'bobot' : 'snbp'
                  )
              : undefined
          }
          role={canManage ? 'button' : undefined}
          tabIndex={canManage ? 0 : undefined}
          onKeyDown={
            canManage
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openPengaturan(
                      activeTab === 'span' ? 'span' : activeTab === 'ijazah' ? 'bobot' : 'snbp'
                    )
                  }
                }
              : undefined
          }
          className={`rounded-xl border border-surface bg-surface p-3.5 shadow-sm transition-colors ${
            canManage ? 'cursor-pointer hover:border-emerald-300 dark:hover:border-emerald-800' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {annConfig.is_published ? 'Status Pengumuman' : 'Konfigurasi Aktif'}
            </span>
            <SlidersHorizontal className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-1.5 text-lg font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
            {annConfig.is_published
              ? `Terbit ${annConfig.kuota_persen}% · ${annSummary.mengikuti}/${annSummary.total} Setuju`
              : `${pengaturan.mapel_snbp.length} SNBP · ${pengaturan.mapel_span.length} SPAN`}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {annConfig.is_published
              ? `${annConfig.tahap_label}`
              : `Rapor ${pengaturan.bobot_rapor}% · UM ${pengaturan.bobot_um}%`}
          </div>
        </div>
      </div>

      {/* Contextual Notice when mapel is not configured */}
      {showUnconfiguredNotice && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              {activeTab === 'span'
                ? 'Mata pelajaran acuan SPAN-PTKIN belum dipilih.'
                : 'Mata pelajaran acuan SNBP / PDSS belum dipilih.'}
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => openPengaturan(activeTab === 'span' ? 'span' : 'snbp')}
            className="h-7 border-amber-300 bg-white px-2.5 text-xs text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-950"
          >
            Atur Mapel Sekarang
          </Button>
        </div>
      )}

      {exportError && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {exportError}
          </span>
          <button
            type="button"
            aria-label="Tutup pesan"
            onClick={() => setExportError(null)}
            className="rounded p-0.5 hover:bg-rose-100 dark:hover:bg-rose-900"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="overflow-hidden rounded-xl border border-surface bg-surface shadow-sm"
      >
        {/* Tab Bar + View Mode + Export */}
        <div className="flex flex-col gap-2 border-b border-surface px-3 pt-2 pb-2 sm:flex-row sm:items-center sm:justify-between sm:pb-0">
          <div className="overflow-x-auto no-scrollbar">
            <TabsList className="h-auto bg-transparent p-0 gap-1">
              <TabsTrigger
                value="snbp"
                className="relative rounded-none border-b-2 border-transparent px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-500 shadow-none transition-colors hover:text-slate-900 data-[state=active]:border-emerald-600 data-[state=active]:bg-transparent data-[state=active]:text-emerald-700 data-[state=active]:shadow-none dark:text-slate-400 dark:hover:text-slate-200 dark:data-[state=active]:border-emerald-400 dark:data-[state=active]:text-emerald-400"
              >
                SNBP {globalSummary.kuotaPersen}%
              </TabsTrigger>
              <TabsTrigger
                value="span"
                className="relative rounded-none border-b-2 border-transparent px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-500 shadow-none transition-colors hover:text-slate-900 data-[state=active]:border-emerald-600 data-[state=active]:bg-transparent data-[state=active]:text-emerald-700 data-[state=active]:shadow-none dark:text-slate-400 dark:hover:text-slate-200 dark:data-[state=active]:border-emerald-400 dark:data-[state=active]:text-emerald-400"
              >
                SPAN-PTKIN
              </TabsTrigger>
              <TabsTrigger
                value="ijazah"
                className="relative rounded-none border-b-2 border-transparent px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-500 shadow-none transition-colors hover:text-slate-900 data-[state=active]:border-emerald-600 data-[state=active]:bg-transparent data-[state=active]:text-emerald-700 data-[state=active]:shadow-none dark:text-slate-400 dark:hover:text-slate-200 dark:data-[state=active]:border-emerald-400 dark:data-[state=active]:text-emerald-400"
              >
                Simulasi Ijazah
              </TabsTrigger>
              <TabsTrigger
                value="persetujuan"
                className="relative gap-1.5 rounded-none border-b-2 border-transparent px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-500 shadow-none transition-colors hover:text-slate-900 data-[state=active]:border-emerald-600 data-[state=active]:bg-transparent data-[state=active]:text-emerald-700 data-[state=active]:shadow-none dark:text-slate-400 dark:hover:text-slate-200 dark:data-[state=active]:border-emerald-400 dark:data-[state=active]:text-emerald-400"
              >
                <span>Persetujuan Ortu</span>
                {annSummary.perluPengganti > 0 ? (
                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    {annSummary.perluPengganti} ganti
                  </span>
                ) : annConfig.is_published && annSummary.total > 0 ? (
                  <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                    {annSummary.mengikuti}/{annSummary.total}
                  </span>
                ) : null}
              </TabsTrigger>
            </TabsList>
          </div>

          {activeTab !== 'persetujuan' && (
            <div className="flex items-center justify-between gap-2 sm:pb-2">
              {activeTab !== 'ijazah' && (
                <div
                  role="group"
                  aria-label="Mode tampilan tabel"
                  className="inline-flex rounded-lg border border-surface bg-surface-2 p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('ranking')
                      setPage(1)
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      viewMode === 'ranking'
                        ? 'bg-surface text-slate-900 shadow-sm dark:text-slate-50'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <ListOrdered className="h-3.5 w-3.5" />
                    Ranking
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('rincian')
                      setPage(1)
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      viewMode === 'rincian'
                        ? 'bg-surface text-slate-900 shadow-sm dark:text-slate-50'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <TableProperties className="h-3.5 w-3.5" />
                    Rincian Mapel
                  </button>
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isExporting || precomputedStudents.length === 0}
                onClick={handleExportExcel}
                className="h-8 gap-1.5 text-xs ml-auto sm:ml-0"
              >
                {isExporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {exportButtonLabel}
              </Button>
            </div>
          )}
        </div>

        {/* Unified Filter Bar (hanya untuk tab ranking/nilai) */}
        {activeTab !== 'persetujuan' && (
          <div
            data-dashboard-guide-target="filters"
            className="flex flex-wrap items-center gap-2.5 border-b border-surface-2 bg-surface-2/50 px-4 py-3"
          >
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Cari nama atau NISN..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="h-9 bg-surface pl-8 text-xs sm:text-sm"
              />
            </div>

            <div className="w-full sm:w-48">
              <Select value={filterKelas} onValueChange={handleKelasChange}>
                <SelectTrigger className="h-9 bg-surface text-xs sm:text-sm">
                  <SelectValue placeholder="Semua Kelas 12" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">
                    {isScoped ? 'Semua Kelas Binaan' : 'Semua Kelas 12'} ({precomputedStudents.length})
                  </SelectItem>
                  {kelasOptions.map((k) => (
                    <SelectItem key={k.id} value={k.id}>
                      {k.label} ({k.count})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {activeTab === 'snbp' && (
              <div className="w-full sm:w-44">
                <Select value={statusFilter} onValueChange={handleStatusChange}>
                  <SelectTrigger className="h-9 bg-surface text-xs sm:text-sm">
                    <SelectValue placeholder="Semua Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Status</SelectItem>
                    <SelectItem value="ELIGIBLE">
                      Eligible ({globalSummary.kuotaPersen}%)
                    </SelectItem>
                    <SelectItem value="REGULER">Reguler</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {(activeTab === 'snbp' || activeTab === 'span') && viewMode === 'rincian' && (
              <div className="w-full sm:w-40">
                <Select
                  value={filterSemester}
                  onValueChange={(v) => {
                    setFilterSemester(v)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className="h-9 bg-surface text-xs sm:text-sm">
                    <SelectValue placeholder="Semua Semester" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Semester</SelectItem>
                    <SelectItem value="1">Semester 1</SelectItem>
                    <SelectItem value="2">Semester 2</SelectItem>
                    <SelectItem value="3">Semester 3</SelectItem>
                    <SelectItem value="4">Semester 4</SelectItem>
                    <SelectItem value="5">Semester 5</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-9 gap-1.5 px-2.5 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            )}
          </div>
        )}

        {/* Tab Contents */}
        <div data-dashboard-guide-target="results">
          <TabsContent value="persetujuan" className="m-0">
            <TabPersetujuanOrtuSnbp
              bundle={snbpBundle}
              candidates={replacementCandidates}
              canManage={canManage}
              canAssignReplacement={canAssignReplacement}
              isScoped={isScoped}
              onOpenPublish={canManage ? openPublikasi : undefined}
            />
          </TabsContent>

          {activeTab !== 'persetujuan' && (
            <>
              {precomputedStudents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-4 text-center text-muted-foreground">
                  <GraduationCap className="mb-2.5 h-8 w-8 opacity-30" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {isScoped
                      ? 'Belum ada siswa kelas 12 di kelas binaan Anda.'
                      : 'Belum ada siswa kelas 12 aktif.'}
                  </p>
                </div>
              ) : finalFilteredData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-4 text-center text-muted-foreground">
                  <Search className="mb-2.5 h-8 w-8 opacity-30" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Tidak ada siswa yang sesuai dengan filter.
                  </p>
                  {hasActiveFilters && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleResetFilters}
                      className="mt-3 h-8 text-xs"
                    >
                      Reset Filter
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <TabsContent value="snbp" className="m-0">
                    {viewMode === 'ranking' ? (
                      <RankingTable
                        rows={paginatedData}
                        mode="snbp"
                        bobotRapor={pengaturan.bobot_rapor}
                        bobotUM={pengaturan.bobot_um}
                        onSelectSiswa={setSelectedSiswa}
                      />
                    ) : (
                      <RincianMatrixTable
                        rows={paginatedData}
                        mode="snbp"
                        arraySemester={arraySemester}
                        activeMapelPerSmt={activeMapelPerSmt}
                        kodeByMapel={kodeByMapel}
                        onSelectSiswa={setSelectedSiswa}
                      />
                    )}
                  </TabsContent>

                  <TabsContent value="span" className="m-0">
                    {viewMode === 'ranking' ? (
                      <RankingTable
                        rows={paginatedData}
                        mode="span"
                        bobotRapor={pengaturan.bobot_rapor}
                        bobotUM={pengaturan.bobot_um}
                        onSelectSiswa={setSelectedSiswa}
                      />
                    ) : (
                      <RincianMatrixTable
                        rows={paginatedData}
                        mode="span"
                        arraySemester={arraySemester}
                        activeMapelPerSmt={activeMapelPerSmt}
                        kodeByMapel={kodeByMapel}
                        onSelectSiswa={setSelectedSiswa}
                      />
                    )}
                  </TabsContent>

                  <TabsContent value="ijazah" className="m-0">
                    <RankingTable
                      rows={paginatedData}
                      mode="ijazah"
                      bobotRapor={pengaturan.bobot_rapor}
                      bobotUM={pengaturan.bobot_um}
                      onSelectSiswa={setSelectedSiswa}
                    />
                  </TabsContent>

                  <DataPagination
                    total={finalFilteredData.length}
                    page={safePage}
                    pageSize={pageSize}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                    entityLabel="siswa"
                    pageSizeOptions={[10, 20, 50, 100]}
                  />
                </>
              )}
            </>
          )}
        </div>
      </Tabs>

      {/* Detail Siswa Drawer */}
      <DetailSiswaSheet
        siswa={selectedSiswa}
        open={selectedSiswa !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedSiswa(null)
        }}
        pengaturan={pengaturan}
        activeTab={activeTab === 'persetujuan' ? 'snbp' : activeTab}
        totalSiswa={globalSummary.totalSiswa}
      />

      {/* Cetak Pengumuman (Admin, BK, Wali Kelas) */}
      <CetakPengumumanDialog
        open={cetakOpen}
        onOpenChange={setCetakOpen}
        sessionKey={cetakSession}
        canManage={canManage}
        isPublished={annConfig.is_published}
        kuotaPersen={annConfig.kuota_persen}
        tahunSnbp={annConfig.tahun_snbp}
        kelasOptions={kelasOptions}
      />

      {/* Pengaturan, Import & Publikasi (Khusus Admin) */}
      {canManage && (
        <>
          <PublikasiSnbpDialog
            open={publikasiOpen}
            onOpenChange={setPublikasiOpen}
            sessionKey={publikasiSession}
            config={annConfig}
            totalKelas12={globalSummary.totalSiswa}
            eligibleDenganNilai={globalSummary.siswaDenganNilaiSnbp}
            alreadyPublishedCount={annSummary.total}
          />
          <PengaturanSheet
            open={pengaturanOpen}
            onOpenChange={setPengaturanOpen}
            sessionKey={pengaturanSession}
            initialTab={pengaturanTab}
            pengaturan={pengaturan}
            mapelList={mapelList}
          />
          <ImportNilaiDialog
            open={importOpen}
            onOpenChange={setImportOpen}
            sessionKey={importSession}
          />
        </>
      )}
    </div>
  )
}

function KpiCard({
  label,
  value,
  subtext,
  icon,
  accent = 'slate',
}: {
  label: string
  value: string
  subtext: string
  icon: React.ReactNode
  accent?: 'slate' | 'emerald'
}) {
  const valueTone =
    accent === 'emerald'
      ? 'text-emerald-700 dark:text-emerald-400'
      : 'text-slate-900 dark:text-slate-50'

  return (
    <div className="rounded-xl border border-surface bg-surface p-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</span>
        {icon}
      </div>
      <div className={`mt-1.5 text-xl sm:text-2xl font-bold tracking-tight tabular-nums ${valueTone}`}>
        {value}
      </div>
      <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">{subtext}</div>
    </div>
  )
}

function RankingTable({
  rows,
  mode,
  bobotRapor,
  bobotUM,
  onSelectSiswa,
}: {
  rows: AnalitikSiswaComputed[]
  mode: 'snbp' | 'span' | 'ijazah'
  bobotRapor: number
  bobotUM: number
  onSelectSiswa: (siswa: AnalitikSiswaComputed) => void
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={`Tabel pemeringkatan ${mode.toUpperCase()}`}
      className="overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="bg-surface-2/80 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <th scope="col" className="w-16 border-b border-surface px-3 py-2.5 text-center">
              Rank
            </th>
            <th scope="col" className="min-w-[200px] border-b border-surface px-3 py-2.5 text-left">
              Siswa
            </th>
            <th scope="col" className="w-28 border-b border-surface px-3 py-2.5 text-left">
              Kelas
            </th>

            {mode === 'snbp' && (
              <>
                <th scope="col" className="w-28 border-b border-surface px-3 py-2.5 text-right">
                  Jumlah
                </th>
                <th scope="col" className="w-28 border-b border-surface px-3 py-2.5 text-right">
                  Rata-rata
                </th>
                <th scope="col" className="w-32 border-b border-surface px-3 py-2.5 text-center">
                  Status
                </th>
              </>
            )}

            {mode === 'span' && (
              <>
                <th scope="col" className="w-28 border-b border-surface px-3 py-2.5 text-right">
                  Jumlah
                </th>
                <th scope="col" className="w-32 border-b border-surface px-3 py-2.5 text-right">
                  Rata-rata SPAN
                </th>
              </>
            )}

            {mode === 'ijazah' && (
              <>
                <th scope="col" className="w-28 border-b border-surface px-3 py-2.5 text-right">
                  Rapor ({bobotRapor}%)
                </th>
                <th scope="col" className="w-28 border-b border-surface px-3 py-2.5 text-right">
                  UM ({bobotUM}%)
                </th>
                <th scope="col" className="w-32 border-b border-surface px-3 py-2.5 text-right text-emerald-700 dark:text-emerald-400">
                  Nilai Akhir
                </th>
              </>
            )}

            <th scope="col" className="w-10 border-b border-surface px-2 py-2.5 text-right">
              <span className="sr-only">Detail</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const rank =
              mode === 'span' ? s.rankSpan : mode === 'ijazah' ? s.rankIjazah : s.rankSnbp
            const highlightEligible = mode === 'snbp' && s.isEligibleSnbp

            return (
              <tr
                key={`${mode}-${s.id}`}
                onClick={() => onSelectSiswa(s)}
                className={`group cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                  highlightEligible ? 'bg-emerald-50/35 dark:bg-emerald-950/15' : ''
                }`}
              >
                <td className="border-b border-surface-2 px-3 py-3 text-center font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                  {rank}
                </td>
                <td className="border-b border-surface-2 px-3 py-3">
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {s.nama_lengkap}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    NISN {s.nisn || '–'}
                  </div>
                </td>
                <td className="border-b border-surface-2 px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                  {s.namaKelas}
                </td>

                {mode === 'snbp' && (
                  <>
                    <td className="border-b border-surface-2 px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {s.jumlahSnbp > 0 ? s.jumlahSnbp.toLocaleString('id-ID') : '–'}
                    </td>
                    <td
                      className={`border-b border-surface-2 px-3 py-3 text-right font-mono text-sm font-semibold tabular-nums ${
                        highlightEligible
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {formatScore(s.rataSnbp)}
                    </td>
                    <td className="border-b border-surface-2 px-3 py-3 text-center">
                      {s.isEligibleSnbp ? (
                        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          Eligible
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">Reguler</span>
                      )}
                    </td>
                  </>
                )}

                {mode === 'span' && (
                  <>
                    <td className="border-b border-surface-2 px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {s.jumlahSpan > 0 ? s.jumlahSpan.toLocaleString('id-ID') : '–'}
                    </td>
                    <td className="border-b border-surface-2 px-3 py-3 text-right font-mono text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {formatScore(s.rataSpan)}
                    </td>
                  </>
                )}

                {mode === 'ijazah' && (
                  <>
                    <td className="border-b border-surface-2 px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {formatScore(s.rataSnbp)}
                    </td>
                    <td className="border-b border-surface-2 px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {formatScore(s.rataUM)}
                    </td>
                    <td className="border-b border-surface-2 bg-emerald-50/30 px-3 py-3 text-right font-mono text-sm font-bold tabular-nums text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400">
                      {formatScore(s.nilaiAkhir)}
                    </td>
                  </>
                )}

                <td className="border-b border-surface-2 px-2 py-3 text-right">
                  <button
                    type="button"
                    aria-label={`Lihat rincian nilai ${s.nama_lengkap}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectSiswa(s)
                    }}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-surface-2 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function RincianMatrixTable({
  rows,
  mode,
  arraySemester,
  activeMapelPerSmt,
  kodeByMapel,
  onSelectSiswa,
}: {
  rows: AnalitikSiswaComputed[]
  mode: 'snbp' | 'span'
  arraySemester: readonly number[]
  activeMapelPerSmt: Record<1 | 2 | 3 | 4 | 5, string[]>
  kodeByMapel: Record<string, string>
  onSelectSiswa: (siswa: AnalitikSiswaComputed) => void
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={`Tabel rincian mapel ${mode.toUpperCase()}`}
      className="max-h-[580px] overflow-auto custom-scrollbar focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <table className="w-full border-separate border-spacing-0 text-xs sm:text-sm">
        <thead className="sticky top-0 z-30 bg-surface-2">
          <tr className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            <th
              rowSpan={2}
              scope="col"
              className="sticky left-0 top-0 z-40 min-w-[220px] sm:min-w-[250px] border-b border-r border-surface bg-surface-2 px-3 py-2.5 text-left shadow-[2px_0_4px_-2px_rgba(15,23,42,0.12)] dark:shadow-[2px_0_6px_-2px_rgba(0,0,0,0.45)]"
            >
              Rank / Siswa
            </th>
            <th
              rowSpan={2}
              scope="col"
              className="min-w-[74px] border-b border-r border-surface px-2.5 py-2.5 text-right"
            >
              Jumlah
            </th>
            <th
              rowSpan={2}
              scope="col"
              className="min-w-[82px] border-b border-r border-surface px-2.5 py-2.5 text-right"
            >
              Rata-rata
            </th>

            {arraySemester.map((smt) => {
              const activeMapels = activeMapelPerSmt[smt as 1 | 2 | 3 | 4 | 5] || []
              const colSpan = Math.max(1, activeMapels.length)
              return (
                <th
                  key={`h-${mode}-smt-${smt}`}
                  colSpan={colSpan}
                  scope="colgroup"
                  className="border-b border-r border-surface px-2 py-2 text-center text-[11px] uppercase tracking-wider"
                >
                  SMT {smt}
                </th>
              )
            })}
          </tr>

          <tr className="text-[11px] text-slate-500 dark:text-slate-400">
            {arraySemester.map((smt) => {
              const activeMapels = activeMapelPerSmt[smt as 1 | 2 | 3 | 4 | 5] || []
              if (activeMapels.length === 0) {
                return (
                  <th
                    key={`sub-${mode}-${smt}-empty`}
                    scope="col"
                    className="min-w-[44px] border-b border-r border-surface bg-surface-2 px-2 py-1.5 text-center font-normal"
                  >
                    –
                  </th>
                )
              }
              return activeMapels.map((mp) => (
                <th
                  key={`sub-${mode}-${smt}-${mp}`}
                  scope="col"
                  title={mp}
                  className="min-w-[54px] border-b border-r border-surface bg-surface-2 px-2 py-1.5 text-center font-medium whitespace-nowrap cursor-help"
                >
                  <span className="border-b border-dashed border-slate-300 dark:border-slate-600">
                    {getShortMapelLabel(mp, kodeByMapel)}
                  </span>
                </th>
              ))
            })}
          </tr>
        </thead>

        <tbody>
          {rows.map((s) => {
            const rank = mode === 'span' ? s.rankSpan : s.rankSnbp
            const jumlah = mode === 'span' ? s.jumlahSpan : s.jumlahSnbp
            const rata = mode === 'span' ? s.rataSpan : s.rataSnbp

            return (
              <tr
                key={`mat-${mode}-${s.id}`}
                onClick={() => onSelectSiswa(s)}
                className="group cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/70"
              >
                <td className="sticky left-0 z-20 border-b border-r border-surface-2 bg-surface px-3 py-2.5 shadow-[2px_0_4px_-2px_rgba(15,23,42,0.08)] group-hover:bg-slate-50 dark:shadow-[2px_0_6px_-2px_rgba(0,0,0,0.35)] dark:group-hover:bg-slate-800/70">
                  <div className="flex items-center gap-2.5">
                    <span className="min-w-[2.25rem] text-center text-xs font-semibold tabular-nums text-slate-400">
                      #{rank}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {s.nama_lengkap}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {s.nisn || '–'} · {s.namaKelas}
                      </div>
                    </div>
                  </div>
                </td>

                <td className="border-b border-r border-surface-2 px-2.5 py-2.5 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                  {jumlah > 0 ? jumlah.toLocaleString('id-ID') : '–'}
                </td>
                <td className="border-b border-r border-surface-2 bg-surface-2/40 px-2.5 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatScore(rata)}
                </td>

                {arraySemester.map((smt) => {
                  const activeMapels = activeMapelPerSmt[smt as 1 | 2 | 3 | 4 | 5] || []
                  if (activeMapels.length === 0) {
                    return (
                      <td
                        key={`val-${mode}-${s.id}-${smt}-empty`}
                        className="border-b border-r border-surface-2 px-2 py-2.5 text-center text-xs text-slate-400"
                      >
                        –
                      </td>
                    )
                  }
                  const key = `nilai_smt${smt}` as keyof AnalitikNilaiRekap
                  return activeMapels.map((mp) => {
                    const rawVal = s.rekap_nilai_akademik?.[key]?.[mp]
                    const display =
                      typeof rawVal === 'number' && Number.isFinite(rawVal) && rawVal > 0
                        ? rawVal
                        : '–'
                    return (
                      <td
                        key={`val-${mode}-${s.id}-${smt}-${mp}`}
                        className="border-b border-r border-surface-2 px-2 py-2.5 text-center font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300"
                      >
                        {display}
                      </td>
                    )
                  })
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
