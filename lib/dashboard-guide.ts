import { MENU_ITEMS } from '@/config/menu'
import {
  GUIDE_INDEX,
  filterGuideEntryByQuery,
  loadAllDashboardGuideEntries,
  loadDashboardGuideEntry,
  loadDashboardGuideEntryById,
  loadDomainGuides,
  normalizeGuidePath,
  resolveDashboardGuideMeta,
  searchAllDashboardGuides,
  splitRoleNotes,
} from './dashboard-guide-data/registry'
import type {
  DashboardGuide,
  DashboardGuideEntry,
  DashboardGuideMeta,
  DashboardGuideSearchResult,
  DashboardGuideStep,
  DashboardGuideTarget,
  GuideDomainId,
  GuideRelatedLink,
  GuideRoleNote,
  GuideTabExplanation,
  GuideTroubleshooting,
  GuideWorkflow,
} from './dashboard-guide-data/types'

export {
  GUIDE_INDEX,
  filterGuideEntryByQuery,
  loadAllDashboardGuideEntries,
  loadDashboardGuideEntry,
  loadDashboardGuideEntryById,
  loadDomainGuides,
  normalizeGuidePath,
  resolveDashboardGuideMeta,
  searchAllDashboardGuides,
  splitRoleNotes,
}

export type {
  DashboardGuide,
  DashboardGuideEntry,
  DashboardGuideMeta,
  DashboardGuideSearchResult,
  DashboardGuideStep,
  DashboardGuideTarget,
  GuideDomainId,
  GuideRelatedLink,
  GuideRoleNote,
  GuideTabExplanation,
  GuideTroubleshooting,
  GuideWorkflow,
}

const STAFF_MENU_ITEMS = MENU_ITEMS.filter(item =>
  item.href.startsWith('/dashboard/') && item.id !== 'portal-ortu',
)

function titleFromPath(pathname: string) {
  const segment = normalizeGuidePath(pathname).split('/').filter(Boolean).at(-1) || 'dashboard'
  return decodeURIComponent(segment)
    .replace(/\[[^\]]+\]/g, 'detail')
    .split('-')
    .map(word => (word.length <= 3 ? word.toUpperCase() : `${word[0].toUpperCase()}${word.slice(1)}`))
    .join(' ')
}

export function getDashboardGuide(pathname: string): DashboardGuide {
  const path = normalizeGuidePath(pathname)

  const resolvedMeta = resolveDashboardGuideMeta(path)
  if (resolvedMeta) {
    return {
      id: resolvedMeta.id,
      title: resolvedMeta.title,
      description: resolvedMeta.summary,
    }
  }

  const exactMatch = STAFF_MENU_ITEMS.find(item => normalizeGuidePath(item.href) === path)
  const parentMatch = STAFF_MENU_ITEMS
    .filter(item => path.startsWith(`${normalizeGuidePath(item.href)}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]
  const firstSegment = path.split('/').filter(Boolean)[1]
  const sectionMatch = STAFF_MENU_ITEMS.find(item => item.href.split('/').filter(Boolean)[1] === firstSegment)
  const feature = exactMatch || parentMatch || sectionMatch

  return {
    id: feature?.id || path.replace(/^\/dashboard\/?/, '').replaceAll('/', '-').replaceAll(/\[[^\]]+\]/g, 'detail') || 'dashboard-page',
    title: feature?.title || titleFromPath(path),
    description: feature?.desc
      ? path === normalizeGuidePath(feature.href)
        ? feature.desc
        : `Halaman ini merupakan bagian dari ${feature.title}. ${feature.desc}.`
      : `Gunakan halaman ${titleFromPath(path)} untuk meninjau informasi dan menjalankan pekerjaan yang tersedia sesuai hak akses Anda.`,
  }
}

function normalizeLabel(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim()
}

function findMatchingTabExplanation(tabTitle: string, entry?: DashboardGuideEntry | null): GuideTabExplanation | undefined {
  if (!entry?.tabs?.length) return undefined
  const cleanLabel = normalizeLabel(tabTitle.replace(/^tab\s+/i, ''))
  if (!cleanLabel) return undefined

  return (
    entry.tabs.find(tab => normalizeLabel(tab.label) === cleanLabel)
    || entry.tabs.find(tab => {
      const candidate = normalizeLabel(tab.label)
      return cleanLabel.includes(candidate) || candidate.includes(cleanLabel)
    })
  )
}

const DEFAULT_HOME_STEPS: DashboardGuideStep[] = [
  {
    target: 'page-title',
    title: 'Beranda dashboard',
    description: 'Ringkasan ini menampilkan identitas akun, tahun ajaran aktif, dan informasi berjalan.',
  },
  {
    target: 'dashboard-favorites',
    title: 'Menu favorit',
    description: 'Buka pintasan cepat fitur utama atau tekan Atur untuk memilih maksimal 8 menu favorit.',
  },
  {
    target: 'dashboard-widgets',
    title: 'Ringkasan dan jadwal',
    description: 'Kartu ringkasan di bawah menyesuaikan langsung dengan tugas harian dan peran Anda.',
  },
]

export function buildDashboardGuideSteps(
  guide: DashboardGuide,
  pageTitle: string,
  availableTargets: ReadonlySet<DashboardGuideTarget>,
  tabSteps: DashboardGuideStep[] = [],
  entry?: DashboardGuideEntry | null,
): DashboardGuideStep[] {
  const effectiveTitle = pageTitle || entry?.title || guide.title
  const effectiveSummary = entry?.summary || guide.description
  const overrides = entry?.tourOverrides || {}

  if (guide.id === 'dashboard') {
    const homeSteps = DEFAULT_HOME_STEPS
      .filter(step => availableTargets.has(step.target))
      .map(step => {
        const override = overrides[step.target]
        return override
          ? { ...step, title: override.title || step.title, description: override.description }
          : step
      })
    if (homeSteps.length > 0) return homeSteps.slice(0, 10)
  }

  const enrichedTabSteps = tabSteps.map(step => {
    const matched = findMatchingTabExplanation(step.title, entry)
    if (!matched) return step
    return {
      ...step,
      title: `Tab ${matched.label}`,
      description: matched.description,
    }
  })

  const tabOverviewDesc = overrides.tabs?.description
    || (entry?.tabs?.length
      ? `Halaman ${effectiveTitle} memiliki ${entry.tabs.length} bagian utama (${entry.tabs.map(t => t.label).join(', ')}). Klik tab untuk berpindah tampilan.`
      : `Gunakan daftar tab ini untuk berpindah antar bagian pada halaman ${effectiveTitle}.`)

  const filtersDesc = overrides.filters?.description
    || `Gunakan kotak pencarian dan filter di bagian ini untuk menyaring data pada ${effectiveTitle} sebelum melihat hasil atau mencetak laporan.`

  const resultsDesc = overrides.results?.description
    || `Area utama ini menampilkan data dan status pada ${effectiveTitle}. Klik baris atau kartu untuk melihat rincian lebih lanjut.`

  const actionsDesc = overrides.actions?.description
    || `Tombol aksi di bagian ini menyesuaikan hak akses peran Anda pada ${effectiveTitle}. Periksa detail konfirmasi sebelum menyimpan perubahan.`

  const candidates: DashboardGuideStep[] = [
    {
      target: 'page-title',
      title: overrides['page-title']?.title || effectiveTitle,
      description: overrides['page-title']?.description || effectiveSummary,
    },
    ...(enrichedTabSteps.length > 0
      ? [
          {
            target: 'tabs' as const,
            title: overrides.tabs?.title || 'Bagian halaman',
            description: tabOverviewDesc,
          },
          ...enrichedTabSteps,
        ]
      : [
          {
            target: 'tabs' as const,
            title: overrides.tabs?.title || 'Bagian halaman',
            description: tabOverviewDesc,
          },
          {
            target: 'tab-content' as const,
            title: overrides['tab-content']?.title || 'Isi bagian aktif',
            description: overrides['tab-content']?.description || `Menampilkan konten dan formulir sesuai tab yang sedang aktif pada ${effectiveTitle}.`,
          },
        ]),
    ...(availableTargets.has('filters')
      ? [{
          target: 'filters' as const,
          title: overrides.filters?.title || 'Pencarian dan filter',
          description: filtersDesc,
        }]
      : []),
    {
      target: 'results',
      title: overrides.results?.title || 'Data utama',
      description: resultsDesc,
    },
    {
      target: 'actions',
      title: overrides.actions?.title || 'Tombol aksi utama',
      description: actionsDesc,
    },
  ]

  const steps = candidates.filter(step => availableTargets.has(step.target))
  if (steps.length > 0) return steps.slice(0, 10)

  return [{
    target: 'page-content',
    title: effectiveTitle,
    description: effectiveSummary,
  }]
}
