'use client'

import { useMemo, useState } from 'react'
import { Award, BookOpen, GraduationCap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  formatScore,
  round2,
  type AnalitikNilaiRekap,
  type AnalitikPengaturan,
  type AnalitikSiswaComputed,
  type AnalitikTab,
} from '@/lib/analitik-kelulusan'

type DetailFilterMode = 'snbp' | 'span' | 'all'

type DetailSiswaSheetProps = {
  siswa: AnalitikSiswaComputed | null
  open: boolean
  onOpenChange: (open: boolean) => void
  pengaturan: AnalitikPengaturan
  activeTab: AnalitikTab
  totalSiswa: number
}

function getAllRecordedSubjects(rekap: AnalitikNilaiRekap): string[] {
  const keys = new Set<string>()
  for (const smt of [
    rekap.nilai_smt1,
    rekap.nilai_smt2,
    rekap.nilai_smt3,
    rekap.nilai_smt4,
    rekap.nilai_smt5,
    rekap.nilai_um,
  ]) {
    if (!smt) continue
    for (const [mp, val] of Object.entries(smt)) {
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        keys.add(mp)
      }
    }
  }
  return Array.from(keys).sort((a, b) => a.localeCompare(b, 'id'))
}

function buildSubjectRows(list: string[], rekap: AnalitikNilaiRekap) {
  return list
    .map((mp) => {
      const s1 = Number(rekap.nilai_smt1?.[mp])
      const s2 = Number(rekap.nilai_smt2?.[mp])
      const s3 = Number(rekap.nilai_smt3?.[mp])
      const s4 = Number(rekap.nilai_smt4?.[mp])
      const s5 = Number(rekap.nilai_smt5?.[mp])
      const um = Number(rekap.nilai_um?.[mp])

      const vals = [s1, s2, s3, s4, s5].map((v) =>
        Number.isFinite(v) && v > 0 ? v : null
      )
      const filled = vals.filter((v): v is number => v !== null)
      const avg = filled.length > 0 ? round2(filled.reduce((a, b) => a + b, 0) / filled.length) : null
      const umVal = Number.isFinite(um) && um > 0 ? um : null

      return { mp, vals, avg, umVal, hasAnyGrade: filled.length > 0 || umVal !== null }
    })
    .filter((row) => row.hasAnyGrade)
}

function DetailSiswaBody({
  siswa,
  pengaturan,
  activeTab,
  totalSiswa,
}: {
  siswa: AnalitikSiswaComputed
  pengaturan: AnalitikPengaturan
  activeTab: AnalitikTab
  totalSiswa: number
}) {
  const defaultMode: DetailFilterMode =
    activeTab === 'span'
      ? pengaturan.mapel_span.length > 0
        ? 'span'
        : 'all'
      : activeTab === 'snbp'
        ? pengaturan.mapel_snbp.length > 0
          ? 'snbp'
          : 'all'
        : 'all'

  const [filterMode, setFilterMode] = useState<DetailFilterMode>(defaultMode)

  const allSubjects = useMemo(
    () => getAllRecordedSubjects(siswa.rekap_nilai_akademik),
    [siswa.rekap_nilai_akademik]
  )

  const snbpRows = useMemo(
    () => buildSubjectRows(pengaturan.mapel_snbp, siswa.rekap_nilai_akademik),
    [pengaturan.mapel_snbp, siswa.rekap_nilai_akademik]
  )

  const spanRows = useMemo(
    () => buildSubjectRows(pengaturan.mapel_span, siswa.rekap_nilai_akademik),
    [pengaturan.mapel_span, siswa.rekap_nilai_akademik]
  )

  const allRows = useMemo(
    () => buildSubjectRows(allSubjects, siswa.rekap_nilai_akademik),
    [allSubjects, siswa.rekap_nilai_akademik]
  )

  const subjectRows =
    filterMode === 'snbp' ? snbpRows : filterMode === 'span' ? spanRows : allRows

  const emptyMessage =
    filterMode === 'snbp'
      ? pengaturan.mapel_snbp.length === 0
        ? 'Belum ada mata pelajaran yang dikonfigurasi pada jalur SNBP.'
        : 'Belum ada nilai mapel SNBP yang tercatat untuk siswa ini.'
      : filterMode === 'span'
        ? pengaturan.mapel_span.length === 0
          ? 'Belum ada mata pelajaran yang dikonfigurasi pada jalur SPAN.'
          : 'Belum ada nilai mapel SPAN yang tercatat untuk siswa ini.'
        : 'Belum ada data nilai rapor untuk siswa ini.'

  const formatCell = (v: number | null) =>
    v === null ? '–' : Number.isInteger(v) ? String(v) : v.toLocaleString('id-ID', { maximumFractionDigits: 1 })

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <SheetHeader className="border-b border-surface px-5 py-4 text-left">
        <div className="flex items-start justify-between gap-3 pr-7">
          <div className="min-w-0">
            <SheetTitle className="truncate text-base font-semibold text-slate-900 dark:text-slate-50">
              {siswa.nama_lengkap}
            </SheetTitle>
            <SheetDescription className="mt-0.5 text-xs">
              NISN {siswa.nisn || '–'} · Kelas {siswa.namaKelas}
            </SheetDescription>
          </div>
          {siswa.isEligibleSnbp ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Award className="h-3 w-3" />
              Eligible SNBP
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center rounded-full border border-surface bg-surface-2 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Reguler
            </span>
          )}
        </div>
      </SheetHeader>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 custom-scrollbar">
        {/* Ringkasan Peringkat */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-lg border border-surface bg-surface-2/60 p-3">
            <div className="text-[11px] font-medium text-muted-foreground">SNBP (Smt 1–5)</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50">
              {formatScore(siswa.rataSnbp)}
            </div>
            <div className="text-[11px] text-muted-foreground tabular-nums">
              Rank #{siswa.rankSnbp} / {totalSiswa}
            </div>
          </div>

          <div className="rounded-lg border border-surface bg-surface-2/60 p-3">
            <div className="text-[11px] font-medium text-muted-foreground">SPAN-PTKIN</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50">
              {formatScore(siswa.rataSpan)}
            </div>
            <div className="text-[11px] text-muted-foreground tabular-nums">
              Rank #{siswa.rankSpan} / {totalSiswa}
            </div>
          </div>

          <div className="rounded-lg border border-surface bg-surface-2/60 p-3">
            <div className="text-[11px] font-medium text-muted-foreground">Nilai Ijazah</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatScore(siswa.nilaiAkhir)}
            </div>
            <div className="text-[11px] text-muted-foreground tabular-nums">
              Rank #{siswa.rankIjazah} / {totalSiswa}
            </div>
          </div>
        </div>

        {/* Filter Daftar Mapel */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <BookOpen className="h-3.5 w-3.5 text-slate-400" />
            Rincian Nilai per Semester
          </div>
          <div className="inline-flex rounded-lg border border-surface bg-surface-2 p-0.5">
            {(
              [
                { id: 'snbp', label: `SNBP (${snbpRows.length})` },
                { id: 'span', label: `SPAN (${spanRows.length})` },
                { id: 'all', label: `Semua (${allRows.length})` },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                type="button"
                variant={filterMode === opt.id ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setFilterMode(opt.id)}
                className={`h-7 px-2.5 text-[11px] ${
                  filterMode === opt.id
                    ? 'bg-surface shadow-sm text-slate-900 dark:text-slate-50'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Tabel Nilai Siswa */}
        {subjectRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-surface py-12 text-center">
            <GraduationCap className="mb-2 h-6 w-6 text-slate-300 dark:text-slate-600" />
            <p className="text-xs font-medium text-muted-foreground px-4">
              {emptyMessage}
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label={`Rincian nilai ${siswa.nama_lengkap}`}
            className="overflow-x-auto rounded-lg border border-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <table className="w-full border-separate border-spacing-0 text-xs">
              <thead>
                <tr className="bg-surface-2 text-slate-600 dark:text-slate-300">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 min-w-[170px] border-b border-r border-surface bg-surface-2 px-3 py-2 text-left font-semibold"
                  >
                    Mata Pelajaran
                  </th>
                  {[1, 2, 3, 4, 5].map((smt) => (
                    <th
                      key={smt}
                      scope="col"
                      className="min-w-[44px] border-b border-surface px-2 py-2 text-center font-semibold"
                    >
                      S{smt}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="min-w-[54px] border-b border-l border-surface bg-surface-2 px-2 py-2 text-center font-semibold"
                  >
                    Rata
                  </th>
                  <th
                    scope="col"
                    className="min-w-[48px] border-b border-l border-surface bg-surface-2 px-2 py-2 text-center font-semibold"
                  >
                    UM
                  </th>
                </tr>
              </thead>
              <tbody>
                {subjectRows.map((row) => (
                  <tr key={row.mp} className="group hover:bg-slate-50 dark:hover:bg-slate-800/70">
                    <td className="sticky left-0 z-10 border-b border-r border-surface-2 bg-surface px-3 py-2 font-medium text-slate-800 group-hover:bg-slate-50 dark:text-slate-200 dark:group-hover:bg-slate-800/70">
                      {row.mp}
                    </td>
                    {row.vals.map((v, idx) => (
                      <td
                        key={idx}
                        className="border-b border-surface-2 px-2 py-2 text-center tabular-nums text-slate-600 dark:text-slate-300"
                      >
                        {formatCell(v)}
                      </td>
                    ))}
                    <td className="border-b border-l border-surface-2 bg-surface-2/40 px-2 py-2 text-center font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {row.avg !== null ? formatScore(row.avg) : '–'}
                    </td>
                    <td className="border-b border-l border-surface-2 px-2 py-2 text-center tabular-nums text-slate-600 dark:text-slate-300">
                      {formatCell(row.umVal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export function DetailSiswaSheet({
  siswa,
  open,
  onOpenChange,
  pengaturan,
  activeTab,
  totalSiswa,
}: DetailSiswaSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full p-0 flex flex-col gap-0 sm:max-w-2xl">
        {siswa && (
          <DetailSiswaBody
            key={`${siswa.id}-${activeTab}`}
            siswa={siswa}
            pengaturan={pengaturan}
            activeTab={activeTab}
            totalSiswa={totalSiswa}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
