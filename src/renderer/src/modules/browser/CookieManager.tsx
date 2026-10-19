import React, { useEffect, useState } from 'react'
import {
  Cookie,
  Trash2,
  Edit3,
  Download,
  Upload,
  Search,
  RefreshCw,
  Copy,
  Plus,
  X
} from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

interface CookieRecord {
  name: string
  value: string
  domain: string
  path: string
  expires: number
  httpOnly: boolean
  secure: boolean
  sameSite: string
  session: boolean
}

interface CookieManagerProps {
  profileId: string
  onClose?: () => void
}

export const CookieManager: React.FC<CookieManagerProps> = ({ profileId, onClose }) => {
  const [cookies, setCookies] = useState<CookieRecord[]>([])
  const [filter, setFilter] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [importText, setImportText] = useState('')
  const [editingCookie, setEditingCookie] = useState<CookieRecord | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const { activeModule } = useUIStore()

  const fetchCookies = async () => {
    setIsLoading(true)
    try {
      const result = await window.arix?.cookieList(profileId)
      setCookies(result || [])
    } catch (e) {
      console.error('Failed to fetch cookies:', e)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchCookies()
  }, [profileId])

  const filtered = cookies.filter(
    (c) =>
      c.name.toLowerCase().includes(filter.toLowerCase()) ||
      c.domain.toLowerCase().includes(filter.toLowerCase()) ||
      c.value.toLowerCase().includes(filter.toLowerCase())
  )

  const handleDelete = async (cookie: CookieRecord) => {
    try {
      // Handler deletes by name (+ optional url); it ignores domain/path.
      await window.arix?.cookieDelete(profileId, undefined, cookie.name)
      setCookies(
        cookies.filter(
          (c) => !(c.name === cookie.name && c.domain === cookie.domain && c.path === cookie.path)
        )
      )
    } catch (e: any) {
      console.error('Failed to delete cookie:', e)
    }
  }

  const handleSaveEdit = async () => {
    if (!editingCookie) return
    try {
      await window.arix?.cookieSet(profileId, editingCookie)
      await fetchCookies()
      setEditingCookie(null)
    } catch (e: any) {
      console.error('Failed to save cookie:', e)
    }
  }

  const handleExport = async () => {
    try {
      const result = await window.arix?.cookieExport(profileId)
      if (result && result.path) {
        const link = document.createElement('a')
        link.href = `file://${result.path}`
        link.download = result.filename
        link.click()
      }
    } catch (e: any) {
      console.error('Failed to export cookies:', e)
    }
  }

  const handleImport = async () => {
    try {
      // Handler expects { profileId, data }; the old call sent `cookieJson`
      // which the handler ignored, so imports never applied.
      const result = await window.arix?.cookieImport(profileId, importText)
      if (result.success) {
        await fetchCookies()
        setShowImport(false)
        setImportText('')
      }
    } catch (e: any) {
      console.error('Failed to import cookies:', e)
    }
  }

  const copyValue = (value: string) => {
    navigator.clipboard.writeText(value)
  }

  const formatExpiry = (ts: number) => {
    if (!ts || ts === 0) return 'Session'
    const d = new Date(ts * 1000)
    return d.toLocaleDateString()
  }

  if (activeModule !== 'browser') return null

  return (
    <div
      style={{
        padding: 16,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        color: 'var(--arix-text-primary)',
        overflow: 'hidden'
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
          <Cookie size={13} style={{ marginRight: 6 }} /> Cookie Manager
        </h3>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={handleExport}
            title="Export all cookies as JSON"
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
          >
            <Download size={10} /> Export
          </button>
          <button
            onClick={() => setShowImport(true)}
            title="Import cookies from JSON"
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
          >
            <Upload size={10} /> Import
          </button>
          <button
            onClick={fetchCookies}
            title="Refresh cookies"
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
          >
            <RefreshCw size={10} />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              style={{
                padding: '2px 6px',
                background: 'transparent',
                border: 'none',
                color: 'var(--arix-text-secondary)',
                fontSize: 14,
                cursor: 'pointer'
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div style={{ marginBottom: 8 }}>
        <div style={{ position: 'relative' }}>
          <Search
            size={10}
            style={{
              position: 'absolute',
              left: 6,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--arix-text-secondary)'
            }}
          />
          <input
            type="text"
            placeholder="Filter cookies by name, domain, or value..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 8px 6px 26px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-primary)',
              fontSize: 11,
              outline: 'none'
            }}
          />
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          border: '1px solid var(--arix-border)',
          borderRadius: 6,
          overflow: 'hidden'
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
              <th
                style={{
                  padding: '6px 8px',
                  textAlign: 'left',
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 600
                }}
              >
                Name
              </th>
              <th
                style={{
                  padding: '6px 8px',
                  textAlign: 'left',
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 600
                }}
              >
                Value
              </th>
              <th
                style={{
                  padding: '6px 8px',
                  textAlign: 'left',
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 600
                }}
              >
                Domain
              </th>
              <th
                style={{
                  padding: '6px 8px',
                  textAlign: 'left',
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 600
                }}
              >
                Path
              </th>
              <th
                style={{
                  padding: '6px 8px',
                  textAlign: 'left',
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 600
                }}
              >
                Expires
              </th>
              <th
                style={{
                  padding: '6px 8px',
                  textAlign: 'left',
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 600
                }}
              >
                Flags
              </th>
              <th
                style={{
                  padding: '6px 8px',
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 600
                }}
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c, i) => (
              <tr
                key={`${c.name}-${c.domain}-${c.path}-${i}`}
                style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}
              >
                <td style={{ padding: '6px 8px', color: 'var(--arix-text-primary)' }}>{c.name}</td>
                <td style={{ padding: '6px 8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <code
                      style={{
                        fontSize: 9,
                        color: 'var(--arix-text-secondary)',
                        background: 'rgba(0,0,0,0.2)',
                        padding: '2px 6px',
                        borderRadius: 3,
                        maxWidth: 120,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                      title={c.value}
                    >
                      {c.value.length > 20 ? c.value.slice(0, 20) + '...' : c.value}
                    </code>
                    <button
                      onClick={() => copyValue(c.value)}
                      title="Copy value"
                      style={{
                        padding: 0,
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--arix-text-secondary)',
                        cursor: 'pointer',
                        fontSize: 9
                      }}
                    >
                      <Copy size={10} />
                    </button>
                  </div>
                </td>
                <td style={{ padding: '6px 8px', color: 'var(--arix-text-secondary)' }}>
                  {c.domain}
                </td>
                <td style={{ padding: '6px 8px', color: 'var(--arix-text-secondary)' }}>
                  {c.path}
                </td>
                <td style={{ padding: '6px 8px', color: 'var(--arix-text-secondary)' }}>
                  {formatExpiry(c.expires)}
                </td>
                <td style={{ padding: '6px 8px' }}>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {c.httpOnly && (
                      <span
                        style={{
                          fontSize: 9,
                          padding: '1px 4px',
                          background: 'rgba(255,0,60,0.15)',
                          borderRadius: 3,
                          color: 'var(--arix-danger)'
                        }}
                      >
                        HTTP
                      </span>
                    )}
                    {c.secure && (
                      <span
                        style={{
                          fontSize: 9,
                          padding: '1px 4px',
                          background: 'rgba(34,197,94,0.15)',
                          borderRadius: 3,
                          color: 'var(--arix-success)'
                        }}
                      >
                        SEC
                      </span>
                    )}
                  </div>
                </td>
                <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                    <button
                      onClick={() => setEditingCookie(c)}
                      title="Edit cookie"
                      style={{
                        padding: 2,
                        background: 'transparent',
                        border: '1px solid var(--arix-border)',
                        borderRadius: 3,
                        color: 'var(--arix-text-secondary)',
                        cursor: 'pointer',
                        fontSize: 9,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Edit3 size={10} />
                    </button>
                    <button
                      onClick={() => handleDelete(c)}
                      title="Delete cookie"
                      style={{
                        padding: 2,
                        background: 'transparent',
                        border: '1px solid rgba(239,68,68,0.3)',
                        borderRadius: 3,
                        color: 'var(--arix-danger)',
                        cursor: 'pointer',
                        fontSize: 9,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Trash2 size={10} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && !isLoading && (
          <div
            style={{
              padding: 20,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            No cookies found for this session
          </div>
        )}
      </div>

      {showImport && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000
          }}
        >
          <div
            style={{
              width: 400,
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20
            }}
          >
            <h4
              style={{
                margin: '0 0 12px 0',
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--arix-text-primary)'
              }}
            >
              Import Cookies from JSON
            </h4>
            <p style={{ margin: '0 0 12px 0', fontSize: 10, color: 'var(--arix-text-secondary)' }}>
              Paste JSON array of cookie objects. Each cookie should have name, value, domain, path,
              and optional flags.
            </p>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='[{"name":"example","value":"abc123","domain":"example.com","path":"/","secure":true}]'
              style={{
                width: '100%',
                height: 120,
                padding: 8,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                fontSize: 10,
                fontFamily: 'monospace',
                outline: 'none',
                resize: 'vertical'
              }}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowImport(false)}
                style={{
                  padding: '6px 14px',
                  background: 'transparent',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-secondary)',
                  fontSize: 11,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleImport}
                style={{
                  padding: '6px 14px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  borderRadius: 6,
                  color: 'var(--arix-on-accent)',
                  fontSize: 11,
                  cursor: 'pointer'
                }}
              >
                Import
              </button>
            </div>
          </div>
        </div>
      )}

      {editingCookie && (
        <CookieEditModal
          cookie={editingCookie}
          onClose={() => setEditingCookie(null)}
          onSave={async (updated: CookieRecord) => {
            await window.arix?.cookieSet(profileId, updated)
            setEditingCookie(null)
            fetchCookies()
          }}
        />
      )}
    </div>
  )
}

interface CookieEditModalProps {
  cookie: CookieRecord
  onClose: () => void
  onSave: (cookie: CookieRecord) => Promise<void>
}

const CookieEditModal: React.FC<CookieEditModalProps> = ({ cookie, onClose, onSave }) => {
  const [form, setForm] = useState<CookieRecord>({ ...cookie })

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000
      }}
    >
      <div
        style={{
          width: 360,
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: 12,
          padding: 20
        }}
      >
        <h4
          style={{
            margin: '0 0 12px 0',
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--arix-text-primary)'
          }}
        >
          Edit Cookie: {cookie.name}
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 11 }}>
          <div>
            <label
              style={{ color: 'var(--arix-text-secondary)', marginBottom: 4, display: 'block' }}
            >
              Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              style={{
                width: '100%',
                padding: 6,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: 'var(--arix-text-primary)',
                fontSize: 11,
                outline: 'none'
              }}
            />
          </div>
          <div>
            <label
              style={{ color: 'var(--arix-text-secondary)', marginBottom: 4, display: 'block' }}
            >
              Value
            </label>
            <input
              type="text"
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              style={{
                width: '100%',
                padding: 6,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: 'var(--arix-text-primary)',
                fontSize: 11,
                outline: 'none'
              }}
            />
          </div>
          <div>
            <label
              style={{ color: 'var(--arix-text-secondary)', marginBottom: 4, display: 'block' }}
            >
              Domain
            </label>
            <input
              type="text"
              value={form.domain}
              onChange={(e) => setForm({ ...form, domain: e.target.value })}
              style={{
                width: '100%',
                padding: 6,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: 'var(--arix-text-primary)',
                fontSize: 11,
                outline: 'none'
              }}
            />
          </div>
          <div>
            <label
              style={{ color: 'var(--arix-text-secondary)', marginBottom: 4, display: 'block' }}
            >
              Path
            </label>
            <input
              type="text"
              value={form.path}
              onChange={(e) => setForm({ ...form, path: e.target.value })}
              style={{
                width: '100%',
                padding: 6,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: 'var(--arix-text-primary)',
                fontSize: 11,
                outline: 'none'
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 10,
                color: 'var(--arix-text-secondary)'
              }}
            >
              <input
                type="checkbox"
                checked={form.httpOnly}
                onChange={(e) => setForm({ ...form, httpOnly: e.target.checked })}
                style={{ accentColor: 'var(--arix-accent)' }}
              />
              HttpOnly
            </label>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 10,
                color: 'var(--arix-text-secondary)'
              }}
            >
              <input
                type="checkbox"
                checked={form.secure}
                onChange={(e) => setForm({ ...form, secure: e.target.checked })}
                style={{ accentColor: 'var(--arix-accent)' }}
              />
              Secure
            </label>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{
              padding: '6px 14px',
              background: 'transparent',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-secondary)',
              fontSize: 11,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(form)}
            style={{
              padding: '6px 14px',
              background: 'var(--arix-accent)',
              border: 'none',
              borderRadius: 6,
              color: 'var(--arix-on-accent)',
              fontSize: 11,
              cursor: 'pointer'
            }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
