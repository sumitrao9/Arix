import React, { useState, useEffect } from 'react'
import { Code, Save, Trash2, Globe, RefreshCw, Copy, CheckSquare, Square } from 'lucide-react'

interface ScraperFieldSelector {
  name: string
  selector: string
  attribute?: string
  regex?: string
}

interface ScraperTemplate {
  id: string
  name: string
  urlPattern: string
  selectors: {
    container: string
    fields: ScraperFieldSelector[]
  }
  version: number
  createdAt: number
  updatedAt: number
}

interface ScraperTemplatesProps {
  activeTabId: string | null
}

export const ScraperTemplates: React.FC<ScraperTemplatesProps> = ({ activeTabId }) => {
  const [templates, setTemplates] = useState<ScraperTemplate[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<ScraperTemplate | null>(null)
  const [showEditor, setShowEditor] = useState(false)
  const [editorTemplate, setEditorTemplate] = useState<Partial<ScraperTemplate>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set())

  const fetchTemplates = async () => {
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('scraper:template:list')
      setTemplates(result || [])
    } catch (e: any) {
      console.error('Failed to fetch templates:', e)
    }
  }

  useEffect(() => {
    fetchTemplates()
  }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this template? This cannot be undone.')) return
    try {
      await (window as any).electron?.ipcRenderer.invoke('scraper:template:delete', { id })
      setTemplates(templates.filter((t) => t.id !== id))
    } catch (e: any) {
      console.error('Failed to delete template:', e)
    }
  }

  const handleSave = async () => {
    try {
      setIsLoading(true)
      await (window as any).electron?.ipcRenderer.invoke('scraper:template:save', {
        name: editorTemplate.name || 'Unnamed Template',
        urlPattern: editorTemplate.urlPattern || '.*',
        selectors: editorTemplate.selectors || { container: 'body', fields: [] }
      })
      setShowEditor(false)
      setEditorTemplate({})
      fetchTemplates()
    } catch (e: any) {
      console.error('Failed to save template:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleApplyToTab = async () => {
    if (!selectedTemplate || !activeTabId) return
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('scraper:template:apply', {
        tabId: activeTabId,
        templateId: selectedTemplate.id
      })
      if (result?.length > 0) {
        const event = new CustomEvent('arix-scrape-results', { detail: result })
        window.dispatchEvent(event)
      }
    } catch (e: any) {
      console.error('Failed to apply template:', e)
    }
  }

  const handleAutoGenerate = async () => {
    if (!activeTabId) return
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke(
        'scraper:template:generate',
        {
          tabId: activeTabId,
          url: window.location.href
        }
      )
      if (result) {
        setEditorTemplate(result)
        setShowEditor(true)
      }
    } catch (e: any) {
      console.error('Failed to generate template:', e)
    }
  }

  const addField = () => {
    const fields = editorTemplate.selectors?.fields || []
    setEditorTemplate({
      ...editorTemplate,
      selectors: {
        ...editorTemplate.selectors,
        container: editorTemplate.selectors?.container || 'body',
        fields: [...fields, { name: '', selector: '', attribute: undefined, regex: undefined }]
      }
    })
  }

  const updateField = (index: number, field: Partial<ScraperFieldSelector>) => {
    const fields = editorTemplate.selectors?.fields || []
    setEditorTemplate({
      ...editorTemplate,
      selectors: {
        ...editorTemplate.selectors,
        fields: fields.map((f, i) => (i === index ? { ...f, ...field } : f)),
        container: editorTemplate.selectors?.container || 'body'
      }
    })
  }

  const removeField = (index: number) => {
    const fields = editorTemplate.selectors?.fields || []
    setEditorTemplate({
      ...editorTemplate,
      selectors: {
        container: editorTemplate.selectors?.container || 'body',
        fields: fields.filter((_, i) => i !== index)
      }
    })
  }

  if (showEditor) {
    return (
      <div
        style={{
          padding: 16,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          color: 'var(--arix-text-primary)'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12
          }}
        >
          <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>
            <Code size={13} style={{ marginRight: 6 }} /> {editorTemplate.id ? 'Edit' : 'Create'}{' '}
            Template
          </h3>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={() => setShowEditor(false)}
              style={{
                padding: '4px 10px',
                background: 'transparent',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: 'var(--arix-text-secondary)',
                fontSize: 10,
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              style={{
                padding: '4px 10px',
                background: 'var(--arix-accent)',
                border: 'none',
                borderRadius: 4,
                color: '#fff',
                fontSize: 10,
                cursor: 'pointer'
              }}
            >
              Save
            </button>
          </div>
        </div>
        <div
          style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, overflowY: 'auto' }}
        >
          <div>
            <label
              style={{
                color: 'var(--arix-text-secondary)',
                fontSize: 10,
                display: 'block',
                marginBottom: 4
              }}
            >
              Template Name
            </label>
            <input
              type="text"
              value={editorTemplate.name || ''}
              onChange={(e) => setEditorTemplate({ ...editorTemplate, name: e.target.value })}
              style={{
                width: '100%',
                padding: 6,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: '#fff',
                fontSize: 11,
                outline: 'none'
              }}
              placeholder="e.g. Google Maps Business"
            />
          </div>
          <div>
            <label
              style={{
                color: 'var(--arix-text-secondary)',
                fontSize: 10,
                display: 'block',
                marginBottom: 4
              }}
            >
              URL Pattern (regex)
            </label>
            <input
              type="text"
              value={editorTemplate.urlPattern || '.*'}
              onChange={(e) => setEditorTemplate({ ...editorTemplate, urlPattern: e.target.value })}
              style={{
                width: '100%',
                padding: 6,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: '#fff',
                fontSize: 11,
                outline: 'none'
              }}
              placeholder="e.g. .*\.google\.com/maps.*"
            />
          </div>
          <div>
            <label
              style={{
                color: 'var(--arix-text-secondary)',
                fontSize: 10,
                display: 'block',
                marginBottom: 4
              }}
            >
              Container Selector
            </label>
            <input
              type="text"
              value={editorTemplate.selectors?.container || 'body'}
              onChange={(e) =>
                setEditorTemplate({
                  ...editorTemplate,
                  selectors: {
                    container: e.target.value,
                    fields: editorTemplate.selectors?.fields || []
                  }
                })
              }
              style={{
                width: '100%',
                padding: 6,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: '#fff',
                fontSize: 11,
                outline: 'none'
              }}
              placeholder=".result-card, .listing-card"
            />
          </div>
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6
              }}
            >
              <label style={{ color: 'var(--arix-text-secondary)', fontSize: 10 }}>
                Field Selectors
              </label>
              <button
                onClick={addField}
                style={{
                  padding: '3px 8px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  borderRadius: 4,
                  color: '#fff',
                  fontSize: 9,
                  cursor: 'pointer'
                }}
              >
                + Add Field
              </button>
            </div>
            {(editorTemplate.selectors?.fields || []).map((field, i) => (
              <div
                key={i}
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  padding: 10,
                  marginBottom: 6,
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center'
                }}
              >
                <input
                  type="text"
                  placeholder="field name"
                  value={field.name}
                  onChange={(e) => updateField(i, { name: e.target.value })}
                  style={{
                    flex: 1,
                    padding: 4,
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: '#fff',
                    fontSize: 10,
                    outline: 'none'
                  }}
                />
                <input
                  type="text"
                  placeholder="CSS selector"
                  value={field.selector}
                  onChange={(e) => updateField(i, { selector: e.target.value })}
                  style={{
                    flex: 2,
                    padding: 4,
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: '#fff',
                    fontSize: 10,
                    outline: 'none'
                  }}
                />
                <input
                  type="text"
                  placeholder="attr (optional)"
                  value={field.attribute || ''}
                  onChange={(e) => updateField(i, { attribute: e.target.value || undefined })}
                  style={{
                    flex: 1,
                    padding: 4,
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: '#fff',
                    fontSize: 10,
                    outline: 'none'
                  }}
                />
                <button
                  onClick={() => removeField(i)}
                  style={{
                    padding: 2,
                    background: 'transparent',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer'
                  }}
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        padding: 16,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        color: 'var(--arix-text-primary)'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
          flexShrink: 0
        }}
      >
        <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>
          <Code size={13} style={{ marginRight: 6 }} /> Scraper Templates
        </h3>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={handleAutoGenerate}
            disabled={!activeTabId}
            style={{
              padding: '4px 8px',
              background: 'transparent',
              border: '1px solid var(--arix-border)',
              borderRadius: 4,
              color: 'var(--arix-text-secondary)',
              fontSize: 10,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
            title="Auto-generate template from current page"
          >
            <RefreshCw size={10} /> Generate
          </button>
          <button
            onClick={() => setShowEditor(true)}
            style={{
              padding: '4px 8px',
              background: 'var(--arix-accent)',
              border: 'none',
              borderRadius: 4,
              color: '#fff',
              fontSize: 10,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <Copy size={10} /> New Template
          </button>
        </div>
      </div>

      {templates.length === 0 ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            color: 'var(--arix-text-secondary)'
          }}
        >
          <Code size={32} style={{ opacity: 0.2 }} />
          <p style={{ fontSize: 11, textAlign: 'center' }}>No extraction templates saved yet.</p>
          <p style={{ fontSize: 10, textAlign: 'center', opacity: 0.6 }}>
            Create a template to save reusable scraping rules for a website.
          </p>
        </div>
      ) : (
        <div
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}
        >
          {templates.map((t) => (
            <div
              key={t.id}
              onClick={() => setSelectedTemplate(t)}
              style={{
                padding: 12,
                background:
                  selectedTemplate?.id === t.id ? 'rgba(255,0,60,0.1)' : 'var(--arix-bg-surface)',
                border:
                  selectedTemplate?.id === t.id
                    ? '1px solid var(--arix-accent)'
                    : '1px solid var(--arix-border)',
                borderRadius: 6,
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 4
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>{t.name}</div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(t.id)
                    }}
                    style={{
                      padding: 2,
                      background: 'transparent',
                      border: 'none',
                      color: '#ef4444',
                      cursor: 'pointer'
                    }}
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              </div>
              <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                Pattern: {t.urlPattern} · {t.selectors.fields.length} fields · v{t.version}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedTemplate && (
        <div
          style={{
            marginTop: 8,
            padding: 8,
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            background: 'rgba(0,0,0,0.2)',
            flexShrink: 0
          }}
        >
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 6 }}>
            Selected: {selectedTemplate.name} ({selectedTemplate.selectors.fields.length} fields)
          </div>
          <button
            onClick={handleApplyToTab}
            disabled={!activeTabId}
            style={{
              width: '100%',
              padding: '8px',
              background: activeTabId
                ? 'linear-gradient(135deg, #22c55e, #16a34a)'
                : 'rgba(255,255,255,0.05)',
              border: 'none',
              borderRadius: 6,
              color: activeTabId ? '#fff' : 'var(--arix-text-secondary)',
              fontSize: 10,
              fontWeight: 600,
              cursor: activeTabId ? 'pointer' : 'not-allowed'
            }}
          >
            {activeTabId ? 'Apply to Active Tab' : 'Open a tab first'}
          </button>
        </div>
      )}
    </div>
  )
}
