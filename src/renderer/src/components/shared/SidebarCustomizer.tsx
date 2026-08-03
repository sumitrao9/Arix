import React, { useState, useEffect } from 'react'
import {
  Sidebar,
  Layout,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Trash2,
  Save,
  RotateCcw
} from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

interface SidebarGroup {
  id: string
  label: string
  visible: boolean
  icon: string
}

const DEFAULT_GROUPS: SidebarGroup[] = [
  { id: 'outreach', label: 'OUTREACH', visible: true, icon: 'outreach' },
  { id: 'pipeline', label: 'PIPELINE', visible: true, icon: 'pipeline' },
  { id: 'workspace', label: 'WORKSPACE', visible: true, icon: 'workspace' },
  { id: 'utilities', label: 'UTILITIES', visible: true, icon: 'utilities' }
]

export const SidebarCustomizer: React.FC = () => {
  const [groups, setGroups] = useState<SidebarGroup[]>(DEFAULT_GROUPS)
  const [customGroup, setCustomGroup] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('arix-sidebar-groups')
      if (stored) setGroups(JSON.parse(stored))
    } catch {}
  }, [])

  const toggleGroup = (id: string) => {
    setGroups(groups.map((g) => (g.id === id ? { ...g, visible: !g.visible } : g)))
  }

  const addGroup = () => {
    if (!customGroup.trim()) return
    setGroups([
      ...groups,
      {
        id: customGroup.toLowerCase().replace(/\s+/g, '-'),
        label: customGroup.trim(),
        visible: true,
        icon: 'custom'
      }
    ])
    setCustomGroup('')
  }

  const removeGroup = (id: string) => {
    setGroups(groups.filter((g) => g.id !== id))
  }

  const handleSave = () => {
    localStorage.setItem('arix-sidebar-groups', JSON.stringify(groups))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleReset = () => {
    setGroups(DEFAULT_GROUPS)
    localStorage.removeItem('arix-sidebar-groups')
  }

  return (
    <div style={{ padding: 12 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12
        }}
      >
        <h3
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <Sidebar size={14} /> Sidebar Customization
        </h3>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={handleReset}
            style={{
              padding: '4px 8px',
              borderRadius: 4,
              fontSize: 9,
              cursor: 'pointer',
              background: 'transparent',
              border: '1px solid var(--arix-border)',
              color: 'var(--arix-text-secondary)',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <RotateCcw size={9} /> Reset
          </button>
          <button
            onClick={handleSave}
            style={{
              padding: '4px 8px',
              borderRadius: 4,
              fontSize: 9,
              cursor: 'pointer',
              background: '#3b82f6',
              border: 'none',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <Save size={9} /> {saved ? 'Saved!' : 'Save'}
          </button>
        </div>
      </div>

      {groups.map((group) => (
        <div
          key={group.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 12px',
            background: 'var(--arix-bg-surface)',
            borderRadius: 6,
            marginBottom: 4,
            border: '1px solid var(--arix-border)'
          }}
        >
          <GripVertical size={12} color="var(--arix-text-secondary)" style={{ cursor: 'grab' }} />
          <Sidebar
            size={12}
            color={group.visible ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'}
          />
          <span
            style={{
              flex: 1,
              fontSize: 11,
              color: group.visible ? '#fff' : 'var(--arix-text-secondary)',
              fontWeight: group.visible ? 600 : 400
            }}
          >
            {group.label}
          </span>
          <button
            onClick={() => toggleGroup(group.id)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: 2,
              color: group.visible ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'
            }}
          >
            {group.visible ? <Eye size={12} /> : <EyeOff size={12} />}
          </button>
          <button
            onClick={() => removeGroup(group.id)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: 2,
              color: 'var(--arix-text-secondary)'
            }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      ))}

      <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
        <input
          value={customGroup}
          onChange={(e) => setCustomGroup(e.target.value)}
          placeholder="New group name..."
          style={{
            flex: 1,
            padding: '6px 10px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--arix-border)',
            borderRadius: 4,
            color: '#fff',
            fontSize: 11,
            outline: 'none'
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') addGroup()
          }}
        />
        <button
          onClick={addGroup}
          style={{
            padding: '6px 10px',
            borderRadius: 4,
            fontSize: 10,
            cursor: 'pointer',
            background: 'rgba(59,130,238,0.15)',
            border: '1px solid rgba(59,130,238,0.3)',
            color: '#3b82f6',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Plus size={10} /> Add
        </button>
      </div>
    </div>
  )
}
