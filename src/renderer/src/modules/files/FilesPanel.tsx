import React, { useEffect, useState } from 'react'
import { ipc } from '../../lib/ipc'
import { useUIStore } from '../../stores/ui.store'
import { Folder, File, ArrowLeft, HardDrive } from 'lucide-react'
import { HoverPreview } from '../feedback/HoverPreview'
import { EmptyState } from '../../components/shared/EmptyState'

export const FilesPanel: React.FC = () => {
  const openFile = useUIStore((s) => s.openFile)
  const [currentPath, setCurrentPath] = useState<string>('~')
  const [entries, setEntries] = useState<any[]>([])

  const loadDirectory = () => {
    ipc
      .listDirectory(currentPath)
      .then((data) => {
        setEntries(data)
      })
      .catch(console.error)
  }

  useEffect(() => {
    loadDirectory()
  }, [currentPath])

  const goUp = () => {
    if (currentPath === '~') return
    const parts = currentPath.split(/[/\\]/)
    if (parts.length > 1) {
      parts.pop()
      const parent = parts.join('/') || '/'
      setCurrentPath(parent)
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background:
          'linear-gradient(to bottom, var(--arix-surface-tint) 0%, var(--arix-bg-2) 100%)',
        color: 'var(--arix-text-primary)',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      <div style={{ padding: '24px 24px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <HardDrive size={20} color="var(--arix-accent)" />
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>File Explorer</h1>
      </div>

      <div style={{ padding: '0 24px 16px', display: 'flex', gap: 8 }}>
        {currentPath !== '~' && (
          <button
            onClick={goUp}
            style={{
              padding: '8px 12px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Go up a directory"
          >
            <ArrowLeft size={16} />
          </button>
        )}
        <input
          value={currentPath}
          onChange={(e) => setCurrentPath(e.target.value)}
          style={{
            flex: 1,
            padding: '8px 12px',
            background: 'rgba(0,0,0,0.3)',
            border: '1px solid var(--arix-border)',
            color: '#fff',
            borderRadius: 8,
            fontSize: 13,
            outline: 'none'
          }}
        />
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 24px 24px' }}>
        <div
          style={{
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 10,
            overflow: 'hidden'
          }}
        >
          {entries.length > 0 ? (
            entries.map((entry) => (
              <div
                key={entry.path}
                onClick={async () => {
                  if (entry.isDirectory) {
                    setCurrentPath(entry.path)
                  } else {
                    try {
                      const content = await (window as any).arix.readFile(entry.path)
                      openFile(entry.path, content)
                    } catch (e) {
                      console.error('Failed to read file', e)
                    }
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 16px',
                  cursor: 'pointer',
                  borderBottom: '1px solid rgba(255,255,255,0.02)',
                  transition: 'background 0.15s ease'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                {entry.isDirectory ? (
                  <Folder size={16} color="var(--arix-accent)" />
                ) : (
                  <File size={16} color="var(--arix-text-secondary)" />
                )}
                <span style={{ fontSize: 13, fontWeight: 500 }}>
                  {entry.isDirectory ? (
                    entry.name
                  ) : (
                    <HoverPreview
                      filePath={entry.path}
                      fileName={entry.name}
                      mimeType={entry.mimeType || 'application/octet-stream'}
                    >
                      {entry.name}
                    </HoverPreview>
                  )}
                </span>
              </div>
            ))
          ) : (
            <EmptyState
              title="This directory is empty"
              description="No files or folders found here."
              icon={<HardDrive size={32} />}
            />
          )}
        </div>
      </div>
    </div>
  )
}
