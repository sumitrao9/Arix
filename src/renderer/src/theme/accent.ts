/**
 * Turns a raw OS accent colour into a usable role palette.
 *
 * Windows derives the accent from the wallpaper, so it can be any hue at any
 * lightness -- on this machine it is currently #4f3a1b, a dark brown that is
 * nearly invisible against the app's #1e1e1e surfaces. Using the OS colour
 * directly would produce unreadable borders and text, and a wallpaper
 * slideshow keeps handing us new ones. So we keep the *hue* and re-derive
 * saturation and lightness per role, enforcing a contrast floor against the
 * surface the role is painted on.
 */

export interface AccentPalette {
  accent: string
  accentHover: string
  onAccent: string
  border: string
  borderStrong: string
  surfaceTint: string
  text: string
}

export interface DeriveOptions {
  dark: boolean
  /** 0..1 multiplier on the surface wash. 0 disables tinting of surfaces. */
  tintStrength?: number
}

type RGB = { r: number; g: number; b: number }
type HSL = { h: number; s: number; l: number }

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v))

export function hexToRgb(hex: string): RGB | null {
  const h = hex.replace(/^#/, '')
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16)
  }
}

export function rgbToHex({ r, g, b }: RGB): string {
  const to = (v: number): string =>
    Math.round(clamp(v, 0, 255))
      .toString(16)
      .padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
  }
  h = (h * 60 + 360) % 360
  const l = (max + min) / 2
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  return { h, s, l }
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = (((h % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let rgb: [number, number, number]
  if (hp < 1) rgb = [c, x, 0]
  else if (hp < 2) rgb = [x, c, 0]
  else if (hp < 3) rgb = [0, c, x]
  else if (hp < 4) rgb = [0, x, c]
  else if (hp < 5) rgb = [x, 0, c]
  else rgb = [c, 0, x]
  const m = l - c / 2
  return { r: (rgb[0] + m) * 255, g: (rgb[1] + m) * 255, b: (rgb[2] + m) * 255 }
}

/** WCAG 2.1 relative luminance. */
export function relativeLuminance({ r, g, b }: RGB): number {
  const ch = (v: number): number => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
}

/** WCAG contrast ratio between two colours, 1..21. */
export function contrastRatio(a: RGB, b: RGB): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * Walks lightness away from the background until `target` contrast is met,
 * preserving hue and saturation. Returns the best colour found.
 */
function ensureContrast(hsl: HSL, bg: RGB, target: number, preferLighter: boolean): HSL {
  let best = { ...hsl }
  let bestRatio = contrastRatio(hslToRgb(best), bg)
  if (bestRatio >= target) return best
  const step = 0.02
  for (let i = 1; i <= 50; i++) {
    const delta = step * i
    const candidates: HSL[] = preferLighter
      ? [
          { ...hsl, l: clamp(hsl.l + delta, 0, 1) },
          { ...hsl, l: clamp(hsl.l - delta, 0, 1) }
        ]
      : [
          { ...hsl, l: clamp(hsl.l - delta, 0, 1) },
          { ...hsl, l: clamp(hsl.l + delta, 0, 1) }
        ]
    for (const c of candidates) {
      const ratio = contrastRatio(hslToRgb(c), bg)
      if (ratio > bestRatio) {
        best = c
        bestRatio = ratio
      }
      if (ratio >= target) return c
    }
  }
  return best
}

/** Surface the roles are painted on, per mode. */
export const SURFACE_DARK = '#1e1e1e'
export const SURFACE_LIGHT = '#ffffff'

/** Contrast floors: 3:1 for UI components, 4.5:1 for text (WCAG AA). */
export const MIN_CONTRAST_UI = 3
export const MIN_CONTRAST_TEXT = 4.5
/** Borders are decorative; they only need to be perceptible. */
export const MIN_CONTRAST_BORDER = 1.45
/** Below this saturation an accent carries no usable hue and is treated as grey. */
export const ACHROMATIC_S = 0.08

export function deriveAccentPalette(
  rawAccent: string,
  { dark, tintStrength = 1 }: DeriveOptions
): AccentPalette | null {
  const rgb = hexToRgb(rawAccent)
  if (!rgb) return null

  const base = rgbToHsl(rgb)
  const surfaceHex = dark ? SURFACE_DARK : SURFACE_LIGHT
  const surface = hexToRgb(surfaceHex) as RGB
  const strength = clamp(tintStrength, 0, 1)

  // A greyscale wallpaper gives a greyscale accent (Windows reports #353535
  // for a neutral background). Its hue is meaningless -- rgbToHsl reports 0,
  // i.e. red -- so applying a saturation floor would invent a red UI out of a
  // grey desktop. Achromatic input must stay achromatic.
  const achromatic = base.s < ACHROMATIC_S
  const sat = achromatic ? 0 : clamp(base.s, 0.35, 0.8)

  const accentHsl = ensureContrast(
    { h: base.h, s: sat, l: dark ? 0.56 : 0.44 },
    surface,
    MIN_CONTRAST_UI,
    dark
  )
  const hoverHsl = { ...accentHsl, l: clamp(accentHsl.l + (dark ? 0.08 : -0.08), 0, 1) }

  const textHsl = ensureContrast(
    { h: base.h, s: clamp(sat, 0, 0.6), l: dark ? 0.72 : 0.3 },
    surface,
    MIN_CONTRAST_TEXT,
    dark
  )

  const borderHsl = ensureContrast(
    { h: base.h, s: achromatic ? 0 : clamp(sat * 0.55, 0.1, 0.45), l: dark ? 0.34 : 0.72 },
    surface,
    MIN_CONTRAST_BORDER,
    dark
  )
  const borderStrongHsl = { ...borderHsl, l: clamp(borderHsl.l + (dark ? 0.1 : -0.1), 0, 1) }

  // The surface wash is deliberately tiny: it should warm the greys, never
  // recolour them. Scaled by the user's tint-strength setting.
  const washHsl: HSL = {
    h: base.h,
    s: achromatic ? 0 : clamp(sat, 0, 0.5) * 0.5 * strength,
    l: dark ? 0.118 + 0.012 * strength : 0.975 - 0.015 * strength
  }

  // Black or white text on the accent fill, whichever is legible.
  const accentRgb = hslToRgb(accentHsl)
  const onAccent =
    contrastRatio(accentRgb, { r: 255, g: 255, b: 255 }) >=
    contrastRatio(accentRgb, { r: 0, g: 0, b: 0 })
      ? '#ffffff'
      : '#000000'

  return {
    accent: rgbToHex(accentRgb),
    accentHover: rgbToHex(hslToRgb(hoverHsl)),
    onAccent,
    border: rgbToHex(hslToRgb(borderHsl)),
    borderStrong: rgbToHex(hslToRgb(borderStrongHsl)),
    surfaceTint: rgbToHex(hslToRgb(washHsl)),
    text: rgbToHex(hslToRgb(textHsl))
  }
}
