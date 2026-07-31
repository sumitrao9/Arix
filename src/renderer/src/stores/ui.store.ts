import { create } from 'zustand'
import { ModuleName, ThemeMode } from '../../../shared/types'

interface UIState {
  activeModule: ModuleName
  themeMode: ThemeMode
  commandPaletteOpen: boolean
  accentColor: string
  fontSize: number
  activeFilePath: string | null
  activeFileContent: string
  setActiveModule: (module: ModuleName) => void
  setThemeMode: (mode: ThemeMode) => void
  setCommandPaletteOpen: (open: boolean) => void
  setAccentColor: (color: string) => void
  setFontSize: (size: number) => void
  openFile: (path: string, content: string) => void
  updateFileContent: (content: string) => void
}

export const useUIStore = create<UIState>((set) => ({
  activeModule: (localStorage.getItem('arix-active-module') as ModuleName) || 'home',
  themeMode: (localStorage.getItem('arix-theme-id') as ThemeMode) || 'opera-gx',
  commandPaletteOpen: false,
  accentColor: localStorage.getItem('arix-accent') || '#ff003c', // default Opera GX neon red
  fontSize: Number(localStorage.getItem('arix-fontsize')) || 14,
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
  activeFilePath: null,
  activeFileContent:
    '// Welcome to Arix Code Editor\n\nfunction helloWorld() {\n  console.log("Hello from Monaco!");\n}\n',
  openFile: (path, content) =>
    set({ activeFilePath: path, activeFileContent: content, activeModule: 'editor' }),
  updateFileContent: (content) => set({ activeFileContent: content })
}))
