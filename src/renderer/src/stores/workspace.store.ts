import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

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
  rolePresets: Record<string, string[]> // role -> [workspaceId, ...]
  createWorkspace: (name: string, icon: string) => string
  deleteWorkspace: (id: string) => void
  switchWorkspace: (id: string) => void
  updateWorkspaceLayout: (id: string, layout: string) => void
  setActiveWorkspaceId: (id: string) => void
  setWorkspaceSwitcherOpen: (open: boolean) => void
  reorderWorkspaces: (ids: string[]) => void
  assignRolePreset: (role: string, workspaceIds: string[]) => void
  getRolePreset: (role: string) => string[]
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

// Legacy pre-persist storage keys (single-key per field). Read once at store
// creation so a user's existing workspaces survive the migration.
const LEGACY_WORKSPACES_KEY = 'arix-workspaces'
const LEGACY_ACTIVE_KEY = 'arix-active-workspace'
const LEGACY_ROLE_KEY = 'arix-role-presets'

function readLegacyInitial(): {
  workspaces: Workspace[]
  activeWorkspaceId: string
  rolePresets: Record<string, string[]>
} {
  let workspaces: Workspace[] = DEFAULT_WORKSPACES
  try {
    const raw = localStorage.getItem(LEGACY_WORKSPACES_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) workspaces = parsed
    }
  } catch {
    /* fall back to defaults */
  }
  let rolePresets: Record<string, string[]> = {}
  try {
    const raw = localStorage.getItem(LEGACY_ROLE_KEY)
    if (raw) rolePresets = JSON.parse(raw)
  } catch {
    /* fall back to empty */
  }
  return {
    workspaces,
    activeWorkspaceId: localStorage.getItem(LEGACY_ACTIVE_KEY) || 'ws-default',
    rolePresets
  }
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      ...readLegacyInitial(),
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
        return id
      },

      deleteWorkspace: (id) => {
        const workspace = get().workspaces.find((w) => w.id === id)
        if (workspace?.isDefault) return
        set((state) => ({
          workspaces: state.workspaces.filter((w) => w.id !== id)
        }))
        if (get().activeWorkspaceId === id) {
          const defaultWs = get().workspaces.find((w) => w.isDefault)
          if (defaultWs) {
            get().switchWorkspace(defaultWs.id)
          }
        }
      },

      switchWorkspace: (id) => {
        set({ activeWorkspaceId: id })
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
          workspaces: state.workspaces.map((w) => (w.id === id ? { ...w, layout } : w))
        }))
      },

      setActiveWorkspaceId: (id) => {
        set({ activeWorkspaceId: id })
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
      },

      assignRolePreset: (role, workspaceIds) => {
        const next = { ...get().rolePresets, [role]: workspaceIds }
        set({ rolePresets: next })
      },

      getRolePreset: (role) => {
        return get().rolePresets[role] || []
      }
    }),
    {
      name: 'arix-workspace-store',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (state) => ({
        workspaces: state.workspaces,
        activeWorkspaceId: state.activeWorkspaceId,
        rolePresets: state.rolePresets
      })
    }
  )
)
