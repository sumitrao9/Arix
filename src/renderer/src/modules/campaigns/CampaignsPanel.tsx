import React, { useState, useEffect } from 'react'
import { Plus, FileText, Trash, Settings } from 'lucide-react'

export const CampaignsPanel: React.FC = () => {
  const [templates, setTemplates] = useState<any[]>([])

  // New template form state
  const [newTemplateName, setNewTemplateName] = useState('')
  const [newTemplateSubject, setNewTemplateSubject] = useState('')
  const [newTemplateBody, setNewTemplateBody] = useState('')

  // Campaign parameters (limits, schedule, bounce options)
  const [dailyLimit, setDailyLimit] = useState(50)
  const [sendInterval, setSendInterval] = useState(120) // in seconds
  const [stopOnReply, setStopOnReply] = useState(true)
  const [followUpDays, setFollowUpDays] = useState(3)

  const loadTemplates = async () => {
    try {
      // @ts-ignore
      const list = (await window.electron?.ipcRenderer.invoke('templates:list')) || []
      setTemplates(list)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadTemplates()
  }, [])

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTemplateName) return
    const nextList = [
      ...templates,
      {
        id: `t-${Date.now()}`,
        name: newTemplateName,
        subject: newTemplateSubject,
        body: newTemplateBody
      }
    ]
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('templates:save', { templates: nextList })
      setNewTemplateName('')
      setNewTemplateSubject('')
      setNewTemplateBody('')
      loadTemplates()
      alert('Outreach template saved successfully!')
    } catch (err: any) {
      console.error(err)
      alert('Failed to save template: ' + err.message)
    }
  }

  const handleDeleteTemplate = async (id: string) => {
    const nextList = templates.filter((t) => t.id !== id)
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('templates:save', { templates: nextList })
      loadTemplates()
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div
      style={{
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 16,
        overflow: 'hidden',
        color: 'var(--arix-text-primary)'
      }}
    >
      <div style={{ flexShrink: 0 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Outreach Campaigns</h2>
        <span style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
          Design cold outbox email templates, sequence variables, and manage prospects copy
        </span>
      </div>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1.2fr 1.8fr',
          gap: 16,
          minHeight: 0
        }}
      >
        {/* Left Form: Create Template & Settings */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            background: 'var(--arix-bg-surface)',
            borderRadius: 12,
            border: '1px solid var(--arix-border)',
            padding: 20,
            overflowY: 'auto'
          }}
        >
          {/* Settings Section */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 10
            }}
          >
            <h4
              style={{
                margin: 0,
                fontSize: 12,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <Settings size={14} color="var(--arix-accent)" /> Sequence Scheduling & Delivery
              Limits
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label>Daily Limit (Emails)</label>
                <input
                  type="number"
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(Number(e.target.value))}
                  style={{
                    padding: 6,
                    borderRadius: 6,
                    background: 'var(--arix-bg)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid var(--arix-border)',
                    fontSize: 12
                  }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label>Send Interval (Secs)</label>
                <input
                  type="number"
                  value={sendInterval}
                  onChange={(e) => setSendInterval(Number(e.target.value))}
                  style={{
                    padding: 6,
                    borderRadius: 6,
                    background: 'var(--arix-bg)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid var(--arix-border)',
                    fontSize: 12
                  }}
                />
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                fontSize: 12,
                marginTop: 4
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label>Follow-up Delay (Days)</label>
                <input
                  type="number"
                  value={followUpDays}
                  onChange={(e) => setFollowUpDays(Number(e.target.value))}
                  style={{
                    padding: 6,
                    borderRadius: 6,
                    background: 'var(--arix-bg)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid var(--arix-border)',
                    fontSize: 12
                  }}
                />
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  height: '100%',
                  marginTop: 14
                }}
              >
                <input
                  type="checkbox"
                  id="stopOnReply"
                  checked={stopOnReply}
                  onChange={(e) => setStopOnReply(e.target.checked)}
                />
                <label htmlFor="stopOnReply" style={{ cursor: 'pointer' }}>
                  Stop on reply/bounce
                </label>
              </div>
            </div>
          </div>

          <hr style={{ border: 'none', borderBottom: '1px solid var(--arix-border)', margin: 0 }} />

          <h3
            style={{
              margin: 0,
              fontSize: 14,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <Plus size={16} color="var(--arix-accent)" /> Create Outreach Template
          </h3>

          <form
            onSubmit={handleSaveTemplate}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                Template Name
              </label>
              <input
                type="text"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                placeholder="e.g. Cold Outreach Proposal"
                required
                style={{
                  padding: 8,
                  borderRadius: 6,
                  background: 'var(--arix-bg)',
                  color: 'var(--arix-text-primary)',
                  border: '1px solid var(--arix-border)',
                  fontSize: 13,
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                Subject Line
              </label>
              <input
                type="text"
                value={newTemplateSubject}
                onChange={(e) => setNewTemplateSubject(e.target.value)}
                placeholder="e.g. Question regarding {{businessName}}"
                required
                style={{
                  padding: 8,
                  borderRadius: 6,
                  background: 'var(--arix-bg)',
                  color: 'var(--arix-text-primary)',
                  border: '1px solid var(--arix-border)',
                  fontSize: 13,
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>Body Copy</label>
              <textarea
                value={newTemplateBody}
                onChange={(e) => setNewTemplateBody(e.target.value)}
                placeholder="Hi, I noticed some web opportunities for {{businessName}} and would love to help..."
                required
                rows={4}
                style={{
                  padding: 8,
                  borderRadius: 6,
                  background: 'var(--arix-bg)',
                  color: 'var(--arix-text-primary)',
                  border: '1px solid var(--arix-border)',
                  fontSize: 13,
                  outline: 'none',
                  resize: 'none',
                  fontFamily: 'inherit'
                }}
              />
              <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
                💡 Tip: Use double braces <code>{'{{businessName}}'}</code> for personalization.
              </span>
            </div>

            <button
              type="submit"
              style={{
                padding: 10,
                background: 'var(--arix-accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                marginTop: 8
              }}
            >
              Save Template
            </button>
          </form>
        </div>

        {/* Right List: Outreach Templates */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            background: 'var(--arix-bg-elevated)',
            borderRadius: 12,
            border: '1px solid var(--arix-border)',
            padding: 20,
            minHeight: 0
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: 14,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <FileText size={16} color="var(--arix-accent)" /> Outreach Templates ({templates.length}
            )
          </h3>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 10
            }}
          >
            {templates.length === 0 ? (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)',
                  fontSize: 13
                }}
              >
                No templates created yet. Set up your first template on the left.
              </div>
            ) : (
              templates.map((t) => (
                <div
                  key={t.id}
                  style={{
                    padding: 14,
                    background: 'var(--arix-bg-surface)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 8,
                    position: 'relative'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start'
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{t.name}</div>
                    <button
                      onClick={() => handleDeleteTemplate(t.id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        padding: 2
                      }}
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--arix-accent)', marginTop: 4 }}>
                    Subject: {t.subject}
                  </div>
                  <p
                    style={{
                      fontSize: 11,
                      color: 'var(--arix-text-secondary)',
                      margin: '8px 0 0 0',
                      whiteSpace: 'pre-wrap',
                      lineHeight: 1.4
                    }}
                  >
                    {t.body}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
