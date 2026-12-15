import { describe, expect, it } from 'vitest'
import {
  clampBobot,
  computeAnalitikSiswa,
  filterAndSortAnalitik,
  formatScore,
  getActiveMapelPerSmt,
  getShortMapelLabel,
  normalizePengaturan,
  type AnalitikSiswaRaw,
} from './analitik-kelulusan'

function makeStudent(
  id: string,
  nama: string,
  nisn: string | null,
  kelasId: string,
  nomorKelas: string,
  nilai: Partial<AnalitikSiswaRaw['rekap_nilai_akademik']> = {}
): AnalitikSiswaRaw {
  return {
    id,
    nisn,
    nama_lengkap: nama,
    kelas_id: kelasId,
    kelas: {
      tingkat: 12,
      kelompok: 'IPA',
      nomor_kelas: nomorKelas,
    },
    rekap_nilai_akademik: {
      nilai_smt1: nilai.nilai_smt1 ?? {},
      nilai_smt2: nilai.nilai_smt2 ?? {},
      nilai_smt3: nilai.nilai_smt3 ?? {},
      nilai_smt4: nilai.nilai_smt4 ?? {},
      nilai_smt5: nilai.nilai_smt5 ?? {},
      nilai_um: nilai.nilai_um ?? {},
    },
  }
}

describe('normalizePengaturan & clampBobot', () => {
  it('preserves 0% bobot without falling back to default 40% or 60%', () => {
    expect(
      normalizePengaturan({
        mapel_snbp: ['Matematika'],
        mapel_span: [],
        bobot_rapor: 100,
        bobot_um: 0,
      })
    ).toMatchObject({
      bobot_rapor: 100,
      bobot_um: 0,
    })

    expect(
      normalizePengaturan({
        mapel_snbp: ['Matematika'],
        mapel_span: [],
        bobot_rapor: 0,
        bobot_um: 100,
      })
    ).toMatchObject({
      bobot_rapor: 0,
      bobot_um: 100,
    })
  })

  it('clamps out-of-range weights and prevents floating-point drift on 55%/57%', () => {
    expect(clampBobot(-10)).toBe(0)
    expect(clampBobot(140)).toBe(100)
    const n55 = normalizePengaturan({ bobot_rapor: 55, bobot_um: 45 })
    expect(n55.bobot_rapor).toBe(55)
    expect(n55.bobot_um).toBe(45)

    const nForce = normalizePengaturan({ bobot_rapor: 57, bobot_um: 90 })
    expect(nForce.bobot_rapor).toBe(57)
    expect(nForce.bobot_um).toBe(43)
  })
})

describe('computeAnalitikSiswa', () => {
  const settings = {
    mapel_snbp: ['Matematika', 'Bahasa Indonesia'],
    mapel_span: ['Fikih'],
    bobot_rapor: 55,
    bobot_um: 45,
  }

  it('ranks with full precision, then jumlah tie-breaker, then name', () => {
    const s1 = makeStudent('1', 'Budi', '001', 'k1', '1', {
      nilai_smt1: { Matematika: 90, 'Bahasa Indonesia': 90 },
      nilai_smt2: { Matematika: 90 },
      nilai_um: { Matematika: 80, 'Bahasa Indonesia': 80 },
    })
    const s2 = makeStudent('2', 'Ani', '002', 'k1', '1', {
      nilai_smt1: { Matematika: 90, 'Bahasa Indonesia': 90 },
      nilai_um: { Matematika: 80, 'Bahasa Indonesia': 80 },
    })
    const s3 = makeStudent('3', 'Citra', '003', 'k1', '1', {
      nilai_smt1: { Matematika: 85, 'Bahasa Indonesia': 85 },
      nilai_um: { Matematika: 90, 'Bahasa Indonesia': 90 },
    })
    const s4 = makeStudent('4', 'Dedi', '004', 'k2', '2', {
      nilai_smt1: { Matematika: 80, 'Bahasa Indonesia': 80 },
    })
    const s5 = makeStudent('5', 'Eka', '005', 'k2', '2', {})

    const res = computeAnalitikSiswa([s1, s2, s3, s4, s5], settings)

    // Kuota 40% dari 5 siswa = 2
    expect(res.kuota40Persen).toBe(2)
    expect(res.eligibleCount).toBe(2)

    const mapById = new Map(res.students.map((s) => [s.id, s]))
    // s1 and s2 both have rataSnbp = 90, but s1 has jumlah 270 vs s2 180 -> s1 is rank 1!
    expect(mapById.get('1')?.rankSnbp).toBe(1)
    expect(mapById.get('2')?.rankSnbp).toBe(2)
    expect(mapById.get('1')?.isEligibleSnbp).toBe(true)
    expect(mapById.get('2')?.isEligibleSnbp).toBe(true)
    expect(mapById.get('3')?.isEligibleSnbp).toBe(false)
    expect(res.cutoffSnbp).toBe(90)

    // Verify 55% of 90 + 45% of 80 = 49.5 + 36 = 85.5 (no float drift)
    expect(mapById.get('1')?.nilaiAkhir).toBe(85.5)
  })

  it('never marks students with 0/empty grades as eligible', () => {
    const students = [
      makeStudent('1', 'Ahmad', '001', 'k1', '1', { nilai_smt1: { Matematika: 92 } }),
      makeStudent('2', 'Budi', '002', 'k1', '1', {}),
      makeStudent('3', 'Caca', '003', 'k1', '1', {}),
      makeStudent('4', 'Dina', '004', 'k1', '1', {}),
      makeStudent('5', 'Erna', '005', 'k1', '1', {}),
    ]

    const res = computeAnalitikSiswa(students, settings)
    // Kuota 40% dari 5 = 2, tapi hanya 1 siswa yang punya nilai
    expect(res.kuota40Persen).toBe(2)
    expect(res.eligibleCount).toBe(1)
    expect(res.eligibleSnbpIds.has('1')).toBe(true)
    expect(res.eligibleSnbpIds.has('2')).toBe(false)
    expect(res.cutoffSnbp).toBe(92)
  })

  it('handles 100% bobot_rapor and 0% bobot_um properly', () => {
    const student = makeStudent('1', 'Fajar', '010', 'k1', '1', {
      nilai_smt1: { Matematika: 88 },
      nilai_um: { Matematika: 70 },
    })

    const res = computeAnalitikSiswa([student], {
      mapel_snbp: ['Matematika'],
      mapel_span: [],
      bobot_rapor: 100,
      bobot_um: 0,
    })

    expect(res.students[0].nilaiAkhir).toBe(88)
  })

  it('supports configurable 30% stage quota vs 40% full quota', () => {
    const students = Array.from({ length: 10 }, (_, idx) =>
      makeStudent(String(idx + 1), `Siswa ${idx + 1}`, `00${idx + 1}`, 'k1', '1', {
        nilai_smt1: { Matematika: 95 - idx },
      })
    )

    const res30 = computeAnalitikSiswa(students, settings, { kuotaPersen: 30 })
    expect(res30.kuotaPersen).toBe(30)
    expect(res30.kuotaCount).toBe(3)
    expect(res30.kuota40Persen).toBe(4)
    expect(res30.eligibleCount).toBe(3)
    expect(res30.cutoffSnbp).toBe(93)

    const res40 = computeAnalitikSiswa(students, settings, { kuotaPersen: 40 })
    expect(res40.kuotaPersen).toBe(40)
    expect(res40.kuotaCount).toBe(4)
    expect(res40.eligibleCount).toBe(4)
    expect(res40.cutoffSnbp).toBe(92)
  })
})

describe('filterAndSortAnalitik', () => {
  it('handles null nisn safely, filters by status, and never mutates input array', () => {
    const raw = [
      makeStudent('1', 'Zainal', null, 'k1', '1', { nilai_smt1: { Matematika: 75 } }),
      makeStudent('2', 'Aulia', '009911', 'k1', '1', { nilai_smt1: { Matematika: 95 } }),
      makeStudent('3', 'Bagus', '009922', 'k2', '2', { nilai_smt1: { Matematika: 85 } }),
    ]
    const computed = computeAnalitikSiswa(raw, {
      mapel_snbp: ['Matematika'],
      mapel_span: [],
      bobot_rapor: 60,
      bobot_um: 40,
    })

    const originalOrder = computed.students.map((s) => s.id)

    const searchResult = filterAndSortAnalitik(computed.students, {
      kelasId: 'ALL',
      searchTerm: '0099',
      activeTab: 'snbp',
      statusFilter: 'ALL',
    })
    expect(searchResult.map((s) => s.id)).toEqual(['2', '3'])

    const nullNisnSearch = filterAndSortAnalitik(computed.students, {
      kelasId: 'ALL',
      searchTerm: 'zainal',
      activeTab: 'snbp',
      statusFilter: 'ALL',
    })
    expect(nullNisnSearch.map((s) => s.id)).toEqual(['1'])

    const eligibleOnly = filterAndSortAnalitik(computed.students, {
      kelasId: 'ALL',
      searchTerm: '',
      activeTab: 'snbp',
      statusFilter: 'ELIGIBLE',
    })
    expect(eligibleOnly.map((s) => s.id)).toEqual(['2'])

    // Input order must remain untouched
    expect(computed.students.map((s) => s.id)).toEqual(originalOrder)
  })
})

describe('getActiveMapelPerSmt & getShortMapelLabel', () => {
  it('detects active mapel per semester across the whole class scope', () => {
    const students = [
      makeStudent('1', 'S1', '1', 'k1', '1', {
        nilai_smt1: { Matematika: 80 },
        nilai_smt2: { 'Bahasa Indonesia': 88 },
      }),
      makeStudent('2', 'S2', '2', 'k1', '1', {
        nilai_smt1: { 'Bahasa Indonesia': 90 },
      }),
    ]

    const active = getActiveMapelPerSmt(students, ['Matematika', 'Bahasa Indonesia', 'Fisika'])
    expect(active[1]).toEqual(['Matematika', 'Bahasa Indonesia'])
    expect(active[2]).toEqual(['Bahasa Indonesia'])
    expect(active[3]).toEqual([])
  })

  it('prefers official kode_mapel and differentiates Matematika vs Matematika TL', () => {
    expect(getShortMapelLabel('Matematika', { Matematika: 'MTK' })).toBe('MTK')
    expect(getShortMapelLabel('Matematika TL')).toBe('MTK TL')
    expect(getShortMapelLabel('Matematika Tingkat Lanjut')).toBe('MTK TL')
    expect(getShortMapelLabel('Bahasa Inggris Tingkat Lanjut')).toBe('BING TL')
    expect(getShortMapelLabel('IPA Terpadu')).toBe('IPAT')
  })

  it('formats scores cleanly in Indonesian locale', () => {
    expect(formatScore(0)).toBe('–')
    expect(formatScore(null)).toBe('–')
    expect(formatScore(88.5)).toBe('88,50')
  })
})
