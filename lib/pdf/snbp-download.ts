'use client'

import { downloadBlobFile } from '@/lib/pdf/download'

/**
 * Mengunduh PDF resmi (production Worker / Puppeteer) atau membuka pratinjau HTML siap cetak
 * saat dijalankan secara lokal tanpa binding Cloudflare Browser Rendering.
 */
export async function openSnbpPdfOrPrintFallback(fetchUrl: string, filename: string): Promise<void> {
  const response = await fetch(fetchUrl, { credentials: 'include' })
  if (!response.ok) {
    const msg = await response.text().catch(() => '')
    throw new Error(msg || `Gagal menyiapkan dokumen (${response.status})`)
  }

  const contentType = response.headers.get('content-type')?.toLowerCase() || ''
  if (contentType.includes('application/pdf')) {
    const blob = await response.blob()
    await downloadBlobFile(blob, filename, 'application/pdf')
    return
  }

  if (contentType.includes('text/html') && response.headers.get('x-snbp-print-fallback') === '1') {
    const html = await response.text()
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const popup = window.open(url, '_blank', 'noopener')
    if (!popup) {
      window.location.href = url
    }
    setTimeout(() => URL.revokeObjectURL(url), 120_000)
    return
  }

  throw new Error('Sesi login mungkin telah berakhir. Silakan muat ulang halaman dan masuk kembali.')
}
