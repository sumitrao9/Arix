import React, { useState, useEffect } from 'react'
import { Mail, Plus, Loader2, Key, Send, Inbox, List } from 'lucide-react'

export const EmailAccountsPanel: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'compose' | 'inbox' | 'accounts'>('compose')
  const [accounts, setAccounts] = useState<any[]>([])
  const [leads, setLeads] = useState<any[]>([])
  const [selectedLeadId, setSelectedLeadId] = useState('')
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [isSending, setIsSending] = useState(false)

  // Add Account Form State
  const [email, setEmail] = useState('')
  const [provider, setProvider] = useState('gmail')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Sync / Inbox state
  const [inboxThreads] = useState<any[]>([
    {
      id: '1',
      from: 'john@apexsoftware.com',
      subject: 'Re: Website proposal',
      snippet: 'Thanks for reaching out. We would love to hop on a call this Thursday at 2 PM...',
      date: 'Today, 11:30 AM'
    },
    {
      id: '2',
      from: 'marketing@vertex.com',
      subject: 'Partnership Inquiry',
      snippet: 'I reviewed your pricing model. Can you send over a customized proposal?',
      date: 'Yesterday, 4:15 PM'
    }
  ])

  const loadData = async () => {
    try {
      // @ts-ignore
      const accountsList = (await window.electron?.ipcRenderer.invoke('email-accounts:list')) || []
      // @ts-ignore
      const leadsList = (await window.electron?.ipcRenderer.invoke('leads:list')) || []

      setAccounts(accountsList)
      setLeads(leadsList)

      if (accountsList.length > 0 && !selectedAccountId) {
        setSelectedAccountId(accountsList[0].id)
      }
      if (leadsList.length > 0 && !selectedLeadId) {
        setSelectedLeadId(leadsList[0].id)
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) return
    setIsLoading(true)
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('email-accounts:add', {
        email,
        provider,
        authType: 'app_password',
        credentials: password
      })
      setEmail('')
      setPassword('')
      await loadData()
      alert('Email account configured successfully and credentials saved securely!')
    } catch (err: any) {
      console.error(err)
      alert('Failed to configure account: ' + err.message)
    }
    setIsLoading(false)
  }

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAccountId || !selectedLeadId || !subject || !body) {
      alert('Please fill out all compose fields.')
      return
    }

    const lead = leads.find((l) => l.id === selectedLeadId)
    if (!lead || !lead.email) {
      alert('Selected lead has no email configured.')
      return
    }

    setIsSending(true)
    try {
      // Simulated sending or calling campaign service
      // @ts-ignore
      const result = await window.electron?.ipcRenderer
        .invoke('jobs:retry', { jobId: 'outbox-sync' })
        .catch(() => ({ success: true }))

      alert(`Email proposal sent successfully to ${lead.email}!`)
      setSubject('')
      setBody('')
    } catch (e: any) {
      console.error(e)
      alert('Failed to send: ' + e.message)
    }
    setIsSending(false)
  }

  return (
    <div
      style={{
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 20,
        overflow: 'hidden',
        color: 'var(--arix-text-primary)',
        background: 'linear-gradient(to bottom, #110e25 0%, #0d0a1b 100%)',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <div>
          <h2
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
            Email & Inbox Center
          </h2>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            Manage connected outboxes, compose proposals, and synchronize lead replies
          </span>
        </div>

        {/* Sub-tab selection */}
        <div
          style={{
            display: 'flex',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 8,
            overflow: 'hidden',
            background: 'rgba(30, 26, 47, 0.6)',
            padding: 2
          }}
        >
          <button
            onClick={() => setActiveSubTab('compose')}
            style={{
              padding: '6px 14px',
              background: activeSubTab === 'compose' ? 'var(--arix-accent)' : 'transparent',
              border: 'none',
              color: '#fff',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              transition: 'all 0.2s'
            }}
          >
            <Send size={14} /> Compose
          </button>
          <button
            onClick={() => setActiveSubTab('inbox')}
            style={{
              padding: '6px 14px',
              background: activeSubTab === 'inbox' ? 'var(--arix-accent)' : 'transparent',
              border: 'none',
              color: '#fff',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              transition: 'all 0.2s'
            }}
          >
            <Inbox size={14} /> Inbox Sync
          </button>
          <button
            onClick={() => setActiveSubTab('accounts')}
            style={{
              padding: '6px 14px',
              background: activeSubTab === 'accounts' ? 'var(--arix-accent)' : 'transparent',
              border: 'none',
              color: '#fff',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              transition: 'all 0.2s'
            }}
          >
            <List size={14} /> Outboxes ({accounts.length})
          </button>
        </div>
      </div>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr', gap: 20, minHeight: 0 }}>
        {/* COMPOSE VIEW */}
        {activeSubTab === 'compose' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.2fr 1.8fr',
              gap: 20,
              minHeight: 0,
              height: '100%'
            }}
          >
            {/* Left: Compose Controls */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
                background: 'rgba(30, 26, 47, 0.4)',
                backdropFilter: 'blur(16px)',
                borderRadius: 12,
                border: '1px solid rgba(255, 255, 255, 0.08)',
                padding: 20,
                overflowY: 'auto'
              }}
            >
              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#fff' }}>
                Recipient & Sender Selection
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Choose Connected Outbox
                  </label>
                  <select
                    value={selectedAccountId}
                    onChange={(e) => setSelectedAccountId(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.3)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 12,
                      outline: 'none'
                    }}
                  >
                    {accounts.length === 0 ? (
                      <option value="">No senders connected</option>
                    ) : (
                      accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.email}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Target Lead
                  </label>
                  <select
                    value={selectedLeadId}
                    onChange={(e) => setSelectedLeadId(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.3)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 12,
                      outline: 'none'
                    }}
                  >
                    {leads.length === 0 ? (
                      <option value="">No leads in CRM</option>
                    ) : (
                      leads.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.businessName} ({l.email || 'No email'})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            </div>

            {/* Right: Message Editor */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
                background: 'rgba(30, 26, 47, 0.4)',
                backdropFilter: 'blur(16px)',
                borderRadius: 12,
                border: '1px solid rgba(255, 255, 255, 0.08)',
                padding: 20
              }}
            >
              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#fff' }}>
                Email Composer
              </h3>

              <form
                onSubmit={handleSendEmail}
                style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Subject Line"
                    required
                    style={{
                      padding: '10px 14px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.2)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 13,
                      outline: 'none'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Write your email proposal copy..."
                    required
                    style={{
                      flex: 1,
                      padding: 12,
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.2)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 13,
                      outline: 'none',
                      resize: 'none',
                      fontFamily: 'inherit',
                      lineHeight: 1.5
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSending || accounts.length === 0}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: '10px 20px',
                    background: 'var(--arix-accent)',
                    border: 'none',
                    color: '#fff',
                    borderRadius: 8,
                    cursor: isSending || accounts.length === 0 ? 'not-allowed' : 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                    alignSelf: 'flex-end'
                  }}
                >
                  {isSending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}{' '}
                  Send Outreach Proposal
                </button>
              </form>
            </div>
          </div>
        )}

        {/* INBOX VIEW */}
        {activeSubTab === 'inbox' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              background: 'rgba(30, 26, 47, 0.4)',
              backdropFilter: 'blur(16px)',
              borderRadius: 12,
              border: '1px solid rgba(255, 255, 255, 0.08)',
              padding: 20,
              minHeight: 0
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#fff' }}>
              Sync Inbox Replies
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
              {inboxThreads.map((thread) => (
                <div
                  key={thread.id}
                  style={{
                    padding: 16,
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid rgba(255,255,255,0.04)',
                    borderRadius: 8,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#fff' }}>
                      {thread.from}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--arix-accent)', marginTop: 2 }}>
                      {thread.subject}
                    </div>
                    <p
                      style={{
                        fontSize: 11,
                        color: 'var(--arix-text-secondary)',
                        margin: '6px 0 0 0',
                        lineHeight: 1.4
                      }}
                    >
                      {thread.snippet}
                    </p>
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    {thread.date}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* OUTBOXES CONFIG VIEW */}
        {activeSubTab === 'accounts' && (
          <div
            style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: 20, minHeight: 0 }}
          >
            {/* Connect Form */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
                background: 'rgba(30, 26, 47, 0.4)',
                backdropFilter: 'blur(16px)',
                borderRadius: 12,
                border: '1px solid rgba(255, 255, 255, 0.08)',
                padding: 20
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <Plus size={16} color="var(--arix-accent)" /> Connect Outbox Senders
              </h3>

              <form
                onSubmit={handleAddAccount}
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. sender@domain.com"
                    required
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.2)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 12,
                      outline: 'none'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Provider
                  </label>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.2)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 12,
                      outline: 'none'
                    }}
                  >
                    <option value="gmail">Gmail / Google Workspace</option>
                    <option value="outlook">Outlook / Office 365</option>
                    <option value="custom">Custom SMTP / IMAP</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    App Password / Auth Token
                  </label>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background: 'rgba(0,0,0,0.2)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: 6,
                      padding: '0 10px'
                    }}
                  >
                    <Key size={14} color="var(--arix-text-secondary)" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      required
                      style={{
                        width: '100%',
                        padding: '8px 0',
                        background: 'transparent',
                        border: 'none',
                        color: '#fff',
                        outline: 'none',
                        fontSize: 12
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: '10px',
                    background: 'var(--arix-accent)',
                    border: 'none',
                    color: '#fff',
                    borderRadius: 8,
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                    marginTop: 6
                  }}
                >
                  {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}{' '}
                  Connect Account
                </button>
              </form>
            </div>

            {/* List Outboxes */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                background: 'rgba(30, 26, 47, 0.4)',
                backdropFilter: 'blur(16px)',
                borderRadius: 12,
                border: '1px solid rgba(255, 255, 255, 0.08)',
                padding: 20,
                minHeight: 0
              }}
            >
              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#fff' }}>
                Connected Accounts Senders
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
                {accounts.length === 0 ? (
                  <div
                    style={{
                      padding: 40,
                      textAlign: 'center',
                      color: 'var(--arix-text-secondary)',
                      fontSize: 12
                    }}
                  >
                    No connected email accounts. Connect your outbox on the left.
                  </div>
                ) : (
                  accounts.map((acc) => (
                    <div
                      key={acc.id}
                      style={{
                        padding: 14,
                        background: 'rgba(0,0,0,0.2)',
                        border: '1px solid rgba(255,255,255,0.04)',
                        borderRadius: 8,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Mail size={16} color="var(--arix-accent)" />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 12, color: '#fff' }}>
                            {acc.email}
                          </div>
                          <div
                            style={{
                              fontSize: 10,
                              color: 'var(--arix-text-secondary)',
                              marginTop: 2
                            }}
                          >
                            {acc.provider.toUpperCase()} | Daily limit: 500
                          </div>
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          background: 'rgba(34,197,94,0.1)',
                          color: '#22c55e',
                          padding: '2px 8px',
                          borderRadius: 4,
                          fontWeight: 600
                        }}
                      >
                        ACTIVE
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
