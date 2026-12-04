import { getCurrentUser } from '@/utils/auth/server'
import { getDB } from '@/utils/db-server'
import { checkFeatureAccess } from '@/lib/features'
import { ensureParentDisciplineSchema } from '@/lib/parent-discipline'
import {
  getDisciplineViolationReport,
  parseDisciplineExportParams,
  type DisciplineViolationReport,
} from '@/lib/discipline-violation-report'

/** Auth + akses fitur + validasi parameter + ambil laporan. Dipakai route PDF & Excel. */
export async function loadDisciplineViolationReportForRequest(
  request: Request,
): Promise<{ report: DisciplineViolationReport; url: URL } | { response: Response }> {
  const user = await getCurrentUser()
  if (!user) return { response: new Response('Unauthorized', { status: 401 }) }

  const db = await getDB()
  const allowed = await checkFeatureAccess(db, user.id, 'kedisiplinan')
    || await checkFeatureAccess(db, user.id, 'monitoring-kedisiplinan')
  if (!allowed) return { response: new Response('Forbidden', { status: 403 }) }

  const url = new URL(request.url)
  const params = parseDisciplineExportParams(url.searchParams)
  if ('error' in params) return { response: new Response(params.error, { status: 400 }) }

  try {
    await ensureParentDisciplineSchema(db)
    const report = await getDisciplineViolationReport(db, params)
    if (report.students.length === 0) {
      return { response: new Response('Tidak ada data pelanggaran sesuai filter.', { status: 404 }) }
    }
    return { report, url }
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'Gagal menyiapkan data pelanggaran.'
    return { response: new Response(message, { status: 400 }) }
  }
}
