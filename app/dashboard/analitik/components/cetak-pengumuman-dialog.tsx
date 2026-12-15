'use client'

import { useState } from 'react'
import { AlertCircle, FileSpreadsheet, Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { openPdfFromUrl } from '@/lib/pdf/download'
import { openSnbpPdfOrPrintFallback } from '@/lib/pdf/snbp-download'

type KelasOption = { id: string; label: string; count: number }

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessionKey: number
  canManage: boolean
  isPublished: boolean
  kuotaPersen: number
  tahunSnbp: number
  kelasOptions: KelasOption[]
}

function CetakPengumumanBody({
  canManage,
  isPublished,
  kuotaPersen,
  tahunSnbp,
  kelasOptions,
  onClose,
}: Omit<Props, 'open' | 'onOpenChange' | 'sessionKey'> & { onClose: () => void }) {
  const [source, setSource] = useState<'published' | 'simulasi'>(
    isPublished ? 'published' : 'simulasi'
  )
  const [filterMode, setFilterMode] = useState<'active' | 'all'>('active')
  const [kelasId, setKelasId] = useState('ALL')
  const [includeNilai, setIncludeNilai] = useState(true)
  const [includeStatus, setIncludeStatus] = useState(isPublished)
  const [busyType, setBusyType] = useState<'pdf' | 'xlsx' | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const buildQuery = () => {
    const params = new URLSearchParams()
    params.set('source', source)
    params.set('filter', filterMode)
    if (kelasId !== 'ALL') params.set('kelasId', kelasId)
    params.set('includeNilai', includeNilai ? '1' : '0')
    params.set('includeStatus', source === 'published' && includeStatus ? '1' : '0')
    if (source === 'simulasi') params.set('kuota', String(kuotaPersen))
    return params.toString()
  }

  const handleDownloadPdf = async () => {
    setBusyType('pdf')
    setErrorMsg(null)
    try {
      await openSnbpPdfOrPrintFallback(
        `/api/pdf/snbp-eligible?${buildQuery()}`,
        `Pengumuman_Eligible_SNBP_${tahunSnbp}_${kuotaPersen}pct.pdf`
      )
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyiapkan PDF pengumuman.')
    } finally {
      setBusyType(null)
    }
  }

  const handleDownloadXlsx = async () => {
    setBusyType('xlsx')
    setErrorMsg(null)
    try {
      await openPdfFromUrl(
        `/api/xlsx/snbp-eligible?${buildQuery()}`,
        `Pengumuman_Eligible_SNBP_${tahunSnbp}_${kuotaPersen}pct.xlsx`
      )
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyiapkan Excel pengumuman.')
    } finally {
      setBusyType(null)
    }
  }

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-base">
          <Printer className="h-4 w-4 text-emerald-600" />
          Cetak & Unduh Pengumuman SNBP {tahunSnbp}
        </DialogTitle>
        <DialogDescription className="text-xs">
          Unduh daftar siswa eligible dalam format PDF resmi berkop surat atau Excel terformat (2 sheet).
        </DialogDescription>
      </DialogHeader>

      {!isPublished && !canManage ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Pengumuman eligible SNBP belum dipublikasikan oleh pimpinan/admin.
        </div>
      ) : (
        <div className="space-y-3">
          {canManage && (
            <div className="space-y-1.5">
              <Label className="text-xs">Sumber Data</Label>
              <Select
                value={source}
                onValueChange={(v) => setSource(v as 'published' | 'simulasi')}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {isPublished && (
                    <SelectItem value="published">
                      Pengumuman Terbit (Termasuk Pengganti & Status Ortu)
                    </SelectItem>
                  )}
                  <SelectItem value="simulasi">
                    Pratinjau Kuota Aktif ({kuotaPersen}%)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {source === 'published' && (
            <div className="space-y-1.5">
              <Label className="text-xs">Cakupan Peserta</Label>
              <Select
                value={filterMode}
                onValueChange={(v) => setFilterMode(v as 'active' | 'all')}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">
                    Peserta Aktif (Tanpa siswa yang menolak + termasuk pengganti)
                  </SelectItem>
                  <SelectItem value="all">
                    Semua Riwayat (Termasuk siswa menolak & catatan pengganti)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs">Kelas</Label>
            <Select value={kelasId} onValueChange={setKelasId}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Kelas dalam Cakupan</SelectItem>
                {kelasOptions.map((k) => (
                  <SelectItem key={k.id} value={k.id}>
                    {k.label} ({k.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs">
              <Checkbox
                checked={includeNilai}
                onCheckedChange={(v) => setIncludeNilai(v === true)}
              />
              <span>Sertakan kolom Rata-rata Nilai SNBP</span>
            </label>
            {source === 'published' && (
              <label className="flex cursor-pointer items-center gap-2.5 text-xs">
                <Checkbox
                  checked={includeStatus}
                  onCheckedChange={(v) => setIncludeStatus(v === true)}
                />
                <span>Sertakan kolom Status Persetujuan Orang Tua</span>
              </label>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      )}

      <DialogFooter className="gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onClose} className="h-8 text-xs">
          Tutup
        </Button>
        {(isPublished || canManage) && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busyType !== null}
              onClick={handleDownloadXlsx}
              className="h-8 gap-1.5 text-xs"
            >
              {busyType === 'xlsx' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              )}
              Unduh Excel (.xlsx)
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busyType !== null}
              onClick={handleDownloadPdf}
              className="h-8 gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
            >
              {busyType === 'pdf' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Printer className="h-3.5 w-3.5" />
              )}
              Cetak / PDF Berkop
            </Button>
          </>
        )}
      </DialogFooter>
    </div>
  )
}

export function CetakPengumumanDialog({
  open,
  onOpenChange,
  sessionKey,
  ...rest
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <CetakPengumumanBody
          key={sessionKey}
          {...rest}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
