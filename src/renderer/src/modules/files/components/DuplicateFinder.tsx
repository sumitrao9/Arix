import React from 'react'
import { Copy, Trash2, Files } from 'lucide-react'

interface DuplicateFile {
  id: string
  file1: { path: string; name: string; size: number; hash: string }
  file2: { path: string; name: string; size: number; hash: string }
  similarity: number
}

interface DuplicateFinderProps {
  duplicates: DuplicateFile[]
  onSelect: (path: string) => void
  onDelete: (id: string) => void
}

const formatSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

export const DuplicateFinder: React.FC<DuplicateFinderProps> = ({
  duplicates,
  onSelect,
  onDelete
}) => {
  if (duplicates.length === 0) {
    return (
      <div
        style={{
          padding: 16,
          textAlign: 'center',
          color: 'var(--arix-text-secondary)',
          fontSize: 12
        }}
      >
        No duplicates found
      </div>
    )
  }

  return (
    <div style={{ padding: '8px 12px' }}>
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
        Duplicate Files ({duplicates.length})
      </div>
      {duplicates.map((dup) => (
        <div
          key={dup.id}
          style={{
            padding: '8px',
            background: 'rgba(255,255,255,0.02)',
            borderRadius: 6,
            marginBottom: 6,
            border: '1px solid var(--arix-border)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <Files size={10} color="var(--arix-accent)" />
            <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--arix-text-primary)' }}>
              {dup.file1.name}
            </span>
            <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>=</span>
            <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--arix-text-primary)' }}>
              {dup.file2.name}
            </span>
          </div>
          <div
            style={{ display: 'flex', gap: 8, fontSize: 10, color: 'var(--arix-text-secondary)' }}
          >
            <span>{formatSize(dup.file1.size)}</span>
            <span>Hash: {dup.file1.hash.slice(0, 8)}...</span>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            <button
              onClick={() => onSelect(dup.file1.path)}
              style={{
                padding: '3px 8px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: 'var(--arix-text-primary)',
                cursor: 'pointer',
                fontSize: 10
              }}
            >
              Open 1
            </button>
            <button
              onClick={() => onSelect(dup.file2.path)}
              style={{
                padding: '3px 8px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: 'var(--arix-text-primary)',
                cursor: 'pointer',
                fontSize: 10
              }}
            >
              Open 2
            </button>
            <button
              onClick={() => onDelete(dup.id)}
              style={{
                padding: '3px 8px',
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: 4,
                color: 'var(--arix-danger)',
                cursor: 'pointer',
                fontSize: 10,
                marginLeft: 'auto'
              }}
            >
              <Trash2 size={10} />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
