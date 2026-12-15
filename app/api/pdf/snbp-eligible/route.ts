import { buildSnbpEligibleAnnouncementHtml } from '@/lib/pdf/snbp-eligible-template'
import { loadSnbpReportForRequest, renderSnbpPdfResponse } from '@/lib/snbp-export-request'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const result = await loadSnbpReportForRequest(request)
  if ('response' in result) return result.response

  const { report, url } = result
  const forceHtml = url.searchParams.get('format') === 'html'
  const filename = `Pengumuman_Eligible_SNBP_${report.tahunSnbp}_${report.kuotaPersen}pct.pdf`

  return renderSnbpPdfResponse({
    route: 'snbp-eligible',
    filename,
    forceHtml,
    buildHtml: (showToolbar) =>
      buildSnbpEligibleAnnouncementHtml({
        ...report,
        kopUrl: `${url.origin}/kopsurat.png`,
        baseUrl: url.origin,
        showToolbar,
      }),
  })
}
