import { disciplineExportFilename } from '@/lib/discipline-violation-report'
import { loadDisciplineViolationReportForRequest } from '@/lib/discipline-violation-request'
import { buildDisciplineViolationXlsx } from '@/lib/discipline-violation-xlsx'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const result = await loadDisciplineViolationReportForRequest(request)
  if ('response' in result) return result.response

  const workbook = buildDisciplineViolationXlsx(result.report)
  return new Response(workbook as BodyInit, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${disciplineExportFilename(result.report, 'xlsx')}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
