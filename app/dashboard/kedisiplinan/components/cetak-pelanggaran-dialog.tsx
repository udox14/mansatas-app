'use client'

import { useMemo, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, FileText, Loader2, Printer } from 'lucide-react'
import { downloadAndOpenNativeFile } from '@/lib/pdf/download'

export type KelasOption = { id: string; tingkat: string | number; nomor_kelas: string | number; kelompok: string | null }

type Scope = 'all' | 'tingkat' | 'kelas'
type Periode = 'aktif' | 'semua' | 'rentang'
type Format = 'pdf' | 'xlsx'
type UrutSiswa = 'kelas' | 'nama' | 'poin' | 'jumlah'
type UrutTanggal = 'lama' | 'baru'

const collator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' })

function kelasLabel(kelas: KelasOption) {
  const kelompok = kelas.kelompok && kelas.kelompok !== 'UMUM' ? ` ${kelas.kelompok}` : ''
  return `${kelas.tingkat}-${kelas.nomor_kelas}${kelompok}`
}

export function CetakPelanggaranDialog({
  kelasList,
  tingkatList,
  hasActiveYear,
  onClose,
}: {
  kelasList: KelasOption[]
  tingkatList: string[]
  hasActiveYear: boolean
  onClose: () => void
}) {
  const sortedTingkat = useMemo(() => [...tingkatList].sort(collator.compare), [tingkatList])
  const sortedKelas = useMemo(
    () => [...kelasList].sort((a, b) => collator.compare(kelasLabel(a), kelasLabel(b))),
    [kelasList],
  )

  const [scope, setScope] = useState<Scope>('all')
  const [tingkat, setTingkat] = useState(sortedTingkat[0] || '')
  const [kelasId, setKelasId] = useState(sortedKelas[0]?.id || '')
  const [periode, setPeriode] = useState<Periode>(hasActiveYear ? 'aktif' : 'semua')
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const [urut, setUrut] = useState<UrutSiswa>('kelas')
  const [urutTanggal, setUrutTanggal] = useState<UrutTanggal>('lama')
  const [format, setFormat] = useState<Format>('pdf')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const invalid =
    (scope === 'tingkat' && !tingkat) ||
    (scope === 'kelas' && !kelasId) ||
    (periode === 'rentang' && (!dari || !sampai || dari > sampai))

  const handleUnduh = async () => {
    if (invalid) {
      setError(periode === 'rentang' && dari > sampai
        ? 'Tanggal awal tidak boleh melebihi tanggal akhir.'
        : 'Lengkapi pilihan cetak terlebih dahulu.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ scope, periode, urut, urutTanggal })
      if (scope === 'tingkat') params.set('tingkat', tingkat)
      if (scope === 'kelas') params.set('kelasId', kelasId)
      if (periode === 'rentang') { params.set('dari', dari); params.set('sampai', sampai) }
      await downloadAndOpenNativeFile(`/api/${format}/pelanggaran-siswa?${params.toString()}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal membuat dokumen.')
    } finally {
      setLoading(false)
    }
  }

  const formatLabel = format === 'pdf' ? 'PDF' : 'Excel'

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-md rounded-xl">
        <DialogHeader className="border-b pb-3">
          <DialogTitle className="flex items-center gap-2 text-sm font-semibold">
            <Printer className="h-4 w-4 text-slate-600 dark:text-slate-400" />
            Cetak Data Pelanggaran Siswa
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {error && (
            <div className="flex gap-2 rounded-lg border border-rose-100 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Cakupan</Label>
              <Select value={scope} onValueChange={value => setScope(value as Scope)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-sm">Semua siswa</SelectItem>
                  <SelectItem value="tingkat" className="text-sm">Per tingkat</SelectItem>
                  <SelectItem value="kelas" className="text-sm">Per kelas</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {scope === 'tingkat' && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Tingkat</Label>
                <Select value={tingkat} onValueChange={setTingkat}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Pilih tingkat" /></SelectTrigger>
                  <SelectContent>
                    {sortedTingkat.map(item => (
                      <SelectItem key={item} value={item} className="text-sm">Tingkat {item}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {scope === 'kelas' && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Kelas</Label>
                <Select value={kelasId} onValueChange={setKelasId}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    {sortedKelas.map(item => (
                      <SelectItem key={item.id} value={item.id} className="text-sm">{kelasLabel(item)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Periode Pelanggaran</Label>
            <Select value={periode} onValueChange={value => setPeriode(value as Periode)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {hasActiveYear && <SelectItem value="aktif" className="text-sm">Tahun ajaran aktif</SelectItem>}
                <SelectItem value="semua" className="text-sm">Semua riwayat</SelectItem>
                <SelectItem value="rentang" className="text-sm">Rentang tanggal</SelectItem>
              </SelectContent>
            </Select>
            {periode === 'rentang' && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Input type="date" value={dari} max={sampai || undefined} onChange={e => setDari(e.target.value)} className="h-9 text-sm" aria-label="Dari tanggal" />
                <Input type="date" value={sampai} min={dari || undefined} onChange={e => setSampai(e.target.value)} className="h-9 text-sm" aria-label="Sampai tanggal" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Urutkan Siswa</Label>
              <Select value={urut} onValueChange={value => setUrut(value as UrutSiswa)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="kelas" className="text-sm">Kelas, lalu nama</SelectItem>
                  <SelectItem value="nama" className="text-sm">Nama (A–Z)</SelectItem>
                  <SelectItem value="poin" className="text-sm">Poin terbanyak</SelectItem>
                  <SelectItem value="jumlah" className="text-sm">Pelanggaran terbanyak</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Urutan Tanggal</Label>
              <Select value={urutTanggal} onValueChange={value => setUrutTanggal(value as UrutTanggal)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="lama" className="text-sm">Terlama dulu</SelectItem>
                  <SelectItem value="baru" className="text-sm">Terbaru dulu</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Format</Label>
            <Select value={format} onValueChange={value => setFormat(value as Format)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="pdf" className="text-sm">PDF siap cetak</SelectItem>
                <SelectItem value="xlsx" className="text-sm">Excel (.xlsx)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2 rounded-lg border bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <FileText className="mt-0.5 h-4 w-4 shrink-0" />
            <p>Hanya siswa aktif yang memiliki catatan pelanggaran. Status SP dihitung dari total poin terverifikasi selama bersekolah.</p>
          </div>

          <Button onClick={handleUnduh} disabled={loading || invalid} className="h-10 w-full">
            {loading ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Menyiapkan {formatLabel}...</>
            ) : (
              <><Printer className="mr-2 h-4 w-4" />Unduh {formatLabel}</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
