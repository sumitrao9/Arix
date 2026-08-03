import React, { useState, useEffect } from 'react'
import { Save, Trash2, FileText } from 'lucide-react'

interface ScratchpadEntry {
  id: string
  content: string
  timestamp: number
  title: string
}

const STORAGE_KEY = 'arix-scratchpad-entries'

export const QuickScratchpad: React.FC = () => {
  const [entries, setEntries] = useState<ScratchpadEntry[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as ScratchpadEntry[]
        setEntries(parsed)
        if (parsed.length > 0) {
          setActiveId(parsed[0].id)
          setTitle(parsed[0].title)
          setContent(parsed[0].content)
        }
      }
    } catch {
      // ignore corrupt storage
    }
  }, [])

  const persist = (next: ScratchpadEntry[]) => {
    setEntries(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const createNew = () => {
    const id = `scratch-${Date.now()}`
    const entry: ScratchpadEntry = { id, content: '', timestamp: Date.now(), title: '' }
    persist([entry, ...entries])
    setActiveId(id)
    setTitle('')
    setContent('')
  }

  const updateActive = () => {
    if (!activeId) return
    const next = entries.map((e) =>
      e.id === activeId ? { ...e, title, content, timestamp: Date.now() } : e
    )
    persist(next)
  }

  const deleteEntry = (id: string) => {
    const next = entries.filter((e) => e.id !== id)
    persist(next)
    if (activeId === id) {
      setActiveId(next.length > 0 ? next[0].id : null)
      if (next.length > 0) {
        setTitle(next[0].title)
        setContent(next[0].content)
      } else {
        setTitle('')
        setContent('')
      }
    }
  }

  const selectEntry = (id: string) => {
    setActiveId(id)
    const entry = entries.find((e) => e.id === id)
    if (entry) {
      setTitle(entry.title)
      setContent(entry.content)
    }
  }

  const activeEntry = entries.find((e) => e.id === activeId)

  return (
    <div
      style={{
        display: 'flex',
        height: '100%',
        gap: 12,
        minHeight: 120
      }}
    >
      {/* Sidebar list */}
      <div
        style={{
          width: 180,
          borderRight: '1px solid var(--arix-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          flexShrink: 0
        }}
      >
        <button
          onClick={createNew}
          style={{
            padding: '8px 10px',
            background: 'var(--arix-accent)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 11,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <Save size={12} /> New Scratch
        </button>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 2
          }}
        >
          {entries.length === 0 && (
            <div
              style={{
                padding: 12,
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                textAlign: 'center'
              }}
            >
              No scratchpads yet.
            </div>
          )}
          {entries.map((entry) => (
            <button
              key={entry.id}
              onClick={() => selectEntry(entry.id)}
              style={{
                padding: '8px 10px',
                background: activeId === entry.id ? 'var(--arix-bg-hover)' : 'transparent',
                border: 'none',
                borderRadius: 6,
                color:
                  activeId === entry.id ? 'var(--arix-text-primary)' : 'var(--arix-text-secondary)',
                cursor: 'pointer',
                fontSize: 11,
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6
              }}
            >
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  flex: 1
                }}
              >
                <FileText size={10} style={{ marginRight: 6, opacity: 0.6 }} />
                {entry.title || 'Untitled'}
              </span>
              <span
                onClick={(e) => {
                  e.stopPropagation()
                  deleteEntry(entry.id)
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  padding: 2,
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <Trash2 size={10} />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Editor area */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          minWidth: 0
        }}
      >
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value)
          }}
          onBlur={updateActive}
          placeholder="Scratchpad title..."
          style={{
            padding: '8px 10px',
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: '#fff',
            fontSize: 12,
            outline: 'none'
          }}
        />
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onBlur={updateActive}
          placeholder="Type your notes here... auto-saved on blur."
          style={{
            flex: 1,
            padding: 10,
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: '#fff',
            fontSize: 12,
            outline: 'none',
            resize: 'none',
            fontFamily: 'inherit'
          }}
        />
        {activeEntry && (
          <div
            style={{
              fontSize: 10,
              color: 'var(--arix-text-secondary)',
              display: 'flex',
              justifyContent: 'space-between'
            }}
          >
            <span>
              Last saved:{' '}
              {activeEntry.timestamp
                ? new Date(activeEntry.timestamp).toLocaleString()
                : 'Not saved yet'}
            </span>
            <span>
              {entries.length} scratchpad{entries.length !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
