import { create } from 'zustand'
import { ModuleName, ThemeMode } from '../../../shared/types'

interface UIState {
  activeModule: ModuleName
  themeMode: ThemeMode
  commandPaletteOpen: boolean
  spotlightOpen: boolean
  quickOpenOpen: boolean
  accentColor: string
  fontSize: number
  codeFont: string
  spacingMode: 'compact' | 'cozy' | 'comfortable' | 'spacious'
  fontScale: 'sm' | 'md' | 'lg'
  customShortcuts: Record<string, string>
  activeFilePath: string | null
  activeFileContent: string
  setActiveModule: (module: ModuleName) => void
  setThemeMode: (mode: ThemeMode) => void
  setCommandPaletteOpen: (open: boolean) => void
  setSpotlightOpen: (open: boolean) => void
  setQuickOpenOpen: (open: boolean) => void
  setAccentColor: (color: string) => void
  setFontSize: (size: number) => void
  setCodeFont: (font: string) => void
  setSpacingMode: (mode: 'compact' | 'cozy' | 'comfortable' | 'spacious') => void
  setFontScale: (scale: 'sm' | 'md' | 'lg') => void
  setCustomShortcuts: (shortcuts: Record<string, string>) => void
  openFile: (path: string, content: string) => void
  updateFileContent: (content: string) => void
}

export const useUIStore = create<UIState>((set) => ({
  activeModule: (localStorage.getItem('arix-active-module') as ModuleName) || 'home',
  themeMode: (localStorage.getItem('arix-theme-id') as ThemeMode) || 'opera-gx',
  commandPaletteOpen: false,
  spotlightOpen: false,
  quickOpenOpen: false,
  accentColor: localStorage.getItem('arix-accent') || '#ff003c', // default Opera GX neon red
  fontSize: Number(localStorage.getItem('arix-fontsize')) || 14,
  codeFont: localStorage.getItem('arix-code-font') || "'Fira Code', monospace",
  spacingMode:
    (localStorage.getItem('arix-spacing-mode') as UIState['spacingMode']) || 'comfortable',
  fontScale: (localStorage.getItem('arix-font-scale') as UIState['fontScale']) || 'md',
  customShortcuts: JSON.parse(localStorage.getItem('arix-custom-shortcuts') || '{}'),
  setActiveModule: (module) => {
    localStorage.setItem('arix-active-module', module)
    set({ activeModule: module })
  },
  setThemeMode: (mode) => {
    document.documentElement.setAttribute('data-theme', mode)
    localStorage.setItem('arix-theme-id', mode)
    set({ themeMode: mode })
  },
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setSpotlightOpen: (open) => set({ spotlightOpen: open }),
  setQuickOpenOpen: (open) => set({ quickOpenOpen: open }),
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
