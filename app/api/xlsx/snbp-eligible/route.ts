import { buildSnbpEligibleXlsx } from '@/lib/snbp-eligible-xlsx'
import { loadSnbpReportForRequest } from '@/lib/snbp-export-request'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const result = await loadSnbpReportForRequest(request)
  if ('response' in result) return result.response

  const { report } = result
  const workbook = buildSnbpEligibleXlsx(report)
  const filename = `Pengumuman_Eligible_SNBP_${report.tahunSnbp}_${report.kuotaPersen}pct.xlsx`

  return new Response(workbook as BodyInit, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
