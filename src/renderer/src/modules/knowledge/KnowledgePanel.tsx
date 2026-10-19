import React, { useState, useEffect } from 'react'
import { BookOpen, Plus, Trash2, Search, FileText } from 'lucide-react'

interface Article {
  id: string
  title: string
  category: string
  content: string
  tags: string[]
  createdAt: number
}

const STORAGE_KEY = 'arix-knowledge-base'

const CATEGORIES = [
  'Objection Handling',
  'Call Scripts',
  'Guided Selling',
  'Product Info',
  'Competitors'
]

export const KnowledgePanel: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setArticles(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [])

  const persist = (next: Article[]) => {
    setArticles(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const saveArticle = () => {
    if (!title.trim() || !content.trim()) return
    const article: Article = {
      id: `kb-${Date.now()}`,
      title: title.trim(),
      category: selectedCategory,
      content: content.trim(),
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      createdAt: Date.now()
    }
    persist([article, ...articles])
    setTitle('')
    setContent('')
    setTags('')
    setIsFormOpen(false)
  }

  const deleteArticle = (id: string) => {
    persist(articles.filter((a) => a.id !== id))
  }

  const filtered = articles.filter(
    (a) =>
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--arix-text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <BookOpen size={18} /> Knowledge Base & Playbooks
        </div>
        <button
          onClick={() => setIsFormOpen(true)}
          style={{
            padding: '6px 12px',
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
          <Plus size={12} /> New Article
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center'
        }}
      >
        <Search size={14} color="var(--arix-text-secondary)" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search articles, scripts, playbooks..."
          style={{
            flex: 1,
            padding: '8px 10px',
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: '#fff',
            fontSize: 12,
            outline: 'none'
          }}
        />
      </div>

      {isFormOpen && (
        <div
          style={{
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Article title"
            style={{
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Article content..."
            rows={4}
            style={{
              padding: 10,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none',
              resize: 'vertical'
            }}
          />
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Tags (comma separated)"
            style={{
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button
              onClick={() => setIsFormOpen(false)}
              style={{
                padding: '6px 12px',
                background: 'transparent',
                color: 'var(--arix-text-secondary)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11
              }}
            >
              Cancel
            </button>
            <button
              onClick={saveArticle}
              style={{
                padding: '6px 12px',
                background: 'var(--arix-accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600
              }}
            >
              Save Article
            </button>
          </div>
        </div>
      )}

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        {filtered.length === 0 && (
          <div
            style={{
              padding: 40,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)'
            }}
          >
            <FileText size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
            <p>No articles yet. Create your first playbook or script.</p>
          </div>
        )}
        {filtered.map((article) => (
          <div
            key={article.id}
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start'
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--arix-text-primary)'
                  }}
                >
                  {article.title}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: 'var(--arix-text-secondary)',
                    marginTop: 2
                  }}
                >
                  {article.category} • {new Date(article.createdAt).toLocaleDateString()}
                </div>
              </div>
              <button
                onClick={() => deleteArticle(article.id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--arix-danger)',
                  cursor: 'pointer',
                  padding: 2
                }}
              >
                <Trash2 size={12} />
              </button>
            </div>
            <div
              style={{
                fontSize: 11,
                color: 'var(--arix-text-secondary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical'
              }}
            >
              {article.content}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontSize: 9,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'rgba(255,255,255,0.06)',
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
