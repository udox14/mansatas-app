export type DashboardGuideTarget =
  | 'page-title'
  | 'page-content'
  | 'tabs'
  | 'tab-content'
  | 'filters'
  | 'results'
  | 'actions'
  | 'dashboard-favorites'
  | 'dashboard-widgets'

export type DashboardGuideStep = {
  target: DashboardGuideTarget
  title: string
  description: string
  activateTabControlsId?: string
}

export type DashboardGuide = {
  id: string
  title: string
  description: string
}

export type GuideDomainId = 'kbm' | 'kesiswaan' | 'keuangan' | 'operasional-sistem'

export type GuideTabExplanation = {
  label: string
  description: string
  roles?: string[]
}

export type GuideWorkflow = {
  id: string
  title: string
  whenToUse?: string
  roles?: string[]
  steps: string[]
}

export type GuideTroubleshooting = {
  id: string
  problem: string
  cause: string
  solution: string[]
  actionLink?: { label: string; href: string }
  roles?: string[]
}

export type GuideRoleNote = {
  roles: string[]
  summary: string
}

export type GuideRelatedLink = {
  title: string
  href: string
  reason: string
}

export type DashboardGuideEntry = {
  id: string
  domain: GuideDomainId
  featureId?: string
  title: string
  route: string
  keywords: string[]
  summary: string
  purpose: string
  roleNotes: GuideRoleNote[]
  tabs?: GuideTabExplanation[]
  workflows: GuideWorkflow[]
  importantRules: string[]
  troubleshooting: GuideTroubleshooting[]
  tourOverrides?: Partial<Record<DashboardGuideTarget, { title?: string; description: string }>>
  relatedLinks?: GuideRelatedLink[]
}

export type DashboardGuideMeta = {
  id: string
  domain: GuideDomainId
  featureId?: string
  title: string
  route: string
  summary: string
  keywords: string[]
}

export type DashboardGuideSearchResult = {
  entry: DashboardGuideEntry
  score: number
  hasAccess: boolean
  matchedSections: Array<{
    kind: 'ringkasan' | 'tab' | 'cara-pakai' | 'aturan' | 'masalah'
    title: string
    snippet: string
  }>
}
