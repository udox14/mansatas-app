'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, CheckCircle2, EyeOff, Loader2, Megaphone, Send } from 'lucide-react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { SnbpAnnouncementConfig } from '@/lib/snbp-announcement-shared'
import { simpanDanPublikasikanSnbp, tarikPengumumanSnbp } from '../actions'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessionKey: number
  config: SnbpAnnouncementConfig
  totalKelas12: number
  eligibleDenganNilai: number
  alreadyPublishedCount: number
}

function PublikasiSnbpDialogBody({
  config,
  totalKelas12,
  eligibleDenganNilai,
  alreadyPublishedCount,
  onClose,
}: Omit<Props, 'open' | 'onOpenChange' | 'sessionKey'> & { onClose: () => void }) {
  const router = useRouter()
  const [tahunSnbp, setTahunSnbp] = useState(String(config.tahun_snbp))
  const [kuotaPersen, setKuotaPersen] = useState(String(config.kuota_persen))
  const [kuotaPenuhPersen, setKuotaPenuhPersen] = useState(String(config.kuota_penuh_persen))
  const [tahapLabel, setTahapLabel] = useState(config.tahap_label)
  const [catatan, setCatatan] = useState(config.catatan_pengumuman)
  const [batasKonfirmasi, setBatasKonfirmasi] = useState(config.batas_konfirmasi_label)
  const [tujuanPengumpulan, setTujuanPengumpulan] = useState(config.tujuan_pengumpulan)
  const [sendNotification, setSendNotification] = useState(true)

  const [busyAction, setBusyAction] = useState<'draft' | 'publish' | 'unpublish' | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const parsedKuota = Math.max(1, Math.min(100, Math.round(Number(kuotaPersen) || 30)))
  const parsedKuotaPenuh = Math.max(1, Math.min(100, Math.round(Number(kuotaPenuhPersen) || 40)))
  const previewKuotaCount = Math.floor((totalKelas12 * parsedKuota) / 100)
  const previewFullCount = Math.floor((totalKelas12 * parsedKuotaPenuh) / 100)

  const applyPreset = (pct: number) => {
    setKuotaPersen(String(pct))
    if (pct === 30) {
      setTahapLabel('Tahap 1 (Sementara — Sebelum Nilai TKA)')
      setCatatan(
        'Pengumuman sementara kuota 30% dari total kuota 40% berdasarkan nilai rapor semester 1–5. Penetapan kuota penuh 40% akan dilakukan setelah nilai TKA resmi diterbitkan.'
      )
    } else if (pct === 40) {
      setTahapLabel('Tahap Final (Kuota Penuh 40% Pasca-TKA)')
      setCatatan(
        'Pengumuman resmi kuota penuh 40% berdasarkan hasil evaluasi nilai rapor dan TKA. Orang tua/wali wajib mengonfirmasi kesediaan mengikuti seleksi SNBP.'
      )
    }
  }

  const submitForm = async (publish: boolean) => {
    setBusyAction(publish ? 'publish' : 'draft')
    setFeedback(null)

    const res = await simpanDanPublikasikanSnbp({
      tahun_snbp: Number(tahunSnbp) || 2027,
      kuota_persen: parsedKuota,
      kuota_penuh_persen: parsedKuotaPenuh,
      tahap_label: tahapLabel,
      catatan_pengumuman: catatan,
      batas_konfirmasi_label: batasKonfirmasi,
      tujuan_pengumpulan: tujuanPengumpulan,
      publish,
      sendNotification,
    })

    setBusyAction(null)
    if (res.error) {
      setFeedback({ type: 'error', message: res.error })
      return
    }
    setFeedback({ type: 'success', message: res.success || 'Berhasil disimpan.' })
    router.refresh()
  }

  const handleUnpublish = async () => {
    setBusyAction('unpublish')
    setFeedback(null)
    const res = await tarikPengumumanSnbp()
    setBusyAction(null)
    if (res.error) {
      setFeedback({ type: 'error', message: res.error })
      return
    }
    setFeedback({ type: 'success', message: res.success || 'Pengumuman ditarik.' })
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-base">
          <Megaphone className="h-4 w-4 text-emerald-600" />
          Publikasi Pengumuman Eligible SNBP
        </DialogTitle>
        <DialogDescription className="text-xs">
          Atur kuota sementara (mis. 30% sebelum TKA) lalu publikasikan ke Portal Orang Tua. Persetujuan orang tua yang sudah masuk tetap aman saat kuota dinaikkan ke 40%.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3.5">
        <div className="rounded-lg border border-surface bg-surface-2/70 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Kuota Diumumkan Saat Ini
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant={parsedKuota === 30 ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => applyPreset(30)}
                className="h-7 px-2.5 text-[11px]"
              >
                30% (Tahap 1)
              </Button>
              <Button
                type="button"
                variant={parsedKuota === 40 ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => applyPreset(40)}
                className="h-7 px-2.5 text-[11px]"
              >
                40% (Penuh)
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <Label htmlFor="pub-tahun-snbp" className="text-[11px]">
                Tahun SNBP
              </Label>
              <Input
                id="pub-tahun-snbp"
                type="number"
                value={tahunSnbp}
                onChange={(e) => setTahunSnbp(e.target.value)}
                className="h-8 text-xs tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="pub-kuota-pct" className="text-[11px]">
                Kuota Aktif (%)
              </Label>
              <Input
                id="pub-kuota-pct"
                type="number"
                min={1}
                max={100}
                value={kuotaPersen}
                onChange={(e) => setKuotaPersen(e.target.value)}
                className="h-8 text-xs font-semibold tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="pub-kuota-full" className="text-[11px]">
                Kuota Penuh (%)
              </Label>
              <Input
                id="pub-kuota-full"
                type="number"
                min={1}
                max={100}
                value={kuotaPenuhPersen}
                onChange={(e) => setKuotaPenuhPersen(e.target.value)}
                className="h-8 text-xs tabular-nums"
              />
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground tabular-nums">
            Estimasi kuota <strong>{parsedKuota}%</strong>: <strong>{previewKuotaCount} siswa</strong> (dari kuota penuh {parsedKuotaPenuh}% = {previewFullCount} siswa, total kelas 12: {totalKelas12}, memiliki nilai SNBP: {eligibleDenganNilai}).
            {alreadyPublishedCount > 0 && ` Saat ini sudah terdata ${alreadyPublishedCount} siswa pada pengumuman aktif.`}
          </p>
        </div>

        <div className="space-y-1">
          <Label htmlFor="pub-tahap" className="text-xs">
            Label Tahap Pengumuman
          </Label>
          <Input
            id="pub-tahap"
            value={tahapLabel}
            onChange={(e) => setTahapLabel(e.target.value)}
            className="h-9 text-xs"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="pub-catatan" className="text-xs">
            Catatan Pengumuman (Ditampilkan ke Orang Tua & Dokumen Cetak)
          </Label>
          <Textarea
            id="pub-catatan"
            rows={3}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            className="text-xs"
          />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="pub-batas" className="text-xs">
              Batas Pengumpulan Surat
            </Label>
            <Input
              id="pub-batas"
              value={batasKonfirmasi}
              onChange={(e) => setBatasKonfirmasi(e.target.value)}
              placeholder="13 Januari 2027"
              className="h-9 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pub-tujuan" className="text-xs">
              Tujuan Pengumpulan Fisik
            </Label>
            <Input
              id="pub-tujuan"
              value={tujuanPengumpulan}
              onChange={(e) => setTujuanPengumpulan(e.target.value)}
              placeholder="Guru BK"
              className="h-9 text-xs"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-surface px-3 py-2 text-xs">
          <Checkbox
            checked={sendNotification}
            onCheckedChange={(v) => setSendNotification(v === true)}
          />
          <span>Kirim notifikasi ke Portal Orang Tua untuk siswa eligible baru</span>
        </label>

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
      </div>

      <DialogFooter className="flex-wrap justify-between gap-2 pt-1 sm:justify-between">
        <div>
          {config.is_published && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busyAction !== null}
              onClick={handleUnpublish}
              className="h-8 gap-1.5 border-rose-200 text-xs text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950"
            >
              {busyAction === 'unpublish' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" />
              )}
              Tarik Pengumuman
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={busyAction !== null} className="h-8 text-xs">
            Tutup
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busyAction !== null}
            onClick={() => submitForm(false)}
            className="h-8 text-xs"
          >
            {busyAction === 'draft' ? 'Menyimpan...' : 'Simpan Draft'}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busyAction !== null}
            onClick={() => submitForm(true)}
            className="h-8 gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
          >
            {busyAction === 'publish' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            {config.is_published ? 'Perbarui & Publikasikan' : 'Publikasikan ke Portal'}
          </Button>
        </div>
      </DialogFooter>
    </div>
  )
}

export function PublikasiSnbpDialog({
  open,
  onOpenChange,
  sessionKey,
  ...rest
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <PublikasiSnbpDialogBody
          key={sessionKey}
          {...rest}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
