import { getRekapNilaiTabel } from '@/app/dashboard/akademik/nilai/actions'
import { buildRekapNilaiExport, parseRekapExportParams, rekapNilaiExportFilename } from '@/lib/rekap-nilai-export'
import { buildRekapNilaiXlsx } from '@/lib/rekap-nilai-xlsx'

export const dynamic = 'force-dynamic'

/**
 * Export Rekap Nilai Akademik ke Excel. Data diambil lewat getRekapNilaiTabel() sehingga
 * otentikasi, akses fitur, dan pembatasan guru (kelas + mapel yang diajar) sama persis
 * dengan tabel di layar. Parameter klien hanya mempersempit data.
 */
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return new Response('Parameter export tidak valid.', { status: 400 })
  }
  const params = parseRekapExportParams(body)
  if ('error' in params) return new Response(params.error, { status: 400 })

  let source: Awaited<ReturnType<typeof getRekapNilaiTabel>>
  try {
    source = await getRekapNilaiTabel()
  } catch (cause) {
    const code = (cause as { code?: string })?.code
    const status = code === 'UNAUTHENTICATED' || (cause as Error)?.message === 'Unauthorized' ? 401 : 403
    return new Response(status === 401 ? 'Unauthorized' : 'Anda tidak memiliki akses Rekap Nilai.', { status })
  }

  const report = buildRekapNilaiExport(source, params)
  if ('error' in report) return new Response(report.error, { status: 404 })

  const workbook = buildRekapNilaiXlsx(report)
  const filename = rekapNilaiExportFilename(report)
  return new Response(workbook as BodyInit, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
