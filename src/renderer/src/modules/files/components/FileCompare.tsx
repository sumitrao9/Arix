import React from 'react'
import { ArrowLeftRight, Check } from 'lucide-react'

interface FileComparison {
  path1: string
  path2: string
  name1: string
  name2: string
  diff?: string
  identical: boolean
}

interface FileCompareProps {
  comparison: FileComparison | null
  onClose: () => void
}

export const FileCompare: React.FC<FileCompareProps> = ({ comparison, onClose }) => {
  if (!comparison) {
    return (
      <div
        style={{
          padding: 16,
          textAlign: 'center',
          color: 'var(--arix-text-secondary)',
          fontSize: 12
        }}
      >
        Select two files to compare
      </div>
    )
  }

  return (
    <div style={{ padding: 12 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
          File Comparison
        </span>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer'
          }}
        >
          <ArrowLeftRight size={14} />
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <div
          style={{
            flex: 1,
            padding: '6px 8px',
            background: 'rgba(0,0,0,0.2)',
            borderRadius: 4,
            fontSize: 11
          }}
        >
          <div style={{ color: 'var(--arix-text-secondary)', fontSize: 9, marginBottom: 2 }}>
            File 1
          </div>
          <div style={{ color: 'var(--arix-text-primary)', wordBreak: 'break-all' }}>
            {comparison.name1}
          </div>
        </div>
        <div
          style={{
            flex: 1,
            padding: '6px 8px',
            background: 'rgba(0,0,0,0.2)',
            borderRadius: 4,
            fontSize: 11
          }}
        >
          <div style={{ color: 'var(--arix-text-secondary)', fontSize: 9, marginBottom: 2 }}>
            File 2
          </div>
          <div style={{ color: 'var(--arix-text-primary)', wordBreak: 'break-all' }}>
            {comparison.name2}
          </div>
        </div>
      </div>

      {comparison.identical ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: 12,
            background: 'rgba(34,197,94,0.1)',
            borderRadius: 6,
            border: '1px solid rgba(34,197,94,0.3)'
          }}
        >
          <Check size={16} color="var(--arix-success)" />
          <span style={{ fontSize: 12, color: 'var(--arix-success)' }}>Files are identical</span>
        </div>
      ) : (
        <div style={{ fontSize: 11 }}>
          <div style={{ color: 'var(--arix-text-secondary)', marginBottom: 4, fontSize: 10 }}>
            Differences:
          </div>
          <pre
            style={{
              background: 'rgba(0,0,0,0.3)',
              padding: 8,
              borderRadius: 4,
              fontSize: 10,
              lineHeight: 1.4,
              color: 'var(--arix-text-primary)',
              overflow: 'auto',
              maxHeight: 200,
              whiteSpace: 'pre-wrap',
              fontFamily: 'monospace',
              margin: 0
            }}
          >
            {comparison.diff || 'No differences found'}
          </pre>
        </div>
      )}
    </div>
  )
}
