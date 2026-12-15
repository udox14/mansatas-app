import puppeteer from '@cloudflare/puppeteer'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { getCurrentUser } from '@/utils/auth/server'
import { parseJsonCol } from '@/utils/db'
import { getDB } from '@/utils/db-server'
import { checkFeatureAccess, getUserRoles } from '@/lib/features'
import {
  computeAnalitikSiswa,
  formatKelasLabel,
  normalizePengaturan,
  type AnalitikSiswaRaw,
} from '@/lib/analitik-kelulusan'
import { renderPdfWithCache } from '@/lib/pdf-cache'
import { buildMapelLookup, canonicalizeNilaiSemester } from '@/lib/rekap-nilai-mapel'
import {
  loadSnbpAnnouncementData,
  resolveAnalitikClassScope,
} from '@/lib/snbp-announcement'
import type { SnbpAnnouncementReportData, SnbpAnnouncementReportRow } from '@/lib/pdf/snbp-eligible-template'

export async function loadSnbpReportForRequest(
  request: Request
): Promise<
  | { report: Omit<SnbpAnnouncementReportData, 'kopUrl' | 'baseUrl' | 'showToolbar'>; url: URL }
  | { response: Response }
> {
  const user = await getCurrentUser()
  if (!user) return { response: new Response('Unauthorized', { status: 401 }) }

  const db = await getDB()
  const [allowed, roles] = await Promise.all([
    checkFeatureAccess(db, user.id, 'analitik'),
    getUserRoles(db, user.id),
  ])
  if (!allowed) return { response: new Response('Forbidden', { status: 403 }) }

  const scope = await resolveAnalitikClassScope(db, user.id, roles)
  const url = new URL(request.url)

  const requestedSource = url.searchParams.get('source') === 'simulasi' && scope.canManage
    ? 'simulasi'
    : 'published'
  const filterMode = url.searchParams.get('filter') === 'all' ? 'all' : 'active'
  const kelasId = url.searchParams.get('kelasId')?.trim() || ''
  const includeNilai = url.searchParams.get('includeNilai') !== '0'
  const includeStatus = url.searchParams.get('includeStatus') !== '0'

  if (
    kelasId &&
    scope.mode === 'scoped' &&
    (!scope.allowedClassIds || !scope.allowedClassIds.includes(kelasId))
  ) {
    return { response: new Response('Kelas berada di luar cakupan akses Anda.', { status: 403 }) }
  }

  let scopeLabel = 'Semua Kelas 12'
  if (kelasId) {
    const kRow = await db
      .prepare('SELECT tingkat, nomor_kelas, kelompok FROM kelas WHERE id = ? LIMIT 1')
      .bind(kelasId)
      .first<{ tingkat: number; nomor_kelas: string | null; kelompok: string | null }>()
    if (kRow) {
      scopeLabel = `Kelas ${formatKelasLabel(kRow)}`
    }
  } else if (scope.mode === 'scoped') {
    scopeLabel = 'Kelas Binaan'
  }

  const bundle = await loadSnbpAnnouncementData(db, scope)
  const config = bundle.config

  if (requestedSource === 'published') {
    if (!config.id || !config.is_published) {
      return {
        response: new Response('Pengumuman eligible SNBP belum dipublikasikan.', { status: 404 }),
      }
    }

    const filteredRows = bundle.rows.filter((row) => {
      if (kelasId && row.kelas_id !== kelasId) return false
      if (filterMode === 'active' && row.parent_decision === 'tidak_mengikuti') return false
      return true
    })

    const reportRows: SnbpAnnouncementReportRow[] = filteredRows.map((row, idx) => ({
      no: idx + 1,
      rank: row.rank_snapshot,
      nisn: row.nisn || '-',
      nama: row.nama_lengkap,
      kelas: row.kelas_nama,
      rata: row.rata_snapshot,
      eligibilitySource: row.eligibility_source,
      replacedSiswaNama: row.replaced_siswa_nama,
      replacedBySiswaNama: row.replaced_by_siswa_nama,
      parentDecision: row.parent_decision,
      parentName: row.parent_name,
      confirmedAt: row.confirmed_at,
    }))

    return {
      url,
      report: {
        tahunSnbp: config.tahun_snbp,
        kuotaPersen: config.kuota_persen,
        kuotaPenuhPersen: config.kuota_penuh_persen,
        tahapLabel: config.tahap_label,
        catatanPengumuman: config.catatan_pengumuman,
        batasKonfirmasiLabel: config.batas_konfirmasi_label,
        tujuanPengumpulan: config.tujuan_pengumpulan,
        scopeLabel,
        sourceLabel:
          filterMode === 'active'
            ? 'Pengumuman Resmi (Peserta Aktif)'
            : 'Pengumuman Resmi (Semua Riwayat)',
        includeNilai,
        includeStatus,
        generatedAt: new Date(),
        rows: reportRows,
      },
    }
  }

  // Simulasi pratinjau (admin only)
  const kuotaParam = Number(url.searchParams.get('kuota'))
  const kuotaPersen =
    Number.isFinite(kuotaParam) && kuotaParam >= 1 && kuotaParam <= 100
      ? Math.round(kuotaParam)
      : config.kuota_persen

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

  const computed = computeAnalitikSiswa(dataSiswa, parsedPengaturan, { kuotaPersen })
  const eligibleRows = computed.students
    .filter((s) => s.isEligibleSnbp && (!kelasId || s.kelas_id === kelasId))
    .sort((a, b) => a.rankSnbp - b.rankSnbp)
    .map<SnbpAnnouncementReportRow>((s, idx) => ({
      no: idx + 1,
      rank: s.rankSnbp,
      nisn: s.nisn || '-',
      nama: s.nama_lengkap,
      kelas: s.namaKelas,
      rata: s.rataSnbp,
      eligibilitySource: 'kuota_utama',
      parentDecision: 'belum',
    }))

  return {
    url,
    report: {
      tahunSnbp: config.tahun_snbp,
      kuotaPersen,
      kuotaPenuhPersen: config.kuota_penuh_persen,
      tahapLabel: config.tahap_label,
      catatanPengumuman: config.catatan_pengumuman,
      batasKonfirmasiLabel: config.batas_konfirmasi_label,
      tujuanPengumpulan: config.tujuan_pengumpulan,
      scopeLabel,
      sourceLabel: `Simulasi Kuota ${kuotaPersen}%`,
      includeNilai,
      includeStatus: false,
      generatedAt: new Date(),
      rows: eligibleRows,
    },
  }
}

export async function renderSnbpPdfResponse(params: {
  route: string
  filename: string
  forceHtml: boolean
  buildHtml: (showToolbar: boolean) => string
}): Promise<Response> {
  const htmlForPrint = params.buildHtml(true)
  if (params.forceHtml) {
    return new Response(htmlForPrint, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Snbp-Print-Fallback': '1',
        'Cache-Control': 'private, no-store',
      },
    })
  }

  let hasBrowser = false
  try {
    const { env } = await getCloudflareContext({ async: true })
    hasBrowser = Boolean((env as { BROWSER?: unknown }).BROWSER)
  } catch {
    hasBrowser = false
  }

  if (!hasBrowser) {
    return new Response(htmlForPrint, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Snbp-Print-Fallback': '1',
        'Cache-Control': 'private, no-store',
      },
    })
  }

  const htmlForPdf = params.buildHtml(false)
  try {
    const pdf = await renderPdfWithCache({
      route: params.route,
      html: htmlForPdf,
      render: async () => {
        const { env } = await getCloudflareContext({ async: true })
        const browser = await puppeteer.launch(
          env.BROWSER as Parameters<typeof puppeteer.launch>[0]
        )
        try {
          const page = await browser.newPage()
          await page.setContent(htmlForPdf)
          await page.waitForNetworkIdle()
          await page.evaluate(
            () => (document as { fonts?: { ready: Promise<unknown> } }).fonts?.ready
          )
          return await page.pdf({
            width: '210mm',
            height: '297mm',
            printBackground: true,
            preferCSSPageSize: true,
            displayHeaderFooter: true,
            headerTemplate: '<span></span>',
            footerTemplate:
              '<div style="width:100%;font-size:8px;color:#555;text-align:right;padding:0 14mm;font-family:serif;">Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></div>',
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
        'Content-Disposition': `inline; filename="${params.filename}"`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch {
    return new Response(htmlForPrint, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Snbp-Print-Fallback': '1',
        'Cache-Control': 'private, no-store',
      },
    })
  }
}
