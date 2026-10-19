import React, { useState, useEffect } from 'react'
import { Folder, Star, Plus, Trash2, ChevronRight } from 'lucide-react'
import { useGlobalSearchStore, FavoriteFolder } from '../../stores/search.store'

interface FavoriteFoldersProps {
  onSelect: (folder: FavoriteFolder) => void
}

export const FavoriteFolders: React.FC<FavoriteFoldersProps> = ({ onSelect }) => {
  const { favoriteFolders, addFavoriteFolder, removeFavoriteFolder, loadFavoriteFolders } =
    useGlobalSearchStore()
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [folderPath, setFolderPath] = useState('')

  useEffect(() => {
    loadFavoriteFolders()
  }, [])

  const handleAdd = () => {
    if (!folderName.trim() || !folderPath.trim()) return
    addFavoriteFolder({
      id: `ff-${Date.now()}`,
      name: folderName.trim(),
      path: folderPath.trim(),
      createdAt: Date.now()
    })
    setFolderName('')
    setFolderPath('')
    setShowAddDialog(false)
  }

  if (favoriteFolders.length === 0 && !showAddDialog) {
    return (
      <div
        style={{
          padding: 16,
          textAlign: 'center',
          color: 'var(--arix-text-secondary)',
          fontSize: 10
        }}
      >
        <Folder size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
        <p>No favorite folders yet</p>
        <button
          onClick={() => setShowAddDialog(true)}
          style={{
            marginTop: 8,
            padding: '4px 12px',
            borderRadius: 4,
            fontSize: 10,
            cursor: 'pointer',
            background: 'rgba(59,130,238,0.15)',
            border: '1px solid rgba(59,130,238,0.3)',
            color: 'var(--arix-accent)'
          }}
        >
          <Plus size={10} style={{ marginRight: 4 }} /> Add folder
        </button>
      </div>
    )
  }

  return (
    <div style={{ padding: 4 }}>
      <div
        style={{
          padding: '4px 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--arix-border)',
          marginBottom: 4
        }}
      >
        <span
          style={{
            fontSize: 9,
            fontWeight: 600,
            color: 'var(--arix-text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}
        >
          Favorite Folders
        </span>
        <button
          onClick={() => setShowAddDialog(!showAddDialog)}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 9,
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Plus size={9} /> Add
        </button>
      </div>

      {showAddDialog && (
        <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--arix-border)' }}>
          <input
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            placeholder="Folder name..."
            style={{
              width: '100%',
              padding: '4px 8px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 4,
              color: 'var(--arix-text-primary)',
              fontSize: 10,
              outline: 'none',
              marginBottom: 4
            }}
          />
          <input
            value={folderPath}
            onChange={(e) => setFolderPath(e.target.value)}
            placeholder="Path..."
            style={{
              width: '100%',
              padding: '4px 8px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 4,
              color: 'var(--arix-text-primary)',
              fontSize: 10,
              outline: 'none',
              marginBottom: 6
            }}
          />
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={handleAdd}
              style={{
                padding: '3px 10px',
                borderRadius: 4,
                fontSize: 9,
                cursor: 'pointer',
                background: 'var(--arix-accent)',
                border: 'none',
                color: 'var(--arix-on-accent)'
              }}
            >
              Add
            </button>
            <button
              onClick={() => setShowAddDialog(false)}
              style={{
                padding: '3px 10px',
                borderRadius: 4,
                fontSize: 9,
                cursor: 'pointer',
                background: 'transparent',
                border: '1px solid var(--arix-border)',
                color: 'var(--arix-text-secondary)'
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {favoriteFolders.map((folder) => (
        <div
          key={folder.id}
          onClick={() => onSelect(folder)}
          style={{
            padding: '6px 12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'var(--arix-bg-surface)',
            borderBottom: '1px solid rgba(255,255,255,0.03)',
            transition: 'background 0.1s'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--arix-bg-surface)')}
        >
          <Star size={10} color="var(--arix-warning)" />
          <Folder size={10} color="var(--arix-text-secondary)" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 11,
                color: 'var(--arix-text-primary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {folder.name}
            </div>
            <div
              style={{
                fontSize: 9,
                color: 'var(--arix-text-secondary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {folder.path}
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation()
              removeFavoriteFolder(folder.id)
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              padding: 2
            }}
          >
            <Trash2 size={9} />
          </button>
        </div>
      ))}
    </div>
  )
}
