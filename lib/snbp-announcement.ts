import { ADMINISTRATIVE_ROLES } from '@/lib/action-security'
import { formatKelasLabel } from '@/lib/analitik-kelulusan'
import { normalizeIndonesianWhatsAppNumber } from '@/lib/parent-login-tracking'
import { ensureSnbpAnnouncementSchema } from '@/lib/snbp-announcement-schema'
import { readReplacementScopes } from '@/lib/teacher-leave-period'
import {
  buildEmptyAnnouncementSummary,
  DEFAULT_SNBP_ANNOUNCEMENT,
  formatStudentFullAddress,
  resolveDefaultParentName,
  summarizeApprovalRows,
  type AnalitikScopeContext,
  type ParentSnbpBkContact,
  type ParentSnbpPortalSummary,
  type SnbpAnnouncementBundle,
  type SnbpAnnouncementConfig,
  type SnbpApprovalRow,
  type SnbpEligibilitySource,
  type SnbpParentDecision,
} from './snbp-announcement-shared'

export * from './snbp-announcement-shared'

export function buildSnbpReminderWaUrl(params: {
  namaSiswa: string
  kelasNama: string
  nomorWhatsapp: string | null | undefined
  tahunSnbp: number
  batasKonfirmasi: string
  isPengganti?: boolean
}): string | null {
  const phone = normalizeIndonesianWhatsAppNumber(params.nomorWhatsapp)
  if (!phone) return null

  const statusText = params.isPengganti
    ? `ditunjuk sebagai *Peserta Pengganti Eligible SNBP ${params.tahunSnbp}*`
    : `masuk daftar *Siswa Eligible SNBP ${params.tahunSnbp}*`

  const message = [
    `Assalamu'alaikum Bapak/Ibu wali murid dari *${params.namaSiswa}* (Kelas ${params.kelasNama}).`,
    `Kami menginformasikan bahwa putra/putri Anda ${statusText}.`,
    `Mohon segera membuka Portal Orang Tua untuk meninjau pengumuman serta mengisi konfirmasi pernyataan kesiapan mengikuti/tidak mengikuti SNBP paling lambat *${params.batasKonfirmasi}*.`,
    `Terima kasih atas kerja samanya.`,
  ].join('\n\n')

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}

export async function getActiveTahunAjaranId(db: D1Database): Promise<string | null> {
  const row = await db
    .prepare('SELECT id FROM tahun_ajaran WHERE is_active = 1 LIMIT 1')
    .first<{ id: string }>()
  return row?.id ?? null
}

export async function resolveAnalitikClassScope(
  db: D1Database,
  userId: string,
  roles: string[]
): Promise<AnalitikScopeContext> {
  const canManage = roles.some((role) =>
    (ADMINISTRATIVE_ROLES as readonly string[]).includes(role)
  )
  const canAssignReplacement = canManage || roles.includes('guru_bk')

  if (canManage) {
    return {
      mode: 'all',
      allowedClassIds: null,
      canManage: true,
      canAssignReplacement: true,
      isBkOrWaliOnly: false,
    }
  }

  const replacementScopes = await readReplacementScopes(db, userId)
  const waliUserIds = Array.from(new Set([userId, ...replacementScopes.map((r) => r.guru_id)]))
  const waliPlaceholders = waliUserIds.map(() => '?').join(',')

  const [waliRows, bkRows] = await Promise.all([
    db
      .prepare(`SELECT id AS kelas_id FROM kelas WHERE wali_kelas_id IN (${waliPlaceholders})`)
      .bind(...waliUserIds)
      .all<{ kelas_id: string }>(),
    db
      .prepare(`
        SELECT kb.kelas_id
        FROM kelas_binaan_bk kb
        JOIN tahun_ajaran ta ON ta.id = kb.tahun_ajaran_id AND ta.is_active = 1
        WHERE kb.guru_bk_id = ?
      `)
      .bind(userId)
      .all<{ kelas_id: string }>(),
  ])

  const ids = new Set<string>()
  for (const r of waliRows.results || []) {
    if (r.kelas_id) ids.add(r.kelas_id)
  }
  for (const r of bkRows.results || []) {
    if (r.kelas_id) ids.add(r.kelas_id)
  }

  return {
    mode: 'scoped',
    allowedClassIds: Array.from(ids),
    canManage: false,
    canAssignReplacement,
    isBkOrWaliOnly: roles.includes('guru_bk') || roles.includes('wali_kelas'),
  }
}

export async function loadSnbpAnnouncementData(
  db: D1Database,
  scope: Pick<AnalitikScopeContext, 'mode' | 'allowedClassIds'>,
  tahunAjaranIdArg?: string | null
): Promise<SnbpAnnouncementBundle> {
  await ensureSnbpAnnouncementSchema(db)
  const tahunAjaranId = tahunAjaranIdArg ?? (await getActiveTahunAjaranId(db))
  if (!tahunAjaranId) {
    return {
      config: {
        id: null,
        tahun_ajaran_id: '',
        ...DEFAULT_SNBP_ANNOUNCEMENT,
        published_at: null,
        published_by_name: null,
      },
      rows: [],
      summary: buildEmptyAnnouncementSummary(),
    }
  }

  const annRow = await db
    .prepare(`
      SELECT a.*, u.nama_lengkap AS published_by_name
      FROM snbp_announcements a
      LEFT JOIN "user" u ON u.id = a.published_by
      WHERE a.tahun_ajaran_id = ?
      LIMIT 1
    `)
    .bind(tahunAjaranId)
    .first<any>()

  const config: SnbpAnnouncementConfig = annRow
    ? {
        id: annRow.id,
        tahun_ajaran_id: annRow.tahun_ajaran_id,
        tahun_snbp: Number(annRow.tahun_snbp) || 2027,
        kuota_persen: Number(annRow.kuota_persen) || 30,
        kuota_penuh_persen: Number(annRow.kuota_penuh_persen) || 40,
        tahap_label: String(annRow.tahap_label || DEFAULT_SNBP_ANNOUNCEMENT.tahap_label),
        catatan_pengumuman: String(
          annRow.catatan_pengumuman || DEFAULT_SNBP_ANNOUNCEMENT.catatan_pengumuman
        ),
        batas_konfirmasi_label: String(
          annRow.batas_konfirmasi_label || DEFAULT_SNBP_ANNOUNCEMENT.batas_konfirmasi_label
        ),
        tujuan_pengumpulan: String(
          annRow.tujuan_pengumpulan || DEFAULT_SNBP_ANNOUNCEMENT.tujuan_pengumpulan
        ),
        is_published: Number(annRow.is_published) === 1,
        published_at: annRow.published_at ?? null,
        published_by_name: annRow.published_by_name ?? null,
      }
    : {
        id: null,
        tahun_ajaran_id: tahunAjaranId,
        ...DEFAULT_SNBP_ANNOUNCEMENT,
        published_at: null,
        published_by_name: null,
      }

  if (!config.id) {
    return {
      config,
      rows: [],
      summary: buildEmptyAnnouncementSummary(),
    }
  }

  if (scope.mode === 'scoped' && (!scope.allowedClassIds || scope.allowedClassIds.length === 0)) {
    return {
      config,
      rows: [],
      summary: buildEmptyAnnouncementSummary(),
    }
  }

  const whereParts = ['sas.announcement_id = ?']
  const params: unknown[] = [config.id]
  if (scope.mode === 'scoped' && scope.allowedClassIds && scope.allowedClassIds.length > 0) {
    const placeholders = scope.allowedClassIds.map(() => '?').join(',')
    whereParts.push(`s.kelas_id IN (${placeholders})`)
    params.push(...scope.allowedClassIds)
  }

  const studentRowsRes = await db
    .prepare(`
      SELECT
        sas.*,
        s.nisn, s.nama_lengkap, s.kelas_id,
        s.nomor_whatsapp, s.nama_ayah, s.nama_ibu,
        s.alamat_lengkap, s.rt, s.rw, s.desa_kelurahan, s.kecamatan, s.kabupaten_kota, s.provinsi, s.kode_pos,
        k.tingkat, k.nomor_kelas, k.kelompok,
        rs.nama_lengkap AS replaced_siswa_nama,
        rbs.nama_lengkap AS replaced_by_siswa_nama,
        u.nama_lengkap AS assigned_by_name
      FROM snbp_announcement_students sas
      JOIN siswa s ON s.id = sas.siswa_id
      LEFT JOIN kelas k ON k.id = s.kelas_id
      LEFT JOIN siswa rs ON rs.id = sas.replaced_siswa_id
      LEFT JOIN siswa rbs ON rbs.id = sas.replaced_by_siswa_id
      LEFT JOIN "user" u ON u.id = sas.assigned_by
      WHERE ${whereParts.join(' AND ')}
      ORDER BY sas.rank_snapshot ASC, s.nama_lengkap ASC
    `)
    .bind(...params)
    .all<any>()

  const rows: SnbpApprovalRow[] = (studentRowsRes.results || []).map((r: any) => {
    const kelasNama = r.tingkat
      ? formatKelasLabel({
          tingkat: Number(r.tingkat),
          nomor_kelas: r.nomor_kelas ?? null,
          kelompok: r.kelompok ?? null,
        })
      : String(r.kelas_nama_snapshot || '-')
    const parentDecision = (r.parent_decision || 'belum') as SnbpParentDecision
    const eligibilitySource = (r.eligibility_source || 'kuota_utama') as SnbpEligibilitySource
    const targetPhone = r.parent_phone || r.nomor_whatsapp || null

    return {
      id: r.id,
      announcement_id: r.announcement_id,
      siswa_id: r.siswa_id,
      nisn: r.nisn ?? null,
      nama_lengkap: r.nama_lengkap,
      kelas_id: r.kelas_id ?? null,
      kelas_nama: kelasNama,
      rank_snapshot: Number(r.rank_snapshot) || 0,
      jumlah_snapshot: Number(r.jumlah_snapshot) || 0,
      rata_snapshot: Number(r.rata_snapshot) || 0,
      kuota_persen_snapshot: Number(r.kuota_persen_snapshot) || config.kuota_persen,
      eligibility_source: eligibilitySource,
      replaced_siswa_id: r.replaced_siswa_id ?? null,
      replaced_siswa_nama: r.replaced_siswa_nama ?? null,
      replaced_by_siswa_id: r.replaced_by_siswa_id ?? null,
      replaced_by_siswa_nama: r.replaced_by_siswa_nama ?? null,
      assigned_by_name: r.assigned_by_name ?? null,
      assigned_at: r.assigned_at ?? null,
      assignment_note: r.assignment_note ?? null,
      published_at: r.published_at,
      parent_decision: parentDecision,
      parent_name: r.parent_name ?? null,
      parent_address: r.parent_address ?? null,
      parent_phone: r.parent_phone ?? null,
      student_phone: r.student_phone ?? null,
      decline_reason: r.decline_reason ?? null,
      confirmed_at: r.confirmed_at ?? null,
      nomor_whatsapp: r.nomor_whatsapp ?? null,
      nama_ayah: r.nama_ayah ?? null,
      nama_ibu: r.nama_ibu ?? null,
      alamat_lengkap_format: formatStudentFullAddress(r),
      wa_reminder_url:
        parentDecision === 'belum'
          ? buildSnbpReminderWaUrl({
              namaSiswa: r.nama_lengkap,
              kelasNama,
              nomorWhatsapp: targetPhone,
              tahunSnbp: config.tahun_snbp,
              batasKonfirmasi: config.batas_konfirmasi_label,
              isPengganti: eligibilitySource === 'pengganti',
            })
          : null,
    }
  })

  return {
    config,
    rows,
    summary: summarizeApprovalRows(rows),
  }
}

export async function loadParentSnbpPortalSummary(
  db: D1Database,
  siswaId: string,
  profil: any,
  tahunAjaranId: string | null,
  bkContacts: ParentSnbpBkContact[]
): Promise<ParentSnbpPortalSummary | null> {
  if (!tahunAjaranId || Number(profil?.tingkat) !== 12) return null

  await ensureSnbpAnnouncementSchema(db)

  const annRow = await db
    .prepare(`
      SELECT a.*, u.nama_lengkap AS published_by_name
      FROM snbp_announcements a
      LEFT JOIN "user" u ON u.id = a.published_by
      WHERE a.tahun_ajaran_id = ? AND a.is_published = 1
      LIMIT 1
    `)
    .bind(tahunAjaranId)
    .first<any>()

  if (!annRow) return null

  const config: SnbpAnnouncementConfig = {
    id: annRow.id,
    tahun_ajaran_id: annRow.tahun_ajaran_id,
    tahun_snbp: Number(annRow.tahun_snbp) || 2027,
    kuota_persen: Number(annRow.kuota_persen) || 30,
    kuota_penuh_persen: Number(annRow.kuota_penuh_persen) || 40,
    tahap_label: String(annRow.tahap_label || DEFAULT_SNBP_ANNOUNCEMENT.tahap_label),
    catatan_pengumuman: String(
      annRow.catatan_pengumuman || DEFAULT_SNBP_ANNOUNCEMENT.catatan_pengumuman
    ),
    batas_konfirmasi_label: String(
      annRow.batas_konfirmasi_label || DEFAULT_SNBP_ANNOUNCEMENT.batas_konfirmasi_label
    ),
    tujuan_pengumpulan: String(
      annRow.tujuan_pengumpulan || DEFAULT_SNBP_ANNOUNCEMENT.tujuan_pengumpulan
    ),
    is_published: true,
    published_at: annRow.published_at ?? null,
    published_by_name: annRow.published_by_name ?? null,
  }

  const entryRow = await db
    .prepare(`
      SELECT id, rank_snapshot, rata_snapshot, kuota_persen_snapshot, kelas_nama_snapshot,
             eligibility_source, parent_decision, parent_name, parent_address, parent_phone,
             student_phone, decline_reason, confirmed_at
      FROM snbp_announcement_students
      WHERE announcement_id = ? AND siswa_id = ?
      LIMIT 1
    `)
    .bind(annRow.id, siswaId)
    .first<any>()

  return {
    config,
    isEligible: Boolean(entryRow),
    entry: entryRow
      ? {
          id: entryRow.id,
          rank_snapshot: Number(entryRow.rank_snapshot) || 0,
          rata_snapshot: Number(entryRow.rata_snapshot) || 0,
          kuota_persen_snapshot: Number(entryRow.kuota_persen_snapshot) || config.kuota_persen,
          kelas_nama_snapshot: String(entryRow.kelas_nama_snapshot || '-'),
          eligibility_source: (entryRow.eligibility_source || 'kuota_utama') as SnbpEligibilitySource,
          parent_decision: (entryRow.parent_decision || 'belum') as SnbpParentDecision,
          parent_name: entryRow.parent_name ?? null,
          parent_address: entryRow.parent_address ?? null,
          parent_phone: entryRow.parent_phone ?? null,
          student_phone: entryRow.student_phone ?? null,
          decline_reason: entryRow.decline_reason ?? null,
          confirmed_at: entryRow.confirmed_at ?? null,
        }
      : null,
    defaultParentName: resolveDefaultParentName(profil || {}),
    defaultParentAddress: formatStudentFullAddress(profil || {}),
    defaultParentPhone: String(profil?.nomor_whatsapp || '').trim(),
    defaultStudentPhone: '',
    bkContacts,
  }
}
