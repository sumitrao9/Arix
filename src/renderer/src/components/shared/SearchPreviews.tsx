import React from 'react'
import { FileText, Code, Mail, Users, Settings, Folder, Image, Video, Link } from 'lucide-react'
import { useGlobalSearchStore, SearchPreview } from '../../stores/search.store'

interface SearchPreviewsProps {
  onNavigate?: (resultId: string) => void
}

/* eslint-disable no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues to visually distinguish result types at a glance */
const TYPE_ICONS: Record<string, React.ReactNode> = {
  leads: <Users size={14} color="#3b82f6" />,
  emails: <Mail size={14} color="#22c55e" />,
  templates: <FileText size={14} color="#fbbf24" />,
  files: <FileText size={14} color="#8b5cf6" />,
  notes: <FileText size={14} color="#ec4899" />,
  plugins: <Settings size={14} color="#f59e0b" />,
  folders: <Folder size={14} color="#6b7280" />,
  images: <Image size={14} color="#a855f7" />,
  videos: <Video size={14} color="#ef4444" />,
  links: <Link size={14} color="#06b6d4" />,
  code: <Code size={14} color="#22c55e" />
}
/* eslint-enable no-restricted-syntax */

export const SearchPreviews: React.FC<SearchPreviewsProps> = ({ onNavigate }) => {
  const { searchPreviews, addSearchPreview } = useGlobalSearchStore()

  if (searchPreviews.length === 0) {
    return (
      <div
        style={{
          padding: 16,
          textAlign: 'center',
          color: 'var(--arix-text-secondary)',
          fontSize: 10
        }}
      >
        <FileText size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
        <p>No previews available</p>
      </div>
    )
  }

  return (
    <div style={{ padding: 4 }}>
      <div
        style={{
          padding: '4px 12px',
          fontSize: 9,
          fontWeight: 600,
          color: 'var(--arix-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          marginBottom: 4
        }}
      >
        Previews
      </div>
      {searchPreviews.map((preview) => (
        <div
          key={preview.id}
          onClick={() => onNavigate?.(preview.resultId)}
          style={{
            padding: '8px 12px',
            cursor: 'pointer',
            background: 'var(--arix-bg-surface)',
            borderBottom: '1px solid rgba(255,255,255,0.03)',
            borderRadius: 4,
            marginBottom: 2,
            transition: 'background 0.1s'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--arix-bg-surface)')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span>
              {TYPE_ICONS[preview.type] || (
                // eslint-disable-next-line no-restricted-syntax -- matches fixed multi-hue palette above
                <FileText size={14} color="#6b7280" />
              )}
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
              {preview.title}
            </span>
          </div>
          <div
            style={{
              fontSize: 10,
              color: 'var(--arix-text-secondary)',
              lineHeight: 1.4,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}
          >
            {preview.content}
          </div>
        </div>
      ))}
    </div>
  )
}
