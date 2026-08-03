import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Plus, FileText, Trash, Settings, HelpCircle } from 'lucide-react'
import { ActionConfirmation } from '../feedback/ActionConfirmation'
import { LiveProgressBar } from '../feedback/LiveProgressBar'
import { InlineHelp } from '../feedback/InlineHelp'
import { Confetti } from '../feedback/Confetti'
import { SuccessAnimation } from '../feedback/SuccessAnimation'
import { IntelligentLoadingScreen } from '../feedback/IntelligentLoadingScreen'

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

  // AI template copilot states
  const [aiNiche, setAiNiche] = useState('')
  const [aiTarget, setAiTarget] = useState('')
  const [isGeneratingAI, setIsGeneratingAI] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false)
  const [showAiLoading, setShowAiLoading] = useState(false)

  const handleGenerateAITemplate = async () => {
    setIsGeneratingAI(true)
    setShowAiLoading(true)
    const loadId = toast.loading('Consulting AI outreach Copilot...')
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('openai:generateTemplate', {
        niche: aiNiche,
        targetAudience: aiTarget
      })
      if (res) {
        setNewTemplateSubject(res.subject || '')
        setNewTemplateBody(res.body || '')
        setNewTemplateName(`${aiNiche || 'AI'} Outreach Pitch`)
        toast.success('AI outreach copy generated! Review details below.', { id: loadId })
        setShowConfetti(true)
      }
    } catch (e: any) {
      toast.error('AI generation failed: ' + e.message, { id: loadId })
    }
    setIsGeneratingAI(false)
    setShowAiLoading(false)
  }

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
      toast.success('Outreach template saved successfully!')
      setShowSuccessAnimation(true)
    } catch (err: any) {
      toast.error('Failed to save template: ' + err.message)
    }
  }

  const handleDeleteTemplate = async (id: string) => {
    const nextList = templates.filter((t) => t.id !== id)
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('templates:save', { templates: nextList })
      loadTemplates()
      toast.success('Template deleted')
    } catch (e) {
      console.error(e)
    }
  }

  const handleDeleteWithConfirm = (id: string) => {
    setConfirmDeleteId(id)
  }

  const [progress, setProgress] = useState<{ sent: number; total: number; active: boolean }>({
    sent: 0,
    total: 0,
    active: false
  })

  useEffect(() => {
    // @ts-ignore
    const listener = (_, data) => {
      setProgress({
        sent: data.sent,
        total: data.total,
        active: data.sent < data.total
      })
    }
    // @ts-ignore
    window.electron?.ipcRenderer.on('campaign:progress', listener)
    return () => {
      // @ts-ignore
      window.electron?.ipcRenderer.removeListener('campaign:progress', listener)
    }
  }, [])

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
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Outreach Campaigns</h1>
          <span style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
            Design cold outbox email templates, sequence variables, and manage prospects copy
          </span>
        </div>
        {progress.active && (
          <div
            style={{
              background: 'rgba(99, 102, 241, 0.1)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              borderRadius: 10,
              padding: '10px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              width: 240
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                fontWeight: 600
              }}
            >
              <span style={{ color: 'var(--arix-accent)' }}>Active Send Queue</span>
              <span>
                {progress.sent} / {progress.total}
              </span>
            </div>
            <div
              style={{
                width: '100%',
                height: 6,
                background: 'rgba(255,255,255,0.06)',
                borderRadius: 3,
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${(progress.sent / progress.total) * 100}%`,
                  height: '100%',
                  background: 'var(--arix-accent)',
                  transition: 'width 0.4s ease'
                }}
              />
            </div>
          </div>
        )}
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

          {/* AI Template Copilot Panel */}
          <div
            style={{
              background: 'rgba(99, 102, 241, 0.05)',
              border: '1px solid rgba(99, 102, 241, 0.2)',
              borderRadius: 8,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 8
            }}
          >
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              ✨ AI Template Copilot
              <InlineHelp content="Generate AI-powered outreach templates by describing your niche and target audience." />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input
                type="text"
                placeholder="Niche (e.g. SEO, Web Dev)"
                value={aiNiche}
                onChange={(e) => setAiNiche(e.target.value)}
                style={{
                  padding: '5px 8px',
                  borderRadius: 4,
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid var(--arix-border)',
                  color: '#fff',
                  fontSize: 11
                }}
              />
              <input
                type="text"
                placeholder="Target (e.g. Dentists)"
                value={aiTarget}
                onChange={(e) => setAiTarget(e.target.value)}
                style={{
                  padding: '5px 8px',
                  borderRadius: 4,
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid var(--arix-border)',
                  color: '#fff',
                  fontSize: 11
                }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {isGeneratingAI && (
                <LiveProgressBar
                  value={100}
                  indeterminate
                  animated
                  striped
                  color="var(--arix-accent)"
                  height={3}
                  showValue={false}
                />
              )}
              <button
                type="button"
                onClick={handleGenerateAITemplate}
                disabled={isGeneratingAI}
                style={{
                  padding: '6px 12px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  borderRadius: 4,
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  alignSelf: 'flex-start'
                }}
              >
                {isGeneratingAI ? 'Generating Copy...' : 'Generate AI outreach Template'}
              </button>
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
                      onClick={() => handleDeleteWithConfirm(t.id)}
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
            {confirmDeleteId && (
              <ActionConfirmation
                variant="danger"
                message="Are you sure you want to delete this outreach template? This action cannot be undone."
                confirmLabel="Delete Template"
                onConfirm={() => {
                  handleDeleteTemplate(confirmDeleteId)
                  setConfirmDeleteId(null)
                }}
                onCancel={() => setConfirmDeleteId(null)}
              />
            )}
          </div>
        </div>
      </div>
      <Confetti active={showConfetti} duration={4000} onComplete={() => setShowConfetti(false)} />
      {showSuccessAnimation && (
        <SuccessAnimation
          message="Template saved!"
          duration={3000}
          onComplete={() => setShowSuccessAnimation(false)}
        />
      )}
      {showAiLoading && (
        <IntelligentLoadingScreen
          message="Generating AI outreach copy..."
          steps={[
            { id: 'init', label: 'Initializing AI model', status: 'complete' },
            { id: 'generate', label: 'Generating content', status: 'active' },
            { id: 'apply', label: 'Applying to template editor', status: 'pending' }
          ]}
          activeStepId="generate"
        />
      )}
    </div>
  )
}
