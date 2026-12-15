// lib/analitik-kelulusan.ts

export type AnalitikNilaiRekap = {
  nilai_smt1: Record<string, number>
  nilai_smt2: Record<string, number>
  nilai_smt3: Record<string, number>
  nilai_smt4: Record<string, number>
  nilai_smt5: Record<string, number>
  nilai_um: Record<string, number>
}

export type AnalitikSiswaRaw = {
  id: string
  nisn: string | null
  nama_lengkap: string
  kelas_id: string | null
  kelas: {
    tingkat: number
    kelompok: string | null
    nomor_kelas: string | null
  } | null
  rekap_nilai_akademik: AnalitikNilaiRekap
}

export type AnalitikPengaturan = {
  mapel_snbp: string[]
  mapel_span: string[]
  bobot_rapor: number
  bobot_um: number
  daftar_jurusan?: string[]
}

export type AnalitikSiswaComputed = AnalitikSiswaRaw & {
  namaKelas: string
  rawRataSnbp: number
  rataSnbp: number
  jumlahSnbp: number
  countSnbp: number
  rawRataSpan: number
  rataSpan: number
  jumlahSpan: number
  countSpan: number
  rawRataUM: number
  rataUM: number
  countUM: number
  rawNilaiAkhir: number
  nilaiAkhir: number
  rankSnbp: number
  rankSpan: number
  rankIjazah: number
  isEligibleSnbp: boolean
}

export type AnalitikTab = 'snbp' | 'span' | 'ijazah' | 'persetujuan'
export type AnalitikStatusFilter = 'ALL' | 'ELIGIBLE' | 'REGULER'

export type AnalitikComputedResult = {
  students: AnalitikSiswaComputed[]
  kuotaPersen: number
  kuotaCount: number
  kuota40Persen: number
  eligibleCount: number
  eligibleSnbpIds: Set<string>
  cutoffSnbp: number | null
  siswaDenganNilaiSnbp: number
  siswaDenganNilaiSpan: number
  siswaDenganNilaiUM: number
  avgAngkatanSnbp: number | null
  avgAngkatanSpan: number | null
  avgAngkatanIjazah: number | null
}

const SCORE_EPSILON = 1e-9

export function clampBobot(value: unknown, fallback = 60): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num) || value === '' || value === null || value === undefined) {
    return fallback
  }
  return Math.round(Math.min(100, Math.max(0, num)))
}

function dedupeStrings(items: unknown): string[] {
  if (!Array.isArray(items)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of items) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    out.push(trimmed)
  }
  return out
}

export function normalizePengaturan(
  raw: Partial<AnalitikPengaturan> | null | undefined
): AnalitikPengaturan {
  const bobot_rapor =
    raw?.bobot_rapor !== undefined && raw?.bobot_rapor !== null
      ? clampBobot(raw.bobot_rapor, 60)
      : 60

  let bobot_um =
    raw?.bobot_um !== undefined && raw?.bobot_um !== null
      ? clampBobot(raw.bobot_um, 100 - bobot_rapor)
      : 100 - bobot_rapor

  if (bobot_rapor + bobot_um !== 100) {
    bobot_um = 100 - bobot_rapor
  }

  return {
    mapel_snbp: dedupeStrings(raw?.mapel_snbp),
    mapel_span: dedupeStrings(raw?.mapel_span),
    bobot_rapor,
    bobot_um,
    daftar_jurusan: Array.isArray(raw?.daftar_jurusan)
      ? dedupeStrings(raw.daftar_jurusan)
      : ['MIPA', 'SOSHUM', 'KEAGAMAAN', 'UMUM'],
  }
}

export function formatKelasLabel(
  kelas: AnalitikSiswaRaw['kelas']
): string {
  if (!kelas) return 'Belum Ada'
  const nomor = kelas.nomor_kelas ? String(kelas.nomor_kelas).trim() : ''
  const kelompok =
    kelas.kelompok && kelas.kelompok.trim().toUpperCase() !== 'UMUM'
      ? kelas.kelompok.trim()
      : ''
  const base = nomor ? `${kelas.tingkat}-${nomor}` : String(kelas.tingkat)
  return `${base} ${kelompok}`.trim()
}

export function round2(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function formatScore(
  val: number | null | undefined,
  options?: { showZero?: boolean }
): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '–'
  if (!options?.showZero && val === 0) return '–'
  return val.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatInteger(val: number): string {
  if (!Number.isFinite(val)) return '0'
  return Math.round(val).toLocaleString('id-ID')
}

export function formatPercentInt(val: number): string {
  const safe = clampBobot(val, 0)
  return `${safe}%`
}

function hitungRataSemesterMapel(
  rekap: AnalitikNilaiRekap,
  mapelPilihan: string[]
): { rata2: number; jumlah: number; count: number } {
  if (mapelPilihan.length === 0) return { rata2: 0, jumlah: 0, count: 0 }
  const semesterObjects = [
    rekap.nilai_smt1,
    rekap.nilai_smt2,
    rekap.nilai_smt3,
    rekap.nilai_smt4,
    rekap.nilai_smt5,
  ]

  let totalNilai = 0
  let jumlahPembagi = 0
  for (const mp of mapelPilihan) {
    for (const smt of semesterObjects) {
      const val = Number(smt?.[mp])
      if (Number.isFinite(val) && val > 0) {
        totalNilai += val
        jumlahPembagi += 1
      }
    }
  }
  return {
    rata2: jumlahPembagi > 0 ? totalNilai / jumlahPembagi : 0,
    jumlah: totalNilai,
    count: jumlahPembagi,
  }
}

function compareMetricDesc(
  rawA: number,
  rawB: number,
  jumlahA: number,
  jumlahB: number,
  namaA: string,
  namaB: string
): number {
  const diffRaw = rawB - rawA
  if (Math.abs(diffRaw) > SCORE_EPSILON) return diffRaw
  const diffJumlah = jumlahB - jumlahA
  if (Math.abs(diffJumlah) > SCORE_EPSILON) return diffJumlah
  return namaA.localeCompare(namaB, 'id', { sensitivity: 'base' })
}

export function computeAnalitikSiswa(
  dataSiswa: AnalitikSiswaRaw[],
  rawPengaturan: Partial<AnalitikPengaturan> | null | undefined,
  options?: { kuotaPersen?: number }
): AnalitikComputedResult {
  const pengaturan = normalizePengaturan(rawPengaturan)
  const rawPct = options?.kuotaPersen
  const kuotaPersen =
    typeof rawPct === 'number' && Number.isFinite(rawPct)
      ? Math.round(Math.min(100, Math.max(1, rawPct)))
      : 40
  const bobotRaporPct = pengaturan.bobot_rapor
  const bobotUmPct = pengaturan.bobot_um

  const computed: AnalitikSiswaComputed[] = dataSiswa.map((s) => {
    const rekap: AnalitikNilaiRekap = s.rekap_nilai_akademik ?? {
      nilai_smt1: {},
      nilai_smt2: {},
      nilai_smt3: {},
      nilai_smt4: {},
      nilai_smt5: {},
      nilai_um: {},
    }

    const snbp = hitungRataSemesterMapel(rekap, pengaturan.mapel_snbp)
    const span = hitungRataSemesterMapel(rekap, pengaturan.mapel_span)

    let totalUM = 0
    let countUM = 0
    for (const mp of pengaturan.mapel_snbp) {
      const val = Number(rekap.nilai_um?.[mp])
      if (Number.isFinite(val) && val > 0) {
        totalUM += val
        countUM += 1
      }
    }
    const rawRataUM = countUM > 0 ? totalUM / countUM : 0
    const rawNilaiAkhir = (snbp.rata2 * bobotRaporPct + rawRataUM * bobotUmPct) / 100

    return {
      ...s,
      rekap_nilai_akademik: rekap,
      namaKelas: formatKelasLabel(s.kelas),
      rawRataSnbp: snbp.rata2,
      rataSnbp: round2(snbp.rata2),
      jumlahSnbp: round2(snbp.jumlah),
      countSnbp: snbp.count,
      rawRataSpan: span.rata2,
      rataSpan: round2(span.rata2),
      jumlahSpan: round2(span.jumlah),
      countSpan: span.count,
      rawRataUM,
      rataUM: round2(rawRataUM),
      countUM,
      rawNilaiAkhir,
      nilaiAkhir: round2(rawNilaiAkhir),
      rankSnbp: 0,
      rankSpan: 0,
      rankIjazah: 0,
      isEligibleSnbp: false,
    }
  })

  const sortedSnbp = [...computed].sort((a, b) =>
    compareMetricDesc(a.rawRataSnbp, b.rawRataSnbp, a.jumlahSnbp, b.jumlahSnbp, a.nama_lengkap, b.nama_lengkap)
  )
  sortedSnbp.forEach((student, idx) => {
    student.rankSnbp = idx + 1
  })

  const sortedSpan = [...computed].sort((a, b) =>
    compareMetricDesc(a.rawRataSpan, b.rawRataSpan, a.jumlahSpan, b.jumlahSpan, a.nama_lengkap, b.nama_lengkap)
  )
  sortedSpan.forEach((student, idx) => {
    student.rankSpan = idx + 1
  })

  const sortedIjazah = [...computed].sort((a, b) =>
    compareMetricDesc(
      a.rawNilaiAkhir,
      b.rawNilaiAkhir,
      a.jumlahSnbp,
      b.jumlahSnbp,
      a.nama_lengkap,
      b.nama_lengkap
    )
  )
  sortedIjazah.forEach((student, idx) => {
    student.rankIjazah = idx + 1
  })

  const kuota40Persen = Math.floor(computed.length * 0.4)
  const kuotaCount = Math.floor((computed.length * kuotaPersen) / 100)
  const eligibleStudents = sortedSnbp
    .slice(0, kuotaCount)
    .filter((s) => s.rawRataSnbp > 0)

  const eligibleSnbpIds = new Set(eligibleStudents.map((s) => s.id))
  for (const s of computed) {
    s.isEligibleSnbp = eligibleSnbpIds.has(s.id)
  }

  const cutoffSnbp =
    eligibleStudents.length > 0
      ? eligibleStudents[eligibleStudents.length - 1].rataSnbp
      : null

  const withSnbp = computed.filter((s) => s.rawRataSnbp > 0)
  const withSpan = computed.filter((s) => s.rawRataSpan > 0)
  const withUM = computed.filter((s) => s.rawRataUM > 0)
  const withIjazah = computed.filter((s) => s.rawNilaiAkhir > 0)

  const avgAngkatanSnbp =
    withSnbp.length > 0
      ? round2(withSnbp.reduce((acc, s) => acc + s.rawRataSnbp, 0) / withSnbp.length)
      : null
  const avgAngkatanSpan =
    withSpan.length > 0
      ? round2(withSpan.reduce((acc, s) => acc + s.rawRataSpan, 0) / withSpan.length)
      : null
  const avgAngkatanIjazah =
    withIjazah.length > 0
      ? round2(withIjazah.reduce((acc, s) => acc + s.rawNilaiAkhir, 0) / withIjazah.length)
      : null

  return {
    students: computed,
    kuotaPersen,
    kuotaCount,
    kuota40Persen,
    eligibleCount: eligibleStudents.length,
    eligibleSnbpIds,
    cutoffSnbp,
    siswaDenganNilaiSnbp: withSnbp.length,
    siswaDenganNilaiSpan: withSpan.length,
    siswaDenganNilaiUM: withUM.length,
    avgAngkatanSnbp,
    avgAngkatanSpan,
    avgAngkatanIjazah,
  }
}

export function getActiveMapelPerSmt(
  siswaList: Pick<AnalitikSiswaRaw, 'rekap_nilai_akademik'>[],
  mapelList: string[]
): Record<1 | 2 | 3 | 4 | 5, string[]> {
  const result: Record<1 | 2 | 3 | 4 | 5, string[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
  }
  if (!siswaList.length || !mapelList.length) return result

  for (const smt of [1, 2, 3, 4, 5] as const) {
    const key = `nilai_smt${smt}` as keyof AnalitikNilaiRekap
    result[smt] = mapelList.filter((mp) =>
      siswaList.some((s) => {
        const val = Number(s.rekap_nilai_akademik?.[key]?.[mp])
        return Number.isFinite(val) && val > 0
      })
    )
  }

  return result
}

function shortenBaseMapel(baseUpper: string): string {
  if (baseUpper.includes('BAHASA INDONESIA')) return 'BIND'
  if (baseUpper.includes('BAHASA INGGRIS')) return 'BING'
  if (baseUpper.includes('BAHASA ARAB')) return 'BAR'
  if (baseUpper.includes('MATEMATIKA')) return 'MTK'
  if (baseUpper.includes('PENDIDIKAN PANCASILA') || baseUpper === 'PPKN') return 'PP'
  if (baseUpper.includes("QUR'AN") || baseUpper.includes('QURAN')) return 'QH'
  if (baseUpper.includes('AKIDAH')) return 'AA'
  if (baseUpper.includes('SEJARAH KEBUDAYAAN')) return 'SKI'
  if (baseUpper.includes('FIKIH') || baseUpper.includes('FIQIH')) return 'FIK'
  if (baseUpper.includes('JASMANI') || baseUpper.includes('PJOK')) return 'PJOK'
  if (baseUpper.includes('PRAKARYA')) return 'PKWU'
  if (baseUpper.includes('SENI')) return 'SB'
  if (baseUpper.includes('INFORMATIKA')) return 'INF'
  if (baseUpper.includes('BIOLOGI')) return 'BIO'
  if (baseUpper.includes('FISIKA')) return 'FIS'
  if (baseUpper.includes('KIMIA')) return 'KIM'
  if (baseUpper.includes('EKONOMI')) return 'EKO'
  if (baseUpper.includes('GEOGRAFI')) return 'GEO'
  if (baseUpper.includes('SOSIOLOGI')) return 'SOS'
  if (baseUpper.includes('ANTROPOLOGI')) return 'ANT'
  if (baseUpper.includes('SEJARAH')) return 'SEJ'
  if (baseUpper.includes('IPA TERPADU')) return 'IPAT'
  if (baseUpper.includes('IPS TERPADU')) return 'IPST'

  const words = baseUpper.split(/\s+/).filter(Boolean)
  if (words.length === 1) return baseUpper.substring(0, 4)
  return words
    .map((w) => w[0])
    .join('')
    .substring(0, 4)
}

export function getShortMapelLabel(
  nama: string,
  kodeByMapel?: Record<string, string>
): string {
  const trimmed = nama.trim()
  const officialCode = kodeByMapel?.[trimmed]
  if (officialCode && officialCode.trim()) {
    return officialCode.trim()
  }

  const upper = trimmed.toUpperCase()
  const tlMatch = upper.match(/^(.*?)(?:\s+(?:TINGKAT\s+LANJUT|TL))$/i)
  if (tlMatch && tlMatch[1]) {
    return `${shortenBaseMapel(tlMatch[1].trim())} TL`
  }

  return shortenBaseMapel(upper)
}

export function filterAndSortAnalitik(
  students: AnalitikSiswaComputed[],
  opts: {
    kelasId: string
    searchTerm: string
    activeTab: AnalitikTab
    statusFilter: AnalitikStatusFilter
  }
): AnalitikSiswaComputed[] {
  const q = opts.searchTerm.trim().toLowerCase()

  const filtered = students.filter((s) => {
    if (opts.kelasId !== 'ALL' && s.kelas_id !== opts.kelasId) {
      return false
    }
    if (opts.activeTab === 'snbp') {
      if (opts.statusFilter === 'ELIGIBLE' && !s.isEligibleSnbp) return false
      if (opts.statusFilter === 'REGULER' && s.isEligibleSnbp) return false
    }
    if (q) {
      const nama = (s.nama_lengkap ?? '').toLowerCase()
      const nisn = (s.nisn ?? '').toLowerCase()
      if (!nama.includes(q) && !nisn.includes(q)) return false
    }
    return true
  })

  return [...filtered].sort((a, b) => {
    if (opts.activeTab === 'span') return a.rankSpan - b.rankSpan
    if (opts.activeTab === 'ijazah') return a.rankIjazah - b.rankIjazah
    return a.rankSnbp - b.rankSnbp
  })
}
