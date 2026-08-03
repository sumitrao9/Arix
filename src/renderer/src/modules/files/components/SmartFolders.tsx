import React from 'react'
import { FolderOpen, Filter, Trash2 } from 'lucide-react'
import { SmartFolder } from '../../../../../shared/types'

interface SmartFoldersProps {
  smartFolders: SmartFolder[]
  onSelect: (rule: string) => void
  onDelete: (id: string) => void
}

export const SmartFolders: React.FC<SmartFoldersProps> = ({ smartFolders, onSelect, onDelete }) => {
  if (smartFolders.length === 0) return null

  return (
    <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--arix-border)' }}>
      <div
        style={{
          fontSize: 10,
          fontWeight: 600,
          color: 'var(--arix-text-secondary)',
          marginBottom: 6,
          textTransform: 'uppercase',
          letterSpacing: 0.5
        }}
      >
        Smart Folders
      </div>
      {smartFolders.map((sf) => (
        <div
          key={sf.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '4px 8px',
            borderRadius: 4,
            cursor: 'pointer',
            transition: 'background 0.15s'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <FolderOpen size={12} color="var(--arix-accent)" />
          <span
            style={{ flex: 1, fontSize: 12, color: 'var(--arix-text-primary)', cursor: 'pointer' }}
            onClick={() => onSelect(sf.rule)}
          >
            {sf.name}
          </span>
          <button
            onClick={() => onDelete(sf.id)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              padding: 2,
              display: 'flex'
            }}
          >
            <Trash2 size={10} />
          </button>
        </div>
      ))}
    </div>
  )
}
