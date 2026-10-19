import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { useBrowserStore } from './BrowserStore'
import { Star, RotateCcw, ChevronLeft, ChevronRight, Plus } from 'lucide-react'

interface AddressBarProps {
  onToggleSidebar: () => void
  showSidebar: boolean
}

export const AddressBar: React.FC<AddressBarProps> = ({ onToggleSidebar, showSidebar }) => {
  const { tabs, activeTabId, navigateTab, addTab, bookmarks, addBookmark } = useBrowserStore()
  const activeTab = tabs.find((t) => t.id === activeTabId)
  const [urlInput, setUrlInput] = useState(activeTab?.url || '')

  React.useEffect(() => {
    if (activeTab) setUrlInput(activeTab.url)
  }, [activeTab])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    let target = urlInput.trim()
    if (!target) return
    if (!target.startsWith('http://') && !target.startsWith('https://')) {
      target = 'https://' + target
    }
    navigateTab(target)
  }

  const handleSaveBookmark = () => {
    if (activeTab) {
      addBookmark(activeTab.url, activeTab.url)
      toast.success('Bookmark added')
    }
  }

  const isBookmarked = bookmarks.some((b) => b.url === activeTab?.url)

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 12px',
        background: 'var(--arix-bg-surface)',
        borderBottom: '1px solid var(--arix-border)',
        minWidth: 0,
        flexShrink: 0
      }}
    >
      {/* Navigation Buttons */}
      <div style={{ display: 'flex', gap: 4 }}>
        <button
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            padding: 4
          }}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            padding: 4
          }}
        >
          <ChevronRight size={16} />
        </button>
        <button
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            padding: 4
          }}
        >
          <RotateCcw size={15} />
        </button>
      </div>

      <button
        onClick={onToggleSidebar}
        style={{
          padding: '6px 10px',
          borderRadius: 6,
          background: showSidebar ? 'var(--arix-accent)' : 'var(--arix-bg-elevated)',
          border: '1px solid var(--arix-border)',
          color: 'var(--arix-text-primary)',
          cursor: 'pointer',
          fontSize: 11
        }}
      >
        Bookmarks & History
      </button>

      <form onSubmit={handleSubmit} style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: 'var(--arix-bg)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            padding: '0 8px'
          }}
        >
          <input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Search or type URL"
            style={{
              width: '100%',
              minWidth: 0,
              padding: '6px 4px',
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-primary)',
              outline: 'none',
              fontSize: 12
            }}
          />
          <button
            type="button"
            onClick={handleSaveBookmark}
            style={{
              background: 'transparent',
              border: 'none',
              color: isBookmarked ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
              cursor: 'pointer',
              padding: 4,
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <Star size={14} fill={isBookmarked ? 'var(--arix-accent)' : 'none'} />
          </button>
        </div>
      </form>

      <button
        onClick={() => addTab()}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '6px 12px',
          borderRadius: 6,
          background: 'var(--arix-accent)',
          border: 'none',
          color: '#fff',
          cursor: 'pointer',
          flexShrink: 0,
          fontSize: 12
        }}
      >
        <Plus size={12} /> Tab
      </button>
    </div>
  )
}
