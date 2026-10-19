import { systemPreferences, nativeTheme, BrowserWindow } from 'electron'

export interface SystemAccent {
  /** Accent hue as #rrggbb, alpha stripped. Null when the OS exposes none. */
  accent: string | null
  /** True when the OS is in dark mode. */
  dark: boolean
}

/**
 * Windows returns the accent from `getAccentColor()` as an 8-character RGBA
 * string (e.g. "4f3a1be3"), not the 6-character RGB most callers expect.
 * Feeding it straight into CSS produces an invalid colour, so the alpha byte
 * is dropped here rather than at every call site.
 */
function normalizeAccent(raw: string | undefined | null): string | null {
  if (!raw) return null
  const hex = raw.replace(/^#/, '').trim()
  if (!/^[0-9a-fA-F]{6,8}$/.test(hex)) return null
  return `#${hex.slice(0, 6).toLowerCase()}`
}

export function readSystemAccent(): SystemAccent {
  let accent: string | null = null
  try {
    // Only implemented on Windows and macOS; throws or returns empty elsewhere.
    accent = normalizeAccent(systemPreferences.getAccentColor?.())
  } catch {
    accent = null
  }
  return { accent, dark: nativeTheme.shouldUseDarkColors }
}

/**
 * Pushes the OS accent/theme to the renderer on change. Windows fires
 * `accent-color-changed` when the accent is edited directly and when a
 * wallpaper slideshow rotates with "automatically pick an accent colour from
 * my background" enabled, so no polling is needed.
 */
export function watchSystemAccent(getWindow: () => BrowserWindow | null): () => void {
  const push = (): void => {
    const win = getWindow()
    if (!win || win.isDestroyed()) return
    win.webContents.send('theme:accentChanged', readSystemAccent())
  }

  const onAccent = (): void => push()
  const onTheme = (): void => push()

  try {
    systemPreferences.on('accent-color-changed', onAccent)
  } catch {
    /* platform without accent events */
  }
  nativeTheme.on('updated', onTheme)

  return () => {
    try {
      systemPreferences.removeListener('accent-color-changed', onAccent)
    } catch {
      /* nothing registered */
    }
    nativeTheme.removeListener('updated', onTheme)
  }
}
