import React, { useState, useRef, useEffect } from 'react'
import {
  FolderOpen,
  Upload,
  Search,
  FileText,
  Image,
  Film,
  File,
  Trash2,
  Download
} from 'lucide-react'

interface Asset {
  id: string
  name: string
  type: 'image' | 'document' | 'video' | 'script' | 'other'
  size: string
  category: string
  tags: string[]
  uploadedAt: string
  url?: string
}

const MOCK_ASSETS: Asset[] = [
  {
    id: '1',
    name: 'Cold Outreach Template v3.docx',
    type: 'document',
    size: '24 KB',
    category: 'Templates',
    tags: ['outreach', 'cold-email'],
    uploadedAt: '2026-07-28'
  },
  {
    id: '2',
    name: 'Company Logo Final.png',
    type: 'image',
    size: '156 KB',
    category: 'Branding',
    tags: ['logo', 'brand'],
    uploadedAt: '2026-07-25'
  },
  {
    id: '3',
    name: 'Sales Deck Q3.pdf',
    type: 'document',
    size: '2.1 MB',
    category: 'Presentations',
    tags: ['sales', 'deck'],
    uploadedAt: '2026-07-20'
  },
  {
    id: '4',
    name: 'scrape-recipe-gmaps.js',
    type: 'script',
    size: '8 KB',
    category: 'Scripts',
    tags: ['scraper', 'automation'],
    uploadedAt: '2026-07-18'
  },
  {
    id: '5',
    name: 'Proposal Contract Template.pdf',
    type: 'document',
    size: '480 KB',
    category: 'Contracts',
    tags: ['contract', 'legal'],
    uploadedAt: '2026-07-15'
  },
  {
    id: '6',
    name: 'Product Demo.mp4',
    type: 'video',
    size: '48 MB',
    category: 'Media',
    tags: ['demo', 'product'],
    uploadedAt: '2026-07-10'
  }
]

const CATEGORIES = [
  'All',
  'Templates',
  'Branding',
  'Presentations',
  'Scripts',
  'Contracts',
  'Media'
]

const typeIcon = (type: Asset['type']) => {
  switch (type) {
    case 'image':
      // eslint-disable-next-line no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues per file type
      return <Image size={16} color="#a78bfa" />
    case 'video':
      // eslint-disable-next-line no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues per file type
      return <Film size={16} color="#f472b6" />
    case 'script':
      // eslint-disable-next-line no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues per file type
      return <FileText size={16} color="#34d399" />
    case 'document':
      // eslint-disable-next-line no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues per file type
      return <FileText size={16} color="#60a5fa" />
    default:
      // eslint-disable-next-line no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues per file type
      return <File size={16} color="#94a3b8" />
  }
}

export const AssetManagerPanel: React.FC = () => {
  const [assets, setAssets] = useState<Asset[]>([])
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [showUpload, setShowUpload] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const loadAssets = async () => {
    try {
      const list = await (window as any).electron?.ipcRenderer.invoke('assets:list')
      setAssets(list && list.length > 0 ? list : MOCK_ASSETS)
    } catch (e) {
      console.error(e)
      setAssets(MOCK_ASSETS)
    }
  }

  useEffect(() => {
    loadAssets()
  }, [])

  const filtered = assets.filter((a) => {
    const matchSearch =
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.tags.some((t) => t.includes(search.toLowerCase()))
    const matchCat = activeCategory === 'All' || a.category === activeCategory
    return matchSearch && matchCat
  })

  const handleDelete = async (id: string) => {
    try {
      await (window as any).electron?.ipcRenderer.invoke('assets:delete', { name: id })
      loadAssets()
    } catch (e) {
      console.error(e)
    }
  }

  const uploadFileToDisk = async (f: File) => {
    return new Promise<void>((resolve) => {
      const reader = new FileReader()
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1]
        try {
          await (window as any).electron?.ipcRenderer.invoke('assets:upload', {
            name: f.name,
            contentBase64: base64
          })
        } catch (err) {
          console.error(err)
        }
        resolve()
      }
      reader.readAsDataURL(f)
    })
  }

  const handleFileDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const files = Array.from(e.dataTransfer.files)
    for (const f of files) {
      await uploadFileToDisk(f)
    }
    loadAssets()
  }

  const panelStyle: React.CSSProperties = {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    gap: 20,
    overflow: 'hidden',
    color: 'var(--arix-text-primary)',
    background: 'linear-gradient(to bottom, var(--arix-surface-tint) 0%, var(--arix-bg-2) 100%)',
    fontFamily: 'Inter, system-ui, sans-serif'
  }

  return (
    <div style={panelStyle}>
      {/* Header */}
      <div style={{ flexShrink: 0 }}>
        <h1
          style={{
            margin: 0,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '-0.5px',
            background: 'linear-gradient(90deg, #fff 0%, #a09cbb 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          Asset & File Manager
        </h1>
        <span
          style={{
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
            marginTop: 4,
            display: 'block'
          }}
        >
          Centralized workspace for templates, scripts, media, and outreach assets
        </span>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexShrink: 0 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search
            size={14}
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--arix-text-secondary)'
            }}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search assets and tags..."
            style={{
              width: '100%',
              paddingLeft: 32,
              padding: '8px 8px 8px 32px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--arix-border)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              fontSize: 12,
              outline: 'none'
            }}
          />
        </div>
        <button
          onClick={() => setShowUpload(!showUpload)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            background: 'var(--arix-accent)',
            border: 'none',
            color: 'var(--arix-on-accent)',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600
          }}
        >
          <Upload size={14} /> Upload Asset
        </button>
      </div>

      {/* Upload Zone */}
      {showUpload && (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleFileDrop}
          onClick={() => fileRef.current?.click()}
          style={{
            border: `2px dashed ${dragOver ? 'var(--arix-accent)' : 'rgba(255,255,255,0.15)'}`,
            borderRadius: 12,
            padding: 28,
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
            background: dragOver ? 'rgba(99,102,241,0.08)' : 'rgba(255,255,255,0.02)',
            flexShrink: 0
          }}
        >
          <Upload
            size={28}
            color="var(--arix-accent)"
            style={{ margin: '0 auto 8px', display: 'block' }}
          />
          <div style={{ fontSize: 13, color: 'var(--arix-text-primary)', fontWeight: 600 }}>
            Drop files here or click to browse
          </div>
          <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 4 }}>
            Supports images, PDFs, docs, JS scripts, videos
          </div>
          <input
            ref={fileRef}
            type="file"
            multiple
            style={{ display: 'none' }}
            onChange={async (e) => {
              if (e.target.files) {
                const files = Array.from(e.target.files)
                for (const f of files) {
                  await uploadFileToDisk(f)
                }
                loadAssets()
              }
            }}
          />
        </div>
      )}

      {/* Category Pills */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flexShrink: 0 }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            style={{
              padding: '5px 12px',
              borderRadius: 20,
              border:
                activeCategory === cat
                  ? '1px solid var(--arix-accent)'
                  : '1px solid rgba(255,255,255,0.1)',
              background: activeCategory === cat ? 'var(--arix-accent)' : 'transparent',
              color: 'var(--arix-on-accent)',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Asset Grid */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 12,
          alignContent: 'start',
          paddingRight: 4
        }}
      >
        {filtered.length === 0 && (
          <div
            style={{
              gridColumn: '1/-1',
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              padding: 40,
              fontSize: 13
            }}
          >
            <FolderOpen
              size={40}
              style={{ display: 'block', margin: '0 auto 12px', opacity: 0.4 }}
            />
            No assets found
          </div>
        )}
        {filtered.map((asset) => (
          <div
            key={asset.id}
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 10,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              transition: 'border-color 0.2s'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'rgba(99,102,241,0.4)')}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--arix-border)')}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {typeIcon(asset.type)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--arix-text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {asset.name}
                </div>
                <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
                  {asset.size} · {asset.uploadedAt}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {asset.tags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontSize: 9,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'rgba(99,102,241,0.15)',
                    color: 'var(--arix-accent-2)',
                    fontWeight: 600
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
              <button
                title="Download"
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  border: '1px solid var(--arix-border)',
                  background: 'transparent',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onClick={() => {}}
              >
                <Download size={12} />
              </button>
              <button
                title="Delete"
                onClick={() => handleDelete(asset.id)}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  border: '1px solid rgba(239,68,68,0.2)',
                  background: 'transparent',
                  color: 'var(--arix-danger)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Summary footer */}
      <div
        style={{
          flexShrink: 0,
          borderTop: '1px solid var(--arix-border)',
          paddingTop: 12,
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 11,
          color: 'var(--arix-text-secondary)'
        }}
      >
        <span>
          {filtered.length} of {assets.length} assets
        </span>
        <span>
          {assets
            .reduce((acc, a) => {
              const n = parseFloat(a.size)
              return acc + (a.size.includes('MB') ? n : n / 1024)
            }, 0)
            .toFixed(1)}{' '}
          MB total
        </span>
      </div>
    </div>
  )
}
