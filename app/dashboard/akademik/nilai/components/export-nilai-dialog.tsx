'use client'

import { useMemo, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, FileSpreadsheet, Loader2, Search } from 'lucide-react'
import { openPdfFromUrl } from '@/lib/pdf/download'
import { NO_KELAS_ID, type RekapExportScope, type RekapExportUrut } from '@/lib/rekap-nilai-export'
import type { RekapSiswaRow } from '../actions'
import { SEMESTER_KEYS, SEMESTER_MAP } from '../constants'

type KelasOption = { id: string; label: string; count: number }

const ALL_MAPEL = '__all__'

function ToggleList({
  items,
  selected,
  onToggle,
  emptyText,
}: {
  items: Array<{ id: string; label: string; hint?: string }>
  selected: Set<string>
  onToggle: (id: string) => void
  emptyText: string
}) {
  if (items.length === 0) {
    return <p className="px-3 py-6 text-center text-xs text-muted-foreground">{emptyText}</p>
  }
  return (
    <div className="max-h-48 overflow-y-auto overscroll-contain divide-y divide-surface">
      {items.map((item) => (
        <label key={item.id} className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted/40">
          <Checkbox checked={selected.has(item.id)} onCheckedChange={() => onToggle(item.id)} />
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {item.hint && <span className="shrink-0 text-[11px] text-muted-foreground">{item.hint}</span>}
        </label>
      ))}
    </div>
  )
}

export function ExportNilaiDialog({
  siswa,
  kelasOptions,
  mapelOrder,
  defaultKelasId,
  defaultSemester,
  defaultKkm,
  scopedToTeachingAssignments,
  onClose,
}: {
  siswa: RekapSiswaRow[]
  kelasOptions: KelasOption[]
  mapelOrder: string[]
  defaultKelasId: string
  defaultSemester: string
  defaultKkm: number
  scopedToTeachingAssignments: boolean
  onClose: () => void
}) {
  const [semesters, setSemesters] = useState<Set<string>>(() => new Set([defaultSemester]))
  const [scope, setScope] = useState<RekapExportScope>(defaultKelasId ? 'kelas' : 'all')
  const [kelasIds, setKelasIds] = useState<Set<string>>(() => new Set(defaultKelasId ? [defaultKelasId] : []))
  const [siswaIds, setSiswaIds] = useState<Set<string>>(() => new Set())
  const [siswaQuery, setSiswaQuery] = useState('')
  const [mapel, setMapel] = useState(ALL_MAPEL)
  const [urut, setUrut] = useState<RekapExportUrut>('nama')
  const [perKelas, setPerKelas] = useState(true)
  const [kkm, setKkm] = useState(defaultKkm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggle = (setter: React.Dispatch<React.SetStateAction<Set<string>>>) => (id: string) =>
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  // Mapel yang dapat dipilih = mapel yang terlihat oleh user (sudah dibatasi server).
  const mapelOptions = useMemo(() => {
    const present = new Set(mapelOrder)
    for (const s of siswa) for (const n of Object.values(s.nilai)) for (const m of Object.keys(n)) present.add(m)
    return [...mapelOrder, ...Array.from(present).filter((m) => !mapelOrder.includes(m)).sort()]
  }, [siswa, mapelOrder])

  const kelasLabelById = useMemo(() => new Map(kelasOptions.map((k) => [k.id, k.label])), [kelasOptions])

  const siswaItems = useMemo(() => {
    const q = siswaQuery.trim().toLowerCase()
    return siswa
      .filter((s) => !q || s.nama_lengkap.toLowerCase().includes(q) || String(s.nisn || '').includes(q))
      .slice(0, 100)
      .map((s) => ({ id: s.id, label: s.nama_lengkap, hint: kelasLabelById.get(s.kelas_id || NO_KELAS_ID) }))
  }, [siswa, siswaQuery, kelasLabelById])

  const invalid =
    semesters.size === 0 ||
    (scope === 'kelas' && kelasIds.size === 0) ||
    (scope === 'siswa' && siswaIds.size === 0)

  const handleUnduh = async () => {
    if (invalid) {
      setError(semesters.size === 0 ? 'Pilih minimal satu semester.' : 'Pilih kelas atau siswa terlebih dahulu.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const body = {
        semesters: SEMESTER_KEYS.filter((k) => semesters.has(k)),
        scope,
        kelasIds: scope === 'kelas' ? Array.from(kelasIds) : [],
        siswaIds: scope === 'siswa' ? Array.from(siswaIds) : [],
        mapel: mapel === ALL_MAPEL ? null : mapel,
        urut,
        perKelas,
        kkm,
      }
      await openPdfFromUrl(`${window.location.origin}/api/xlsx/rekap-nilai`, undefined, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal membuat file Excel.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg rounded-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b pb-3">
          <DialogTitle className="flex items-center gap-2 text-sm font-semibold">
            <FileSpreadsheet className="h-4 w-4 text-slate-600 dark:text-slate-400" />
            Export Nilai ke Excel
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {error && (
            <div className="flex gap-2 rounded-lg border border-rose-100 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Semester */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Semester</Label>
              <button
                type="button"
                className="text-[11px] font-medium text-primary hover:underline"
                onClick={() => setSemesters(semesters.size === SEMESTER_KEYS.length ? new Set() : new Set(SEMESTER_KEYS))}
              >
                {semesters.size === SEMESTER_KEYS.length ? 'Kosongkan' : 'Pilih semua'}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {SEMESTER_KEYS.map((k) => (
                <label key={k} className="flex cursor-pointer items-center gap-2 rounded-md border border-surface px-2.5 py-1.5 text-xs hover:bg-muted/40">
                  <Checkbox checked={semesters.has(k)} onCheckedChange={() => toggle(setSemesters)(k)} />
                  {SEMESTER_MAP[k]}
                </label>
              ))}
            </div>
          </div>

          {/* Siswa */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Siswa</Label>
            <Select value={scope} onValueChange={(v) => setScope(v as RekapExportScope)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-sm">
                  {scopedToTeachingAssignments ? 'Semua siswa di kelas yang saya ajar' : 'Semua siswa'}
                </SelectItem>
                <SelectItem value="kelas" className="text-sm">Kelas tertentu</SelectItem>
                <SelectItem value="siswa" className="text-sm">Siswa tertentu</SelectItem>
              </SelectContent>
            </Select>

            {scope === 'kelas' && (
              <div className="rounded-lg border border-surface">
                <ToggleList
                  items={kelasOptions.map((k) => ({ id: k.id, label: k.label, hint: `${k.count} siswa` }))}
                  selected={kelasIds}
                  onToggle={toggle(setKelasIds)}
                  emptyText="Tidak ada kelas."
                />
              </div>
            )}

            {scope === 'siswa' && (
              <div className="rounded-lg border border-surface">
                <div className="relative border-b border-surface">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={siswaQuery}
                    onChange={(e) => setSiswaQuery(e.target.value)}
                    placeholder="Cari nama atau NISN..."
                    className="h-9 rounded-none border-0 pl-8 text-sm shadow-none focus-visible:ring-0"
                  />
                </div>
                <ToggleList
                  items={siswaItems}
                  selected={siswaIds}
                  onToggle={toggle(setSiswaIds)}
                  emptyText="Siswa tidak ditemukan."
                />
                {siswaIds.size > 0 && (
                  <div className="flex items-center justify-between border-t border-surface px-3 py-1.5 text-[11px] text-muted-foreground">
                    <span>{siswaIds.size} siswa dipilih</span>
                    <button type="button" className="font-medium text-primary hover:underline" onClick={() => setSiswaIds(new Set())}>
                      Kosongkan
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mapel */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Mata Pelajaran</Label>
            <Select value={mapel} onValueChange={setMapel}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value={ALL_MAPEL} className="text-sm">
                  {scopedToTeachingAssignments ? 'Semua mapel yang saya ajar' : 'Semua mata pelajaran'}
                </SelectItem>
                {mapelOptions.map((m) => (
                  <SelectItem key={m} value={m} className="text-sm">{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Urutan & KKM */}
          <div className="grid grid-cols-[1fr_88px] gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Urutkan</Label>
              <Select value={urut} onValueChange={(v) => setUrut(v as RekapExportUrut)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nama" className="text-sm">Nama (A–Z)</SelectItem>
                  <SelectItem value="nilai_desc" className="text-sm">Nilai tertinggi dulu</SelectItem>
                  <SelectItem value="nilai_asc" className="text-sm">Nilai terendah dulu</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">KKM</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={kkm}
                onChange={(e) => setKkm(Number(e.target.value) || 0)}
                className="h-9 text-sm"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <Checkbox checked={perKelas} onCheckedChange={(v) => setPerKelas(v === true)} />
            Kelompokkan per kelas (urutan berlaku di dalam tiap kelas)
          </label>

          <p className="rounded-lg border bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            {mapel === ALL_MAPEL
              ? 'Setiap semester menjadi satu lembar berisi nilai semua mapel, jumlah, dan rata-rata. Jika memilih lebih dari satu semester, ada lembar Ringkasan rata-rata per semester.'
              : 'Satu lembar berisi nilai mapel ini untuk tiap semester terpilih beserta rata-ratanya.'}
            {' '}Urutan nilai memakai rata-rata.
          </p>

          <Button onClick={handleUnduh} disabled={loading || invalid} className="h-10 w-full">
            {loading ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Menyiapkan Excel...</>
            ) : (
              <><FileSpreadsheet className="mr-2 h-4 w-4" />Unduh Excel</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
