import { create } from 'zustand'

export interface Workspace {
  id: string
  name: string
  icon: string
  layout: string // JSON string of dockview layout
  createdAt: number
  isDefault: boolean
}

interface WorkspaceState {
  workspaces: Workspace[]
  activeWorkspaceId: string
  isWorkspaceSwitcherOpen: boolean
  createWorkspace: (name: string, icon: string) => string
  deleteWorkspace: (id: string) => void
  switchWorkspace: (id: string) => void
  updateWorkspaceLayout: (id: string, layout: string) => void
  setActiveWorkspaceId: (id: string) => void
  setWorkspaceSwitcherOpen: (open: boolean) => void
  reorderWorkspaces: (ids: string[]) => void
}

const DEFAULT_WORKSPACES: Workspace[] = [
  {
    id: 'ws-default',
    name: 'Default',
    icon: '📋',
    layout: '',
    createdAt: Date.now(),
    isDefault: true
  },
  {
    id: 'ws-sales',
    name: 'Sales CRM',
    icon: '📈',
    layout: '',
    createdAt: Date.now() + 1,
    isDefault: false
  },
  {
    id: 'ws-research',
    name: 'Research',
    icon: '🔬',
    layout: '',
    createdAt: Date.now() + 2,
    isDefault: false
  },
  {
    id: 'ws-automation',
    name: 'Automation',
    icon: '⚡',
    layout: '',
    createdAt: Date.now() + 3,
    isDefault: false
  }
]

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspaces: DEFAULT_WORKSPACES,
  activeWorkspaceId: (localStorage.getItem('arix-active-workspace') as string) || 'ws-default',
  isWorkspaceSwitcherOpen: false,

  createWorkspace: (name, icon) => {
    const id = `ws-${Date.now()}`
    const workspace: Workspace = {
      id,
      name,
      icon,
      layout: '',
      createdAt: Date.now(),
      isDefault: false
    }
    set((state) => ({ workspaces: [...state.workspaces, workspace] }))
    localStorage.setItem('arix-workspaces', JSON.stringify(get().workspaces))
    return id
  },

  deleteWorkspace: (id) => {
    const workspace = get().workspaces.find((w) => w.id === id)
    if (workspace?.isDefault) return
    set((state) => ({
      workspaces: state.workspaces.filter((w) => w.id !== id)
    }))
    localStorage.setItem('arix-workspaces', JSON.stringify(get().workspaces))
    if (get().activeWorkspaceId === id) {
      const defaultWs = get().workspaces.find((w) => w.isDefault)
      if (defaultWs) {
        get().switchWorkspace(defaultWs.id)
      }
    }
  },

  switchWorkspace: (id) => {
    set({ activeWorkspaceId: id })
    localStorage.setItem('arix-active-workspace', id)
    const workspace = get().workspaces.find((w) => w.id === id)
    if (workspace?.layout) {
      try {
        const parsed = JSON.parse(workspace.layout)
        window.dispatchEvent(new CustomEvent('arix:restore-layout', { detail: parsed }))
      } catch {}
    } else {
      window.dispatchEvent(new CustomEvent('arix:reset-layout'))
    }
  },

  updateWorkspaceLayout: (id, layout) => {
    set((state) => ({
      workspaces: state.workspaces.map((w) =>
        w.id === id ? { ...w, layout } : w
      )
    }))
    localStorage.setItem('arix-workspaces', JSON.stringify(get().workspaces))
  },

  setActiveWorkspaceId: (id) => {
    set({ activeWorkspaceId: id })
    localStorage.setItem('arix-active-workspace', id)
  },

  setWorkspaceSwitcherOpen: (open) => {
    set({ isWorkspaceSwitcherOpen: open })
  },

  reorderWorkspaces: (ids) => {
    const current = get().workspaces
    const reordered = ids
      .map((id) => current.find((w) => w.id === id))
      .filter(Boolean) as Workspace[]
    set({ workspaces: reordered })
    localStorage.setItem('arix-workspaces', JSON.stringify(reordered))
  }
}))
