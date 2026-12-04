import puppeteer from '@cloudflare/puppeteer'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { disciplineExportFilename } from '@/lib/discipline-violation-report'
import { loadDisciplineViolationReportForRequest } from '@/lib/discipline-violation-request'
import { buildDisciplineViolationHtml } from '@/lib/pdf/discipline-violation-template'
import { renderPdfWithCache } from '@/lib/pdf-cache'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const result = await loadDisciplineViolationReportForRequest(request)
  if ('response' in result) return result.response
  const { report, url } = result

  const html = buildDisciplineViolationHtml({
    ...report,
    kopUrl: `${url.origin}/kopsurat.png`,
    baseUrl: url.origin,
  })

  const pdf = await renderPdfWithCache({
    route: 'pelanggaran-siswa',
    html,
    render: async () => {
      const { env } = await getCloudflareContext({ async: true })
      const browser = await puppeteer.launch(env.BROWSER as Parameters<typeof puppeteer.launch>[0])
      try {
        const page = await browser.newPage()
        await page.setContent(html)
        await page.waitForNetworkIdle()
        await page.evaluate(() => (document as { fonts?: { ready: Promise<unknown> } }).fonts?.ready)
        return await page.pdf({
          width: '215mm',
          height: '330mm',
          printBackground: true,
          preferCSSPageSize: true,
          displayHeaderFooter: true,
          headerTemplate: '<span></span>',
          footerTemplate: '<div style="width:100%;font-size:8px;color:#555;text-align:right;padding:0 14mm;font-family:serif;">Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></div>',
          margin: { top: '0', right: '0', bottom: '12mm', left: '0' },
        })
      } finally {
        await browser.close()
      }
    },
  })

  return new Response(pdf as BodyInit, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${disciplineExportFilename(report, 'pdf')}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
