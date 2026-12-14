'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Compass,
  ExternalLink,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { getRoleLabel } from '@/config/menu'
import {
  buildDashboardGuideSteps,
  filterGuideEntryByQuery,
  getDashboardGuide,
  loadAllDashboardGuideEntries,
  loadDashboardGuideEntry,
  searchAllDashboardGuides,
  splitRoleNotes,
  type DashboardGuide,
  type DashboardGuideEntry,
  type DashboardGuideSearchResult,
  type DashboardGuideStep,
  type DashboardGuideTarget,
} from '@/lib/dashboard-guide'

type TargetRect = { top: number; left: number; width: number; height: number }

const PADDING = 8
const GuideContext = createContext<(() => void) | null>(null)

function isVisible(element: HTMLElement | null): element is HTMLElement {
  if (!element || element.closest('[hidden], [aria-hidden="true"]')) return false
  const rect = element.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return false
  const style = window.getComputedStyle(element)
  return style.display !== 'none' && style.visibility !== 'hidden'
}

function getGuideScope() {
  const dashboardMain = document.getElementById('dashboard-main')
  if (dashboardMain) return dashboardMain
  return (document.querySelector('main')?.parentElement as HTMLElement | null) || document.body
}

function findFirstVisible(scope: HTMLElement, selectors: string[]) {
  for (const selector of selectors) {
    const element = Array.from(scope.querySelectorAll<HTMLElement>(selector)).find(isVisible)
    if (element) return element
  }
  return null
}

function findFilterTarget(scope: HTMLElement) {
  const marked = findFirstVisible(scope, ['[data-dashboard-guide-target="filters"]'])
  if (marked) return marked

  const controls = Array.from(scope.querySelectorAll<HTMLElement>('input, select, [role="combobox"]'))
  for (const control of controls) {
    if (!isVisible(control) || (control instanceof HTMLInputElement && control.type === 'hidden')) continue
    const input = control as HTMLInputElement
    const labelText = input.labels ? Array.from(input.labels).map(label => label.textContent || '').join(' ') : ''
    const hint = [input.placeholder, input.getAttribute('aria-label'), input.getAttribute('name'), labelText]
      .filter(Boolean)
      .join(' ')
    const looksLikeFilter =
      control.tagName === 'SELECT'
      || control.getAttribute('role') === 'combobox'
      || input.type === 'search'
      || /cari|filter|kelas|siswa|tanggal|periode|status|kategori|tahun ajaran/i.test(hint)
    if (!looksLikeFilter) continue
    return control.closest('label') || control.parentElement || control
  }
  return null
}

function findGuideTarget(scope: HTMLElement, target: DashboardGuideTarget) {
  const targets: Record<DashboardGuideTarget, string[]> = {
    'page-title': ['[data-dashboard-guide-target="page-title"]', 'h1'],
    'page-content': ['[data-dashboard-guide-target="page-content"]', '.dashboard-page-content > *', '#dashboard-main > *'],
    tabs: ['[data-dashboard-guide-target="tabs"]', '[role="tablist"]'],
    'tab-content': ['[data-dashboard-guide-target="tab-content"]', '[role="tabpanel"]'],
    filters: [],
    results: [
      '[data-dashboard-guide-target="results"]',
      'table',
      '[role="grid"]',
      '[role="table"]',
      '.recharts-wrapper',
      'canvas',
      'section[aria-label]',
      'main section',
    ],
    actions: ['[data-dashboard-guide-target="actions"]'],
    'dashboard-favorites': ['[data-dashboard-guide-target="dashboard-favorites"]'],
    'dashboard-widgets': ['[data-dashboard-guide-target="dashboard-widgets"]'],
  }

  if (target === 'filters') return findFilterTarget(scope)
  return findFirstVisible(scope, targets[target])
}

function getPageTitle(scope: HTMLElement, guide: DashboardGuide) {
  const titleTarget = findGuideTarget(scope, 'page-title')
  const heading = titleTarget?.querySelector('h1, h2')
  const text = heading?.textContent?.trim() || titleTarget?.dataset.dashboardGuideTitle?.trim()
  return text || guide.title
}

function measure(element: HTMLElement): TargetRect {
  const rect = element.getBoundingClientRect()
  return { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
}

function getPopoverStyle(rect: TargetRect | null): CSSProperties {
  if (typeof window === 'undefined' || !rect) return { left: 16, top: 88, width: 'calc(100vw - 32px)' }

  const popoverWidth = Math.min(360, window.innerWidth - 32)
  const left = Math.min(
    Math.max(16, rect.left + rect.width / 2 - popoverWidth / 2),
    window.innerWidth - popoverWidth - 16,
  )
  const belowTop = rect.top + rect.height + PADDING + 14
  const aboveTop = rect.top - 220
  const top = belowTop + 210 < window.innerHeight ? belowTop : Math.max(16, aboveTop)
  return { left, top, width: popoverWidth }
}

function DashboardGuideOverlay({
  open,
  guide,
  entry,
  onClose,
}: {
  open: boolean
  guide: DashboardGuide
  entry: DashboardGuideEntry | null
  onClose: () => void
}) {
  const [steps, setSteps] = useState<DashboardGuideStep[]>([])
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<TargetRect | null>(null)
  const clampedIndex = Math.min(index, Math.max(steps.length - 1, 0))
  const step = steps[clampedIndex]

  useEffect(() => {
    if (!open) return

    let canceled = false
    const timer = window.setTimeout(() => {
      if (canceled) return
      const scope = getGuideScope()
      if (!scope) return
      const availableTargets = new Set<DashboardGuideTarget>()
      const candidates: DashboardGuideTarget[] = [
        'page-title', 'page-content', 'tabs', 'filters', 'tab-content', 'results', 'actions',
        'dashboard-favorites', 'dashboard-widgets',
      ]
      for (const target of candidates) {
        if (findGuideTarget(scope, target)) availableTargets.add(target)
      }

      const tabSteps: DashboardGuideStep[] = Array.from(
        scope.querySelectorAll<HTMLElement>('[role="tab"][aria-controls]'),
      )
        .filter(tab => isVisible(tab) && tab.getAttribute('aria-disabled') !== 'true')
        .map(tab => {
          const label = tab.textContent?.trim() || 'Bagian halaman'
          return {
            target: 'tab-content',
            title: `Tab ${label}`,
            description: `Menampilkan informasi dan fitur pada tab ${label}.`,
            activateTabControlsId: tab.getAttribute('aria-controls') || undefined,
          }
        })

      const nextSteps = buildDashboardGuideSteps(guide, getPageTitle(scope, guide), availableTargets, tabSteps, entry)
      setSteps(nextSteps)
      setIndex(0)
    }, 0)
    return () => {
      canceled = true
      window.clearTimeout(timer)
    }
  }, [entry, guide, open])

  useEffect(() => {
    if (!open || !step) return
    let canceled = false
    let attempts = 0
    let timeoutId = 0

    const refresh = (scrollIntoView = false) => {
      if (canceled) return
      const scope = getGuideScope()
      if (step.activateTabControlsId && scope) {
        const tab = Array.from(scope.querySelectorAll<HTMLElement>('[role="tab"][aria-controls]'))
          .find(item => item.getAttribute('aria-controls') === step.activateTabControlsId)
        if (tab && tab.getAttribute('aria-selected') !== 'true') {
          tab.click()
          timeoutId = window.setTimeout(() => refresh(true), 80)
          return
        }
      }
      const target = scope ? findGuideTarget(scope, step.target) : null
      if (!target) {
        attempts += 1
        if (attempts < 6) timeoutId = window.setTimeout(() => refresh(false), 90)
        else if (clampedIndex < steps.length - 1) setIndex(current => current + 1)
        else onClose()
        return
      }
      if (scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
      window.setTimeout(() => {
        if (!canceled) setRect(measure(target))
      }, scrollIntoView ? 180 : 0)
    }

    refresh(true)
    const scope = getGuideScope()
    const refreshPosition = () => refresh(false)
    window.addEventListener('resize', refreshPosition)
    window.addEventListener('scroll', refreshPosition, true)
    scope?.addEventListener('scroll', refreshPosition, true)
    const observer = scope ? new MutationObserver(refreshPosition) : null
    if (scope && observer) {
      observer.observe(scope, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'],
      })
    }
    return () => {
      canceled = true
      window.clearTimeout(timeoutId)
      window.removeEventListener('resize', refreshPosition)
      window.removeEventListener('scroll', refreshPosition, true)
      scope?.removeEventListener('scroll', refreshPosition, true)
      observer?.disconnect()
    }
  }, [clampedIndex, onClose, open, step, steps.length])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowRight') {
        setIndex(current => (current >= steps.length - 1 ? current : current + 1))
      } else if (event.key === 'ArrowLeft') {
        setIndex(current => Math.max(0, current - 1))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, open, steps.length])

  if (!open || !step || steps.length === 0) return null

  const goNext = () => {
    if (clampedIndex >= steps.length - 1) onClose()
    else setIndex(current => current + 1)
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] print:hidden">
      {rect && (
        <div
          className="fixed rounded-xl border-2 border-white bg-transparent shadow-[0_0_0_9999px_rgba(15,23,42,0.72)] transition-all duration-200"
          style={{
            top: Math.max(PADDING, rect.top - PADDING),
            left: Math.max(PADDING, rect.left - PADDING),
            width: Math.min(window.innerWidth - PADDING * 2, rect.width + PADDING * 2),
            height: Math.min(window.innerHeight - PADDING * 2, rect.height + PADDING * 2),
          }}
        />
      )}

      <div
        className="pointer-events-auto fixed rounded-xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        style={getPopoverStyle(rect)}
        role="dialog"
        aria-modal="true"
        aria-label={`Tur layar ${guide.title}`}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
            {clampedIndex + 1}/{steps.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 rounded-lg px-3 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Tutup
          </button>
        </div>
        <h2 className="text-base font-semibold leading-tight">{step.title}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{step.description}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIndex(current => Math.max(0, current - 1))}
            disabled={clampedIndex === 0}
            className="min-h-9 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
          >
            Sebelumnya
          </button>
          <button
            type="button"
            onClick={goNext}
            className="min-h-9 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            {clampedIndex >= steps.length - 1 ? 'Selesai' : 'Lanjut'}
          </button>
        </div>
      </div>
    </div>
  )
}

function RoleLabelsSummary({ roles }: { roles: string[] }) {
  if (roles.length === 0) return null
  return (
    <div className="mb-1 flex flex-wrap gap-1">
      {roles.map(role => (
        <span
          key={role}
          className="inline-flex items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {getRoleLabel(role)}
        </span>
      ))}
    </div>
  )
}

function StepList({ steps }: { steps: string[] }) {
  return (
    <ol className="space-y-2">
      {steps.map((stepText, idx) => (
        <li key={idx} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
            {idx + 1}
          </span>
          <span className="min-w-0 flex-1">{stepText}</span>
        </li>
      ))}
    </ol>
  )
}

function DashboardGuideDrawer({
  open,
  onOpenChange,
  guide,
  currentEntry,
  loadingCurrentEntry,
  userRoles,
  primaryRole,
  allowedFeatures,
  onStartTour,
}: {
  open: boolean
  onOpenChange: (nextOpen: boolean) => void
  guide: DashboardGuide
  currentEntry: DashboardGuideEntry | null
  loadingCurrentEntry: boolean
  userRoles: string[]
  primaryRole?: string
  allowedFeatures?: string[]
  onStartTour: () => void
}) {
  const [activeTab, setActiveTab] = useState<'panduan' | 'masalah'>('panduan')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchScope, setSearchScope] = useState<'current' | 'all'>('current')
  const [showOtherRoles, setShowOtherRoles] = useState(false)
  const [allEntries, setAllEntries] = useState<DashboardGuideEntry[] | null>(null)
  const [loadingAllEntries, setLoadingAllEntries] = useState(false)
  const [inspectedEntry, setInspectedEntry] = useState<DashboardGuideEntry | null>(null)

  const displayEntry = inspectedEntry || currentEntry
  const isInspectingOther = Boolean(inspectedEntry)
  const trimmedQuery = searchQuery.trim()

  const handleSelectSearchScope = useCallback(
    (nextScope: 'current' | 'all') => {
      setSearchScope(nextScope)
      if (nextScope === 'all' && !allEntries && !loadingAllEntries) {
        setLoadingAllEntries(true)
        loadAllDashboardGuideEntries()
          .then(entries => {
            setAllEntries(entries)
          })
          .finally(() => {
            setLoadingAllEntries(false)
          })
      }
    },
    [allEntries, loadingAllEntries],
  )

  const roleSplit = useMemo(() => {
    if (!displayEntry) return { mine: [], others: [] }
    return splitRoleNotes(displayEntry, userRoles, primaryRole)
  }, [displayEntry, primaryRole, userRoles])

  const localFiltered = useMemo(() => {
    if (!displayEntry || !trimmedQuery || searchScope !== 'current') return null
    return filterGuideEntryByQuery(displayEntry, trimmedQuery)
  }, [displayEntry, searchScope, trimmedQuery])

  const globalResults = useMemo<DashboardGuideSearchResult[]>(() => {
    if (!trimmedQuery || searchScope !== 'all' || !allEntries) return []
    return searchAllDashboardGuides(allEntries, trimmedQuery, {
      allowedFeatures,
      currentGuideId: currentEntry?.id || guide.id,
    })
  }, [allEntries, allowedFeatures, currentEntry?.id, guide.id, searchScope, trimmedQuery])

  const headerTitle = displayEntry?.title || guide.title
  const headerSummary = displayEntry?.summary || guide.description
  const localMatchCount = localFiltered
    ? localFiltered.troubleshooting.length
      + localFiltered.workflows.length
      + localFiltered.tabs.length
      + localFiltered.importantRules.length
    : 0

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="z-[80] flex w-full flex-col gap-0 border-l border-slate-200 bg-white p-0 dark:border-slate-800 dark:bg-slate-950 sm:max-w-lg print:hidden"
      >
        <SheetHeader className="shrink-0 space-y-2.5 border-b border-slate-200 bg-slate-50/70 px-4 pt-4 pb-3 text-left dark:border-slate-800 dark:bg-slate-900/50 sm:px-5">
          <div className="flex items-start justify-between gap-2 pr-8">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                {isInspectingOther ? 'Pratinjau Panduan Modul Lain' : 'Pusat Bantuan Halaman'}
              </p>
              <SheetTitle className="mt-0.5 text-base font-semibold leading-snug text-slate-900 dark:text-slate-50 sm:text-lg">
                {headerTitle}
              </SheetTitle>
            </div>
            {!isInspectingOther && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onStartTour}
                className="h-8 shrink-0 gap-1.5 rounded-lg border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Compass className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Tur Layar</span>
              </Button>
            )}
          </div>

          <SheetDescription className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-[13px]">
            {headerSummary}
          </SheetDescription>

          {isInspectingOther && inspectedEntry && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-2 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <button
                type="button"
                onClick={() => setInspectedEntry(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke halaman ini
              </button>
              <Link
                href={inspectedEntry.route.includes('[') ? '/dashboard' : inspectedEntry.route}
                onClick={() => onOpenChange(false)}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
              >
                <span>Buka Halaman</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          )}

          {/* Search Bar & Scope Switcher */}
          <div className="space-y-2 pt-0.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={event => setSearchQuery(event.target.value)}
                placeholder={
                  searchScope === 'all'
                    ? 'Cari solusi atau fitur di semua modul...'
                    : 'Cari kendala atau cara pakai di halaman ini...'
                }
                className="h-9 bg-white pr-8 pl-8 text-xs sm:text-sm dark:bg-slate-900"
                aria-label="Cari bantuan"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectSearchScope('current')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  searchScope === 'current'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Halaman ini
              </button>
              <button
                type="button"
                onClick={() => handleSelectSearchScope('all')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  searchScope === 'all'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Semua modul
              </button>
            </div>
          </div>
        </SheetHeader>

        {/* Segmented Content Tabs (only when not searching) */}
        {!trimmedQuery && displayEntry && (
          <div className="grid shrink-0 grid-cols-2 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-950 sm:px-5">
            <button
              type="button"
              onClick={() => setActiveTab('panduan')}
              className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-colors sm:text-[13px] ${
                activeTab === 'panduan'
                  ? 'border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Panduan &amp; Cara Pakai</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('masalah')}
              className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-colors sm:text-[13px] ${
                activeTab === 'masalah'
                  ? 'border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>Masalah &amp; Solusi ({displayEntry.troubleshooting.length})</span>
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-4 py-4 sm:px-5">
          {loadingCurrentEntry && !displayEntry ? (
            <div className="space-y-3 py-2">
              <div className="h-20 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-900" />
              <div className="h-28 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-900" />
              <div className="h-24 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-900" />
            </div>
          ) : searchScope === 'all' && trimmedQuery ? (
            <div className="space-y-3">
              {loadingAllEntries ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Mencari di seluruh modul aplikasi...
                </p>
              ) : globalResults.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center dark:border-slate-800 dark:bg-slate-900/50">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    Tidak ditemukan panduan untuk &ldquo;{trimmedQuery}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Coba kata kunci yang lebih singkat, misalnya &ldquo;SPB&rdquo;, &ldquo;CKH&rdquo;, &ldquo;DSPT&rdquo;, &ldquo;izin&rdquo;, atau &ldquo;kamera&rdquo;.
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Menampilkan {Math.min(globalResults.length, 20)} modul yang relevan
                  </p>
                  <div className="space-y-2.5">
                    {globalResults.slice(0, 20).map(result => (
                      <div
                        key={result.entry.id}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {result.entry.title}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                              {result.entry.summary}
                            </p>
                          </div>
                          {!result.hasAccess && (
                            <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              Peran lain
                            </span>
                          )}
                        </div>

                        {result.matchedSections.length > 0 && (
                          <div className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
                            {result.matchedSections.map((match, idx) => (
                              <div key={idx} className="text-xs leading-relaxed">
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  {match.title}:{' '}
                                </span>
                                <span className="text-slate-600 dark:text-slate-300">
                                  {match.snippet}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedEntry(result.entry)
                              setSearchQuery('')
                              setSearchScope('current')
                              setActiveTab(result.matchedSections.some(m => m.kind === 'masalah') ? 'masalah' : 'panduan')
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            Baca Panduan Lengkap
                          </button>
                          {!result.entry.route.includes('[') && (
                            <Link
                              href={result.entry.route}
                              onClick={() => onOpenChange(false)}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                            >
                              <span>Buka Halaman</span>
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : searchScope === 'current' && trimmedQuery && displayEntry && localFiltered ? (
            <div className="space-y-4">
              {localMatchCount === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center dark:border-slate-800 dark:bg-slate-900/50">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    Tidak ditemukan di halaman {displayEntry.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Kemungkinan fitur atau solusi yang Anda cari berada di modul lain.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleSelectSearchScope('all')}
                    className="mt-3 gap-1.5 bg-emerald-700 text-xs text-white hover:bg-emerald-800"
                  >
                    <Search className="h-3.5 w-3.5" />
                    Cari &ldquo;{trimmedQuery}&rdquo; di semua modul
                  </Button>
                </div>
              ) : (
                <>
                  {localFiltered.troubleshooting.length > 0 && (
                    <section className="space-y-2.5">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Masalah &amp; Solusi Cocok ({localFiltered.troubleshooting.length})
                      </h3>
                      {localFiltered.troubleshooting.map(item => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                        >
                          <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                            {item.problem}
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">Penyebab: </span>
                            {item.cause}
                          </p>
                          <div className="mt-2.5">
                            <StepList steps={item.solution} />
                          </div>
                          {item.actionLink && (
                            <Link
                              href={item.actionLink.href}
                              onClick={() => onOpenChange(false)}
                              className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                            >
                              <span>{item.actionLink.label}</span>
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          )}
                        </div>
                      ))}
                    </section>
                  )}

                  {localFiltered.workflows.length > 0 && (
                    <section className="space-y-2.5">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Cara Pakai Cocok ({localFiltered.workflows.length})
                      </h3>
                      {localFiltered.workflows.map(wf => (
                        <div
                          key={wf.id}
                          className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                        >
                          <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                            {wf.title}
                          </p>
                          {wf.whenToUse && (
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{wf.whenToUse}</p>
                          )}
                          <div className="mt-2.5">
                            <StepList steps={wf.steps} />
                          </div>
                        </div>
                      ))}
                    </section>
                  )}

                  {localFiltered.tabs.length > 0 && (
                    <section className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Tab / Bagian Halaman
                      </h3>
                      {localFiltered.tabs.map(tab => (
                        <div
                          key={tab.label}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50"
                        >
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Tab {tab.label}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{tab.description}</p>
                        </div>
                      ))}
                    </section>
                  )}

                  {localFiltered.importantRules.length > 0 && (
                    <section className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Aturan Penting
                      </h3>
                      <ul className="space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/15">
                        {localFiltered.importantRules.map((rule, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                            <span>{rule}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  <div className="pt-1 text-center">
                    <button
                      type="button"
                      onClick={() => handleSelectSearchScope('all')}
                      className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      Ingin mencari &ldquo;{trimmedQuery}&rdquo; di semua modul lainnya? Klik di sini
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : displayEntry ? (
            activeTab === 'panduan' ? (
              <div className="space-y-5">
                {/* 1. Purpose */}
                <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Kapan Halaman Ini Dipakai
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                    {displayEntry.purpose}
                  </p>
                </section>

                {/* 2. Role Context */}
                {displayEntry.roleNotes.length > 0 && (
                  <section className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        {roleSplit.mine.length > 0 ? 'Hak Akses Peran Anda' : 'Kewenangan Peran'}
                      </h3>
                    </div>

                    <div className="space-y-2">
                      {(roleSplit.mine.length > 0 ? roleSplit.mine : roleSplit.others).map((note, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                        >
                          <RoleLabelsSummary roles={note.roles} />
                          <p className="text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                            {note.summary}
                          </p>
                        </div>
                      ))}
                    </div>

                    {roleSplit.mine.length > 0 && roleSplit.others.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setShowOtherRoles(prev => !prev)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                          {showOtherRoles ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          <span>
                            {showOtherRoles
                              ? 'Sembunyikan kewenangan peran lain'
                              : `Lihat kewenangan peran lain (${roleSplit.others.length})`}
                          </span>
                        </button>
                        {showOtherRoles && (
                          <div className="mt-2 space-y-2">
                            {roleSplit.others.map((note, idx) => (
                              <div
                                key={idx}
                                className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900/40"
                              >
                                <RoleLabelsSummary roles={note.roles} />
                                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                                  {note.summary}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}

                {/* 3. Page Tabs */}
                {displayEntry.tabs && displayEntry.tabs.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Bagian &amp; Tab Halaman
                    </h3>
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/40">
                      {displayEntry.tabs.map(tab => (
                        <div key={tab.label} className="p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                              Tab {tab.label}
                            </span>
                            {tab.roles && tab.roles.length > 0 && (
                              <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                Khusus: {tab.roles.map(getRoleLabel).join(', ')}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {tab.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* 4. Workflows */}
                <section className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Cara Pakai (Langkah demi Langkah)
                  </h3>
                  <Accordion
                    type="multiple"
                    defaultValue={displayEntry.workflows[0] ? [displayEntry.workflows[0].id] : []}
                  >
                    {displayEntry.workflows.map(wf => (
                      <AccordionItem key={wf.id} value={wf.id} className="shadow-none">
                        <AccordionTrigger className="px-3.5 py-3 text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                          <div>
                            <p>{wf.title}</p>
                            {wf.whenToUse && (
                              <p className="mt-0.5 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                {wf.whenToUse}
                              </p>
                            )}
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-3.5 py-3">
                          <StepList steps={wf.steps} />
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </section>

                {/* 5. Important Rules */}
                {displayEntry.importantRules.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Aturan Penting yang Perlu Diketahui
                    </h3>
                    <ul className="space-y-2 rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/15">
                      {displayEntry.importantRules.map((rule, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            ) : (
              /* Tab Masalah & Solusi */
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih kendala yang Anda alami untuk melihat penyebab dan langkah penyelesaiannya.
                </p>
                <Accordion
                  type="multiple"
                  defaultValue={displayEntry.troubleshooting[0] ? [displayEntry.troubleshooting[0].id] : []}
                >
                  {displayEntry.troubleshooting.map(item => (
                    <AccordionItem key={item.id} value={item.id} className="shadow-none">
                      <AccordionTrigger className="px-3.5 py-3 text-[13px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
                        {item.problem}
                      </AccordionTrigger>
                      <AccordionContent className="space-y-3 px-3.5 py-3">
                        <div className="rounded-lg bg-white p-2.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">Penyebab: </span>
                          {item.cause}
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                            Solusi
                          </p>
                          <StepList steps={item.solution} />
                        </div>
                        {item.actionLink && (
                          <div className="pt-1">
                            <Link
                              href={item.actionLink.href}
                              onClick={() => onOpenChange(false)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                            >
                              <span>{item.actionLink.label}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            )
          ) : (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{guide.title}</p>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{guide.description}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleSelectSearchScope('all')}
                className="gap-1.5 text-xs"
              >
                <Search className="h-3.5 w-3.5" />
                Cari Panduan di Semua Modul
              </Button>
            </div>
          )}

          {/* Related Modules Footer */}
          {displayEntry && !trimmedQuery && (
            <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
              {displayEntry.relatedLinks && displayEntry.relatedLinks.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Modul Terkait
                  </h4>
                  <div className="space-y-1.5">
                    {displayEntry.relatedLinks.map(rel => (
                      <Link
                        key={rel.href}
                        href={rel.href}
                        onClick={() => onOpenChange(false)}
                        className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/30 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-emerald-800"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{rel.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{rel.reason}</p>
                        </div>
                        <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Butuh gambaran peta semua modul?
                </span>
                <Link
                  href="/dashboard/dokumentasi"
                  onClick={() => onOpenChange(false)}
                  className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Denah Aplikasi
                </Link>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function DashboardGuideProvider({
  children,
  userRoles = [],
  primaryRole,
  allowedFeatures,
}: {
  children: ReactNode
  userRoles?: string[]
  primaryRole?: string
  allowedFeatures?: string[]
}) {
  const pathname = usePathname() || '/dashboard'
  const guide = useMemo(() => getDashboardGuide(pathname), [pathname])
  const [drawerOpenPath, setDrawerOpenPath] = useState<string | null>(null)
  const [drawerSessionNonce, setDrawerSessionNonce] = useState(0)
  const [tourOpenPath, setTourOpenPath] = useState<string | null>(null)
  const [tourNonce, setTourNonce] = useState(0)
  const [loadedEntryState, setLoadedEntryState] = useState<{
    path: string
    entry: DashboardGuideEntry | null
  } | null>(null)

  const drawerOpen = drawerOpenPath === pathname
  const tourOpen = tourOpenPath === pathname

  const closeTour = useCallback(() => setTourOpenPath(null), [])
  const openDrawer = useCallback(() => {
    setTourOpenPath(null)
    setDrawerOpenPath(pathname)
    setDrawerSessionNonce(current => current + 1)
  }, [pathname])

  const handleDrawerOpenChange = useCallback(
    (nextOpen: boolean) => {
      setDrawerOpenPath(nextOpen ? pathname : null)
    },
    [pathname],
  )

  const startTourFromDrawer = useCallback(() => {
    setDrawerOpenPath(null)
    setTourOpenPath(pathname)
    setTourNonce(current => current + 1)
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen && !tourOpen) return
    if (loadedEntryState?.path === pathname) return

    let canceled = false
    loadDashboardGuideEntry(pathname).then(entry => {
      if (!canceled) {
        setLoadedEntryState({ path: pathname, entry })
      }
    })
    return () => {
      canceled = true
    }
  }, [drawerOpen, loadedEntryState?.path, pathname, tourOpen])

  useEffect(() => {
    if (drawerOpenPath && drawerOpenPath !== pathname) {
      const timer = window.setTimeout(() => setDrawerOpenPath(null), 0)
      return () => window.clearTimeout(timer)
    }
  }, [drawerOpenPath, pathname])

  useEffect(() => {
    if (tourOpenPath && tourOpenPath !== pathname) {
      const timer = window.setTimeout(() => setTourOpenPath(null), 0)
      return () => window.clearTimeout(timer)
    }
  }, [pathname, tourOpenPath])

  const currentEntry = loadedEntryState?.path === pathname ? loadedEntryState.entry : null
  const loadingCurrentEntry = (drawerOpen || tourOpen) && loadedEntryState?.path !== pathname

  return (
    <GuideContext.Provider value={openDrawer}>
      {children}
      <DashboardGuideDrawer
        key={`${pathname}:${drawerSessionNonce}`}
        open={drawerOpen}
        onOpenChange={handleDrawerOpenChange}
        guide={guide}
        currentEntry={currentEntry}
        loadingCurrentEntry={loadingCurrentEntry}
        userRoles={userRoles}
        primaryRole={primaryRole}
        allowedFeatures={allowedFeatures}
        onStartTour={startTourFromDrawer}
      />
      <DashboardGuideOverlay
        key={`${pathname}:${tourNonce}`}
        open={tourOpen}
        guide={guide}
        entry={currentEntry}
        onClose={closeTour}
      />
    </GuideContext.Provider>
  )
}

export function DashboardGuideButton({ variant = 'header' }: { variant?: 'header' | 'hero' }) {
  const openGuide = useContext(GuideContext)
  const className = variant === 'hero'
    ? 'dashboard-icon-button drop-shadow-md'
    : 'flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'

  return (
    <button
      type="button"
      onClick={() => openGuide?.()}
      className={className}
      aria-label="Buka panduan halaman"
      title="Panduan halaman"
    >
      <CircleHelp className={variant === 'hero' ? 'h-5 w-5' : 'h-4 w-4'} />
    </button>
  )
}
