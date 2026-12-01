import { describe, expect, it } from 'vitest'
import {
  buildMapelLookup,
  canonicalizeNilaiSemester,
  filterNilaiForTeacherSemester,
  getAllowedMapelForSemester,
  type MasterMapelEntry,
} from './rekap-nilai-mapel'

const MASTER_MAPEL: MasterMapelEntry[] = [
  { nama_mapel: 'IPA Terpadu', kode_mapel: 'IPAT' },
  { nama_mapel: 'IPS Terpadu', kode_mapel: 'IPST' },
  { nama_mapel: 'IPA Biologi', kode_mapel: null },
  { nama_mapel: 'IPA Fisika', kode_mapel: null },
  { nama_mapel: 'IPA Kimia', kode_mapel: null },
  { nama_mapel: 'IPS Ekonomi', kode_mapel: null },
  { nama_mapel: 'IPS Geografi', kode_mapel: null },
  { nama_mapel: 'IPS Sejarah', kode_mapel: null },
  { nama_mapel: 'IPS Sosiologi', kode_mapel: null },
  { nama_mapel: 'Biologi', kode_mapel: 'BIO' },
  { nama_mapel: 'Fisika', kode_mapel: 'FIS' },
  { nama_mapel: 'Kimia', kode_mapel: 'KIM' },
  { nama_mapel: 'Geografi', kode_mapel: 'GEO' },
  { nama_mapel: 'Ekonomi', kode_mapel: 'EKO' },
  { nama_mapel: 'Sosiologi', kode_mapel: 'SOS' },
  { nama_mapel: 'Sejarah', kode_mapel: 'SEJ' },
  { nama_mapel: 'Sejarah TL', kode_mapel: null },
  { nama_mapel: 'Matematika', kode_mapel: 'MTK' },
  { nama_mapel: 'Matematika TL', kode_mapel: 'MTL' },
  { nama_mapel: 'Bahasa Arab', kode_mapel: 'BAR' },
  { nama_mapel: 'Bahasa Arab TL', kode_mapel: 'BARTL' },
  { nama_mapel: 'Bahasa Inggris', kode_mapel: 'BING' },
  { nama_mapel: 'Bahasa Inggris TL', kode_mapel: 'BIGTL' },
  { nama_mapel: 'Bahasa Indonesia', kode_mapel: 'BINDO' },
  { nama_mapel: 'Fikih', kode_mapel: 'FIK' },
]

const lookup = buildMapelLookup(MASTER_MAPEL)

describe('canonicalizeNilaiSemester', () => {
  it('merges IPAT and IPST alias keys into IPA Terpadu and IPS Terpadu', () => {
    const raw = { IPAT: 84, IPST: 86, Matematika: 90 }
    expect(canonicalizeNilaiSemester(raw, lookup)).toEqual({
      'IPA Terpadu': 84,
      'IPS Terpadu': 86,
      Matematika: 90,
    })
  })

  it('prefers exact canonical key over alias key when both exist on the same row', () => {
    const raw = { IPAT: 70, 'IPA Terpadu': 88 }
    expect(canonicalizeNilaiSemester(raw, lookup)).toEqual({
      'IPA Terpadu': 88,
    })
  })
})

describe('filterNilaiForTeacherSemester', () => {
  const smt1Grades = canonicalizeNilaiSemester(
    {
      'IPA Terpadu': 85,
      'IPS Terpadu': 82,
      Matematika: 88,
      'Bahasa Arab': 80,
      'Bahasa Inggris': 87,
      'Bahasa Indonesia': 89,
      Fikih: 91,
    },
    lookup
  )

  const smt2AliasGrades = canonicalizeNilaiSemester(
    {
      IPAT: 86,
      IPST: 83,
      Matematika: 89,
      Fikih: 92,
    },
    lookup
  )

  const smt3Grades = canonicalizeNilaiSemester(
    {
      Biologi: 88,
      Fisika: 84,
      Geografi: 85,
      Ekonomi: 87,
      Sejarah: 86,
      Matematika: 80,
      'Matematika TL': 90,
      'Bahasa Arab': 81,
      'Bahasa Arab TL': 89,
      'Bahasa Inggris': 82,
      'Bahasa Inggris TL': 91,
      Fikih: 93,
    },
    lookup
  )

  it('allows Grade 11/12 IPA branch teachers (Biologi, Fisika, Kimia) to see IPA Terpadu in smt1 and smt2 (including IPAT)', () => {
    for (const mapel of ['Biologi', 'Fisika', 'Kimia']) {
      expect(filterNilaiForTeacherSemester(smt1Grades, [mapel], 'nilai_smt1', lookup)).toEqual({
        'IPA Terpadu': 85,
      })
      expect(filterNilaiForTeacherSemester(smt2AliasGrades, [mapel], 'nilai_smt2', lookup)).toEqual({
        'IPA Terpadu': 86,
      })
    }

    // In smt3, Biologi teacher sees only Biologi (no Fisika or IPS)
    expect(filterNilaiForTeacherSemester(smt3Grades, ['Biologi'], 'nilai_smt3', lookup)).toEqual({
      Biologi: 88,
    })
  })

  it('allows Grade 11/12 IPS branch teachers (Geografi, Ekonomi, Sosiologi, Sejarah) to see IPS Terpadu in smt1 and smt2 (including IPST)', () => {
    for (const mapel of ['Geografi', 'Ekonomi', 'Sosiologi', 'Sejarah']) {
      expect(filterNilaiForTeacherSemester(smt1Grades, [mapel], 'nilai_smt1', lookup)).toEqual({
        'IPS Terpadu': 82,
      })
      expect(filterNilaiForTeacherSemester(smt2AliasGrades, [mapel], 'nilai_smt2', lookup)).toEqual({
        'IPS Terpadu': 83,
      })
    }

    // In smt3, Geografi teacher sees only Geografi
    expect(filterNilaiForTeacherSemester(smt3Grades, ['Geografi'], 'nilai_smt3', lookup)).toEqual({
      Geografi: 85,
    })
  })

  it('allows Grade 10 prefixed IPA/IPS teachers to see IPA/IPS Terpadu in smt1-2 and base subject in smt3-6', () => {
    expect(filterNilaiForTeacherSemester(smt1Grades, ['IPA Biologi'], 'nilai_smt1', lookup)).toEqual({
      'IPA Terpadu': 85,
    })
    expect(filterNilaiForTeacherSemester(smt1Grades, ['IPS Geografi'], 'nilai_smt1', lookup)).toEqual({
      'IPS Terpadu': 82,
    })
    expect(filterNilaiForTeacherSemester(smt3Grades, ['IPS Ekonomi'], 'nilai_smt3', lookup)).toEqual({
      Ekonomi: 87,
    })
    expect(filterNilaiForTeacherSemester(smt3Grades, ['IPS Sejarah'], 'nilai_smt3', lookup)).toEqual({
      Sejarah: 86,
    })
  })

  it('allows TL teachers to see parent subject in Kelas 10 (smt1-2) and only their TL subject in smt3-6', () => {
    expect(filterNilaiForTeacherSemester(smt1Grades, ['Matematika TL'], 'nilai_smt1', lookup)).toEqual({
      Matematika: 88,
    })
    expect(filterNilaiForTeacherSemester(smt2AliasGrades, ['Matematika TL'], 'nilai_smt2', lookup)).toEqual({
      Matematika: 89,
    })
    expect(filterNilaiForTeacherSemester(smt3Grades, ['Matematika TL'], 'nilai_smt3', lookup)).toEqual({
      'Matematika TL': 90,
    })

    expect(filterNilaiForTeacherSemester(smt1Grades, ['Bahasa Arab TL'], 'nilai_smt1', lookup)).toEqual({
      'Bahasa Arab': 80,
    })
    expect(filterNilaiForTeacherSemester(smt3Grades, ['Bahasa Arab TL'], 'nilai_smt3', lookup)).toEqual({
      'Bahasa Arab TL': 89,
    })

    expect(filterNilaiForTeacherSemester(smt1Grades, ['Bahasa Inggris TL'], 'nilai_smt1', lookup)).toEqual({
      'Bahasa Inggris': 87,
    })
    expect(filterNilaiForTeacherSemester(smt3Grades, ['Bahasa Inggris TL'], 'nilai_smt3', lookup)).toEqual({
      'Bahasa Inggris TL': 91,
    })
  })

  it('allows Sejarah TL teachers to see IPS Terpadu in Kelas 10 and falls back to Sejarah in smt3 if Sejarah TL is not recorded separately', () => {
    expect(filterNilaiForTeacherSemester(smt1Grades, ['Sejarah TL'], 'nilai_smt1', lookup)).toEqual({
      'IPS Terpadu': 82,
    })
    expect(filterNilaiForTeacherSemester(smt3Grades, ['Sejarah TL'], 'nilai_smt3', lookup)).toEqual({
      Sejarah: 86,
    })

    // If Sejarah TL IS recorded separately in smt3, show Sejarah TL without adding Sejarah
    const smt3WithSejarahTL = { ...smt3Grades, 'Sejarah TL': 92 }
    expect(filterNilaiForTeacherSemester(smt3WithSejarahTL, ['Sejarah TL'], 'nilai_smt3', lookup)).toEqual({
      'Sejarah TL': 92,
    })
  })

  it('supports generic Tingkat Lanjut naming (e.g. Bahasa Indonesia Tingkat Lanjut)', () => {
    const allowed = getAllowedMapelForSemester(['Bahasa Indonesia Tingkat Lanjut'], 'nilai_smt1', lookup)
    expect(allowed.has('Bahasa Indonesia')).toBe(true)
    expect(allowed.has('Bahasa Indonesia Tingkat Lanjut')).toBe(true)
  })

  it('does not leak unrelated subjects to regular subject teachers', () => {
    expect(filterNilaiForTeacherSemester(smt1Grades, ['Fikih'], 'nilai_smt1', lookup)).toEqual({
      Fikih: 91,
    })
    expect(filterNilaiForTeacherSemester(smt3Grades, ['Fikih'], 'nilai_smt3', lookup)).toEqual({
      Fikih: 93,
    })
  })
})
