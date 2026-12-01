// lib/rekap-nilai-mapel.ts

export type MasterMapelEntry = {
  nama_mapel: string
  kode_mapel?: string | null
}

export type MapelLookup = {
  canonicalByKey: Map<string, string>
  kodeByMapel: Record<string, string>
  ipaTerpaduName: string
  ipsTerpaduName: string
}

export const KELAS_10_SEMESTERS = new Set(['nilai_smt1', 'nilai_smt2'])

const IPA_BRANCH_BASES = new Set(['biologi', 'fisika', 'kimia'])
const IPS_BRANCH_BASES = new Set(['geografi', 'ekonomi', 'sosiologi', 'sejarah', 'antropologi'])

function normalizeKey(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function stripMapelPrefix(name: string): string {
  return name.trim().replace(/^(?:IPA|IPS)\s+/i, '').trim()
}

export function stripTingkatLanjutSuffix(name: string): { base: string; isTL: boolean } {
  const trimmed = name.trim()
  const stripped = trimmed
    .replace(/\s+Tingkat\s+Lanjut$/i, '')
    .replace(/\s+TL$/i, '')
    .trim()
  return {
    base: stripped,
    isTL: stripped.length > 0 && stripped.toLowerCase() !== trimmed.toLowerCase(),
  }
}

export function buildMapelLookup(masterMapel: MasterMapelEntry[]): MapelLookup {
  const canonicalByKey = new Map<string, string>()
  const kodeByMapel: Record<string, string> = {}

  // Pass 1: exact nama_mapel always wins as canonical key
  for (const m of masterMapel) {
    const nama = m.nama_mapel.trim()
    if (!nama) continue
    canonicalByKey.set(normalizeKey(nama), nama)
    if (m.kode_mapel && String(m.kode_mapel).trim()) {
      kodeByMapel[nama] = String(m.kode_mapel).trim()
    }
  }

  // Pass 2: kode_mapel aliases map to canonical nama_mapel without overwriting nama_mapel keys
  for (const m of masterMapel) {
    const nama = m.nama_mapel.trim()
    const kode = m.kode_mapel ? String(m.kode_mapel).trim() : ''
    if (!nama || !kode) continue
    const kodeNorm = normalizeKey(kode)
    if (!canonicalByKey.has(kodeNorm)) {
      canonicalByKey.set(kodeNorm, nama)
    }
  }

  const ipaTerpaduName =
    canonicalByKey.get('ipa terpadu') ??
    canonicalByKey.get('ipat') ??
    'IPA Terpadu'
  const ipsTerpaduName =
    canonicalByKey.get('ips terpadu') ??
    canonicalByKey.get('ipst') ??
    'IPS Terpadu'

  if (!canonicalByKey.has('ipa terpadu')) canonicalByKey.set('ipa terpadu', ipaTerpaduName)
  if (!canonicalByKey.has('ipat')) canonicalByKey.set('ipat', ipaTerpaduName)
  if (!canonicalByKey.has('ips terpadu')) canonicalByKey.set('ips terpadu', ipsTerpaduName)
  if (!canonicalByKey.has('ipst')) canonicalByKey.set('ipst', ipsTerpaduName)

  if (!kodeByMapel[ipaTerpaduName]) kodeByMapel[ipaTerpaduName] = 'IPAT'
  if (!kodeByMapel[ipsTerpaduName]) kodeByMapel[ipsTerpaduName] = 'IPST'

  return {
    canonicalByKey,
    kodeByMapel,
    ipaTerpaduName,
    ipsTerpaduName,
  }
}

export function resolveCanonicalMapel(name: string, lookup: MapelLookup): string {
  const trimmed = name.trim()
  if (!trimmed) return trimmed
  return lookup.canonicalByKey.get(normalizeKey(trimmed)) ?? trimmed
}

/**
 * Non-destructively canonicalizes semester grade keys (e.g. 'IPAT' -> 'IPA Terpadu', 'IPST' -> 'IPS Terpadu').
 * Exact canonical keys take precedence over alias keys if both exist on the same student record.
 */
export function canonicalizeNilaiSemester(
  rawNilai: Record<string, number>,
  lookup: MapelLookup
): Record<string, number> {
  const entries = Object.entries(rawNilai)
  if (entries.length === 0) return {}

  const result: Record<string, number> = {}
  const deferredAliases: Array<[string, number]> = []

  for (const [rawKey, value] of entries) {
    if (typeof value !== 'number' || Number.isNaN(value)) continue
    const canonical = resolveCanonicalMapel(rawKey, lookup)
    if (rawKey.trim() === canonical) {
      result[canonical] = value
    } else {
      deferredAliases.push([canonical, value])
    }
  }

  for (const [canonical, value] of deferredAliases) {
    if (!(canonical in result)) {
      result[canonical] = value
    }
  }

  return result
}

function resolveBranch(baseName: string): 'ipa' | 'ips' | null {
  const norm = normalizeKey(baseName)
  if (IPA_BRANCH_BASES.has(norm)) return 'ipa'
  if (IPS_BRANCH_BASES.has(norm)) return 'ips'
  return null
}

/**
 * Computes the set of canonical subject names a teacher is allowed to view for a given class & semester.
 */
export function getAllowedMapelForSemester(
  assignedMapels: Iterable<string>,
  semesterKey: string,
  lookup: MapelLookup
): Set<string> {
  const allowed = new Set<string>()
  const isKelas10Semester = KELAS_10_SEMESTERS.has(semesterKey)

  for (const assignedRaw of assignedMapels) {
    const canonicalAssigned = resolveCanonicalMapel(assignedRaw, lookup)
    if (!canonicalAssigned) continue
    allowed.add(canonicalAssigned)

    // Normalize prefixed assignments such as "IPA Biologi", "IPS Ekonomi", "IPS Sejarah"
    const withoutPrefix = stripMapelPrefix(canonicalAssigned)
    const hasIpaOrIpsPrefix =
      withoutPrefix.length > 0 && withoutPrefix.toLowerCase() !== canonicalAssigned.toLowerCase()

    if (hasIpaOrIpsPrefix && !normalizeKey(canonicalAssigned).includes('terpadu')) {
      allowed.add(resolveCanonicalMapel(withoutPrefix, lookup))
    }

    const { base: withoutTL, isTL } = stripTingkatLanjutSuffix(withoutPrefix)

    if (isKelas10Semester) {
      // Grade 10 integrated IPA / IPS mapping
      const branch = resolveBranch(withoutTL)
      if (branch === 'ipa') {
        allowed.add(lookup.ipaTerpaduName)
      } else if (branch === 'ips') {
        allowed.add(lookup.ipsTerpaduName)
      }

      // Grade 10 parent subject for Tingkat Lanjut (TL) assignments (e.g. Matematika TL -> Matematika)
      if (isTL) {
        allowed.add(resolveCanonicalMapel(withoutTL, lookup))
      }
    }
  }

  return allowed
}

/**
 * Filters a canonicalized semester grade object for a teacher's assigned subjects in that class.
 * Includes a safe fallback for Sejarah TL on Kelas 11-12 semesters when Sejarah TL is not yet
 * recorded separately in rapor data (shows Sejarah instead).
 */
export function filterNilaiForTeacherSemester(
  canonicalNilai: Record<string, number>,
  assignedMapels: Iterable<string>,
  semesterKey: string,
  lookup: MapelLookup
): Record<string, number> {
  const assignedList = Array.from(assignedMapels)
  const allowed = getAllowedMapelForSemester(assignedList, semesterKey, lookup)

  if (!KELAS_10_SEMESTERS.has(semesterKey)) {
    const hasSejarahTL = assignedList.some((m) => {
      const { base, isTL } = stripTingkatLanjutSuffix(stripMapelPrefix(m))
      return isTL && normalizeKey(base) === 'sejarah'
    })
    if (hasSejarahTL) {
      const sejarahTLKey = resolveCanonicalMapel('Sejarah TL', lookup)
      if (!(sejarahTLKey in canonicalNilai)) {
        allowed.add(resolveCanonicalMapel('Sejarah', lookup))
      }
    }
  }

  return Object.fromEntries(
    Object.entries(canonicalNilai).filter(([mapel]) => allowed.has(mapel))
  )
}
