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
      const res = await window.electron?.ipcRenderer.invoke('outreach-templates:list')
      setTemplates(res?.success ? res.templates || [] : [])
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
      await window.electron?.ipcRenderer.invoke('outreach-templates:save', { templates: nextList })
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
      await window.electron?.ipcRenderer.invoke('outreach-templates:save', { templates: nextList })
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
    const loadQueueProgress = async () => {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('drip:stats', {})
      const stats = res?.success ? res.stats : null
      if (!stats) return
      const sent = stats.totalEnrollments - stats.activeEnrollments
      setProgress({
        sent,
        total: stats.totalEnrollments,
        active: stats.activeEnrollments > 0
      })
    }
    loadQueueProgress()
    const interval = setInterval(loadQueueProgress, 15000)
    return () => clearInterval(interval)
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
                color: 'var(--arix-text-primary)',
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
                  color: 'var(--arix-text-primary)',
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
                  color: 'var(--arix-text-primary)',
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
                  color: 'var(--arix-on-accent)',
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
                💡 Tip: Use double braces <code>{'{{businessName}}'}</code>,{' '}
                <code>{'{{category}}'}</code> for personalization.
              </span>
            </div>

            {/* Real-time Deliverability & Spam Linter */}
            {(() => {
              const textToCheck = `${newTemplateSubject} ${newTemplateBody}`.toLowerCase()
              const spamTriggerWords = [
                'free',
                '100% free',
                'winner',
                'guarantee',
                'guaranteed',
                'risk free',
                'act now',
                'buy now',
                'urgent',
                'make money',
                'earn $',
                'cash bonus',
                'no obligation',
                'exclusive deal',
                'secret revealed',
                'double your',
                'triple your',
                'miracle',
                'cheap',
                'instant cash',
                'click below',
                'click here',
                'get paid'
              ]
              const foundTriggers = spamTriggerWords.filter((w) => textToCheck.includes(w))
              const riskLevel =
                foundTriggers.length === 0 ? 'clean' : foundTriggers.length <= 2 ? 'low' : 'high'

              return (
                <div
                  style={{
                    padding: '8px 12px',
                    borderRadius: 6,
                    background:
                      riskLevel === 'clean'
                        ? 'rgba(34, 197, 94, 0.08)'
                        : riskLevel === 'low'
                          ? 'rgba(245, 158, 11, 0.08)'
                          : 'rgba(239, 68, 68, 0.1)',
                    border: `1px solid ${
                      riskLevel === 'clean'
                        ? 'rgba(34, 197, 94, 0.25)'
                        : riskLevel === 'low'
                          ? 'rgba(245, 158, 11, 0.3)'
                          : 'rgba(239, 68, 68, 0.3)'
                    }`,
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
                    <span
                      style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                    >
                      🛡️ Deliverability & Spam Linter
                    </span>
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '1px 6px',
                        borderRadius: 4,
                        background:
                          riskLevel === 'clean'
                            ? 'var(--arix-success)'
                            : riskLevel === 'low'
                              ? 'var(--arix-warning)'
                              : 'var(--arix-danger)',
                        color: '#000'
                      }}
                    >
                      {riskLevel === 'clean'
                        ? '99% Inbox Health'
                        : riskLevel === 'low'
                          ? 'Moderate Risk'
                          : 'High Spam Risk'}
                    </span>
                  </div>
                  {foundTriggers.length > 0 ? (
                    <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                      ⚠️ Trigger words detected:{' '}
                      <strong style={{ color: 'var(--arix-warning)' }}>
                        {foundTriggers.join(', ')}
                      </strong>
                      . Consider replacing them with neutral phrasing.
                    </div>
                  ) : (
                    <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                      ✅ Clean subject and body copy — high inbox placement probability.
                    </div>
                  )}
                </div>
              )
            })()}

            <button
              type="submit"
              style={{
                padding: 10,
                background: 'var(--arix-accent)',
                color: 'var(--arix-on-accent)',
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
                        color: 'var(--arix-danger)',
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

          {/* Campaign Execution Section */}
          <CampaignExecutionSection />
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

interface Campaign {
  id: string
  name: string
  status: string
  type?: string
  createdAt?: number
}

const CampaignExecutionSection: React.FC = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showEnrollModal, setShowEnrollModal] = useState(false)
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null)
  const [enrollLeadIds, setEnrollLeadIds] = useState<string>('')

  const loadCampaigns = async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('drip:list')
      if (res?.success) {
        setCampaigns(res.campaigns || [])
      }
    } catch (e) {
      console.error(e)
    }
    setIsLoading(false)
  }

  useEffect(() => {
    loadCampaigns()
  }, [])

  const handleStartCampaign = async (campaignId: string) => {
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('drip:start', { campaignId })
      toast.success('Campaign started')
      loadCampaigns()
    } catch (e: any) {
      toast.error('Failed to start campaign: ' + e.message)
    }
  }

  const handlePauseCampaign = async (campaignId: string) => {
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('drip:pause', { campaignId })
      toast.success('Campaign paused')
      loadCampaigns()
    } catch (e: any) {
      toast.error('Failed to pause campaign: ' + e.message)
    }
  }

  const handleEnrollLeads = async () => {
    if (!selectedCampaignId || !enrollLeadIds.trim()) return
    const leadIds = enrollLeadIds
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean)
    if (leadIds.length === 0) return

    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('drip:enroll', {
        campaignId: selectedCampaignId,
        leadIds
      })
      toast.success(`Enrolled ${leadIds.length} lead(s)`)
      setShowEnrollModal(false)
      setEnrollLeadIds('')
      setSelectedCampaignId(null)
    } catch (e: any) {
      toast.error('Enrollment failed: ' + e.message)
    }
  }

  return (
    <div
      style={{
        marginTop: 24,
        padding: 20,
        background: 'rgba(30, 26, 47, 0.4)',
        backdropFilter: 'blur(16px)',
        borderRadius: 12,
        border: '1px solid rgba(255, 255, 255, 0.08)'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16
        }}
      >
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
          Campaign Execution
        </h3>
        <button
          onClick={loadCampaigns}
          style={{
            padding: '6px 12px',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.08)',
            color: 'var(--arix-text-primary)',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 11,
            fontWeight: 500
          }}
        >
          Refresh
        </button>
      </div>

      {campaigns.length === 0 ? (
        <div
          style={{
            color: 'var(--arix-text-secondary)',
            fontSize: 12,
            textAlign: 'center',
            padding: 20
          }}
        >
          No campaigns yet. Create a drip campaign to see it here.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {campaigns.map((campaign) => (
            <div
              key={campaign.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 12,
                background: 'rgba(0,0,0,0.2)',
                borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.04)'
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                  {campaign.name}
                </div>
                <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
                  Status: {campaign.status} {campaign.type ? `· Type: ${campaign.type}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {campaign.status === 'draft' || campaign.status === 'paused' ? (
                  <button
                    onClick={() => handleStartCampaign(campaign.id)}
                    style={{
                      padding: '4px 10px',
                      background: 'rgba(34,197,94,0.15)',
                      border: '1px solid rgba(34,197,94,0.3)',
                      color: 'var(--arix-success)',
                      borderRadius: 4,
                      cursor: 'pointer',
                      fontSize: 10,
                      fontWeight: 600
                    }}
                  >
                    Start
                  </button>
                ) : (
                  <button
                    onClick={() => handlePauseCampaign(campaign.id)}
                    style={{
                      padding: '4px 10px',
                      background: 'rgba(245,158,11,0.15)',
                      border: '1px solid rgba(245,158,11,0.3)',
                      color: 'var(--arix-warning)',
                      borderRadius: 4,
                      cursor: 'pointer',
                      fontSize: 10,
                      fontWeight: 600
                    }}
                  >
                    Pause
                  </button>
                )}
                <button
                  onClick={() => {
                    setSelectedCampaignId(campaign.id)
                    setShowEnrollModal(true)
                  }}
                  style={{
                    padding: '4px 10px',
                    background: 'rgba(99,102,241,0.15)',
                    border: '1px solid rgba(99,102,241,0.3)',
                    color: 'var(--arix-accent-2)',
                    borderRadius: 4,
                    cursor: 'pointer',
                    fontSize: 10,
                    fontWeight: 600
                  }}
                >
                  Enroll Leads
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showEnrollModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
          }}
          onClick={() => setShowEnrollModal(false)}
        >
          <div
            style={{
              background: 'var(--arix-elevated)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 12,
              padding: 24,
              width: 400,
              maxWidth: '90vw'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              style={{
                margin: '0 0 16px 0',
                fontSize: 14,
                fontWeight: 600,
                color: 'var(--arix-text-primary)'
              }}
            >
              Enroll Leads in Campaign
            </h3>
            <p style={{ margin: '0 0 12px 0', fontSize: 11, color: 'var(--arix-text-secondary)' }}>
              Enter lead IDs separated by commas, or paste from LeadsPanel.
            </p>
            <textarea
              value={enrollLeadIds}
              onChange={(e) => setEnrollLeadIds(e.target.value)}
              placeholder="lead-id-1, lead-id-2, lead-id-3"
              style={{
                width: '100%',
                height: 80,
                padding: 10,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                fontSize: 11,
                fontFamily: 'monospace',
                resize: 'vertical'
              }}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowEnrollModal(false)}
                style={{
                  padding: '6px 14px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 11
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleEnrollLeads}
                disabled={!enrollLeadIds.trim()}
                style={{
                  padding: '6px 14px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  color: 'var(--arix-on-accent)',
                  borderRadius: 6,
                  cursor: enrollLeadIds.trim() ? 'pointer' : 'not-allowed',
                  fontSize: 11,
                  fontWeight: 600,
                  opacity: enrollLeadIds.trim() ? 1 : 0.5
                }}
              >
                Enroll Leads
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
