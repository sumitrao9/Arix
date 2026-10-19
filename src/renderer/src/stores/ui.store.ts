import { create } from 'zustand'
import { ModuleName, ThemeMode } from '../../../shared/types'
import { trackModuleOpen } from '../shell/module-usage'

interface UIState {
  activeModule: ModuleName
  themeMode: ThemeMode
  commandPaletteOpen: boolean
  spotlightOpen: boolean
  accentColor: string
  fontSize: number
  codeFont: string
  spacingMode: 'compact' | 'cozy' | 'comfortable' | 'spacious'
  fontScale: 'sm' | 'md' | 'lg'
  customShortcuts: Record<string, string>
  activeFilePath: string | null
  activeFileContent: string
  pinnedModules: ModuleName[]
  togglePinnedModule: (module: ModuleName) => void
  setActiveModule: (module: ModuleName) => void
  setThemeMode: (mode: ThemeMode) => void
  setCommandPaletteOpen: (open: boolean) => void
  setSpotlightOpen: (open: boolean) => void
  setAccentColor: (color: string) => void
  setFontSize: (size: number) => void
  setCodeFont: (font: string) => void
  setSpacingMode: (mode: 'compact' | 'cozy' | 'comfortable' | 'spacious') => void
  setFontScale: (scale: 'sm' | 'md' | 'lg') => void
  setCustomShortcuts: (shortcuts: Record<string, string>) => void
  openFile: (path: string, content: string) => void
  updateFileContent: (content: string) => void
}

// Earlier builds hardcoded a neon accent that overrode every theme via an
// inline CSS variable, and various test/automation passes left arbitrary
// leftover values behind on top of that. One-time reset to the new default
// (Windows-blue) so the design refresh actually shows correctly — after this
// runs once, explicit user choices in Settings are respected normally.
const DESIGN_V2_FLAG = 'arix-design-v2-migrated'
// Mirrors tokens.css's --arix-accent initial-value — this is the JS-side seed
// for that CSS custom property, so it has to be a literal, not a var() ref.
// eslint-disable-next-line no-restricted-syntax
const DEFAULT_ACCENT = '#0078d4'
let initialAccent = localStorage.getItem('arix-accent') || DEFAULT_ACCENT
if (!localStorage.getItem(DESIGN_V2_FLAG)) {
  initialAccent = DEFAULT_ACCENT
  localStorage.setItem('arix-accent', DEFAULT_ACCENT)
  localStorage.setItem(DESIGN_V2_FLAG, 'true')
}

export const useUIStore = create<UIState>((set) => ({
  activeModule: (localStorage.getItem('arix-active-module') as ModuleName) || 'home',
  themeMode: (localStorage.getItem('arix-theme-id') as ThemeMode) || 'opera-gx',
  commandPaletteOpen: false,
  spotlightOpen: false,
  accentColor: initialAccent,
  fontSize: Number(localStorage.getItem('arix-fontsize')) || 14,
  codeFont: localStorage.getItem('arix-code-font') || "'Fira Code', monospace",
  spacingMode:
    (localStorage.getItem('arix-spacing-mode') as UIState['spacingMode']) || 'comfortable',
  fontScale: (localStorage.getItem('arix-font-scale') as UIState['fontScale']) || 'md',
  customShortcuts: JSON.parse(localStorage.getItem('arix-custom-shortcuts') || '{}'),
  pinnedModules: (() => {
    try {
      return JSON.parse(localStorage.getItem('arix-pinned-modules') || '["home","leads"]')
    } catch {
      return ['home', 'leads']
    }
  })(),
  togglePinnedModule: (module) => {
    set((state) => {
      const next = state.pinnedModules.includes(module)
        ? state.pinnedModules.filter((m) => m !== module)
        : [...state.pinnedModules, module]
      localStorage.setItem('arix-pinned-modules', JSON.stringify(next))
      return { pinnedModules: next }
    })
  },
  setActiveModule: (module) => {
    localStorage.setItem('arix-active-module', module)
    // Feeds the sidebar's adaptive "Frequent" section.
    trackModuleOpen(module)
    set({ activeModule: module })
  },
  setThemeMode: (mode) => {
    document.documentElement.setAttribute('data-theme', mode)
    localStorage.setItem('arix-theme-id', mode)
    set({ themeMode: mode })
  },
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setSpotlightOpen: (open) => set({ spotlightOpen: open }),
  setAccentColor: (color) => {
    document.documentElement.style.setProperty('--arix-accent', color)
    localStorage.setItem('arix-accent', color)
    set({ accentColor: color })
  },
  setFontSize: (size) => {
    document.documentElement.style.setProperty('--arix-font-size', `${size}px`)
    localStorage.setItem('arix-fontsize', size.toString())
    set({ fontSize: size })
  },
  setCodeFont: (font) => {
    document.documentElement.style.setProperty('--arix-code-font', font)
    localStorage.setItem('arix-code-font', font)
    set({ codeFont: font })
  },
  setSpacingMode: (mode) => {
    document.documentElement.setAttribute('data-spacing', mode)
    localStorage.setItem('arix-spacing-mode', mode)
    set({ spacingMode: mode })
  },
  setFontScale: (scale) => {
    document.documentElement.setAttribute('data-font-scale', scale)
    localStorage.setItem('arix-font-scale', scale)
    set({ fontScale: scale })
  },
  setCustomShortcuts: (shortcuts) => {
    localStorage.setItem('arix-custom-shortcuts', JSON.stringify(shortcuts))
    set({ customShortcuts: shortcuts })
  },
  activeFilePath: null,
  activeFileContent:
    '// Welcome to Arix Code Editor\n\nfunction helloWorld() {\n  console.log("Hello from Monaco!");\n}\n',
  openFile: (path, content) =>
    set({ activeFilePath: path, activeFileContent: content, activeModule: 'editor' }),
  updateFileContent: (content) => set({ activeFileContent: content })
}))
