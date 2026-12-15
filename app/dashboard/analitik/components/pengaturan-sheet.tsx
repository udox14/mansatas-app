'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Save,
  Search,
  Settings2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { clampBobot, type AnalitikPengaturan } from '@/lib/analitik-kelulusan'
import { simpanPengaturanAkademik } from '../actions'

export type PengaturanSubTab = 'snbp' | 'span' | 'bobot'

type MapelOption = {
  id: string
  nama_mapel: string
  kode_mapel: string | null
}

type PengaturanSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessionKey: number
  initialTab: PengaturanSubTab
  pengaturan: AnalitikPengaturan
  mapelList: MapelOption[]
}

function MapelPickerSection({
  jalurLabel,
  accent,
  mapelList,
  selected,
  onChange,
}: {
  jalurLabel: string
  accent: 'emerald' | 'sky'
  mapelList: MapelOption[]
  selected: string[]
  onChange: (next: string[]) => void
}) {
  const [query, setQuery] = useState('')

  const filteredMapel = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return mapelList
    return mapelList.filter(
      (m) =>
        m.nama_mapel.toLowerCase().includes(q) ||
        (m.kode_mapel ?? '').toLowerCase().includes(q)
    )
  }, [mapelList, query])

  const selectedSet = useMemo(() => new Set(selected), [selected])

  const toggleMapel = (nama: string) => {
    if (selectedSet.has(nama)) {
      onChange(selected.filter((item) => item !== nama))
    } else {
      onChange([...selected, nama])
    }
  }

  const selectAllFiltered = () => {
    const next = [...selected]
    for (const m of filteredMapel) {
      if (!selectedSet.has(m.nama_mapel)) {
        next.push(m.nama_mapel)
      }
    }
    onChange(next)
  }

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= selected.length) return
    const next = [...selected]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  const accentBadge =
    accent === 'emerald'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
      : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'

  const checkClass =
    accent === 'emerald'
      ? 'data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600'
      : 'data-[state=checked]:bg-sky-600 data-[state=checked]:border-sky-600'

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Cari mapel ${jalurLabel}...`}
            className="h-8 pl-8 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={selectAllFiltered}
            disabled={filteredMapel.length === 0}
            className="h-8 px-2.5 text-xs"
          >
            Pilih Semua
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange([])}
            disabled={selected.length === 0}
            className="h-8 px-2.5 text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
          >
            Kosongkan
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Daftar Pilih */}
        <div className="rounded-lg border border-surface bg-surface-2/60 p-2.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              1. Daftar Mapel ({filteredMapel.length})
            </span>
          </div>
          <ScrollArea className="h-64 rounded-md border border-surface bg-surface p-2">
            {filteredMapel.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                Tidak ada mapel cocok.
              </p>
            ) : (
              <div className="space-y-1">
                {filteredMapel.map((m) => {
                  const id = `${jalurLabel}-${m.id}`
                  return (
                    <label
                      key={m.id}
                      htmlFor={id}
                      className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1.5 text-xs hover:bg-surface-2"
                    >
                      <Checkbox
                        id={id}
                        checked={selectedSet.has(m.nama_mapel)}
                        onCheckedChange={() => toggleMapel(m.nama_mapel)}
                        className={`mt-0.5 ${checkClass}`}
                      />
                      <span className="min-w-0 flex-1 leading-snug text-slate-700 dark:text-slate-200">
                        {m.nama_mapel}
                      </span>
                      {m.kode_mapel && (
                        <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          {m.kode_mapel}
                        </span>
                      )}
                    </label>
                  )
                })}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Urutan PDSS / SPAN */}
        <div className="rounded-lg border border-surface bg-surface-2/60 p-2.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              2. Urutan Kolom
            </span>
            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${accentBadge}`}>
              {selected.length} dipilih
            </span>
          </div>
          <ScrollArea className="h-64 rounded-md border border-surface bg-surface p-2">
            {selected.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                Belum ada mapel dipilih.
              </p>
            ) : (
              <div className="space-y-1.5">
                {selected.map((mp, idx) => (
                  <div
                    key={mp}
                    className="flex items-center gap-1.5 rounded-md border border-surface bg-surface-2/70 px-2 py-1.5 text-xs"
                  >
                    <span className="w-5 shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span className="min-w-0 flex-1 truncate text-slate-700 dark:text-slate-200" title={mp}>
                      {mp}
                    </span>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        aria-label={`Naikkan ${mp}`}
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-surface-3 hover:text-slate-800 disabled:opacity-30 dark:text-slate-400 dark:hover:text-slate-100"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Turunkan ${mp}`}
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === selected.length - 1}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-surface-3 hover:text-slate-800 disabled:opacity-30 dark:text-slate-400 dark:hover:text-slate-100"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${mp}`}
                        onClick={() => toggleMapel(mp)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}

function PengaturanSheetBody({
  initialTab,
  pengaturan,
  mapelList,
  onClose,
}: {
  initialTab: PengaturanSubTab
  pengaturan: AnalitikPengaturan
  mapelList: MapelOption[]
  onClose: () => void
}) {
  const router = useRouter()
  const [subTab, setSubTab] = useState<PengaturanSubTab>(initialTab)
  const [mapelSNBP, setMapelSNBP] = useState<string[]>(pengaturan.mapel_snbp)
  const [mapelSPAN, setMapelSPAN] = useState<string[]>(pengaturan.mapel_span)
  const [bobotInput, setBobotInput] = useState<string>(String(pengaturan.bobot_rapor))
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const bobotRapor = bobotInput.trim() === '' ? 0 : clampBobot(Number(bobotInput), 60)
  const bobotUM = 100 - bobotRapor

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setPending(true)
    setFeedback(null)

    const finalRapor = clampBobot(bobotInput.trim() === '' ? 0 : Number(bobotInput), 60)
    const finalUM = 100 - finalRapor

    try {
      const res = await simpanPengaturanAkademik({
        mapel_snbp: mapelSNBP,
        mapel_span: mapelSPAN,
        bobot_rapor: finalRapor,
        bobot_um: finalUM,
      })

      if (res.error) {
        setFeedback({ type: 'error', message: res.error })
      } else {
        setBobotInput(String(finalRapor))
        setFeedback({
          type: 'success',
          message: res.success || 'Pengaturan berhasil disimpan.',
        })
        router.refresh()
      }
    } catch {
      setFeedback({ type: 'error', message: 'Terjadi kesalahan saat menyimpan pengaturan.' })
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="flex h-full flex-col overflow-hidden">
      <SheetHeader className="border-b border-surface px-5 py-4 text-left">
        <div className="flex items-center gap-2.5 pr-6">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Settings2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <SheetTitle className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Pengaturan Rumus & Mapel
            </SheetTitle>
            <SheetDescription className="text-xs">
              Tentukan mata pelajaran acuan SNBP/SPAN-PTKIN dan bobot Simulasi Ijazah.
            </SheetDescription>
          </div>
        </div>
      </SheetHeader>

      {/* Sub-tabs */}
      <div className="border-b border-surface bg-surface-2/60 px-5">
        <div role="tablist" aria-label="Kategori Pengaturan" className="flex gap-1 overflow-x-auto">
          {(
            [
              { id: 'snbp', label: `Mapel SNBP (${mapelSNBP.length})` },
              { id: 'span', label: `Mapel SPAN (${mapelSPAN.length})` },
              { id: 'bobot', label: `Bobot Ijazah (${bobotRapor}/${bobotUM})` },
            ] as const
          ).map((tab) => {
            const active = subTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`relative whitespace-nowrap px-3 py-2.5 text-xs font-medium transition-colors ${
                  active
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 custom-scrollbar">
        {subTab === 'snbp' && (
          <MapelPickerSection
            jalurLabel="SNBP"
            accent="emerald"
            mapelList={mapelList}
            selected={mapelSNBP}
            onChange={setMapelSNBP}
          />
        )}

        {subTab === 'span' && (
          <MapelPickerSection
            jalurLabel="SPAN"
            accent="sky"
            mapelList={mapelList}
            selected={mapelSPAN}
            onChange={setMapelSPAN}
          />
        )}

        {subTab === 'bobot' && (
          <div className="space-y-5">
            <div className="rounded-lg border border-surface bg-surface-2/60 p-4 space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Proporsi Nilai Akhir Ijazah
                </h4>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Menghitung gabungan rata-rata rapor semester 1–5 (berdasar mapel SNBP) dan nilai Ujian Madrasah.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="bobot-rapor-input" className="text-xs font-medium">
                    Bobot Rapor 5 Semester (%)
                  </Label>
                  <Input
                    id="bobot-rapor-input"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={bobotInput}
                    onChange={(e) => setBobotInput(e.target.value)}
                    onBlur={() => setBobotInput(String(bobotRapor))}
                    className="h-9 font-semibold tabular-nums text-emerald-700 dark:text-emerald-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bobot-um-readonly" className="text-xs font-medium">
                    Bobot Ujian Madrasah (%)
                  </Label>
                  <Input
                    id="bobot-um-readonly"
                    type="number"
                    value={bobotUM}
                    readOnly
                    className="h-9 bg-surface-3 font-semibold tabular-nums text-slate-600 dark:text-slate-300"
                  />
                </div>
              </div>

              {/* Proportion visual bar */}
              <div className="space-y-2">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="bg-emerald-600 transition-all duration-200"
                    style={{ width: `${bobotRapor}%` }}
                  />
                  <div
                    className="bg-slate-400 transition-all duration-200 dark:bg-slate-500"
                    style={{ width: `${bobotUM}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>Rapor: {bobotRapor}%</span>
                  <span>Ujian Madrasah: {bobotUM}%</span>
                </div>
              </div>

              {/* Preset chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-muted-foreground mr-1">Preset cepat:</span>
                {[60, 50, 70, 100].map((preset) => (
                  <Button
                    key={preset}
                    type="button"
                    variant={bobotRapor === preset ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => setBobotInput(String(preset))}
                    className="h-7 px-2.5 text-[11px] tabular-nums"
                  >
                    {preset}/{100 - preset}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Feedback + Sticky Footer */}
      <div className="border-t border-surface bg-surface px-5 py-3.5 space-y-2.5">
        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <SheetFooter className="flex-row justify-end gap-2 sm:space-x-0">
          <Button type="button" variant="outline" size="sm" onClick={onClose} className="h-9">
            Tutup
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={pending}
            className="h-9 gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {pending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                Simpan Pengaturan
              </>
            )}
          </Button>
        </SheetFooter>
      </div>
    </form>
  )
}

export function PengaturanSheet({
  open,
  onOpenChange,
  sessionKey,
  initialTab,
  pengaturan,
  mapelList,
}: PengaturanSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full p-0 flex flex-col gap-0 sm:max-w-xl">
        <PengaturanSheetBody
          key={sessionKey}
          initialTab={initialTab}
          pengaturan={pengaturan}
          mapelList={mapelList}
          onClose={() => onOpenChange(false)}
        />
      </SheetContent>
    </Sheet>
  )
}
