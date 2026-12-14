import { readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MENU_ITEMS } from '@/config/menu'
import {
  GUIDE_INDEX,
  buildDashboardGuideSteps,
  filterGuideEntryByQuery,
  getDashboardGuide,
  loadAllDashboardGuideEntries,
  loadDashboardGuideEntry,
  resolveDashboardGuideMeta,
  searchAllDashboardGuides,
  splitRoleNotes,
} from '@/lib/dashboard-guide'

function collectPageRoutes(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return collectPageRoutes(path)
    return entry.name === 'page.tsx' ? [path] : []
  })
}

const BANNED_GENERIC_PHRASES = [
  'Tour memilih tab ini agar isi terkait dapat Anda kenali',
  'Bagian ini menampilkan informasi dan alur pada tab',
  'Tinjau data yang tampil di sini. Detail dan jumlah data mengikuti konteks serta akses akun Anda',
  'Gunakan tab ini untuk berpindah bagian. Isi halaman akan mengikuti tab yang sedang dipilih',
  'Aksi yang tersedia mengikuti hak akses Anda. Periksa kembali pilihan sebelum menyimpan perubahan',
]

describe('dashboard contextual guide', () => {
  it('provides a guide for the dashboard home', () => {
    expect(getDashboardGuide('/dashboard')).toMatchObject({
      id: 'dashboard',
      title: 'Beranda Dashboard',
    })
  })

  it('provides a matching guide id for every staff menu feature', () => {
    const staffFeatures = MENU_ITEMS.filter(item => item.href.startsWith('/dashboard'))

    for (const feature of staffFeatures) {
      expect(getDashboardGuide(feature.href).id, feature.href).toBe(feature.id)
    }
  })

  it('resolves a specific guide meta and full lazy entry for every current dashboard route', async () => {
    const routeFiles = collectPageRoutes(join(process.cwd(), 'app', 'dashboard'))

    expect(routeFiles.length).toBeGreaterThanOrEqual(80)
    for (const file of routeFiles) {
      const path = relative(join(process.cwd(), 'app', 'dashboard'), file)
        .replace(/\\/g, '/')
        .replace(/(^|\/)page\.tsx$/, '')
        .replace(/\[[^\]]+\]/g, 'sample-id')
      const route = `/dashboard${path ? `/${path}` : ''}`

      const meta = resolveDashboardGuideMeta(route)
      expect(meta, `Missing meta for route: ${route}`).not.toBeNull()

      const entry = await loadDashboardGuideEntry(route)
      expect(entry, `Missing lazy entry for route: ${route}`).not.toBeNull()
      expect(entry?.id).toBe(meta?.id)

      const guide = getDashboardGuide(route)
      expect(guide.title.trim(), route).not.toBe('')
      expect(guide.description.trim(), route).not.toBe('')
    }
  })

  it('resolves dedicated guides for dynamic sub-pages, nested routes, and legacy redirects', async () => {
    expect(getDashboardGuide('/dashboard/siswa/123').id).toBe('siswa-detail')
    expect(getDashboardGuide('/dashboard/siswa/123/full-report').id).toBe('siswa-full-report')
    expect(getDashboardGuide('/dashboard/kelas/kelas-12').id).toBe('kelas-detail')
    expect(getDashboardGuide('/dashboard/verifikasi-siswa/999').id).toBe('verifikasi-siswa-detail')
    expect(getDashboardGuide('/dashboard/keuangan/siswa/456').id).toBe('keuangan-siswa-detail')
    expect(getDashboardGuide('/dashboard/keuangan/dspt/nonaktif').id).toBe('keuangan-dspt-nonaktif')
    expect(getDashboardGuide('/dashboard/kelas-binaan/koreksi').id).toBe('kelas-binaan-koreksi')
    expect(getDashboardGuide('/dashboard/tpg-dokumen/print-ceklis').id).toBe('tpg-print-ceklis')
    expect(getDashboardGuide('/dashboard/tpg-dokumen/print-ckh').id).toBe('tpg-print-ckh')
    expect(getDashboardGuide('/dashboard/settings/profile').id).toBe('settings-profile')
    expect(getDashboardGuide('/dashboard/akademik/input-bertahap').id).toBe('akademik-input-bertahap')
    expect(getDashboardGuide('/dashboard/tahfidz/analitik').id).toBe('tahfidz-analitik')

    // Legacy redirect routes
    expect(getDashboardGuide('/dashboard/keuangan').id).toBe('dashboard')
    expect(getDashboardGuide('/dashboard/keuangan/spp').id).toBe('keuangan-dspt')
    expect(getDashboardGuide('/dashboard/monitoring-kedisiplinan').id).toBe('kedisiplinan')
    expect(getDashboardGuide('/dashboard/monitoring-penugasan/cuti-guru').id).toBe('cuti-guru')

    const entry = await loadDashboardGuideEntry('/dashboard/keuangan/siswa/456?tab=dspt')
    expect(entry?.id).toBe('keuangan-siswa-detail')
  })

  it('keeps a graceful fallback guide for unknown future dashboard routes', () => {
    expect(getDashboardGuide('/dashboard/route-baru').description).toContain('Route Baru')
    expect(resolveDashboardGuideMeta('/dashboard/route-baru')).toBeNull()
  })

  it('enforces 100% index sync, non-generic content quality, and valid internal links across all 77 entries', async () => {
    const entries = await loadAllDashboardGuideEntries()
    expect(entries).toHaveLength(77)
    expect(GUIDE_INDEX).toHaveLength(77)

    const validStaticRoutes = new Set(GUIDE_INDEX.map(item => item.route))
    const seenIds = new Set<string>()
    const entryById = new Map(entries.map(e => [e.id, e]))

    for (const meta of GUIDE_INDEX) {
      const entry = entryById.get(meta.id)
      expect(entry, `Index entry missing in domain file: ${meta.id}`).toBeDefined()
      expect(entry?.domain).toBe(meta.domain)
      expect(entry?.title).toBe(meta.title)
      expect(entry?.route).toBe(meta.route)
      expect(entry?.summary).toBe(meta.summary)
    }

    for (const entry of entries) {
      expect(seenIds.has(entry.id), `Duplicate guide id: ${entry.id}`).toBe(false)
      seenIds.add(entry.id)

      expect(entry.summary.trim().length, `${entry.id} summary`).toBeGreaterThan(20)
      expect(entry.purpose.trim().length, `${entry.id} purpose`).toBeGreaterThan(20)
      expect(entry.keywords.length, `${entry.id} keywords`).toBeGreaterThanOrEqual(2)
      expect(entry.roleNotes.length, `${entry.id} roleNotes`).toBeGreaterThanOrEqual(1)
      expect(entry.workflows.length, `${entry.id} workflows`).toBeGreaterThanOrEqual(1)
      expect(entry.importantRules.length, `${entry.id} importantRules`).toBeGreaterThanOrEqual(1)
      expect(entry.troubleshooting.length, `${entry.id} troubleshooting`).toBeGreaterThanOrEqual(2)

      for (const wf of entry.workflows) {
        expect(wf.title.trim(), `${entry.id}/${wf.id}`).not.toBe('')
        expect(wf.steps.length, `${entry.id}/${wf.id} steps`).toBeGreaterThanOrEqual(2)
      }

      for (const faq of entry.troubleshooting) {
        expect(faq.problem.trim(), `${entry.id}/${faq.id} problem`).not.toBe('')
        expect(faq.cause.trim(), `${entry.id}/${faq.id} cause`).not.toBe('')
        expect(faq.solution.length, `${entry.id}/${faq.id} solution`).toBeGreaterThanOrEqual(1)
        if (faq.actionLink) {
          const cleanHref = faq.actionLink.href.split('?')[0].split('#')[0]
          expect(validStaticRoutes.has(cleanHref), `Invalid actionLink in ${entry.id}/${faq.id}: ${faq.actionLink.href}`).toBe(true)
        }
      }

      for (const rel of entry.relatedLinks || []) {
        const cleanHref = rel.href.split('?')[0].split('#')[0]
        expect(validStaticRoutes.has(cleanHref), `Invalid relatedLink in ${entry.id}: ${rel.href}`).toBe(true)
      }

      const serialized = JSON.stringify(entry)
      for (const banned of BANNED_GENERIC_PHRASES) {
        expect(serialized, `Boilerplate found in ${entry.id}`).not.toContain(banned)
      }
    }
  })

  it('finds exact troubleshooting answers across modules and filters within current page', async () => {
    const entries = await loadAllDashboardGuideEntries()

    const spbResults = searchAllDashboardGuides(entries, 'edit SPB')
    expect(spbResults[0]?.entry.id).toBe('komite-pengajuan')

    const ekskulResults = searchAllDashboardGuides(entries, '13.00')
    expect(ekskulResults.some(r => r.entry.id === 'ekstrakurikuler')).toBe(true)

    const ckhResults = searchAllDashboardGuides(entries, 'kirim ke TU')
    expect(ckhResults.some(r => r.entry.id === 'ckh-generator')).toBe(true)

    const dsptResults = searchAllDashboardGuides(entries, 'tandai lunas')
    expect(dsptResults[0]?.entry.id).toBe('keuangan-dspt')

    const alfaResults = searchAllDashboardGuides(entries, 'koreksi alfa')
    expect(alfaResults.some(r => r.entry.id === 'kelas-binaan' || r.entry.id === 'keterangan-absensi')).toBe(true)

    const ckhEntry = entries.find(e => e.id === 'ckh-generator')!
    const localFiltered = filterGuideEntryByQuery(ckhEntry, 'kuning')
    expect(localFiltered.troubleshooting.length).toBeGreaterThanOrEqual(1)
  })

  it('separates role guidance matching the logged-in user roles from other roles', async () => {
    const entry = await loadDashboardGuideEntry('/dashboard/komite/pengajuan')
    expect(entry).not.toBeNull()

    const split = splitRoleNotes(entry!, ['wali_kelas', 'pembina_ekstrakurikuler'], 'pembina_ekstrakurikuler')
    expect(split.mine.some(n => n.roles.includes('pembina_ekstrakurikuler'))).toBe(true)
    expect(split.others.some(n => n.roles.includes('bendahara_komite'))).toBe(true)
  })

  it('injects module-specific and tab-specific descriptions into Spotlight Tour steps', async () => {
    const guide = getDashboardGuide('/dashboard/agenda')
    const entry = await loadDashboardGuideEntry('/dashboard/agenda')

    const steps = buildDashboardGuideSteps(
      guide,
      'Agenda Guru',
      new Set(['page-title', 'tabs', 'tab-content', 'results']),
      [
        { target: 'tab-content', title: 'Tab Mengajar', description: 'Fallback.', activateTabControlsId: 'tab-mengajar' },
        { target: 'tab-content', title: 'Tab Riwayat', description: 'Fallback.', activateTabControlsId: 'tab-riwayat' },
      ],
      entry,
    )

    expect(steps.map(step => step.title)).toEqual([
      'Agenda Mengajar Harian',
      'Tab Mengajar & Riwayat',
      'Tab Mengajar',
      'Tab Riwayat',
      'Daftar Blok Jadwal Kelas',
    ])
    expect(steps[2].description).toContain('mengisi materi')
    expect(steps[2].activateTabControlsId).toBe('tab-mengajar')
    expect(steps[3].description).toContain('Rekap status kehadiran mengajar')
  })

  it('falls back to page-content when no specific target is visible', () => {
    const steps = buildDashboardGuideSteps(getDashboardGuide('/dashboard/agenda'), 'Agenda Mengajar', new Set())

    expect(steps).toHaveLength(1)
    expect(steps[0].target).toBe('page-content')
  })
})
