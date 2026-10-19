import React, { useState, useEffect } from 'react'
import { Save, Trash2, Mail, Plus } from 'lucide-react'

export interface EmailTemplate {
  id: string
  name: string
  subject: string
  body: string
  tags?: string[]
  createdAt: number
  updatedAt: number
}

const STORAGE_KEY = 'arix-email-templates'

interface EmailTemplateLibraryProps {
  onSelect?: (template: EmailTemplate) => void
}

export const EmailTemplateLibrary: React.FC<EmailTemplateLibraryProps> = ({ onSelect }) => {
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        setTemplates(JSON.parse(raw))
      }
    } catch {
      // ignore corrupt storage
    }
  }, [])

  const persist = (next: EmailTemplate[]) => {
    setTemplates(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const resetForm = () => {
    setName('')
    setSubject('')
    setBody('')
    setEditingId(null)
  }

  const handleSave = () => {
    if (!name.trim() || !subject.trim() || !body.trim()) return
    const now = Date.now()
    if (editingId) {
      const next = templates.map((t) =>
        t.id === editingId
          ? { ...t, name: name.trim(), subject: subject.trim(), body: body.trim(), updatedAt: now }
          : t
      )
      persist(next)
    } else {
      const newTemplate: EmailTemplate = {
        id: `tpl-${now}`,
        name: name.trim(),
        subject: subject.trim(),
        body: body.trim(),
        createdAt: now,
        updatedAt: now
      }
      persist([newTemplate, ...templates])
    }
    resetForm()
    setIsFormOpen(false)
  }

  const handleEdit = (template: EmailTemplate) => {
    setEditingId(template.id)
    setName(template.name)
    setSubject(template.subject)
    setBody(template.body)
    setIsFormOpen(true)
  }

  const handleDelete = (id: string) => {
    const next = templates.filter((t) => t.id !== id)
    persist(next)
    if (editingId === id) {
      resetForm()
      setIsFormOpen(false)
    }
  }

  const handleUse = (template: EmailTemplate) => {
    onSelect?.(template)
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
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
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--arix-text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <Mail size={14} /> Email Templates
        </div>
        <button
          onClick={() => {
            resetForm()
            setIsFormOpen(true)
          }}
          style={{
            padding: '6px 10px',
            background: 'var(--arix-accent)',
            color: 'var(--arix-on-accent)',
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
          <Plus size={12} /> New Template
        </button>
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
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Template name"
            style={{
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-primary)',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject line"
            style={{
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-primary)',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Email body..."
            rows={5}
            style={{
              padding: 10,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-primary)',
              fontSize: 12,
              outline: 'none',
              resize: 'vertical'
            }}
          />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button
              onClick={() => {
                resetForm()
                setIsFormOpen(false)
              }}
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
              onClick={handleSave}
              style={{
                padding: '6px 12px',
                background: 'var(--arix-accent)',
                color: 'var(--arix-on-accent)',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600
              }}
            >
              <Save size={12} style={{ marginRight: 4 }} />
              {editingId ? 'Update' : 'Save'}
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
          gap: 6
        }}
      >
        {templates.length === 0 && (
          <div
            style={{
              padding: 16,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            No templates yet. Create one to get started.
          </div>
        )}
        {templates.map((template) => (
          <div
            key={template.id}
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 4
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
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--arix-text-primary)'
                }}
              >
                {template.name}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => handleUse(template)}
                  style={{
                    padding: '4px 8px',
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    fontSize: 10
                  }}
                >
                  Use
                </button>
                <button
                  onClick={() => handleEdit(template)}
                  style={{
                    padding: '4px 8px',
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    fontSize: 10
                  }}
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(template.id)}
                  style={{
                    padding: '4px 8px',
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-danger)',
                    cursor: 'pointer',
                    fontSize: 10,
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  <Trash2 size={10} />
                </button>
              </div>
            </div>
            <div
              style={{
                fontSize: 11,
                color: 'var(--arix-text-secondary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {template.subject}
            </div>
            <div
              style={{
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                opacity: 0.7
              }}
            >
              Updated {new Date(template.updatedAt).toLocaleDateString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
