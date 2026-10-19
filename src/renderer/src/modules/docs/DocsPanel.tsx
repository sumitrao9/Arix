import React, { useState, useEffect, useRef, useMemo } from 'react'
import MDEditor from '@uiw/react-md-editor'
import { Plus, Trash2, FileText, BookOpen, Search } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'
import toast from 'react-hot-toast'

interface NoteInfo {
  filename: string
  title: string
  preview: string
}

interface Article {
  id: string
  title: string
  category: string
  content: string
  tags: string[]
  createdAt: number
}

type DocItem =
  | { kind: 'note'; key: string; title: string; subtitle: string; note: NoteInfo }
  | { kind: 'article'; key: string; title: string; subtitle: string; article: Article }

const KB_STORAGE_KEY = 'arix-knowledge-base'
const CATEGORIES = [
  'Objection Handling',
  'Call Scripts',
  'Guided Selling',
  'Product Info',
  'Competitors'
]

// Notes (freeform markdown, filesystem-backed) and Knowledge articles
// (structured playbooks, tagged) are both "things the team writes down to
// reference later" — one searchable list, one detail pane that adapts to
// what you clicked, instead of two destinations with two mental models.
export const DocsPanel: React.FC = () => {
  const { themeMode } = useUIStore()
  const [notesList, setNotesList] = useState<NoteInfo[]>([])
  const [articles, setArticles] = useState<Article[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selected, setSelected] = useState<DocItem | null>(null)
  const [noteContent, setNoteContent] = useState('')
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const loadNotes = async () => {
    try {
      // @ts-ignore
      const list = (await window.electron?.ipcRenderer.invoke('notes:list')) || []
      setNotesList(list)
    } catch (e) {
      console.error(e)
    }
  }

  const loadArticles = () => {
    try {
      const raw = localStorage.getItem(KB_STORAGE_KEY)
      setArticles(raw ? JSON.parse(raw) : [])
    } catch {
      setArticles([])
    }
  }

  useEffect(() => {
    loadNotes()
    loadArticles()
  }, [])

  const items: DocItem[] = useMemo(() => {
    const noteItems: DocItem[] = notesList.map((n) => ({
      kind: 'note',
      key: `note-${n.filename}`,
      title: n.title,
      subtitle: n.preview,
      note: n
    }))
    const articleItems: DocItem[] = articles.map((a) => ({
      kind: 'article',
      key: `article-${a.id}`,
      title: a.title,
      subtitle: a.category,
      article: a
    }))
    const merged = [...noteItems, ...articleItems]
    if (!searchQuery) return merged
    const q = searchQuery.toLowerCase()
    return merged.filter(
      (i) => i.title.toLowerCase().includes(q) || i.subtitle.toLowerCase().includes(q)
    )
  }, [notesList, articles, searchQuery])

  const persistArticles = (next: Article[]) => {
    setArticles(next)
    localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(next))
  }

  const selectNote = async (note: NoteInfo) => {
    // @ts-ignore
    const content = await window.electron?.ipcRenderer.invoke('notes:read', {
      filename: note.filename
    })
    setNoteContent(content || '')
    setSelected({
      kind: 'note',
      key: `note-${note.filename}`,
      title: note.title,
      subtitle: '',
      note
    })
  }

  const selectArticle = (article: Article) => {
    setSelected({
      kind: 'article',
      key: `article-${article.id}`,
      title: article.title,
      subtitle: article.category,
      article
    })
  }

  const handleNoteChange = (val?: string) => {
    if (selected?.kind !== 'note') return
    const nextVal = val || ''
    setNoteContent(nextVal)
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
    saveTimeoutRef.current = setTimeout(async () => {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('notes:save', {
        filename: selected.note.filename,
        content: nextVal
      })
      await loadNotes()
    }, 1200)
  }

  const handleCreateNote = async () => {
    const filename = `Note_${Date.now()}.md`
    const defaultContent = `# Untitled Note\n\nStart writing...`
    // @ts-ignore
    await window.electron?.ipcRenderer.invoke('notes:save', { filename, content: defaultContent })
    await loadNotes()
    toast.success('Note created')
  }

  const handleDeleteNote = async (filename: string, e: React.MouseEvent) => {
    e.stopPropagation()
    // @ts-ignore
    await window.electron?.ipcRenderer.invoke('notes:delete', { filename })
    if (selected?.kind === 'note' && selected.note.filename === filename) setSelected(null)
    await loadNotes()
    toast.success('Note deleted')
  }

  const handleCreateArticle = () => {
    const article: Article = {
      id: `kb-${Date.now()}`,
      title: 'Untitled Article',
      category: CATEGORIES[0],
      content: '',
      tags: [],
      createdAt: Date.now()
    }
    persistArticles([article, ...articles])
    selectArticle(article)
  }

  const handleUpdateArticle = (patch: Partial<Article>) => {
    if (selected?.kind !== 'article') return
    const updated = { ...selected.article, ...patch }
    persistArticles(articles.map((a) => (a.id === updated.id ? updated : a)))
    setSelected({
      kind: 'article',
      key: selected.key,
      title: updated.title,
      subtitle: updated.category,
      article: updated
    })
  }

  const handleDeleteArticle = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    persistArticles(articles.filter((a) => a.id !== id))
    if (selected?.kind === 'article' && selected.article.id === id) setSelected(null)
  }

  return (
    <div
      style={{ display: 'flex', height: '100%', background: 'var(--arix-bg)', overflow: 'hidden' }}
    >
      <div
        style={{
          width: 260,
          borderRight: '1px solid var(--arix-border)',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0
        }}
      >
        <div style={{ padding: 12, borderBottom: '1px solid var(--arix-border)' }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            <button
              onClick={handleCreateNote}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                padding: '6px 8px',
                borderRadius: 6,
                background: 'var(--arix-accent)',
                border: 'none',
                color: '#fff',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <Plus size={12} /> Note
            </button>
            <button
              onClick={handleCreateArticle}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                padding: '6px 8px',
                borderRadius: 6,
                background: 'transparent',
                border: '1px solid var(--arix-border)',
                color: 'var(--arix-text-primary)',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <Plus size={12} /> Article
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Search size={12} color="var(--arix-text-secondary)" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes & articles..."
              style={{
                flex: 1,
                padding: '6px 8px',
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                fontSize: 11,
                outline: 'none'
              }}
            />
          </div>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 4px' }}>
          {items.length === 0 && (
            <div
              style={{
                padding: 24,
                textAlign: 'center',
                color: 'var(--arix-text-secondary)',
                fontSize: 12
              }}
            >
              Nothing yet — create a note or article.
            </div>
          )}
          {items.map((item) => {
            const isActive = selected?.key === item.key
            const Icon = item.kind === 'note' ? FileText : BookOpen
            return (
              <div
                key={item.key}
                onClick={() =>
                  item.kind === 'note' ? selectNote(item.note) : selectArticle(item.article)
                }
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  marginBottom: 2,
                  background: isActive ? 'var(--arix-accent-soft)' : 'transparent'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <Icon
                    size={13}
                    color={isActive ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--arix-text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {item.title}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        color: 'var(--arix-text-secondary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {item.subtitle}
                    </span>
                  </div>
                </div>
                <button
                  onClick={(e) =>
                    item.kind === 'note'
                      ? handleDeleteNote(item.note.filename, e)
                      : handleDeleteArticle(item.article.id, e)
                  }
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--arix-text-tertiary)',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            )
          })}
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {!selected && (
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              color: 'var(--arix-text-secondary)',
              gap: 8
            }}
          >
            <BookOpen size={32} style={{ opacity: 0.3 }} />
            <span style={{ fontSize: 13 }}>Select a note or article, or create a new one.</span>
          </div>
        )}
        {selected?.kind === 'note' && (
          <div style={{ flex: 1, padding: 16, overflow: 'hidden' }} data-color-mode={themeMode}>
            <MDEditor
              value={noteContent}
              onChange={handleNoteChange}
              height="100%"
              style={{ width: '100%', height: '100%' }}
            />
          </div>
        )}
        {selected?.kind === 'article' && (
          <div
            style={{
              flex: 1,
              padding: 20,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}
          >
            <input
              value={selected.article.title}
              onChange={(e) => handleUpdateArticle({ title: e.target.value })}
              style={{
                fontSize: 18,
                fontWeight: 700,
                background: 'transparent',
                border: 'none',
                color: 'var(--arix-text-primary)',
                outline: 'none'
              }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <select
                value={selected.article.category}
                onChange={(e) => handleUpdateArticle({ category: e.target.value })}
                style={{
                  padding: '6px 10px',
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12
                }}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                value={selected.article.tags.join(', ')}
                onChange={(e) =>
                  handleUpdateArticle({
                    tags: e.target.value
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean)
                  })
                }
                placeholder="Tags (comma separated)"
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12
                }}
              />
            </div>
            <textarea
              value={selected.article.content}
              onChange={(e) => handleUpdateArticle({ content: e.target.value })}
              placeholder="Write the playbook / script content..."
              style={{
                flex: 1,
                minHeight: 240,
                padding: 12,
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 8,
                color: 'var(--arix-text-primary)',
                fontSize: 13,
                lineHeight: 1.6,
                resize: 'vertical',
                outline: 'none'
              }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
