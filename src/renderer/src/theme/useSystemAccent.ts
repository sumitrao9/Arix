import { useEffect } from 'react'
import { deriveAccentPalette, type AccentPalette } from './accent'

export const FOLLOW_KEY = 'arix-follow-system-accent'
export const TINT_KEY = 'arix-tint-strength'

export function isFollowingSystemAccent(): boolean {
  return localStorage.getItem(FOLLOW_KEY) !== 'false'
}

export const DEFAULT_TINT_STRENGTH = 0.6

export function getTintStrength(): number {
  // Guard the unset case explicitly: Number(null) is 0, which would pass the
  // range check below and silently replace the default with "no tint at all".
  const stored = localStorage.getItem(TINT_KEY)
  if (stored === null || stored === '') return DEFAULT_TINT_STRENGTH
  const raw = Number(stored)
  return Number.isFinite(raw) && raw >= 0 && raw <= 1 ? raw : DEFAULT_TINT_STRENGTH
}

/** Writes a derived palette onto :root. */
export function applyAccentPalette(p: AccentPalette): void {
  const s = document.documentElement.style
  s.setProperty('--arix-accent', p.accent)
  s.setProperty('--arix-accent-hover', p.accentHover)
  s.setProperty('--arix-on-accent', p.onAccent)
  s.setProperty('--arix-accent-border', p.border)
  s.setProperty('--arix-accent-border-strong', p.borderStrong)
  s.setProperty('--arix-accent-text', p.text)
  s.setProperty('--arix-surface-tint', p.surfaceTint)
}

/** Removes the OS-derived overrides so static theme tokens apply again. */
export function clearAccentPalette(): void {
  const s = document.documentElement.style
  for (const k of [
    '--arix-accent',
    '--arix-accent-hover',
    '--arix-on-accent',
    '--arix-accent-border',
    '--arix-accent-border-strong',
    '--arix-accent-text',
    '--arix-surface-tint'
  ])
    s.removeProperty(k)
}

interface AccentMessage {
  accent: string | null
  dark: boolean
}

/**
 * Mirrors the Windows accent colour into CSS custom properties.
 *
 * Windows recomputes its accent whenever the wallpaper slideshow rotates (with
 * "automatically pick an accent colour from my background" on), so this can
 * fire many times a day. The colour is normalised for contrast before it is
 * applied, and the CSS transition on the tokens keeps the change from snapping.
 */
export function useSystemAccent(enabled: boolean, tintStrength: number): void {
  useEffect(() => {
    if (!enabled) {
      clearAccentPalette()
      return
    }
    const ipc = (window as any).electron?.ipcRenderer
    if (!ipc) return

    let cancelled = false

    const apply = (msg: AccentMessage | null | undefined): void => {
      if (cancelled || !msg?.accent) return
      const palette = deriveAccentPalette(msg.accent, {
        dark: msg.dark,
        tintStrength
      })
      if (palette) applyAccentPalette(palette)
    }

    ipc
      .invoke('theme:getAccent')
      .then(apply)
      .catch(() => {
        /* accent unsupported on this platform */
      })

    const onChange = (_e: unknown, msg: AccentMessage): void => apply(msg)
    ipc.on('theme:accentChanged', onChange)

    return () => {
      cancelled = true
      ipc.removeListener?.('theme:accentChanged', onChange)
    }
  }, [enabled, tintStrength])
}
