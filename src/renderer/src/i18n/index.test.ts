import { describe, it, expect, beforeEach, vi } from 'vitest'

/**
 * i18n engine tests. The module reads localStorage at import time, so each
 * test resets the module registry and the storage to get a clean slate.
 */

const STORAGE_LOCALE = 'arix-locale'
const STORAGE_CATALOG = 'arix-user-catalog'

async function freshI18n() {
  vi.resetModules()
  return await import('./index')
}

describe('i18n engine', () => {
  let storage: Record<string, string>

  beforeEach(() => {
    storage = {}
    vi.stubGlobal('window', {})
    ;(globalThis as any).localStorage = {
      getItem: (k: string) => storage[k] ?? null,
      setItem: (k: string, v: string) => {
        storage[k] = v
      },
      removeItem: (k: string) => {
        delete storage[k]
      }
    }
  })

  it('t() falls back to the default catalog, then to the key itself', async () => {
    const { t } = await freshI18n()
    expect(t('statusbar.synced')).toBe('Synced')
    expect(t('statusbar.nonexistent')).toBe('statusbar.nonexistent')
  })

  it('setLocale persists and getLocale returns it', async () => {
    const i18n = await freshI18n()
    expect(i18n.getLocale()).toBe('en')
    i18n.setLocale('es')
    expect(i18n.getLocale()).toBe('es')
    expect(storage[STORAGE_LOCALE]).toBe('es')
  })

  it('loadUserCatalog overrides known keys and ignores unknown ones', async () => {
    const { t, loadUserCatalog } = await freshI18n()
    loadUserCatalog([
      { key: 'statusbar.synced', value: 'Sincronizado' },
      { key: 'statusbar.bogus', value: 'ignored' }
    ])
    expect(t('statusbar.synced')).toBe('Sincronizado')
    expect(t('statusbar.bogus')).toBe('statusbar.bogus')
    expect(storage[STORAGE_CATALOG]).toContain('Sincronizado')
  })

  it('a fresh module reload picks up the persisted locale', async () => {
    const first = await freshI18n()
    first.setLocale('fr')
    const second = await freshI18n()
    expect(second.getLocale()).toBe('fr')
  })
})
