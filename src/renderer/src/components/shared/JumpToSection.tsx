import React, { useState, useEffect, useRef } from 'react'
import { ChevronRight, Search, X } from 'lucide-react'

interface Section {
  id: string
  label: string
  icon?: React.ReactNode
}

interface JumpToSectionProps {
  sections: Section[]
  onJump: (sectionId: string) => void
}

export const JumpToSection: React.FC<JumpToSectionProps> = ({ sections, onJump }) => {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setIsOpen(true)
      }
      if (e.key === 'Escape') {
        setIsOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filtered =
    query.trim() === ''
      ? sections
      : sections.filter((s) => s.label.toLowerCase().includes(query.toLowerCase()))

  if (!isOpen) {
    return (
      <div ref={containerRef} style={{ position: 'relative' }}>
        <button
          onClick={() => setIsOpen(true)}
          style={{
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            borderRadius: 4,
            padding: '2px 8px',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 9,
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <ChevronRight size={9} /> Jump to section
          <span
            style={{
              fontSize: 8,
              background: 'rgba(255,255,255,0.06)',
              padding: '1px 3px',
              borderRadius: 2
            }}
          >
            Ctrl+K
          </span>
        </button>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        top: '100%',
        left: 0,
        width: 280,
        background: 'var(--arix-bg-surface)',
        border: '1px solid var(--arix-border)',
        borderRadius: 8,
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        zIndex: 1000,
        overflow: 'hidden'
      }}
    >
      <div
        style={{
          padding: '8px 12px',
          borderBottom: '1px solid var(--arix-border)',
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        <Search size={12} color="var(--arix-text-secondary)" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Jump to section..."
          style={{
            flex: 1,
            padding: '4px 8px',
            background: 'transparent',
            border: 'none',
            color: '#fff',
            fontSize: 11,
            outline: 'none'
          }}
        />
        <button
          onClick={() => {
            setIsOpen(false)
            setQuery('')
          }}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            padding: 2
          }}
        >
          <X size={10} />
        </button>
      </div>
      <div style={{ maxHeight: 300, overflowY: 'auto', padding: 4 }}>
        {filtered.length === 0 && (
          <div
            style={{
              padding: 12,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 10
            }}
          >
            No sections found
          </div>
        )}
        {filtered.map((section) => (
          <div
            key={section.id}
            onClick={() => {
              onJump(section.id)
              setIsOpen(false)
              setQuery('')
            }}
            style={{
              padding: '6px 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              borderRadius: 4,
              transition: 'background 0.1s'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            {section.icon && <span>{section.icon}</span>}
            <span style={{ fontSize: 11, color: '#fff' }}>{section.label}</span>
            <ChevronRight
              size={9}
              color="var(--arix-text-secondary)"
              style={{ marginLeft: 'auto' }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
