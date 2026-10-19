import React, { useState, useEffect } from 'react'
import { Layout, Save, RotateCcw, Download, Upload, Trash2 } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

interface SavedLayout {
  id: string
  name: string
  layout: any
  createdAt: number
}

export const SavedUILayouts: React.FC = () => {
  const [savedLayouts, setSavedLayouts] = useState<SavedLayout[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('arix-saved-layouts') || '[]')
    } catch {
      return []
    }
  })
  const [layoutName, setLayoutName] = useState('')

  const saveLayout = () => {
    if (!layoutName.trim()) return
    const currentLayout = {
      rightPanelOpen: true,
      bottomPanelOpen: false,
      splitViewOpen: false,
      minimapEnabled: false
    }
    const newLayout: SavedLayout = {
      id: `layout-${Date.now()}`,
      name: layoutName.trim(),
      layout: currentLayout,
      createdAt: Date.now()
    }
    const updated = [...savedLayouts, newLayout]
    setSavedLayouts(updated)
    localStorage.setItem('arix-saved-layouts', JSON.stringify(updated))
    setLayoutName('')
  }

  const loadLayout = (layout: SavedLayout) => {
    window.dispatchEvent(new CustomEvent('arix:restore-layout', { detail: layout.layout }))
  }

  const deleteLayout = (id: string) => {
    const updated = savedLayouts.filter((l) => l.id !== id)
    setSavedLayouts(updated)
    localStorage.setItem('arix-saved-layouts', JSON.stringify(updated))
  }

  const exportLayouts = () => {
    const data = JSON.stringify(savedLayouts, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'arix-layouts.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const importLayouts = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = (ev) => {
        try {
          const imported = JSON.parse(ev.target?.result as string)
          setSavedLayouts(imported)
          localStorage.setItem('arix-saved-layouts', JSON.stringify(imported))
        } catch {}
      }
      reader.readAsText(file)
    }
    input.click()
  }

  return (
    <div style={{ padding: 12 }}>
      <h3
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        <Layout size={14} /> Saved UI Layouts
      </h3>

      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        <input
          value={layoutName}
          onChange={(e) => setLayoutName(e.target.value)}
          placeholder="Layout name..."
          style={{
            flex: 1,
            padding: '6px 10px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--arix-border)',
            borderRadius: 4,
            color: 'var(--arix-text-primary)',
            fontSize: 11,
            outline: 'none'
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') saveLayout()
          }}
        />
        <button
          onClick={saveLayout}
          style={{
            padding: '6px 10px',
            borderRadius: 4,
            fontSize: 10,
            cursor: 'pointer',
            background: 'var(--arix-info)',
            border: 'none',
            color: 'var(--arix-on-accent)',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Save size={10} /> Save
        </button>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        <button
          onClick={exportLayouts}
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
          <Download size={9} /> Export
        </button>
        <button
          onClick={importLayouts}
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
          <Upload size={9} /> Import
        </button>
      </div>

      {savedLayouts.length === 0 ? (
        <div
          style={{
            padding: 16,
            textAlign: 'center',
            color: 'var(--arix-text-secondary)',
            fontSize: 10
          }}
        >
          <Layout size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
          <p>No saved layouts yet</p>
        </div>
      ) : (
        savedLayouts.map((layout) => (
          <div
            key={layout.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              marginBottom: 4
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                {layout.name}
              </div>
              <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                {new Date(layout.createdAt).toLocaleDateString()}
              </div>
            </div>
            <button
              onClick={() => loadLayout(layout)}
              style={{
                padding: '3px 6px',
                borderRadius: 3,
                fontSize: 9,
                cursor: 'pointer',
                background: 'rgba(59,130,238,0.15)',
                border: 'none',
                color: 'var(--arix-info)'
              }}
            >
              Load
            </button>
            <button
              onClick={() => deleteLayout(layout.id)}
              style={{
                padding: '3px 6px',
                borderRadius: 3,
                fontSize: 9,
                cursor: 'pointer',
                background: 'rgba(239,68,68,0.15)',
                border: 'none',
                color: 'var(--arix-danger)'
              }}
            >
              <Trash2 size={8} />
            </button>
          </div>
        ))
      )}
    </div>
  )
}
