'use client'

import { useEffect, useMemo, useState } from 'react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Loader2, FileSpreadsheet, AlertTriangle, Users, Download } from 'lucide-react'
import { getRekapNilaiTabel, type RekapSiswaRow } from '../actions'
import { SEMESTER_MAP, SEMESTER_KEYS } from '../constants'
import { ExportNilaiDialog } from './export-nilai-dialog'

const DEFAULT_KKM = 77

type KelasGroup = { id: string; label: string; siswa: RekapSiswaRow[] }

function kelasLabel(s: RekapSiswaRow) {
  if (!s.kelas_id) return 'Tanpa Kelas'
  return `${s.tingkat}-${s.nomor_kelas} ${s.kelompok}`
}

export function RekapTabel() {
  const [loading, setLoading] = useState(true)
  const [siswa, setSiswa] = useState<RekapSiswaRow[]>([])
  const [mapelOrder, setMapelOrder] = useState<string[]>([])
  const [kodeByMapel, setKodeByMapel] = useState<Record<string, string>>({})
  const [scopedToTeachingAssignments, setScopedToTeachingAssignments] = useState(false)
  const [semester, setSemester] = useState('nilai_smt1')
  const [kelasId, setKelasId] = useState<string>('')
  const [kkm, setKkm] = useState<number>(DEFAULT_KKM)
  const [exportOpen, setExportOpen] = useState(false)

  useEffect(() => {
    getRekapNilaiTabel()
      .then((res) => {
        setSiswa(res.siswa)
        setMapelOrder(res.mapelOrder)
        setKodeByMapel(res.kodeByMapel || {})
        setScopedToTeachingAssignments(res.scopedToTeachingAssignments)
      })
      .finally(() => setLoading(false))
  }, [])

  // Daftar kelas (grup)
  const kelasGroups = useMemo<KelasGroup[]>(() => {
    const map = new Map<string, KelasGroup>()
    for (const s of siswa) {
      const id = s.kelas_id || '__none__'
      if (!map.has(id)) map.set(id, { id, label: kelasLabel(s), siswa: [] })
      map.get(id)!.siswa.push(s)
    }
    return Array.from(map.values())
  }, [siswa])

  const selectedKelasId = kelasId || kelasGroups[0]?.id || ''
  const activeKelas = kelasGroups.find((k) => k.id === selectedKelasId)

  // Kolom mapel = union mapel yg punya nilai di kelas+semester ini, urut sesuai master
  const mapelCols = useMemo<string[]>(() => {
    if (!activeKelas) return []
    const present = new Set<string>()
    for (const s of activeKelas.siswa) {
      const n = s.nilai[semester] || {}
      Object.keys(n).forEach((k) => present.add(k))
    }
    const ordered = mapelOrder.filter((m) => present.has(m))
    const extras = Array.from(present).filter((m) => !mapelOrder.includes(m)).sort()
    return [...ordered, ...extras]
  }, [activeKelas, semester, mapelOrder])

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Memuat rekap nilai...
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {scopedToTeachingAssignments && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          Data dibatasi pada mata pelajaran dan kelas yang Anda ajar pada tahun ajaran aktif. Untuk Kelas 10 (Semester 1–2), mapel IPA/IPS peminatan menampilkan nilai IPA/IPS Terpadu dan mapel TL menampilkan nilai mapel induknya.
        </div>
      )}
      {/* Kontrol */}
      <div className="rounded-lg border border-surface bg-surface p-4 flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="space-y-1.5 w-full sm:w-56">
          <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Kelas</Label>
          <Select value={selectedKelasId} onValueChange={setKelasId}>
            <SelectTrigger className="h-9 text-xs rounded-lg"><SelectValue placeholder="Pilih kelas..." /></SelectTrigger>
            <SelectContent>
              {kelasGroups.map((k) => (
                <SelectItem key={k.id} value={k.id} className="text-xs">
                  {k.label} ({k.siswa.length})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 w-full sm:w-56">
          <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Semester</Label>
          <Select value={semester} onValueChange={setSemester}>
            <SelectTrigger className="h-9 text-xs rounded-lg"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SEMESTER_KEYS.map((k) => (
                <SelectItem key={k} value={k} className="text-xs">{SEMESTER_MAP[k]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 w-full sm:w-32">
          <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400">KKM</Label>
          <Input
            type="number"
            min={0}
            max={100}
            value={kkm}
            onChange={(e) => setKkm(Number(e.target.value) || 0)}
            className="h-9 text-xs rounded-lg"
          />
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground sm:ml-auto pb-1.5">
          <span className="inline-block w-3 h-3 rounded-sm bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800" />
          Nilai di bawah KKM ({kkm})
        </div>

        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 text-xs"
          disabled={siswa.length === 0}
          onClick={() => setExportOpen(true)}
        >
          <Download className="h-3.5 w-3.5" /> Export Excel
        </Button>
      </div>

      {exportOpen && (
        <ExportNilaiDialog
          siswa={siswa}
          kelasOptions={kelasGroups.map((k) => ({ id: k.id, label: k.label, count: k.siswa.length }))}
          mapelOrder={mapelOrder}
          defaultKelasId={selectedKelasId}
          defaultSemester={semester}
          defaultKkm={kkm}
          scopedToTeachingAssignments={scopedToTeachingAssignments}
          onClose={() => setExportOpen(false)}
        />
      )}

      {/* Tabel */}
      {!activeKelas || activeKelas.siswa.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Users className="h-6 w-6 opacity-40" />
          {scopedToTeachingAssignments
            ? 'Belum ada siswa aktif pada kelas yang Anda ajar di tahun ajaran aktif.'
            : 'Tidak ada siswa pada kelas ini.'}
        </div>
      ) : mapelCols.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <FileSpreadsheet className="h-6 w-6 opacity-40" />
          Belum ada nilai untuk {SEMESTER_MAP[semester]} di kelas {activeKelas.label}.
        </div>
      ) : (
        <RekapTable kelas={activeKelas} semester={semester} mapelCols={mapelCols} kkm={kkm} kodeByMapel={kodeByMapel} />
      )}
    </div>
  )
}

function RekapTable({
  kelas,
  semester,
  mapelCols,
  kkm,
  kodeByMapel,
}: {
  kelas: KelasGroup
  semester: string
  mapelCols: string[]
  kkm: number
  kodeByMapel: Record<string, string>
}) {
  // Hitung per-siswa
  const rows = kelas.siswa.map((s) => {
    const n = s.nilai[semester] || {}
    const vals = mapelCols.map((m) => (typeof n[m] === 'number' ? n[m] : null))
    const filled = vals.filter((v): v is number => v !== null)
    const jumlah = filled.reduce((a, b) => a + b, 0)
    const rata = filled.length ? jumlah / filled.length : null
    const tuntas = filled.length > 0 && filled.every((v) => v >= kkm)
    return { s, vals, jumlah, rata, belowCount: filled.filter((v) => v < kkm).length, tuntas }
  })

  // Rata-rata kelas per mapel
  const mapelAvg = mapelCols.map((_, ci) => {
    const col = rows.map((r) => r.vals[ci]).filter((v): v is number => v !== null)
    return col.length ? col.reduce((a, b) => a + b, 0) / col.length : null
  })

  const fmt = (v: number | null) => (v === null ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(1))
  const cellBelow = (v: number | null) => v !== null && v < kkm

  return (
    <div className="rounded-lg border border-surface overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-label={`Tabel rekap nilai ${kelas.label} ${SEMESTER_MAP[semester]}`}
        className="overflow-x-auto overscroll-x-contain focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <table className="min-w-full table-auto border-separate border-spacing-0 text-xs">
          <thead>
            <tr className="bg-surface-2 text-slate-600 dark:text-slate-300">
              <th
                scope="col"
                className="sticky left-0 z-20 bg-surface-2 w-8 min-w-[32px] max-w-[32px] px-1.5 py-2 text-left font-semibold border-b border-surface whitespace-nowrap"
              >
                #
              </th>
              <th
                scope="col"
                className="sticky left-8 z-20 bg-surface-2 w-[136px] min-w-[136px] max-w-[136px] sm:w-[180px] sm:min-w-[180px] sm:max-w-[180px] px-2.5 sm:px-3 py-2 text-left font-semibold border-b border-r border-surface whitespace-nowrap shadow-[2px_0_4px_-2px_rgba(15,23,42,0.12)] dark:shadow-[2px_0_6px_-2px_rgba(0,0,0,0.45)]"
              >
                Nama Siswa
              </th>
              {mapelCols.map((m) => (
                <th
                  key={m}
                  scope="col"
                  title={m}
                  className="min-w-[56px] px-2 py-2 text-center font-semibold border-b border-surface whitespace-nowrap cursor-help"
                >
                  {kodeByMapel[m] || m}
                </th>
              ))}
              <th
                scope="col"
                className="min-w-[56px] px-2 py-2 text-center font-bold border-b border-l border-surface bg-surface-2 whitespace-nowrap"
              >
                Jml
              </th>
              <th
                scope="col"
                className="min-w-[56px] px-2 py-2 text-center font-bold border-b border-surface bg-surface-2 whitespace-nowrap"
              >
                Rata
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => {
              const rowBorder = ri < rows.length - 1 ? 'border-b border-surface' : ''
              return (
                <tr key={r.s.id} className="hover:bg-muted/40">
                  <td
                    className={`sticky left-0 z-10 bg-surface w-8 min-w-[32px] max-w-[32px] px-1.5 py-1.5 text-muted-foreground tabular-nums whitespace-nowrap ${rowBorder}`}
                  >
                    {ri + 1}
                  </td>
                  <th
                    scope="row"
                    className={`sticky left-8 z-10 bg-surface w-[136px] min-w-[136px] max-w-[136px] sm:w-[180px] sm:min-w-[180px] sm:max-w-[180px] px-2.5 sm:px-3 py-1.5 text-left font-normal border-r border-surface shadow-[2px_0_4px_-2px_rgba(15,23,42,0.12)] dark:shadow-[2px_0_6px_-2px_rgba(0,0,0,0.45)] ${rowBorder}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{r.s.nama_lengkap}</span>
                      {r.belowCount > 0 && (
                        <span title={`${r.belowCount} mapel di bawah KKM`}>
                          <AlertTriangle className="h-3 w-3 text-rose-500 shrink-0" />
                        </span>
                      )}
                    </div>
                    <span className="block text-[10px] text-muted-foreground truncate">{r.s.nisn}</span>
                  </th>
                  {r.vals.map((v, ci) => (
                    <td
                      key={ci}
                      className={`min-w-[56px] px-2 py-1.5 text-center tabular-nums whitespace-nowrap ${rowBorder} ${
                        cellBelow(v)
                          ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-semibold'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {fmt(v)}
                    </td>
                  ))}
                  <td
                    className={`min-w-[56px] px-2 py-1.5 text-center font-bold tabular-nums whitespace-nowrap border-l border-surface bg-surface-2/40 ${rowBorder}`}
                  >
                    {fmt(r.jumlah)}
                  </td>
                  <td
                    className={`min-w-[56px] px-2 py-1.5 text-center font-bold tabular-nums whitespace-nowrap bg-surface-2/40 ${rowBorder} ${
                      cellBelow(r.rata) ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {fmt(r.rata)}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="bg-surface-2 font-semibold text-slate-700 dark:text-slate-200">
              <td className="sticky left-0 z-10 bg-surface-2 w-8 min-w-[32px] max-w-[32px] px-1.5 py-2 border-t border-surface" />
              <th
                scope="row"
                className="sticky left-8 z-10 bg-surface-2 w-[136px] min-w-[136px] max-w-[136px] sm:w-[180px] sm:min-w-[180px] sm:max-w-[180px] px-2.5 sm:px-3 py-2 text-left font-semibold border-t border-r border-surface whitespace-nowrap shadow-[2px_0_4px_-2px_rgba(15,23,42,0.12)] dark:shadow-[2px_0_6px_-2px_rgba(0,0,0,0.45)]"
              >
                Rata-rata Kelas
              </th>
              {mapelAvg.map((v, ci) => (
                <td
                  key={ci}
                  className={`min-w-[56px] px-2 py-2 text-center tabular-nums whitespace-nowrap border-t border-surface ${
                    cellBelow(v) ? 'text-rose-600 dark:text-rose-400' : ''
                  }`}
                >
                  {fmt(v)}
                </td>
              ))}
              <td className="min-w-[56px] border-t border-l border-surface" />
              <td className="min-w-[56px] border-t border-surface" />
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="px-3 py-2 text-[11px] text-muted-foreground bg-surface-2/40 border-t border-surface flex flex-wrap gap-x-4 gap-y-1">
        <span>Total siswa: <strong>{rows.length}</strong></span>
        <span>Tuntas semua mapel: <strong className="text-emerald-600 dark:text-emerald-400">{rows.filter((r) => r.tuntas).length}</strong></span>
        <span>Ada nilai &lt; KKM: <strong className="text-rose-600 dark:text-rose-400">{rows.filter((r) => r.belowCount > 0).length}</strong></span>
        {mapelCols.length > 2 && (
          <span className="sm:hidden font-medium text-slate-600 dark:text-slate-300">
            Geser tabel ke samping untuk melihat semua nilai.
          </span>
        )}
        <span className="italic opacity-80">Header = kode mapel RDM; arahkan kursor untuk nama lengkap.</span>
      </div>
    </div>
  )
}
