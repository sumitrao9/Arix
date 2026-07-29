import { create } from 'zustand';
import { ModuleName, ThemeMode } from '../../../shared/types';

interface UIState {
  activeModule: ModuleName;
  themeMode: ThemeMode;
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  setActiveModule: (module: ModuleName) => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleSidebar: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeModule: 'home',
  themeMode: 'dark',
  sidebarCollapsed: false,
  commandPaletteOpen: false,
  setActiveModule: (module) => set({ activeModule: module }),
  setThemeMode: (mode) => {
    document.documentElement.setAttribute('data-theme', mode);
    localStorage.setItem('arix-theme', mode);
    set({ themeMode: mode });
  },
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
}));
