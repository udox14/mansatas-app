'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  Megaphone,
  MessageCircle,
  RotateCcw,
  Search,
  Undo2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DataPagination } from '@/components/ui/data-pagination'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatScore } from '@/lib/analitik-kelulusan'
import { openSnbpPdfOrPrintFallback } from '@/lib/pdf/snbp-download'
import type {
  SnbpAnnouncementBundle,
  SnbpApprovalRow,
  SnbpCandidateRow,
} from '@/lib/snbp-announcement-shared'
import { formatDateTimeWIB } from '@/lib/time'
import {
  batalkanPenggantiSnbp,
  resetKonfirmasiOrtuSnbp,
  tunjukPenggantiSnbp,
} from '../actions'

type Props = {
  bundle: SnbpAnnouncementBundle
  candidates: SnbpCandidateRow[]
  canManage: boolean
  canAssignReplacement: boolean
  isScoped: boolean
  onOpenPublish?: () => void
}

type FilterStatus =
  | 'ALL'
  | 'mengikuti'
  | 'tidak_mengikuti'
  | 'belum'
  | 'perlu_pengganti'
  | 'pengganti'

function StatusPill({ status }: { status: SnbpApprovalRow['parent_decision'] }) {
  if (status === 'mengikuti') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Mengikuti
      </span>
    )
  }
  if (status === 'tidak_mengikuti') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
        <XCircle className="h-3 w-3" />
        Tidak Mengikuti
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
      <Clock3 className="h-3 w-3" />
      Belum Konfirmasi
    </span>
  )
}

function PilihPenggantiBody({
  replacedRow,
  candidates,
  onClose,
  onSuccess,
}: {
  replacedRow: SnbpApprovalRow
  candidates: SnbpCandidateRow[]
  onClose: () => void
  onSuccess: (msg: string) => void
}) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string>(candidates[0]?.siswa_id || '')
  const [note, setNote] = useState('')
  const [sendNotif, setSendNotif] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const filteredCandidates = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return candidates
    return candidates.filter(
      (c) =>
        c.nama_lengkap.toLowerCase().includes(q) ||
        (c.nisn ?? '').toLowerCase().includes(q) ||
        c.kelas_nama.toLowerCase().includes(q)
    )
  }, [candidates, query])

  const selectedCandidate = candidates.find((c) => c.siswa_id === selectedId) || null

  const handleConfirm = async () => {
    if (!selectedId) {
      setErrorMsg('Pilih satu siswa pengganti terlebih dahulu.')
      return
    }
    setSubmitting(true)
    setErrorMsg(null)
    const res = await tunjukPenggantiSnbp({
      replacedSiswaId: replacedRow.siswa_id,
      replacementSiswaId: selectedId,
      note: note.trim() || undefined,
      sendNotification: sendNotif,
    })
    setSubmitting(false)
    if (res.error) {
      setErrorMsg(res.error)
      return
    }
    router.refresh()
    onSuccess(res.success || 'Pengganti berhasil ditunjuk.')
    onClose()
  }

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-base">
          <UserPlus className="h-4 w-4 text-emerald-600" />
          Pilih Pengganti Siswa Eligible SNBP
        </DialogTitle>
        <DialogDescription className="text-xs">
          Menggantikan <strong>{replacedRow.nama_lengkap}</strong> ({replacedRow.kelas_nama}) yang menyatakan Tidak Mengikuti SNBP.
        </DialogDescription>
      </DialogHeader>

      {candidates.length === 0 ? (
        <div className="rounded-lg border border-dashed border-surface py-10 text-center text-xs text-muted-foreground">
          Tidak ada kandidat siswa kelas 12 tersisa di luar daftar eligible.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, NISN, atau kelas kandidat..."
              className="h-9 pl-8 text-xs"
            />
          </div>

          <ScrollArea className="h-64 rounded-lg border border-surface bg-surface-2/40 p-2">
            <div className="space-y-1.5">
              {filteredCandidates.slice(0, 120).map((c, idx) => {
                const active = selectedId === c.siswa_id
                return (
                  <button
                    key={c.siswa_id}
                    type="button"
                    onClick={() => setSelectedId(c.siswa_id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-600 dark:bg-emerald-950/40'
                        : 'border-surface bg-surface hover:bg-surface-2'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-400 tabular-nums">
                          #{c.rank_snbp}
                        </span>
                        <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                          {c.nama_lengkap}
                        </span>
                        {idx === 0 && !query.trim() && (
                          <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                            Rekomendasi Rank
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        NISN {c.nisn || '–'} · {c.kelas_nama}
                      </div>
                    </div>
                    <div className="shrink-0 text-right font-mono tabular-nums">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatScore(c.rata_snbp)}
                      </div>
                      <div className="text-[10px] text-muted-foreground">Rata-rata</div>
                    </div>
                  </button>
                )
              })}
              {filteredCandidates.length === 0 && (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  Kandidat tidak ditemukan.
                </p>
              )}
            </div>
          </ScrollArea>

          <div className="space-y-1.5">
            <Label htmlFor="replacement-note" className="text-xs">
              Catatan Penunjukan (Opsional)
            </Label>
            <Input
              id="replacement-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Disepakati bersama Guru BK dan wali kelas"
              className="h-9 text-xs"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs">
            <Checkbox
              checked={sendNotif}
              onCheckedChange={(v) => setSendNotif(v === true)}
            />
            <span>Kirim notifikasi ke Portal Orang Tua siswa pengganti</span>
          </label>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      )}

      <DialogFooter className="gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={submitting} className="h-8 text-xs">
          Batal
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={submitting || !selectedCandidate}
          onClick={handleConfirm}
          className="h-8 gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
        >
          {submitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <UserPlus className="h-3.5 w-3.5" />
          )}
          Tetapkan sebagai Pengganti
        </Button>
      </DialogFooter>
    </div>
  )
}

export function TabPersetujuanOrtuSnbp({
  bundle,
  candidates,
  canManage,
  canAssignReplacement,
  isScoped,
  onOpenPublish,
}: Props) {
  const router = useRouter()
  const { config, rows, summary } = bundle

  const [searchTerm, setSearchTerm] = useState('')
  const [filterKelas, setFilterKelas] = useState('ALL')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<number | 'semua'>(25)

  const [busySiswaId, setBusySiswaId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const [replacingRow, setReplacingRow] = useState<SnbpApprovalRow | null>(null)
  const [replaceSession, setReplaceSession] = useState(0)

  const kelasOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const r of rows) {
      if (r.kelas_id) map.set(r.kelas_id, r.kelas_nama)
    }
    return Array.from(map.entries())
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'id', { numeric: true, sensitivity: 'base' }))
  }, [rows])

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return rows.filter((r) => {
      if (filterKelas !== 'ALL' && r.kelas_id !== filterKelas) return false
      if (filterStatus === 'mengikuti' && r.parent_decision !== 'mengikuti') return false
      if (filterStatus === 'tidak_mengikuti' && r.parent_decision !== 'tidak_mengikuti') return false
      if (filterStatus === 'belum' && r.parent_decision !== 'belum') return false
      if (
        filterStatus === 'perlu_pengganti' &&
        !(r.parent_decision === 'tidak_mengikuti' && !r.replaced_by_siswa_id)
      ) {
        return false
      }
      if (filterStatus === 'pengganti' && r.eligibility_source !== 'pengganti') return false

      if (q) {
        const hay = `${r.nama_lengkap} ${r.nisn || ''} ${r.parent_name || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [rows, filterKelas, filterStatus, searchTerm])

  const totalPages =
    pageSize === 'semua' ? 1 : Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const safePage = Math.min(page, totalPages)

  const paginatedRows = useMemo(() => {
    if (pageSize === 'semua') return filteredRows
    const start = (safePage - 1) * pageSize
    return filteredRows.slice(start, start + pageSize)
  }, [filteredRows, pageSize, safePage])

  const handleOpenStatementPdf = async (row: SnbpApprovalRow) => {
    setBusySiswaId(row.siswa_id)
    setFeedback(null)
    try {
      await openSnbpPdfOrPrintFallback(
        `/api/pdf/snbp-pernyataan?siswaId=${encodeURIComponent(row.siswa_id)}`,
        `Surat_Pernyataan_SNBP_${config.tahun_snbp}_${row.nama_lengkap.replace(/\s+/g, '_')}.pdf`
      )
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal membuka surat pernyataan.',
      })
    } finally {
      setBusySiswaId(null)
    }
  }

  const handleResetConfirmation = async (row: SnbpApprovalRow) => {
    setBusySiswaId(row.siswa_id)
    setFeedback(null)
    const res = await resetKonfirmasiOrtuSnbp({ siswaId: row.siswa_id })
    setBusySiswaId(null)
    if (res.error) {
      setFeedback({ type: 'error', message: res.error })
      return
    }
    setFeedback({ type: 'success', message: res.success || 'Konfirmasi dibuka ulang.' })
    router.refresh()
  }

  const handleCancelReplacement = async (row: SnbpApprovalRow) => {
    setBusySiswaId(row.siswa_id)
    setFeedback(null)
    const res = await batalkanPenggantiSnbp({ replacementSiswaId: row.siswa_id })
    setBusySiswaId(null)
    if (res.error) {
      setFeedback({ type: 'error', message: res.error })
      return
    }
    setFeedback({ type: 'success', message: res.success || 'Pengganti dibatalkan.' })
    router.refresh()
  }

  if (!config.id || !config.is_published) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
        <Megaphone className="mb-3 h-9 w-9 text-slate-300 dark:text-slate-600" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Pengumuman Eligible SNBP {config.tahun_snbp} Belum Dipublikasikan
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          {canManage
            ? 'Setelah daftar kuota sementara (mis. 30% sebelum TKA) dipublikasikan, status persetujuan orang tua dan penunjukan pengganti akan tampil di sini.'
            : 'Pimpinan atau tim kurikulum belum mempublikasikan daftar siswa eligible SNBP untuk tahun ajaran aktif.'}
        </p>
        {canManage && onOpenPublish && (
          <Button
            type="button"
            size="sm"
            onClick={onOpenPublish}
            className="mt-4 h-9 gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
          >
            <Megaphone className="h-3.5 w-3.5" />
            Publikasikan Pengumuman Sekarang
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4 p-4">
      {isScoped && (
        <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
          Menampilkan siswa eligible pada kelas binaan BK atau kelas perwalian Anda.
        </div>
      )}

      {summary.perluPengganti > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Ada <strong>{summary.perluPengganti} siswa</strong> menyatakan Tidak Mengikuti dan belum ditunjuk penggantinya.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setFilterStatus('perlu_pengganti')
              setPage(1)
            }}
            className="h-7 border-amber-300 bg-white px-2.5 text-xs text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
          >
            Tampilkan Perlu Pengganti
          </Button>
        </div>
      )}

      {/* Ringkasan */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <div className="rounded-lg border border-surface bg-surface-2/50 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Total Diumumkan</span>
            <Users className="h-3.5 w-3.5" />
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
            {summary.total}
          </div>
          <div className="text-[11px] text-muted-foreground tabular-nums">
            {summary.kuotaUtama} utama · {summary.pengganti} pengganti
          </div>
        </div>

        <div className="rounded-lg border border-surface bg-surface-2/50 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Mengikuti (Setuju)</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {summary.mengikuti}
          </div>
          <div className="text-[11px] text-muted-foreground">Siap ikut SNBP {config.tahun_snbp}</div>
        </div>

        <div className="rounded-lg border border-surface bg-surface-2/50 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Tidak Mengikuti</span>
            <XCircle className="h-3.5 w-3.5 text-rose-600" />
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-rose-700 dark:text-rose-400">
            {summary.tidakMengikuti}
          </div>
          <div className="text-[11px] text-muted-foreground tabular-nums">
            {summary.perluPengganti} belum diganti
          </div>
        </div>

        <div className="rounded-lg border border-surface bg-surface-2/50 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Belum Konfirmasi</span>
            <Clock3 className="h-3.5 w-3.5 text-amber-600" />
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {summary.belum}
          </div>
          <div className="text-[11px] text-muted-foreground">Batas {config.batas_konfirmasi_label}</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-surface-2 bg-surface-2/50 p-3">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setPage(1)
            }}
            placeholder="Cari siswa, NISN, atau ortu..."
            className="h-9 bg-surface pl-8 text-xs"
          />
        </div>

        <div className="w-full sm:w-44">
          <Select
            value={filterKelas}
            onValueChange={(v) => {
              setFilterKelas(v)
              setPage(1)
            }}
          >
            <SelectTrigger className="h-9 bg-surface text-xs">
              <SelectValue placeholder="Semua Kelas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Kelas</SelectItem>
              {kelasOptions.map((k) => (
                <SelectItem key={k.id} value={k.id}>
                  {k.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-48">
          <Select
            value={filterStatus}
            onValueChange={(v) => {
              setFilterStatus(v as FilterStatus)
              setPage(1)
            }}
          >
            <SelectTrigger className="h-9 bg-surface text-xs">
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status ({rows.length})</SelectItem>
              <SelectItem value="mengikuti">Mengikuti ({summary.mengikuti})</SelectItem>
              <SelectItem value="tidak_mengikuti">Tidak Mengikuti ({summary.tidakMengikuti})</SelectItem>
              <SelectItem value="belum">Belum Konfirmasi ({summary.belum})</SelectItem>
              <SelectItem value="perlu_pengganti">Perlu Pengganti ({summary.perluPengganti})</SelectItem>
              <SelectItem value="pengganti">Peserta Pengganti ({summary.pengganti})</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {(searchTerm || filterKelas !== 'ALL' || filterStatus !== 'ALL') && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchTerm('')
              setFilterKelas('ALL')
              setFilterStatus('ALL')
              setPage(1)
            }}
            className="h-9 gap-1.5 text-xs text-muted-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {filteredRows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-surface py-12 text-center text-xs text-muted-foreground">
          Tidak ada siswa yang sesuai dengan filter.
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-surface">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-separate border-spacing-0 text-xs">
              <thead>
                <tr className="bg-surface-2/80 text-slate-600 dark:text-slate-300">
                  <th scope="col" className="w-14 border-b border-surface px-3 py-2.5 text-center font-semibold">
                    Rank
                  </th>
                  <th scope="col" className="min-w-[200px] border-b border-surface px-3 py-2.5 text-left font-semibold">
                    Siswa
                  </th>
                  <th scope="col" className="min-w-[170px] border-b border-surface px-3 py-2.5 text-left font-semibold">
                    Status Ortu
                  </th>
                  <th scope="col" className="min-w-[170px] border-b border-surface px-3 py-2.5 text-left font-semibold">
                    Penandatangan / Kontak
                  </th>
                  <th scope="col" className="border-b border-surface px-3 py-2.5 text-right font-semibold">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedRows.map((row) => {
                  const isBusy = busySiswaId === row.siswa_id
                  const needsReplacement =
                    row.parent_decision === 'tidak_mengikuti' && !row.replaced_by_siswa_id

                  return (
                    <tr
                      key={row.id}
                      className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                    >
                      <td className="border-b border-surface-2 px-3 py-3 text-center font-semibold tabular-nums text-slate-500">
                        #{row.rank_snapshot}
                      </td>
                      <td className="border-b border-surface-2 px-3 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {row.nama_lengkap}
                          </span>
                          {row.eligibility_source === 'pengganti' && (
                            <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                              Pengganti
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                          NISN {row.nisn || '–'} · {row.kelas_nama} · Rata {formatScore(row.rata_snapshot)}
                        </div>
                        {row.replaced_siswa_nama && (
                          <div className="mt-1 text-[11px] text-sky-700 dark:text-sky-400">
                            Menggantikan {row.replaced_siswa_nama}
                            {row.assignment_note ? ` (${row.assignment_note})` : ''}
                          </div>
                        )}
                      </td>
                      <td className="border-b border-surface-2 px-3 py-3">
                        <StatusPill status={row.parent_decision} />
                        {row.confirmed_at && (
                          <div className="mt-1 text-[11px] text-muted-foreground">
                            {formatDateTimeWIB(row.confirmed_at)} WIB
                          </div>
                        )}
                        {row.decline_reason && (
                          <div className="mt-1 max-w-[230px] text-[11px] text-rose-700 dark:text-rose-300">
                            Alasan: {row.decline_reason}
                          </div>
                        )}
                        {row.replaced_by_siswa_nama && (
                          <div className="mt-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                            Digantikan oleh: {row.replaced_by_siswa_nama}
                          </div>
                        )}
                      </td>
                      <td className="border-b border-surface-2 px-3 py-3">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {row.parent_name || row.nama_ayah || row.nama_ibu || '–'}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                          {row.parent_phone || row.nomor_whatsapp || 'Belum ada No. WA'}
                        </div>
                      </td>
                      <td className="border-b border-surface-2 px-3 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {row.wa_reminder_url && (
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="h-7 gap-1 px-2 text-[11px] text-emerald-700 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-950"
                            >
                              <a href={row.wa_reminder_url} target="_blank" rel="noreferrer">
                                <MessageCircle className="h-3 w-3" />
                                Ingatkan WA
                              </a>
                            </Button>
                          )}

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleOpenStatementPdf(row)}
                            className="h-7 gap-1 px-2 text-[11px]"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <FileText className="h-3 w-3" />
                            )}
                            Surat PDF
                          </Button>

                          {needsReplacement && canAssignReplacement && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => {
                                setReplacingRow(row)
                                setReplaceSession((s) => s + 1)
                              }}
                              className="h-7 gap-1 bg-emerald-600 px-2.5 text-[11px] text-white hover:bg-emerald-700"
                            >
                              <UserPlus className="h-3 w-3" />
                              Pilih Pengganti
                            </Button>
                          )}

                          {row.eligibility_source === 'pengganti' &&
                            row.parent_decision === 'belum' &&
                            canAssignReplacement && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleCancelReplacement(row)}
                                className="h-7 gap-1 px-2 text-[11px] text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950"
                              >
                                <Undo2 className="h-3 w-3" />
                                Batal Pengganti
                              </Button>
                            )}

                          {row.parent_decision !== 'belum' &&
                            !row.replaced_by_siswa_id &&
                            canManage && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleResetConfirmation(row)}
                                className="h-7 gap-1 px-2 text-[11px] text-slate-600 hover:text-amber-700 dark:text-slate-400"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Buka Ulang
                              </Button>
                            )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-surface-2 md:hidden">
            {paginatedRows.map((row) => {
              const isBusy = busySiswaId === row.siswa_id
              const needsReplacement =
                row.parent_decision === 'tidak_mengikuti' && !row.replaced_by_siswa_id
              return (
                <div key={row.id} className="space-y-2.5 p-3.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-slate-400">
                          #{row.rank_snapshot}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {row.nama_lengkap}
                        </span>
                        {row.eligibility_source === 'pengganti' && (
                          <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                            Pengganti
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {row.kelas_nama} · NISN {row.nisn || '–'} · Rata {formatScore(row.rata_snapshot)}
                      </div>
                    </div>
                    <StatusPill status={row.parent_decision} />
                  </div>

                  {row.decline_reason && (
                    <p className="text-[11px] text-rose-700 dark:text-rose-300">
                      Alasan: {row.decline_reason}
                    </p>
                  )}
                  {row.replaced_by_siswa_nama && (
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      Digantikan oleh: {row.replaced_by_siswa_nama}
                    </p>
                  )}
                  {row.replaced_siswa_nama && (
                    <p className="text-[11px] text-sky-700 dark:text-sky-400">
                      Menggantikan: {row.replaced_siswa_nama}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {row.wa_reminder_url && (
                      <Button asChild variant="outline" size="sm" className="h-7 gap-1 text-[11px] text-emerald-700">
                        <a href={row.wa_reminder_url} target="_blank" rel="noreferrer">
                          <MessageCircle className="h-3 w-3" />
                          WA
                        </a>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleOpenStatementPdf(row)}
                      className="h-7 gap-1 text-[11px]"
                    >
                      <FileText className="h-3 w-3" />
                      Surat PDF
                    </Button>
                    {needsReplacement && canAssignReplacement && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          setReplacingRow(row)
                          setReplaceSession((s) => s + 1)
                        }}
                        className="h-7 gap-1 bg-emerald-600 text-[11px] text-white hover:bg-emerald-700"
                      >
                        <UserPlus className="h-3 w-3" />
                        Pilih Pengganti
                      </Button>
                    )}
                    {row.eligibility_source === 'pengganti' &&
                      row.parent_decision === 'belum' &&
                      canAssignReplacement && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleCancelReplacement(row)}
                          className="h-7 gap-1 text-[11px] text-rose-600"
                        >
                          <Undo2 className="h-3 w-3" />
                          Batal Pengganti
                        </Button>
                      )}
                    {row.parent_decision !== 'belum' &&
                      !row.replaced_by_siswa_id &&
                      canManage && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleResetConfirmation(row)}
                          className="h-7 gap-1 text-[11px]"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Buka Ulang
                        </Button>
                      )}
                  </div>
                </div>
              )
            })}
          </div>

          <DataPagination
            total={filteredRows.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            entityLabel="siswa"
            pageSizeOptions={[25, 50, 100]}
          />
        </div>
      )}

      {/* Dialog Pilih Pengganti */}
      <Dialog
        open={replacingRow !== null}
        onOpenChange={(open) => {
          if (!open) setReplacingRow(null)
        }}
      >
        <DialogContent className="sm:max-w-lg">
          {replacingRow && (
            <PilihPenggantiBody
              key={`${replacingRow.siswa_id}-${replaceSession}`}
              replacedRow={replacingRow}
              candidates={candidates}
              onClose={() => setReplacingRow(null)}
              onSuccess={(msg) => setFeedback({ type: 'success', message: msg })}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
