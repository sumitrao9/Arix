import { create } from 'zustand'

export type WidgetType =
  | 'clock'
  | 'calendar'
  | 'weather'
  | 'notes'
  | 'sticky-notes'
  | 'calculator'
  | 'system-monitor'
  | 'cpu'
  | 'ram'
  | 'disk'
  | 'network'
  | 'downloads'
  | 'recent-activity'
  | 'git'
  | 'timer'
  | 'pomodoro'
  | 'world-clock'
  | 'quick-launch'
  | 'music'
  | 'custom'

export interface WidgetInstance {
  id: string
  type: WidgetType
  title: string
  gridPosition: { x: number; y: number }
  gridSize: { w: number; h: number }
  config: Record<string, any>
  collapsed: boolean
}

interface WidgetsState {
  widgets: WidgetInstance[]
  availableWidgets: WidgetType[]
  addWidget: (type: WidgetType, config?: Record<string, any>) => void
  removeWidget: (id: string) => void
  updateWidget: (id: string, updates: Partial<WidgetInstance>) => void
  reorderWidgets: (widgets: WidgetInstance[]) => void
  loadLayout: () => void
  saveLayout: (widgets: WidgetInstance[]) => void
}

const DEFAULT_WIDGET_TYPES: WidgetType[] = [
  'clock',
  'calendar',
  'weather',
  'notes',
  'calculator',
  'system-monitor',
  'cpu',
  'ram',
  'disk',
  'network',
  'downloads',
  'recent-activity',
  'git',
  'timer',
  'pomodoro',
  'world-clock',
  'quick-launch',
  'music'
]

const DEFAULT_LAYOUT: WidgetInstance[] = [
  {
    id: 'w-clock',
    type: 'clock',
    title: 'Clock',
    gridPosition: { x: 0, y: 0 },
    gridSize: { w: 3, h: 3 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-weather',
    type: 'weather',
    title: 'Weather',
    gridPosition: { x: 3, y: 0 },
    gridSize: { w: 3, h: 3 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-calendar',
    type: 'calendar',
    title: 'Calendar',
    gridPosition: { x: 0, y: 3 },
    gridSize: { w: 6, h: 6 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-calculator',
    type: 'calculator',
    title: 'Calculator',
    gridPosition: { x: 6, y: 3 },
    gridSize: { w: 3, h: 5 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-system',
    type: 'system-monitor',
    title: 'System Monitor',
    gridPosition: { x: 9, y: 3 },
    gridSize: { w: 3, h: 5 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-timer',
    type: 'timer',
    title: 'Timer',
    gridPosition: { x: 6, y: 8 },
    gridSize: { w: 3, h: 3 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-pomodoro',
    type: 'pomodoro',
    title: 'Pomodoro',
    gridPosition: { x: 9, y: 8 },
    gridSize: { w: 3, h: 3 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-worldclock',
    type: 'world-clock',
    title: 'World Clock',
    gridPosition: { x: 6, y: 11 },
    gridSize: { w: 6, h: 4 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-downloads',
    type: 'downloads',
    title: 'Downloads',
    gridPosition: { x: 0, y: 9 },
    gridSize: { w: 6, h: 4 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-git',
    type: 'git',
    title: 'Git',
    gridPosition: { x: 6, y: 0 },
    gridSize: { w: 3, h: 3 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-activity',
    type: 'recent-activity',
    title: 'Recent Activity',
    gridPosition: { x: 0, y: 13 },
    gridSize: { w: 12, h: 4 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-notes',
    type: 'notes',
    title: 'Notes',
    gridPosition: { x: 9, y: 0 },
    gridSize: { w: 3, h: 3 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-music',
    type: 'music',
    title: 'Music',
    gridPosition: { x: 0, y: 17 },
    gridSize: { w: 12, h: 3 },
    config: {},
    collapsed: false
  },
  {
    id: 'w-quicklaunch',
    type: 'quick-launch',
    title: 'Quick Launch',
    gridPosition: { x: 9, y: 11 },
    gridSize: { w: 3, h: 4 },
    config: {},
    collapsed: false
  }
]

export const useWidgetsStore = create<WidgetsState>((set, get) => ({
  widgets: DEFAULT_LAYOUT,
  availableWidgets: DEFAULT_WIDGET_TYPES,

  addWidget: (type, config = {}) => {
    const widgetTitles: Record<WidgetType, string> = {
      clock: 'Clock',
      calendar: 'Calendar',
      weather: 'Weather',
      notes: 'Notes',
      'sticky-notes': 'Sticky Notes',
      calculator: 'Calculator',
      'system-monitor': 'System Monitor',
      cpu: 'CPU',
      ram: 'RAM',
      disk: 'Disk',
      network: 'Network',
      downloads: 'Downloads',
      'recent-activity': 'Recent Activity',
      git: 'Git',
      timer: 'Timer',
      pomodoro: 'Pomodoro',
      'world-clock': 'World Clock',
      'quick-launch': 'Quick Launch',
      music: 'Music',
      custom: 'Custom Widget'
    }
    const newWidget: WidgetInstance = {
      id: `w-${type}-${Date.now()}`,
      type,
      title: widgetTitles[type] || type,
      gridPosition: { x: 0, y: 0 },
      gridSize: { w: 3, h: 3 },
      config,
      collapsed: false
    }
    set((state) => ({
      widgets: [...state.widgets, newWidget]
    }))
    get().saveLayout([...get().widgets, newWidget])
  },

  removeWidget: (id) => {
    set((state) => ({
      widgets: state.widgets.filter((w) => w.id !== id)
    }))
    get().saveLayout(get().widgets.filter((w) => w.id !== id))
  },

  updateWidget: (id, updates) => {
    set((state) => ({
      widgets: state.widgets.map((w) => (w.id === id ? { ...w, ...updates } : w))
    }))
  },

  reorderWidgets: (widgets) => {
    set({ widgets })
    get().saveLayout(widgets)
  },

  loadLayout: () => {
    try {
      const saved = localStorage.getItem('arix-widgets-layout-v2')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          set({ widgets: parsed })
          return
        }
      }
    } catch (e) {
      console.error('Failed to load widgets layout:', e)
    }
    set({ widgets: DEFAULT_LAYOUT })
  },

  saveLayout: (widgets) => {
    localStorage.setItem('arix-widgets-layout-v2', JSON.stringify(widgets))
  }
}))
