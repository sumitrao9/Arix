import React from 'react'
import { Folder, Star, Trash2 } from 'lucide-react'
import { FavoriteFolder } from '../../../../../shared/types'

interface FavoriteFoldersProps {
  favorites: FavoriteFolder[]
  onSelect: (path: string) => void
  onRemove: (id: string) => void
}

export const FavoriteFolders: React.FC<FavoriteFoldersProps> = ({
  favorites,
  onSelect,
  onRemove
}) => {
  if (favorites.length === 0) return null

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
        Favorite Folders
      </div>
      {favorites.map((fav) => (
        <div
          key={fav.id}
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
          <Star size={12} color="var(--arix-warning)" fill="var(--arix-warning)" />
          <span
            style={{ flex: 1, fontSize: 12, color: 'var(--arix-text-primary)', cursor: 'pointer' }}
            onClick={() => onSelect(fav.path)}
          >
            {fav.name}
          </span>
          <button
            onClick={() => onRemove(fav.id)}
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
