import { getAppSession } from '@/utils/auth/server'
import { getDB } from '@/utils/db-server'
import { formatKelasLabel } from '@/lib/analitik-kelulusan'
import { checkFeatureAccess, getUserRoles } from '@/lib/features'
import { buildSnbpStatementHtml } from '@/lib/pdf/snbp-eligible-template'
import {
  DEFAULT_SNBP_ANNOUNCEMENT,
  formatStudentFullAddress,
  getActiveTahunAjaranId,
  resolveAnalitikClassScope,
  resolveDefaultParentName,
  type SnbpParentDecision,
} from '@/lib/snbp-announcement'
import { ensureSnbpAnnouncementSchema } from '@/lib/snbp-announcement-schema'
import { renderSnbpPdfResponse } from '@/lib/snbp-export-request'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const session = await getAppSession()
  if (!session) return new Response('Unauthorized', { status: 401 })

  const db = await getDB()
  await ensureSnbpAnnouncementSchema(db)
  const url = new URL(request.url)

  let targetSiswaId = ''
  let scopeAllowedClassIds: string[] | null = null
  let isScoped = false

  if (session.kind === 'parent') {
    targetSiswaId = session.user.siswa_id
  } else {
    const [allowed, roles] = await Promise.all([
      checkFeatureAccess(db, session.user.id, 'analitik'),
      getUserRoles(db, session.user.id),
    ])
    if (!allowed) return new Response('Forbidden', { status: 403 })
    const scope = await resolveAnalitikClassScope(db, session.user.id, roles)
    isScoped = scope.mode === 'scoped'
    scopeAllowedClassIds = scope.allowedClassIds
    targetSiswaId = url.searchParams.get('siswaId')?.trim() || ''
    if (!targetSiswaId) {
      return new Response('Parameter siswaId wajib diisi.', { status: 400 })
    }
  }

  const tahunAjaranId = await getActiveTahunAjaranId(db)
  if (!tahunAjaranId) {
    return new Response('Tahun ajaran aktif tidak ditemukan.', { status: 404 })
  }

  const row = await db
    .prepare(`
      SELECT
        sas.*,
        sa.tahun_snbp, sa.batas_konfirmasi_label, sa.tujuan_pengumpulan, sa.is_published,
        s.nisn, s.nama_lengkap, s.kelas_id, s.nomor_whatsapp, s.nama_ayah, s.nama_ibu,
        s.alamat_lengkap, s.rt, s.rw, s.desa_kelurahan, s.kecamatan, s.kabupaten_kota, s.provinsi, s.kode_pos,
        k.tingkat, k.nomor_kelas, k.kelompok
      FROM snbp_announcement_students sas
      JOIN snbp_announcements sa ON sa.id = sas.announcement_id
      JOIN siswa s ON s.id = sas.siswa_id
      LEFT JOIN kelas k ON k.id = s.kelas_id
      WHERE sa.tahun_ajaran_id = ? AND sas.siswa_id = ?
      LIMIT 1
    `)
    .bind(tahunAjaranId, targetSiswaId)
    .first<any>()

  if (!row) {
    return new Response('Data siswa eligible SNBP tidak ditemukan.', { status: 404 })
  }

  if (session.kind === 'parent' && Number(row.is_published) !== 1) {
    return new Response('Pengumuman SNBP belum dipublikasikan.', { status: 403 })
  }

  if (
    isScoped &&
    (!scopeAllowedClassIds || !row.kelas_id || !scopeAllowedClassIds.includes(row.kelas_id))
  ) {
    return new Response('Siswa berada di luar cakupan kelas Anda.', { status: 403 })
  }

  const tahunSnbp = Number(row.tahun_snbp) || DEFAULT_SNBP_ANNOUNCEMENT.tahun_snbp
  const kelasNama = row.tingkat
    ? formatKelasLabel({
        tingkat: Number(row.tingkat),
        nomor_kelas: row.nomor_kelas ?? null,
        kelompok: row.kelompok ?? null,
      })
    : String(row.kelas_nama_snapshot || '-')

  const parentName = String(row.parent_name || resolveDefaultParentName(row) || '')
  const parentAddress = String(row.parent_address || formatStudentFullAddress(row) || '')
  const parentPhone = String(row.parent_phone || row.nomor_whatsapp || '')
  const studentPhone = String(row.student_phone || '').trim()
  const decision = (row.parent_decision || 'belum') as SnbpParentDecision

  const safeName = String(row.nama_lengkap || 'siswa')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 60)

  return renderSnbpPdfResponse({
    route: 'snbp-pernyataan',
    filename: `Surat_Pernyataan_SNBP_${tahunSnbp}_${safeName}.pdf`,
    forceHtml: url.searchParams.get('format') === 'html',
    buildHtml: (showToolbar) =>
      buildSnbpStatementHtml({
        kopUrl: `${url.origin}/kopsurat.png`,
        baseUrl: url.origin,
        tahunSnbp,
        namaSiswa: row.nama_lengkap,
        nisn: row.nisn || '-',
        kelasNama,
        studentPhone,
        parentName,
        parentAddress,
        parentPhone,
        decision,
        declineReason: row.decline_reason ?? null,
        confirmedAt: row.confirmed_at ?? null,
        batasKonfirmasiLabel:
          row.batas_konfirmasi_label || DEFAULT_SNBP_ANNOUNCEMENT.batas_konfirmasi_label,
        tujuanPengumpulan: row.tujuan_pengumpulan || DEFAULT_SNBP_ANNOUNCEMENT.tujuan_pengumpulan,
        generatedAt: new Date(),
        showToolbar,
      }),
  })
}
