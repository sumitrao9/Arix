export type ModuleName =
  | 'home'
  | 'browser'
  | 'leads'
  | 'discovery'
  | 'enrichment'
  | 'campaigns'
  | 'dedupe'
  | 'automations'
  | 'jobs'
  | 'reports'
  | 'email-accounts'
  | 'settings'
  | 'files'
  | 'notes'
  | 'terminal'
  | 'editor'
  | 'whiteboard'
  | 'assets'
  | 'plugins'
  | 'git'
  | 'favorites'
  | 'projects'
  | 'explorer'
  | 'activity'
  | 'clipboard'
  | 'snippets'
  | 'widgets'
  | 'sla-timers'
  | 'crm-sync'
  | 'slack-notifications'
  | 'external-webhooks'
  | 'email-tracking'
  | 'ab-campaigns'
  | 'retry-policies'
  | 'lead-routing'
  | 'campaigns-analytics'
  | 'calendar'
  | 'knowledge'
  | 'quotes'
  | 'deliverability'
  | 'territories'
  | 'localization'
  | 'social'
  | 'contracts'
  | 'calls'
export type ThemeMode =
  | 'dark'
  | 'light'
  | 'high-contrast'
  | 'opera-gx'
  | 'glassmorphism'
  | 'neon-cyberpunk'
  | 'nordic'
  | 'arctic-light'
export type SubTab = 'leads' | 'crawl' | 'campaigns' | 'dedupe' | 'jobs' | 'analytics'

export interface FavoriteFolder {
  id: string
  name: string
  path: string
}

export interface RecentChange {
  path: string
  name: string
  type: string
  timestamp: number
}

export interface SmartFolder {
  id: string
  name: string
  rule: string
}
