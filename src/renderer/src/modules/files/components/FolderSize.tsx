import React from 'react'
import { HardDrive, Folder } from 'lucide-react'

interface FolderSizeProps {
  path: string
  size: number
  loading: boolean
}

const formatSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

export const FolderSize: React.FC<FolderSizeProps> = ({ path, size, loading }) => {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px' }}>
      <Folder size={12} color="var(--arix-accent)" />
      <span
        style={{
          flex: 1,
          fontSize: 11,
          color: 'var(--arix-text-primary)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}
      >
        {path}
      </span>
      {loading ? (
        <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Calculating...</span>
      ) : (
        <span
          style={{ fontSize: 10, color: 'var(--arix-text-secondary)', fontFamily: 'monospace' }}
        >
          {formatSize(size)}
        </span>
      )}
    </div>
  )
}
