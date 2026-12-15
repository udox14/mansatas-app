// Lokasi: app/dashboard/analitik/actions.ts
'use server'

import { getCloudflareContext } from '@opennextjs/cloudflare'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { dbUpdate, parseJsonCol } from '@/utils/db'
import { getDB } from '@/utils/db-server'
import { SEMESTER_KEYS } from '@/app/dashboard/akademik/nilai/constants'
import { ADMINISTRATIVE_ROLES, isAdministrativeActor, requireActionAccess } from '@/lib/action-security'
import { publicServerError } from '@/lib/security-log'
import { isImportChunkWithinLimits } from '@/lib/payload-limits'
import { buildMapelLookup, canonicalizeNilaiSemester } from '@/lib/rekap-nilai-mapel'
import {
  computeAnalitikSiswa,
  formatKelasLabel,
  normalizePengaturan,
  type AnalitikSiswaRaw,
} from '@/lib/analitik-kelulusan'
import { ensureParentCommunicationTables } from '@/lib/portal-ortu-loaders'
import {
  getActiveTahunAjaranId,
  planSnbpSnapshotSync,
  type SnapshotSyncExistingRow,
} from '@/lib/snbp-announcement'
import { ensureSnbpAnnouncementSchema } from '@/lib/snbp-announcement-schema'

const REKAP_TABEL_KEY = 'rekap:nilai:tabel:v4'
const ANALITIK_NILAI_COLUMNS = [...SEMESTER_KEYS, 'nilai_um'] as const
type AnalitikNilaiColumn = typeof ANALITIK_NILAI_COLUMNS[number]

const pengaturanSchema = z
  .object({
    mapel_snbp: z.array(z.string().trim().min(1).max(120)).max(100),
    mapel_span: z.array(z.string().trim().min(1).max(120)).max(100),
    bobot_rapor: z.number().finite().min(0).max(100),
    bobot_um: z.number().finite().min(0).max(100),
  })
  .strict()
  .refine((data) => Math.abs(data.bobot_rapor + data.bobot_um - 100) < 0.001, {
    message: 'Total bobot rapor dan Ujian Madrasah harus 100%.',
  })

const excelRowSchema = z.record(
  z.string().max(160),
  z.union([z.string().max(500), z.number().finite(), z.boolean(), z.null(), z.undefined()])
)

function isValidNilaiColumn(targetKolom: string): targetKolom is AnalitikNilaiColumn {
  return (ANALITIK_NILAI_COLUMNS as readonly string[]).includes(targetKolom)
}

async function invalidateRekapNilaiCache() {
  try {
    const { env } = await getCloudflareContext({ async: true })
    const kv = env.NEXT_INC_CACHE_KV as KVNamespace | undefined
    if (kv) await kv.delete(REKAP_TABEL_KEY)
  } catch {
    // Abaikan jika KV tidak tersedia di lingkungan lokal
  }
}

// ============================================================
// 1. PENGATURAN AKADEMIK (singleton row 'global')
// ============================================================
export async function getPengaturanAkademik() {
  await requireActionAccess('analitik', 'read')
  const db = await getDB()
  const row = await db
    .prepare('SELECT * FROM pengaturan_akademik WHERE id = ?')
    .bind('global')
    .first<any>()

  if (!row) return null

  return {
    ...row,
    mapel_snbp: parseJsonCol<string[]>(row.mapel_snbp, []),
    mapel_span: parseJsonCol<string[]>(row.mapel_span, []),
    daftar_jurusan: parseJsonCol<string[]>(row.daftar_jurusan, [
      'MIPA',
      'SOSHUM',
      'KEAGAMAAN',
      'UMUM',
    ]),
  }
}

export async function simpanPengaturanAkademik(payload: unknown) {
  await requireActionAccess('analitik', 'update', { allowedRoles: [...ADMINISTRATIVE_ROLES] })
  const parsed = pengaturanSchema.safeParse(payload)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Data pengaturan tidak valid.' }
  }

  const settings = parsed.data
  const bobotRapor = Math.round(settings.bobot_rapor)
  const bobotUm = 100 - bobotRapor
  const db = await getDB()

  await db
    .prepare("INSERT OR IGNORE INTO pengaturan_akademik (id) VALUES ('global')")
    .run()

  const result = await dbUpdate(
    db,
    'pengaturan_akademik',
    {
      mapel_snbp: JSON.stringify(settings.mapel_snbp),
      mapel_span: JSON.stringify(settings.mapel_span),
      bobot_rapor: bobotRapor,
      bobot_um: bobotUm,
      updated_at: new Date().toISOString(),
    },
    { id: 'global' }
  )

  if (result.error) return { error: result.error }
  revalidatePath('/dashboard/analitik')
  return { success: 'Pengaturan rumus dan mata pelajaran berhasil disimpan.' }
}

// ============================================================
// 2. IMPORT NILAI DARI EXCEL
// Chunk upsert per 50 baris agar tidak spike memory di Worker
// ============================================================
export async function importNilaiDariExcel(dataExcel: unknown[], targetKolom: string) {
  await requireActionAccess('analitik', 'create', { allowedRoles: [...ADMINISTRATIVE_ROLES] })
  if (!isImportChunkWithinLimits(dataExcel)) {
    return { error: 'Data impor maksimal 500 baris dan 1 MB per chunk.', logs: [] }
  }
  const parsedRows = z.array(excelRowSchema).max(500).safeParse(dataExcel)
  if (!parsedRows.success) return { error: 'Format data impor tidak valid.', logs: [] }
  const validatedRows = parsedRows.data
  if (!isValidNilaiColumn(targetKolom)) return { error: 'Kolom target tidak valid.', logs: [] }

  const db = await getDB()
  const [dbSiswa, dbMapel] = await Promise.all([
    db.prepare('SELECT id, nisn, nama_lengkap FROM siswa').all<any>(),
    db.prepare('SELECT nama_mapel, kode_mapel FROM mata_pelajaran').all<any>(),
  ])

  if (!dbSiswa.results.length) return { error: 'Gagal memuat database siswa.', logs: [] }

  const mapelLookup = buildMapelLookup(dbMapel.results || [])

  const nisnMap = new Map<string, string>(
    dbSiswa.results
      .filter((s: any) => s.nisn && String(s.nisn).trim() !== '')
      .map((s: any) => [String(s.nisn).trim(), s.id])
  )

  const toUpsert: { siswaId: string; nilaiObj: Record<string, number> }[] = []
  const errorLogs: string[] = []

  for (let i = 0; i < validatedRows.length; i++) {
    const row = validatedRows[i]

    const nisnKey = Object.keys(row).find((k) => k.toUpperCase().trim() === 'NISN')
    const nisn = nisnKey ? String(row[nisnKey] ?? '').trim() : ''

    if (!nisn) {
      errorLogs.push(`Baris ${i + 2}: NISN kosong, dilewati`)
      continue
    }

    const siswaId = nisnMap.get(nisn)
    if (!siswaId) {
      errorLogs.push(`Baris ${i + 2}: NISN ${nisn} tidak ditemukan`)
      continue
    }

    const nilaiObj: Record<string, number> = {}
    for (const [key, val] of Object.entries(row)) {
      const upperKey = key.toUpperCase().trim()
      if (['NISN', 'NAMA', 'NAMA LENGKAP', 'NAMA_LENGKAP', 'NAMA SISWA', 'NO'].includes(upperKey)) {
        continue
      }
      const normalizedHeader = key.trim().replace(/\s+/g, ' ').toLowerCase()
      const mapelCanonical = mapelLookup.canonicalByKey.get(normalizedHeader)
      if (mapelCanonical && val !== '' && val !== null && val !== undefined) {
        const num = typeof val === 'number' ? val : parseFloat(String(val).replace(',', '.'))
        if (Number.isFinite(num) && num >= 0 && num <= 100) {
          nilaiObj[mapelCanonical] = num
        }
      }
    }

    if (Object.keys(nilaiObj).length === 0) continue
    toUpsert.push({ siswaId, nilaiObj })
  }

  if (toUpsert.length === 0) {
    return {
      error:
        errorLogs.length > 0
          ? `Tidak ada data valid. Contoh kendala: ${errorLogs.slice(0, 3).join('; ')}`
          : 'Tidak ada kolom mata pelajaran yang cocok dengan data nilai.',
      logs: errorLogs,
    }
  }

  const existingIds = toUpsert.map((u) => u.siswaId)
  const existingMap = new Map<string, any>()
  const fetchChunk = 50
  for (let i = 0; i < existingIds.length; i += fetchChunk) {
    const chunk = existingIds.slice(i, i + fetchChunk)
    const placeholders = chunk.map(() => '?').join(',')
    const rows = await db
      .prepare(
        `SELECT siswa_id, ${targetKolom} FROM rekap_nilai_akademik WHERE siswa_id IN (${placeholders})`
      )
      .bind(...chunk)
      .all<any>()
    rows.results.forEach((r: any) => existingMap.set(r.siswa_id, r))
  }

  const now = new Date().toISOString()
  const stmts = toUpsert.map(({ siswaId, nilaiObj }) => {
    const existing = existingMap.get(siswaId)
    const existingNilai = existing
      ? parseJsonCol<Record<string, number>>(existing[targetKolom], {})
      : {}
    const merged = { ...existingNilai, ...nilaiObj }

    if (existing) {
      return db
        .prepare(`UPDATE rekap_nilai_akademik SET ${targetKolom} = ?, updated_at = ? WHERE siswa_id = ?`)
        .bind(JSON.stringify(merged), now, siswaId)
    }
    return db
      .prepare(
        `INSERT INTO rekap_nilai_akademik (siswa_id, ${targetKolom}, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(siswa_id) DO UPDATE SET ${targetKolom} = excluded.${targetKolom}, updated_at = excluded.updated_at`
      )
      .bind(siswaId, JSON.stringify(merged), now)
  })

  const chunkSize = 50
  let successCount = 0
  for (let i = 0; i < stmts.length; i += chunkSize) {
    const results = await db.batch(stmts.slice(i, i + chunkSize))
    successCount += results.filter((r) => r.success).length
  }

  await invalidateRekapNilaiCache()
  revalidatePath('/dashboard/analitik')
  revalidatePath('/dashboard/akademik/nilai')

  let successMsg = `Berhasil menyimpan nilai ${targetKolom} untuk ${successCount} siswa.`
  if (errorLogs.length > 0) {
    successMsg += ` Terdapat ${errorLogs.length} baris dilewati.`
  }

  return {
    error: successCount === 0 ? 'Tidak ada data yang berhasil disimpan.' : null,
    success: successMsg,
    logs: errorLogs,
    importedCount: successCount,
  }
}

// ============================================================
// 3. RESET NILAI SATU KOLOM
// ============================================================
export async function resetNilaiKolom(targetKolom: string) {
  await requireActionAccess('analitik', 'delete', { allowedRoles: [...ADMINISTRATIVE_ROLES] })
  if (!isValidNilaiColumn(targetKolom)) return { error: 'Kolom target tidak valid.' }
  const db = await getDB()
  try {
    await db
      .prepare(`UPDATE rekap_nilai_akademik SET ${targetKolom} = '{}', updated_at = ?`)
      .bind(new Date().toISOString())
      .run()
  } catch (error) {
    return publicServerError('analitik.reset_nilai', error)
  }
  await invalidateRekapNilaiCache()
  revalidatePath('/dashboard/analitik')
  revalidatePath('/dashboard/akademik/nilai')
  return { success: `Kolom ${targetKolom} berhasil direset.` }
}

// ============================================================
// 4. PENGUMUMAN ELIGIBLE SNBP (30% -> 40%), RESET & PENGGANTI
// ============================================================
const publishSnbpSchema = z
  .object({
    tahun_snbp: z.number().int().min(2024).max(2035),
    kuota_persen: z.number().int().min(1).max(100),
    kuota_penuh_persen: z.number().int().min(1).max(100),
    tahap_label: z.string().trim().min(3).max(120),
    catatan_pengumuman: z.string().trim().min(5).max(800),
    batas_konfirmasi_label: z.string().trim().min(3).max(80),
    tujuan_pengumpulan: z.string().trim().min(2).max(80),
    publish: z.boolean(),
    sendNotification: z.boolean().optional().default(true),
  })
  .strict()

async function computeCurrentGrade12Ranking(db: D1Database, kuotaPersen: number) {
  const [pengaturanRow, mapelResult, siswaResult] = await Promise.all([
    db.prepare("SELECT * FROM pengaturan_akademik WHERE id = 'global'").first<any>(),
    db.prepare('SELECT nama_mapel, kode_mapel FROM mata_pelajaran').all<any>(),
    db
      .prepare(`
        SELECT s.id, s.nisn, s.nama_lengkap, s.kelas_id,
          k.tingkat, k.kelompok, k.nomor_kelas,
          rn.nilai_smt1, rn.nilai_smt2, rn.nilai_smt3, rn.nilai_smt4, rn.nilai_smt5, rn.nilai_um
        FROM siswa s
        JOIN kelas k ON s.kelas_id = k.id
        LEFT JOIN rekap_nilai_akademik rn ON rn.siswa_id = s.id
        WHERE k.tingkat = 12 AND s.status = 'aktif'
        ORDER BY s.nama_lengkap
      `)
      .all<any>(),
  ])

  const mapelLookup = buildMapelLookup(mapelResult.results || [])
  const parsedPengaturan = normalizePengaturan(
    pengaturanRow
      ? {
          mapel_snbp: parseJsonCol<string[]>(pengaturanRow.mapel_snbp, []),
          mapel_span: parseJsonCol<string[]>(pengaturanRow.mapel_span, []),
          bobot_rapor: pengaturanRow.bobot_rapor,
          bobot_um: pengaturanRow.bobot_um,
        }
      : null
  )
  const canonicalize = (raw: string | null | undefined) =>
    canonicalizeNilaiSemester(parseJsonCol<Record<string, number>>(raw, {}), mapelLookup)

  const dataSiswa: AnalitikSiswaRaw[] = (siswaResult.results || []).map((s: any) => ({
    id: s.id,
    nisn: s.nisn ?? null,
    nama_lengkap: s.nama_lengkap,
    kelas_id: s.kelas_id ?? null,
    kelas: {
      tingkat: Number(s.tingkat),
      kelompok: s.kelompok ?? null,
      nomor_kelas: s.nomor_kelas ?? null,
    },
    rekap_nilai_akademik: {
      nilai_smt1: canonicalize(s.nilai_smt1),
      nilai_smt2: canonicalize(s.nilai_smt2),
      nilai_smt3: canonicalize(s.nilai_smt3),
      nilai_smt4: canonicalize(s.nilai_smt4),
      nilai_smt5: canonicalize(s.nilai_smt5),
      nilai_um: canonicalize(s.nilai_um),
    },
  }))

  return {
    pengaturan: parsedPengaturan,
    computed: computeAnalitikSiswa(dataSiswa, parsedPengaturan, { kuotaPersen }),
  }
}

export async function simpanDanPublikasikanSnbp(payload: unknown) {
  const actor = await requireActionAccess('analitik', 'update', {
    allowedRoles: [...ADMINISTRATIVE_ROLES],
  })
  const parsed = publishSnbpSchema.safeParse(payload)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Data pengumuman tidak valid.' }
  }

  const input = parsed.data
  const db = await getDB()
  await ensureSnbpAnnouncementSchema(db)

  const tahunAjaranId = await getActiveTahunAjaranId(db)
  if (!tahunAjaranId) {
    return { error: 'Tahun ajaran aktif tidak ditemukan.' }
  }

  const { pengaturan, computed } = await computeCurrentGrade12Ranking(db, input.kuota_persen)
  if (input.publish && pengaturan.mapel_snbp.length === 0) {
    return {
      error: 'Mata pelajaran SNBP belum diatur. Silakan atur di menu Pengaturan terlebih dahulu.',
    }
  }

  const nextEligible = computed.students
    .filter((s) => s.isEligibleSnbp)
    .sort((a, b) => a.rankSnbp - b.rankSnbp)

  if (input.publish && nextEligible.length === 0) {
    return {
      error: 'Belum ada siswa kelas 12 yang memiliki nilai SNBP untuk dipublikasikan.',
    }
  }

  const now = new Date().toISOString()
  const existingAnn = await db
    .prepare('SELECT id, is_published, published_at FROM snbp_announcements WHERE tahun_ajaran_id = ? LIMIT 1')
    .bind(tahunAjaranId)
    .first<{ id: string; is_published: number; published_at: string | null }>()

  const announcementId = existingAnn?.id || crypto.randomUUID()
  const nextPublishedFlag = input.publish ? 1 : Number(existingAnn?.is_published || 0)
  const nextPublishedAt = input.publish
    ? existingAnn?.published_at || now
    : existingAnn?.published_at ?? null

  await db
    .prepare(`
      INSERT INTO snbp_announcements (
        id, tahun_ajaran_id, tahun_snbp, kuota_persen, kuota_penuh_persen,
        tahap_label, catatan_pengumuman, batas_konfirmasi_label, tujuan_pengumpulan,
        is_published, published_at, published_by, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(tahun_ajaran_id) DO UPDATE SET
        tahun_snbp = excluded.tahun_snbp,
        kuota_persen = excluded.kuota_persen,
        kuota_penuh_persen = excluded.kuota_penuh_persen,
        tahap_label = excluded.tahap_label,
        catatan_pengumuman = excluded.catatan_pengumuman,
        batas_konfirmasi_label = excluded.batas_konfirmasi_label,
        tujuan_pengumpulan = excluded.tujuan_pengumpulan,
        is_published = excluded.is_published,
        published_at = COALESCE(snbp_announcements.published_at, excluded.published_at),
        published_by = COALESCE(excluded.published_by, snbp_announcements.published_by),
        updated_at = excluded.updated_at
    `)
    .bind(
      announcementId,
      tahunAjaranId,
      input.tahun_snbp,
      input.kuota_persen,
      input.kuota_penuh_persen,
      input.tahap_label,
      input.catatan_pengumuman,
      input.batas_konfirmasi_label,
      input.tujuan_pengumpulan,
      nextPublishedFlag,
      nextPublishedAt,
      input.publish ? actor.id : null,
      now
    )
    .run()

  if (input.publish) {
    const existingRowsRes = await db
      .prepare(
        'SELECT siswa_id, eligibility_source, parent_decision FROM snbp_announcement_students WHERE announcement_id = ?'
      )
      .bind(announcementId)
      .all<SnapshotSyncExistingRow>()

    const plan = planSnbpSnapshotSync(existingRowsRes.results || [], nextEligible)
    const stmts: D1PreparedStatement[] = []

    for (const s of plan.toInsert) {
      stmts.push(
        db
          .prepare(`
            INSERT INTO snbp_announcement_students (
              id, announcement_id, siswa_id, rank_snapshot, jumlah_snapshot, rata_snapshot,
              kuota_persen_snapshot, kelas_nama_snapshot, eligibility_source,
              published_at, parent_decision, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'kuota_utama', ?, 'belum', ?)
            ON CONFLICT(announcement_id, siswa_id) DO NOTHING
          `)
          .bind(
            crypto.randomUUID(),
            announcementId,
            s.id,
            s.rankSnbp,
            s.jumlahSnbp,
            s.rataSnbp,
            input.kuota_persen,
            s.namaKelas,
            now,
            now
          )
      )
    }

    for (const s of plan.toUpdate) {
      stmts.push(
        db
          .prepare(`
            UPDATE snbp_announcement_students
            SET rank_snapshot = ?, jumlah_snapshot = ?, rata_snapshot = ?,
                kuota_persen_snapshot = ?, kelas_nama_snapshot = ?, updated_at = ?
            WHERE announcement_id = ? AND siswa_id = ?
          `)
          .bind(
            s.rankSnbp,
            s.jumlahSnbp,
            s.rataSnbp,
            input.kuota_persen,
            s.namaKelas,
            now,
            announcementId,
            s.id
          )
      )
    }

    for (const siswaId of plan.toDeleteSiswaIds) {
      stmts.push(
        db
          .prepare(`
            DELETE FROM snbp_announcement_students
            WHERE announcement_id = ? AND siswa_id = ?
              AND eligibility_source = 'kuota_utama' AND parent_decision = 'belum'
          `)
          .bind(announcementId, siswaId)
      )
    }

    if (input.sendNotification && plan.toInsert.length > 0) {
      await ensureParentCommunicationTables(db)
      for (const s of plan.toInsert) {
        stmts.push(
          db
            .prepare(`
              INSERT OR IGNORE INTO parent_notifications (
                id, siswa_id, type, title, message, source_ref, level, is_read, created_at
              ) VALUES (?, ?, 'snbp_eligible', ?, ?, ?, 'info', 0, ?)
            `)
            .bind(
              crypto.randomUUID(),
              s.id,
              `Pengumuman Eligible SNBP ${input.tahun_snbp}`,
              `Ananda ${s.nama_lengkap} (${s.namaKelas}) masuk daftar Siswa Eligible SNBP ${input.tahun_snbp} (${input.tahap_label}). Mohon buka Beranda Portal Orang Tua untuk mengisi pernyataan kesiapan paling lambat ${input.batas_konfirmasi_label}.`,
              `snbp:${announcementId}:${s.id}`,
              now
            )
        )
      }
    }

    for (let i = 0; i < stmts.length; i += 40) {
      await db.batch(stmts.slice(i, i + 40))
    }

    revalidatePath('/dashboard/analitik')
    revalidatePath('/portal-ortu')
    return {
      success: `Pengumuman SNBP ${input.tahun_snbp} (Kuota ${input.kuota_persen}%) berhasil dipublikasikan (${nextEligible.length} siswa kuota utama, ${plan.toInsert.length} baru ditambahkan).`,
    }
  }

  revalidatePath('/dashboard/analitik')
  revalidatePath('/portal-ortu')
  return { success: 'Konfigurasi pengumuman SNBP berhasil disimpan sebagai draft.' }
}

export async function tarikPengumumanSnbp() {
  await requireActionAccess('analitik', 'update', {
    allowedRoles: [...ADMINISTRATIVE_ROLES],
  })
  const db = await getDB()
  await ensureSnbpAnnouncementSchema(db)
  const tahunAjaranId = await getActiveTahunAjaranId(db)
  if (!tahunAjaranId) return { error: 'Tahun ajaran aktif tidak ditemukan.' }

  await db
    .prepare(
      'UPDATE snbp_announcements SET is_published = 0, updated_at = ? WHERE tahun_ajaran_id = ?'
    )
    .bind(new Date().toISOString(), tahunAjaranId)
    .run()

  revalidatePath('/dashboard/analitik')
  revalidatePath('/portal-ortu')
  return {
    success: 'Pengumuman ditarik dari Portal Orang Tua (data persetujuan sebelumnya tetap tersimpan).',
  }
}

const assignReplacementSchema = z
  .object({
    replacedSiswaId: z.string().trim().min(1).max(100),
    replacementSiswaId: z.string().trim().min(1).max(100),
    note: z.string().trim().max(300).optional(),
    sendNotification: z.boolean().optional().default(true),
  })
  .strict()

export async function tunjukPenggantiSnbp(payload: unknown) {
  const actor = await requireActionAccess('analitik', 'update', {
    allowedRoles: [...ADMINISTRATIVE_ROLES, 'guru_bk'],
  })
  const parsed = assignReplacementSchema.safeParse(payload)
  if (!parsed.success) {
    return { error: 'Data penunjukan pengganti tidak valid.' }
  }

  const { replacedSiswaId, replacementSiswaId, note, sendNotification } = parsed.data
  if (replacedSiswaId === replacementSiswaId) {
    return { error: 'Siswa pengganti tidak boleh sama dengan siswa yang mengundurkan diri.' }
  }

  const db = await getDB()
  await ensureSnbpAnnouncementSchema(db)
  const tahunAjaranId = await getActiveTahunAjaranId(db)
  if (!tahunAjaranId) return { error: 'Tahun ajaran aktif tidak ditemukan.' }

  const ann = await db
    .prepare('SELECT id, tahun_snbp, kuota_persen, batas_konfirmasi_label, is_published FROM snbp_announcements WHERE tahun_ajaran_id = ? LIMIT 1')
    .bind(tahunAjaranId)
    .first<{
      id: string
      tahun_snbp: number
      kuota_persen: number
      batas_konfirmasi_label: string
      is_published: number
    }>()

  if (!ann || Number(ann.is_published) !== 1) {
    return { error: 'Pengumuman SNBP belum aktif dipublikasikan.' }
  }

  const replacedRow = await db
    .prepare(`
      SELECT sas.siswa_id, sas.parent_decision, sas.replaced_by_siswa_id, s.kelas_id, s.nama_lengkap
      FROM snbp_announcement_students sas
      JOIN siswa s ON s.id = sas.siswa_id
      WHERE sas.announcement_id = ? AND sas.siswa_id = ?
      LIMIT 1
    `)
    .bind(ann.id, replacedSiswaId)
    .first<{
      siswa_id: string
      parent_decision: string
      replaced_by_siswa_id: string | null
      kelas_id: string | null
      nama_lengkap: string
    }>()

  if (!replacedRow) {
    return { error: 'Data siswa yang akan diganti tidak ditemukan di daftar pengumuman.' }
  }
  if (replacedRow.parent_decision !== 'tidak_mengikuti') {
    return { error: 'Hanya siswa dengan status Tidak Mengikuti yang dapat ditunjuk penggantinya.' }
  }
  if (replacedRow.replaced_by_siswa_id) {
    return { error: 'Siswa ini sudah memiliki pengganti aktif.' }
  }

  if (!isAdministrativeActor(actor)) {
    const bkAllowed = await db
      .prepare(`
        SELECT 1 AS ok
        FROM kelas_binaan_bk
        WHERE guru_bk_id = ? AND tahun_ajaran_id = ? AND kelas_id = ?
        LIMIT 1
      `)
      .bind(actor.id, tahunAjaranId, replacedRow.kelas_id || '')
      .first<{ ok: number }>()
    if (!bkAllowed?.ok) {
      return { error: 'Anda hanya dapat menunjuk pengganti untuk siswa di kelas binaan BK Anda.' }
    }
  }

  const existingReplacement = await db
    .prepare('SELECT id FROM snbp_announcement_students WHERE announcement_id = ? AND siswa_id = ? LIMIT 1')
    .bind(ann.id, replacementSiswaId)
    .first<{ id: string }>()
  if (existingReplacement) {
    return { error: 'Siswa terpilih sudah tercantum dalam daftar eligible SNBP.' }
  }

  const candidateCheck = await db
    .prepare(`
      SELECT s.id, s.nama_lengkap, k.tingkat, k.nomor_kelas, k.kelompok
      FROM siswa s
      JOIN kelas k ON k.id = s.kelas_id
      WHERE s.id = ? AND k.tingkat = 12 AND s.status = 'aktif'
      LIMIT 1
    `)
    .bind(replacementSiswaId)
    .first<{
      id: string
      nama_lengkap: string
      tingkat: number
      nomor_kelas: string | null
      kelompok: string | null
    }>()

  if (!candidateCheck) {
    return { error: 'Siswa pengganti tidak valid atau bukan siswa kelas 12 aktif.' }
  }

  const { computed } = await computeCurrentGrade12Ranking(db, Number(ann.kuota_persen) || 30)
  const rankedStudent = computed.students.find((s) => s.id === replacementSiswaId)
  const rankSnapshot = rankedStudent?.rankSnbp || 0
  const jumlahSnapshot = rankedStudent?.jumlahSnbp || 0
  const rataSnapshot = rankedStudent?.rataSnbp || 0
  const kelasNamaSnapshot =
    rankedStudent?.namaKelas ||
    formatKelasLabel({
      tingkat: Number(candidateCheck.tingkat),
      nomor_kelas: candidateCheck.nomor_kelas ?? null,
      kelompok: candidateCheck.kelompok ?? null,
    })

  const now = new Date().toISOString()
  const stmts: D1PreparedStatement[] = [
    db
      .prepare(`
        INSERT INTO snbp_announcement_students (
          id, announcement_id, siswa_id, rank_snapshot, jumlah_snapshot, rata_snapshot,
          kuota_persen_snapshot, kelas_nama_snapshot, eligibility_source,
          replaced_siswa_id, assigned_by, assigned_at, assignment_note,
          published_at, parent_decision, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pengganti', ?, ?, ?, ?, ?, 'belum', ?)
      `)
      .bind(
        crypto.randomUUID(),
        ann.id,
        replacementSiswaId,
        rankSnapshot,
        jumlahSnapshot,
        rataSnapshot,
        Number(ann.kuota_persen) || 30,
        kelasNamaSnapshot,
        replacedSiswaId,
        actor.id,
        now,
        note || null,
        now,
        now
      ),
    db
      .prepare(`
        UPDATE snbp_announcement_students
        SET replaced_by_siswa_id = ?, updated_at = ?
        WHERE announcement_id = ? AND siswa_id = ?
          AND parent_decision = 'tidak_mengikuti' AND replaced_by_siswa_id IS NULL
      `)
      .bind(replacementSiswaId, now, ann.id, replacedSiswaId),
  ]

  if (sendNotification) {
    await ensureParentCommunicationTables(db)
    stmts.push(
      db
        .prepare(`
          INSERT OR IGNORE INTO parent_notifications (
            id, siswa_id, type, title, message, source_ref, level, is_read, created_at
          ) VALUES (?, ?, 'snbp_eligible', ?, ?, ?, 'info', 0, ?)
        `)
        .bind(
          crypto.randomUUID(),
          replacementSiswaId,
          `Penunjukan Pengganti Eligible SNBP ${ann.tahun_snbp}`,
          `Ananda ${candidateCheck.nama_lengkap} (${kelasNamaSnapshot}) ditunjuk sebagai Peserta Pengganti Eligible SNBP ${ann.tahun_snbp}. Mohon buka Beranda Portal Orang Tua untuk mengisi pernyataan kesiapan paling lambat ${ann.batas_konfirmasi_label}.`,
          `snbp:${ann.id}:pengganti:${replacementSiswaId}:${now}`,
          now
        )
    )
  }

  await db.batch(stmts)
  revalidatePath('/dashboard/analitik')
  revalidatePath('/portal-ortu')
  return {
    success: `${candidateCheck.nama_lengkap} berhasil ditunjuk sebagai pengganti ${replacedRow.nama_lengkap}.`,
  }
}

const cancelReplacementSchema = z
  .object({
    replacementSiswaId: z.string().trim().min(1).max(100),
  })
  .strict()

export async function batalkanPenggantiSnbp(payload: unknown) {
  const actor = await requireActionAccess('analitik', 'update', {
    allowedRoles: [...ADMINISTRATIVE_ROLES, 'guru_bk'],
  })
  const parsed = cancelReplacementSchema.safeParse(payload)
  if (!parsed.success) return { error: 'Parameter tidak valid.' }

  const db = await getDB()
  await ensureSnbpAnnouncementSchema(db)
  const tahunAjaranId = await getActiveTahunAjaranId(db)
  if (!tahunAjaranId) return { error: 'Tahun ajaran aktif tidak ditemukan.' }

  const ann = await db
    .prepare('SELECT id FROM snbp_announcements WHERE tahun_ajaran_id = ? LIMIT 1')
    .bind(tahunAjaranId)
    .first<{ id: string }>()
  if (!ann) return { error: 'Data pengumuman tidak ditemukan.' }

  const row = await db
    .prepare(`
      SELECT sas.siswa_id, sas.eligibility_source, sas.parent_decision, sas.replaced_siswa_id,
             rs.kelas_id AS replaced_kelas_id, s.nama_lengkap
      FROM snbp_announcement_students sas
      JOIN siswa s ON s.id = sas.siswa_id
      LEFT JOIN siswa rs ON rs.id = sas.replaced_siswa_id
      WHERE sas.announcement_id = ? AND sas.siswa_id = ?
      LIMIT 1
    `)
    .bind(ann.id, parsed.data.replacementSiswaId)
    .first<{
      siswa_id: string
      eligibility_source: string
      parent_decision: string
      replaced_siswa_id: string | null
      replaced_kelas_id: string | null
      nama_lengkap: string
    }>()

  if (!row || row.eligibility_source !== 'pengganti') {
    return { error: 'Data peserta pengganti tidak ditemukan.' }
  }
  if (row.parent_decision !== 'belum') {
    return { error: 'Tidak dapat membatalkan pengganti karena orang tua sudah mengisi pernyataan.' }
  }

  if (!isAdministrativeActor(actor)) {
    const bkAllowed = await db
      .prepare(`
        SELECT 1 AS ok
        FROM kelas_binaan_bk
        WHERE guru_bk_id = ? AND tahun_ajaran_id = ? AND kelas_id = ?
        LIMIT 1
      `)
      .bind(actor.id, tahunAjaranId, row.replaced_kelas_id || '')
      .first<{ ok: number }>()
    if (!bkAllowed?.ok) {
      return { error: 'Anda tidak memiliki wewenang membatalkan pengganti di kelas ini.' }
    }
  }

  const now = new Date().toISOString()
  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `DELETE FROM snbp_announcement_students WHERE announcement_id = ? AND siswa_id = ? AND eligibility_source = 'pengganti' AND parent_decision = 'belum'`
      )
      .bind(ann.id, row.siswa_id),
  ]
  if (row.replaced_siswa_id) {
    stmts.push(
      db
        .prepare(
          'UPDATE snbp_announcement_students SET replaced_by_siswa_id = NULL, updated_at = ? WHERE announcement_id = ? AND siswa_id = ?'
        )
        .bind(now, ann.id, row.replaced_siswa_id)
    )
  }

  await db.batch(stmts)
  revalidatePath('/dashboard/analitik')
  revalidatePath('/portal-ortu')
  return { success: `Penunjukan pengganti untuk ${row.nama_lengkap} berhasil dibatalkan.` }
}

const resetApprovalSchema = z
  .object({
    siswaId: z.string().trim().min(1).max(100),
  })
  .strict()

export async function resetKonfirmasiOrtuSnbp(payload: unknown) {
  const actor = await requireActionAccess('analitik', 'update', {
    allowedRoles: [...ADMINISTRATIVE_ROLES],
  })
  const parsed = resetApprovalSchema.safeParse(payload)
  if (!parsed.success) return { error: 'Parameter siswa tidak valid.' }

  const db = await getDB()
  await ensureSnbpAnnouncementSchema(db)
  const tahunAjaranId = await getActiveTahunAjaranId(db)
  if (!tahunAjaranId) return { error: 'Tahun ajaran aktif tidak ditemukan.' }

  const ann = await db
    .prepare('SELECT id FROM snbp_announcements WHERE tahun_ajaran_id = ? LIMIT 1')
    .bind(tahunAjaranId)
    .first<{ id: string }>()
  if (!ann) return { error: 'Pengumuman SNBP tidak ditemukan.' }

  const row = await db
    .prepare(
      'SELECT siswa_id, replaced_by_siswa_id FROM snbp_announcement_students WHERE announcement_id = ? AND siswa_id = ? LIMIT 1'
    )
    .bind(ann.id, parsed.data.siswaId)
    .first<{ siswa_id: string; replaced_by_siswa_id: string | null }>()

  if (!row) return { error: 'Data siswa tidak ditemukan di daftar pengumuman.' }
  if (row.replaced_by_siswa_id) {
    return {
      error: 'Siswa ini sudah memiliki pengganti. Batalkan penggantinya terlebih dahulu sebelum membuka ulang konfirmasi.',
    }
  }

  const now = new Date().toISOString()
  await db
    .prepare(`
      UPDATE snbp_announcement_students
      SET parent_decision = 'belum',
          parent_name = NULL,
          parent_address = NULL,
          parent_phone = NULL,
          student_phone = NULL,
          decline_reason = NULL,
          statement_version = NULL,
          statement_text_snapshot = NULL,
          confirmed_by_identifier = NULL,
          confirmed_at = NULL,
          reset_by = ?,
          reset_at = ?,
          updated_at = ?
      WHERE announcement_id = ? AND siswa_id = ?
    `)
    .bind(actor.id, now, now, ann.id, parsed.data.siswaId)
    .run()

  revalidatePath('/dashboard/analitik')
  revalidatePath('/portal-ortu')
  return { success: 'Konfirmasi orang tua berhasil dibuka ulang.' }
}
