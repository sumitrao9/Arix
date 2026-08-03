import React, { useState } from 'react'
import { useWorkspaceStore } from '../../stores/workspace.store'
import { FolderGit2, Plus, Trash2, ChevronDown, GripVertical } from 'lucide-react'

export const WorkspaceSwitcher: React.FC = () => {
  const {
    workspaces,
    activeWorkspaceId,
    isWorkspaceSwitcherOpen,
    switchWorkspace,
    setWorkspaceSwitcherOpen,
    createWorkspace,
    deleteWorkspace
  } = useWorkspaceStore()

  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId)

  const handleCreate = () => {
    if (!newName.trim()) return
    const id = createWorkspace(newName.trim(), '📁')
    switchWorkspace(id)
    setNewName('')
    setShowCreate(false)
  }

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id)
  }

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault()
    setDragOverId(id)
  }

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault()
    const sourceId = e.dataTransfer.getData('text/plain')
    if (sourceId === targetId) return
    const ids = workspaces.map((w) => w.id)
    const srcIdx = ids.indexOf(sourceId)
    const tgtIdx = ids.indexOf(targetId)
    if (srcIdx === -1 || tgtIdx === -1) return
    ids.splice(srcIdx, 1)
    ids.splice(tgtIdx, 0, sourceId)
    const { reorderWorkspaces } = useWorkspaceStore.getState()
    reorderWorkspaces(ids)
    setDragOverId(null)
  }

  const handleDragEnd = () => {
    setDragOverId(null)
  }

  return (
    <div className="arix-workspace-switcher" style={{ position: 'relative' }}>
      {/* Trigger button */}
      <button
        onClick={() => setWorkspaceSwitcherOpen(!isWorkspaceSwitcherOpen)}
        className="arix-workspace-trigger"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: 8,
          color: 'var(--arix-text-primary)',
          cursor: 'pointer',
          fontSize: 12,
          fontWeight: 500,
          transition: 'all 0.15s ease'
        }}
        aria-label="Switch workspace"
      >
        <span style={{ fontSize: 16 }}>{activeWorkspace?.icon || '📋'}</span>
        <span>{activeWorkspace?.name || 'Default'}</span>
        <ChevronDown
          size={12}
          color="var(--arix-text-secondary)"
          style={{
            transform: isWorkspaceSwitcherOpen ? 'rotate(180deg)' : 'rotate(0)',
            transition: 'transform 0.2s ease'
          }}
        />
      </button>

      {/* Dropdown */}
      {isWorkspaceSwitcherOpen && (
        <div
          className="arix-workspace-dropdown"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            minWidth: 220,
            background: 'var(--arix-bg-elevated)',
            border: '1px solid var(--arix-border)',
            borderRadius: 12,
            boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
            backdropFilter: 'blur(16px)',
            zIndex: 9999,
            overflow: 'hidden'
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Workspace list */}
          <div style={{ padding: '8px 4px', maxHeight: 280, overflowY: 'auto' }}>
            {workspaces.map((ws) => (
              <div
                key={ws.id}
                draggable
                onDragStart={(e) => handleDragStart(e, ws.id)}
                onDragOver={(e) => handleDragOver(e, ws.id)}
                onDrop={(e) => handleDrop(e, ws.id)}
                onDragEnd={handleDragEnd}
                onClick={() => {
                  switchWorkspace(ws.id)
                  setWorkspaceSwitcherOpen(false)
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  background:
                    ws.id === activeWorkspaceId
                      ? 'var(--arix-bg-hover)'
                      : 'transparent',
                  border:
                    ws.id === activeWorkspaceId
                      ? '1px solid var(--arix-accent)'
                      : '1px solid transparent',
                  marginBottom: 2,
                  transition: 'all 0.15s ease',
                  opacity: dragOverId === ws.id ? 0.5 : 1
                }}
                onMouseEnter={(e) => {
                  if (ws.id !== activeWorkspaceId) {
                    e.currentTarget.style.background = 'var(--arix-bg-hover)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (ws.id !== activeWorkspaceId) {
                    e.currentTarget.style.background = 'transparent'
                  }
                }}
              >
                <GripVertical size={12} color="var(--arix-text-secondary)" style={{ flexShrink: 0 }} />
                <span style={{ fontSize: 16 }}>{ws.icon}</span>
                <span
                  style={{
                    flex: 1,
                    fontSize: 12,
                    fontWeight: ws.id === activeWorkspaceId ? 600 : 400,
                    color: ws.id === activeWorkspaceId ? 'var(--arix-accent)' : 'var(--arix-text-primary)'
                  }}
                >
                  {ws.name}
                </span>
                {ws.id !== activeWorkspaceId && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteWorkspace(ws.id)
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--arix-text-secondary)',
                      cursor: 'pointer',
                      padding: 2,
                      borderRadius: 4,
                      display: 'flex',
                      alignItems: 'center'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(239,68,68,0.1)'
                      e.currentTarget.style.color = '#ef4444'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent'
                      e.currentTarget.style.color = 'var(--arix-text-secondary)'
                    }}
                    aria-label={`Delete workspace ${ws.name}`}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Create new workspace */}
          {showCreate ? (
            <div
              style={{
                padding: '8px 12px',
                borderTop: '1px solid var(--arix-border)',
                display: 'flex',
                gap: 6
              }}
            >
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Workspace name..."
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreate()
                  if (e.key === 'Escape') setShowCreate(false)
                }}
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12,
                  outline: 'none'
                }}
              />
              <button
                onClick={handleCreate}
                style={{
                  padding: '6px 10px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  borderRadius: 6,
                  color: '#fff',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Create
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowCreate(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                width: '100%',
                padding: '8px 12px',
                background: 'transparent',
                border: 'none',
                borderTop: '1px solid var(--arix-border)',
                color: 'var(--arix-text-secondary)',
                fontSize: 12,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--arix-bg-hover)'
                e.currentTarget.style.color = 'var(--arix-text-primary)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.color = 'var(--arix-text-secondary)'
              }}
            >
              <Plus size={12} />
              New Workspace
            </button>
          )}
        </div>
      )}
    </div>
  )
}
