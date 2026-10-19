import { describe, it, expect } from 'vitest'
import {
  deriveAccentPalette,
  hexToRgb,
  rgbToHex,
  rgbToHsl,
  hslToRgb,
  contrastRatio,
  relativeLuminance,
  SURFACE_DARK,
  SURFACE_LIGHT,
  MIN_CONTRAST_UI,
  MIN_CONTRAST_TEXT,
  MIN_CONTRAST_BORDER
} from './accent'

const rgb = (hex: string) => hexToRgb(hex)!

describe('colour conversion', () => {
  it('round-trips hex through rgb', () => {
    for (const hex of ['#000000', '#ffffff', '#4f3a1b', '#0078d4', '#ef4444']) {
      expect(rgbToHex(rgb(hex))).toBe(hex)
    }
  })

  it('round-trips rgb through hsl within rounding tolerance', () => {
    for (const hex of ['#4f3a1b', '#0078d4', '#22c55e', '#808080', '#ffffff']) {
      const back = rgbToHex(hslToRgb(rgbToHsl(rgb(hex))))
      const a = rgb(hex)
      const b = rgb(back)
      expect(Math.abs(a.r - b.r)).toBeLessThanOrEqual(1)
      expect(Math.abs(a.g - b.g)).toBeLessThanOrEqual(1)
      expect(Math.abs(a.b - b.b)).toBeLessThanOrEqual(1)
    }
  })

  it('rejects malformed input', () => {
    expect(hexToRgb('nope')).toBeNull()
    expect(hexToRgb('#12345')).toBeNull()
    // 8-char RGBA must be stripped before it reaches here
    expect(hexToRgb('4f3a1be3')).toBeNull()
  })

  it('computes known WCAG luminance and contrast', () => {
    expect(relativeLuminance(rgb('#000000'))).toBeCloseTo(0, 5)
    expect(relativeLuminance(rgb('#ffffff'))).toBeCloseTo(1, 5)
    expect(contrastRatio(rgb('#000000'), rgb('#ffffff'))).toBeCloseTo(21, 1)
  })
})

describe('deriveAccentPalette', () => {
  it('returns null for invalid accents', () => {
    expect(deriveAccentPalette('garbage', { dark: true })).toBeNull()
  })

  it("rescues this machine's very dark OS accent (#4f3a1b)", () => {
    const p = deriveAccentPalette('#4f3a1b', { dark: true })!
    const surface = rgb(SURFACE_DARK)
    // The raw accent is effectively invisible on the dark surface...
    expect(contrastRatio(rgb('#4f3a1b'), surface)).toBeLessThan(MIN_CONTRAST_UI)
    // ...the derived one is not.
    expect(contrastRatio(rgb(p.accent), surface)).toBeGreaterThanOrEqual(MIN_CONTRAST_UI)
    expect(contrastRatio(rgb(p.text), surface)).toBeGreaterThanOrEqual(MIN_CONTRAST_TEXT)
  })

  it('holds every contrast floor across the whole hue wheel, both modes', () => {
    for (const dark of [true, false]) {
      const surface = rgb(dark ? SURFACE_DARK : SURFACE_LIGHT)
      for (let h = 0; h < 360; h += 5) {
        for (const s of [0, 0.25, 0.6, 1]) {
          for (const l of [0.05, 0.2, 0.5, 0.8, 0.97]) {
            const raw = rgbToHex(hslToRgb({ h, s, l }))
            const p = deriveAccentPalette(raw, { dark })!
            const label = `hue=${h} s=${s} l=${l} dark=${dark}`
            expect(contrastRatio(rgb(p.accent), surface), `accent ${label}`).toBeGreaterThanOrEqual(
              MIN_CONTRAST_UI - 0.01
            )
            expect(contrastRatio(rgb(p.text), surface), `text ${label}`).toBeGreaterThanOrEqual(
              MIN_CONTRAST_TEXT - 0.01
            )
            expect(contrastRatio(rgb(p.border), surface), `border ${label}`).toBeGreaterThanOrEqual(
              MIN_CONTRAST_BORDER - 0.01
            )
            // Text on the accent fill must itself be legible.
            expect(
              contrastRatio(rgb(p.accent), rgb(p.onAccent)),
              `onAccent ${label}`
            ).toBeGreaterThanOrEqual(MIN_CONTRAST_UI)
          }
        }
      }
    }
  })

  it('never invents a hue from a greyscale OS accent', () => {
    // Windows reports a neutral accent (e.g. #353535) for a greyscale
    // wallpaper. rgbToHsl gives such colours hue 0, so a naive saturation
    // floor would turn a grey desktop into a red UI.
    for (const grey of ['#000000', '#353535', '#808080', '#c0c0c0', '#ffffff']) {
      for (const dark of [true, false]) {
        const p = deriveAccentPalette(grey, { dark })!
        for (const [role, hex] of Object.entries(p)) {
          if (role === 'onAccent') continue
          const { s } = rgbToHsl(rgb(hex))
          expect(s, `${role} from ${grey} (dark=${dark}) must stay neutral`).toBeLessThan(0.05)
        }
      }
    }
  })

  it('still meets contrast floors when the accent is achromatic', () => {
    const surface = rgb(SURFACE_DARK)
    const p = deriveAccentPalette('#353535', { dark: true })!
    expect(contrastRatio(rgb(p.accent), surface)).toBeGreaterThanOrEqual(MIN_CONTRAST_UI - 0.01)
    expect(contrastRatio(rgb(p.text), surface)).toBeGreaterThanOrEqual(MIN_CONTRAST_TEXT - 0.01)
  })

  it('keeps the surface wash subtle so greys stay grey', () => {
    for (let h = 0; h < 360; h += 15) {
      const raw = rgbToHex(hslToRgb({ h, s: 1, l: 0.5 })) // fully saturated worst case
      const p = deriveAccentPalette(raw, { dark: true })!
      const tint = rgbToHsl(rgb(p.surfaceTint))
      expect(tint.s).toBeLessThanOrEqual(0.3)
      // must stay in the same neighbourhood as the untinted #1e1e1e surface
      expect(contrastRatio(rgb(p.surfaceTint), rgb(SURFACE_DARK))).toBeLessThan(1.4)
    }
  })

  it('tintStrength=0 produces an essentially neutral wash', () => {
    const p = deriveAccentPalette('#ff0000', { dark: true, tintStrength: 0 })!
    expect(rgbToHsl(rgb(p.surfaceTint)).s).toBeCloseTo(0, 5)
  })

  it('preserves hue identity: distinct accents stay distinguishable', () => {
    const blue = deriveAccentPalette('#0078d4', { dark: true })!
    const red = deriveAccentPalette('#d40000', { dark: true })!
    const dh = Math.abs(rgbToHsl(rgb(blue.accent)).h - rgbToHsl(rgb(red.accent)).h)
    expect(Math.min(dh, 360 - dh)).toBeGreaterThan(60)
  })
})
