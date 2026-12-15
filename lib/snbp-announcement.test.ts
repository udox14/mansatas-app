import { describe, expect, it } from 'vitest'
import { computeAnalitikSiswa, type AnalitikSiswaRaw } from './analitik-kelulusan'
import {
  buildSnbpReminderWaUrl,
  buildSnbpStatementText,
  formatStudentFullAddress,
  planSnbpSnapshotSync,
  resolveDefaultParentName,
  validateParentSnbpConfirmation,
} from './snbp-announcement'

function makeRawStudent(id: string, nama: string, score: number): AnalitikSiswaRaw {
  return {
    id,
    nisn: `00${id}`,
    nama_lengkap: nama,
    kelas_id: 'k1',
    kelas: { tingkat: 12, kelompok: 'IPA', nomor_kelas: '1' },
    rekap_nilai_akademik: {
      nilai_smt1: { Matematika: score },
      nilai_smt2: {},
      nilai_smt3: {},
      nilai_smt4: {},
      nilai_smt5: {},
      nilai_um: {},
    },
  }
}

describe('snbp-announcement pure helpers', () => {
  it('formats student address and parent name cleanly from DB fields', () => {
    expect(
      formatStudentFullAddress({
        alamat_lengkap: 'Kp. Sukarapih',
        rt: '01',
        rw: '02',
        desa_kelurahan: 'Sukarapih',
        kecamatan: 'Sukarame',
        kabupaten_kota: 'Kab. Tasikmalaya',
        provinsi: 'Jawa Barat',
        kode_pos: '46461',
      })
    ).toBe('Kp. Sukarapih, RT 01 / RW 02, Sukarapih, Sukarame, Kab. Tasikmalaya, Jawa Barat, 46461')

    expect(resolveDefaultParentName({ nama_ayah: 'H. Rahmat', nama_ibu: 'Hj. Aminah' })).toBe('H. Rahmat')
    expect(resolveDefaultParentName({ nama_ayah: '-', nama_ibu: 'Hj. Aminah' })).toBe('Hj. Aminah')
  })

  it('produces statement wording matching the official SNBP 2027 letter', () => {
    const agreeText = buildSnbpStatementText({ tahunSnbp: 2027, decision: 'mengikuti' })
    expect(agreeText).toContain('Mengikuti seleksi SNBP tahun 2027')
    expect(agreeText).toContain('Kami sanggup Daftar ulang dan tidak akan mengundurkan diri dengan alasan apapun')
    expect(agreeText).toContain('dalam keadaan sadar dan tanpa ada paksaan dari pihak manapun')

    const declineText = buildSnbpStatementText({ tahunSnbp: 2027, decision: 'tidak_mengikuti' })
    expect(declineText).toContain('Tidak Mengikuti seleksi SNBP tahun 2027')
  })

  it('enforces 3-layer validation on parent SNBP confirmation', () => {
    const validAgree = validateParentSnbpConfirmation({
      decision: 'mengikuti',
      parentName: 'H. Rahmat',
      parentAddress: 'Kp. Sukarapih, Sukarame',
      parentPhone: '081234567890',
      studentPhone: '089876543210',
      checks: [true, true, true],
      confirmKeyword: ' setuju ',
    })
    expect('data' in validAgree).toBe(true)
    if ('data' in validAgree) {
      expect(validAgree.data.decision).toBe('mengikuti')
      expect(validAgree.data.declineReason).toBeNull()
    }

    const missingCheck = validateParentSnbpConfirmation({
      decision: 'mengikuti',
      parentName: 'H. Rahmat',
      parentAddress: 'Kp. Sukarapih, Sukarame',
      parentPhone: '081234567890',
      checks: [true, false, true],
      confirmKeyword: 'SETUJU',
    })
    expect('error' in missingCheck).toBe(true)

    const wrongKeyword = validateParentSnbpConfirmation({
      decision: 'mengikuti',
      parentName: 'H. Rahmat',
      parentAddress: 'Kp. Sukarapih, Sukarame',
      parentPhone: '081234567890',
      checks: [true, true, true],
      confirmKeyword: 'OK',
    })
    expect('error' in wrongKeyword).toBe(true)

    const declineWithoutReason = validateParentSnbpConfirmation({
      decision: 'tidak_mengikuti',
      parentName: 'H. Rahmat',
      parentAddress: 'Kp. Sukarapih, Sukarame',
      parentPhone: '081234567890',
      declineReason: 'Mau',
      checks: [true, true, true],
      confirmKeyword: 'TIDAK IKUT',
    })
    expect('error' in declineWithoutReason).toBe(true)

    const validDecline = validateParentSnbpConfirmation({
      decision: 'tidak_mengikuti',
      parentName: 'H. Rahmat',
      parentAddress: 'Kp. Sukarapih, Sukarame',
      parentPhone: '081234567890',
      declineReason: 'Memilih melanjutkan ke pesantren dan UTBK.',
      checks: [true, true, true],
      confirmKeyword: 'tidak ikut',
    })
    expect('data' in validDecline).toBe(true)
  })

  it('preserves confirmed parents and replacements during 30% -> 40% snapshot sync', () => {
    const rawStudents = Array.from({ length: 10 }, (_, idx) =>
      makeRawStudent(String(idx + 1), `Siswa ${idx + 1}`, 95 - idx)
    )
    const computed40 = computeAnalitikSiswa(
      rawStudents,
      { mapel_snbp: ['Matematika'], mapel_span: [], bobot_rapor: 60, bobot_um: 40 },
      { kuotaPersen: 40 }
    )
    const eligible40 = computed40.students.filter((s) => s.isEligibleSnbp)

    // Existing: top 3 (30%), where #1 sudah mengikuti, #2 tidak_mengikuti, #3 belum, plus #9 sebagai pengganti!
    const existing = [
      { siswa_id: '1', eligibility_source: 'kuota_utama' as const, parent_decision: 'mengikuti' as const },
      { siswa_id: '2', eligibility_source: 'kuota_utama' as const, parent_decision: 'tidak_mengikuti' as const },
      { siswa_id: '3', eligibility_source: 'kuota_utama' as const, parent_decision: 'belum' as const },
      { siswa_id: '9', eligibility_source: 'pengganti' as const, parent_decision: 'mengikuti' as const },
    ]

    const plan = planSnbpSnapshotSync(existing, eligible40)
    expect(plan.toUpdate.map((s) => s.id)).toEqual(['1', '2', '3'])
    expect(plan.toInsert.map((s) => s.id)).toEqual(['4'])
    // #9 is a replacement and confirmed -> must NEVER be deleted
    expect(plan.toDeleteSiswaIds).toEqual([])
  })

  it('builds WhatsApp reminder link for pending parents and replacements', () => {
    const url = buildSnbpReminderWaUrl({
      namaSiswa: 'Fakhriza Elgani',
      kelasNama: '12-1',
      nomorWhatsapp: '081234567890',
      tahunSnbp: 2027,
      batasKonfirmasi: '13 Januari 2027',
      isPengganti: true,
    })
    expect(url).toContain('https://wa.me/6281234567890?text=')
    expect(decodeURIComponent(url!)).toContain('Peserta Pengganti Eligible SNBP 2027')
  })
})
