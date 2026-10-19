import { useSyncExternalStore } from 'react'

/**
 * Lightweight i18n engine for the renderer.
 *
 * Scope: shell strings (StatusBar, Sidebar, panels) — NOT per-campaign
 * email translations, which the LocalizationPanel manages separately. The
 * two meet here: translations the user saves in Localization are loaded as
 * overrides for the selected locale, so adding a translation can actually
 * reword the UI, not just sit in a list.
 *
 * No dependency: a tiny store + a `t()` hook are all a desktop shell needs,
 * and it keeps the design rule "prefer the existing stack" (no i18next).
 */

export type LocaleCode = string

export interface TranslationEntry {
  key: string
  value: string
}

/** Default (English) catalog — the fallback for any missing key. */
export const DEFAULT_CATALOG: Record<string, string> = {
  'statusbar.synced': 'Synced',
  'statusbar.syncing': 'Syncing…',
  'statusbar.offline': 'Offline',
  'statusbar.online': 'Online',
  'statusbar.sync-error': 'Sync Error',
  'statusbar.jobs': 'Jobs',
  'statusbar.jobs-active': 'Active',
  'sidebar.workspace': 'Workspace',
  'sidebar.search': 'Search modules…',
  'common.toggle': 'Toggle',
  'common.open': 'Open'
}

const STORAGE_KEY = 'arix-locale'
const USER_CATALOG_KEY = 'arix-user-catalog'

let locale: LocaleCode = 'en'
let userCatalog: Record<string, string> = {}
const listeners = new Set<() => void>()

function loadInitial(): void {
  try {
    locale = localStorage.getItem(STORAGE_KEY) || 'en'
    userCatalog = JSON.parse(localStorage.getItem(USER_CATALOG_KEY) || '{}')
  } catch {
    userCatalog = {}
  }
}

function emit(): void {
  for (const l of listeners) l()
}

/** Look up a key: user overrides → default catalog → key itself. */
export function t(key: string): string {
  return userCatalog[key] ?? DEFAULT_CATALOG[key] ?? key
}

export function getLocale(): LocaleCode {
  return locale
}

export function setLocale(next: LocaleCode): void {
  locale = next
  localStorage.setItem(STORAGE_KEY, next)
  emit()
}

/** Load the user's saved LocalizationPanel entries as locale overrides. */
export function loadUserCatalog(entries: TranslationEntry[]): void {
  const next: Record<string, string> = {}
  for (const e of entries) {
    // Only accept keys the shell actually uses, so junk entries can't
    // shadow future UI strings unintentionally.
    if (e.key in DEFAULT_CATALOG) next[e.key] = e.value
  }
  userCatalog = next
  localStorage.setItem(USER_CATALOG_KEY, JSON.stringify(userCatalog))
  emit()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot(): string {
  return locale
}

/**
 * React hook. Re-renders the component when the locale or user catalog
 * changes (useSyncExternalStore fires on either, since both call emit()).
 */
export function useTranslation(): {
  t: typeof t
  locale: LocaleCode
} {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return { t, locale }
}

if (typeof window !== 'undefined') loadInitial()
