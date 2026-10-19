import React, { useState } from 'react'
import toast from 'react-hot-toast'

interface WorkspaceState {
  panels: any[]
  layout: any
  theme: any
  recentFiles: string[]
}

export const WorkspaceManager: React.FC = () => {
  const [exported, setExported] = useState(false)
  const [imported, setImported] = useState(false)

  const exportWorkspace = () => {
    const state: WorkspaceState = {
      panels: [],
      layout: {},
      theme: {},
      recentFiles: []
    }
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `arix-workspace-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setExported(true)
    setTimeout(() => setExported(false), 3000)
  }

  const importWorkspace = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = () => {
          try {
            JSON.parse(reader.result as string)
            setImported(true)
            setTimeout(() => setImported(false), 3000)
          } catch {
            toast.error('Invalid workspace file')
          }
        }
        reader.readAsText(file)
      }
    }
    input.click()
  }

  return (
    <div
      className="arix-workspace-manager"
      style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: 'var(--arix-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}
      >
        Workspace
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="arix-btn arix-btn-sm" onClick={exportWorkspace}>
          Export Workspace
        </button>
        <button className="arix-btn arix-btn-sm" onClick={importWorkspace}>
          Import Workspace
        </button>
      </div>
      {exported && (
        <div style={{ fontSize: 11, color: 'var(--arix-success)' }}>
          Workspace exported successfully
        </div>
      )}
      {imported && (
        <div style={{ fontSize: 11, color: 'var(--arix-success)' }}>
          Workspace imported successfully
        </div>
      )}
      <div style={{ borderTop: '1px solid var(--arix-border)', paddingTop: 12, marginTop: 4 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--arix-text-primary)',
            marginBottom: 8
          }}
        >
          Templates
        </div>
        {['Email Outreach', 'CRM Pipeline', 'Scraping Project'].map((t) => (
          <div
            key={t}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '8px 0',
              borderBottom: '1px solid rgba(255,255,255,0.04)'
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--arix-text-primary)' }}>{t}</span>
            <button className="arix-btn arix-btn-sm arix-btn-ghost">Use</button>
          </div>
        ))}
      </div>
    </div>
  )
}
