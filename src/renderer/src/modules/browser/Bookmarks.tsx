import React, { useState } from 'react'
import { useBrowserStore } from './BrowserStore'
import { Trash, Search, Plus } from 'lucide-react'
import toast from 'react-hot-toast'

interface BookmarksProps {
  onSelectUrl: (url: string) => void
}

export const Bookmarks: React.FC<BookmarksProps> = ({ onSelectUrl }) => {
  const { bookmarks, addBookmark, removeBookmark } = useBrowserStore()
  const [search, setSearch] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newUrl.trim()) return

    let formattedUrl = newUrl.trim()
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = 'https://' + formattedUrl
    }

    const title = newTitle.trim() || formattedUrl
    addBookmark(formattedUrl, title)
    toast.success('Bookmark added!')
    setNewTitle('')
    setNewUrl('')
    setShowAddForm(false)
  }

  const filtered = bookmarks.filter(
    (b) =>
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.url.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 10 }}>
      {/* Search and Add controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '4px 0' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            padding: '4px 8px',
            gap: 6
          }}
        >
          <Search size={12} color="var(--arix-text-secondary)" />
          <input
            type="text"
            placeholder="Search bookmarks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fff',
              outline: 'none',
              fontSize: 11,
              width: '100%'
            }}
          />
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          style={{
            width: '100%',
            padding: '6px 0',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--arix-border)',
            color: 'var(--arix-text-primary)',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 10,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4
          }}
        >
          <Plus size={10} /> {showAddForm ? 'Cancel' : 'Add Bookmark'}
        </button>
      </div>

      {/* Manual Add Form */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          style={{
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            padding: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 8
          }}
        >
          <input
            type="text"
            placeholder="Title (optional)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            style={{
              padding: '6px 10px',
              background: 'rgba(0,0,0,0.2)',
              border: '1px solid var(--arix-border)',
              color: '#fff',
              borderRadius: 6,
              fontSize: 10,
              outline: 'none'
            }}
          />
          <input
            type="text"
            placeholder="URL (e.g. google.com)"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            required
            style={{
              padding: '6px 10px',
              background: 'rgba(0,0,0,0.2)',
              border: '1px solid var(--arix-border)',
              color: '#fff',
              borderRadius: 6,
              fontSize: 10,
              outline: 'none'
            }}
          />
          <button
            type="submit"
            style={{
              padding: '6px 0',
              background: 'var(--arix-accent)',
              border: 'none',
              color: '#fff',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 10,
              fontWeight: 600
            }}
          >
            Save Bookmark
          </button>
        </form>
      )}

      {/* Bookmarks List */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {filtered.length === 0 ? (
          <div
            style={{
              padding: 16,
              color: 'var(--arix-text-secondary)',
              fontSize: 11,
              textAlign: 'center'
            }}
          >
            No bookmarks found
          </div>
        ) : (
          filtered.map((bm) => (
            <div
              key={bm.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 8px',
                borderRadius: 6,
                background: 'rgba(255,255,255,0.01)',
                border: '1px solid transparent',
                transition: 'all 0.15s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--arix-border)'
                e.currentTarget.style.background = 'rgba(255,255,255,0.03)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'transparent'
                e.currentTarget.style.background = 'rgba(255,255,255,0.01)'
              }}
              onClick={() => onSelectUrl(bm.url)}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  overflow: 'hidden',
                  maxWidth: 190
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    color: '#e2e0ed',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    fontWeight: 550
                  }}
                >
                  {bm.title}
                </span>
                <span
                  style={{
                    fontSize: 9,
                    color: 'var(--arix-text-secondary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {bm.url}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    removeBookmark(bm.id)
                    toast.success('Bookmark removed')
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--arix-danger)',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 4
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)')
                  }
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                >
                  <Trash size={11} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
