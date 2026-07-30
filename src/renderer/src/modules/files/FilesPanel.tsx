import React, { useEffect, useState } from 'react'
import { ipc } from '../../lib/ipc'
import { Tree } from 'react-arborist'
import { useUIStore } from '../../stores/ui.store'

export const FilesPanel: React.FC = () => {
  const openFile = useUIStore((s) => s.openFile)
  const [currentPath, setCurrentPath] = useState<string>('~')
  const [entries, setEntries] = useState<any[]>([])

  useEffect(() => {
    ipc
      .listDirectory(currentPath)
      .then((data) => {
        const formatted = data.map((e) => ({
          id: e.path,
          name: e.name,
          children: e.isDirectory ? [] : null
        }))
        setEntries(formatted)
      })
      .catch(console.error)
  }, [currentPath])

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--arix-bg)'
      }}
    >
      <div style={{ padding: '16px 24px 0', color: 'var(--arix-text-primary)' }}>
        <h2>Files</h2>
      </div>
      <div style={{ padding: '0 24px 16px' }}>
        <input
          value={currentPath}
          onChange={(e) => setCurrentPath(e.target.value)}
          style={{
            width: '100%',
            padding: 8,
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            color: 'var(--arix-text-primary)',
            borderRadius: 4
          }}
        />
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: '0 24px' }}>
        <Tree
          data={entries}
          openByDefault={false}
          width="100%"
          height={600}
          indent={24}
          rowHeight={32}
        >
          {({ node, style }) => (
            <div
              style={{
                ...style,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                color: 'var(--arix-text-primary)',
                cursor: 'pointer'
              }}
              onClick={async () => {
                if (node.isInternal) {
                  node.toggle()
                  setCurrentPath(node.id)
                } else {
                  try {
                    const content = await (window as any).arix.readFile(node.id)
                    openFile(node.id, content)
                  } catch (e) {
                    console.error('Failed to read file', e)
                  }
                }
              }}
            >
              <span>{node.isLeaf ? '📄' : node.isOpen ? '📂' : '📁'}</span>
              <span>{node.data.name}</span>
            </div>
          )}
        </Tree>
      </div>
    </div>
  )
}
