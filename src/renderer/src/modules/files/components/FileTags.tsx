import React, { useState } from 'react'
import { Plus, X } from 'lucide-react'

interface FileTagsProps {
  tags: string[]
  onAdd: (tag: string) => void
  onRemove: (tag: string) => void
}

/* eslint-disable no-restricted-syntax -- fixed multi-hue tag palette; hex literals are required here since alpha
   suffixes (`${color}20`/`${color}40`) are appended directly to the string, which only works for hex, not var() */
const TAG_COLORS = [
  '#0a84ff',
  '#a855f7',
  '#ec4899',
  'var(--arix-success)',
  'var(--arix-warning)',
  '#06b6d4',
  'var(--arix-danger)',
  '#8b5cf6',
  '#14b8a6',
  '#f97316'
]
/* eslint-enable no-restricted-syntax */

export const FileTags: React.FC<FileTagsProps> = ({ tags, onAdd, onRemove }) => {
  const [inputOpen, setInputOpen] = useState(false)
  const [inputValue, setInputValue] = useState('')

  const handleAdd = () => {
    const trimmed = inputValue.trim()
    if (trimmed && !tags.includes(trimmed)) {
      onAdd(trimmed)
    }
    setInputValue('')
    setInputOpen(false)
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
      {tags.map((tag) => {
        const color = TAG_COLORS[tag.length % TAG_COLORS.length]
        return (
          <span
            key={tag}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              background: `${color}20`,
              border: `1px solid ${color}40`,
              borderRadius: 10,
              fontSize: 10,
              color: color,
              fontWeight: 500
            }}
          >
            {tag}
            <X
              size={10}
              style={{ cursor: 'pointer', opacity: 0.6 }}
              onClick={() => onRemove(tag)}
            />
          </span>
        )
      })}
      {inputOpen ? (
        <input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAdd()
            if (e.key === 'Escape') setInputOpen(false)
          }}
          onBlur={handleAdd}
          autoFocus
          placeholder="Add tag..."
          style={{
            width: 80,
            padding: '2px 6px',
            background: 'rgba(0,0,0,0.3)',
            border: '1px solid var(--arix-border)',
            borderRadius: 4,
            color: 'var(--arix-text-primary)',
            fontSize: 10,
            outline: 'none'
          }}
        />
      ) : (
        <button
          onClick={() => setInputOpen(true)}
          style={{
            background: 'none',
            border: '1px dashed var(--arix-border)',
            borderRadius: 10,
            padding: '2px 6px',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 2
          }}
        >
          <Plus size={10} /> Tag
        </button>
      )}
    </div>
  )
}
