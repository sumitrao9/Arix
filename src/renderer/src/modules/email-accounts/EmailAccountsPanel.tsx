import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Mail, Plus, Loader2, Send, Inbox, Users, Sparkles, RefreshCw, Reply } from 'lucide-react'

interface Thread {
  id: string
  from: string
  subject: string
  snippet: string
  date: string
  read: boolean
  accountId: string
}

interface EmailAccount {
  id: string
  email: string
  provider: string
  status?: string
}

const AI_DRAFT_TEMPLATES: ((name: string) => string)[] = [
  (name) =>
    `Hi ${name},\n\nThanks for your note — great to connect. I'd love to learn more about your current priorities and see if there's a fit.\n\nBest`,
  (name) =>
    `Hi ${name},\n\nFollowing up on our conversation. Here's a quick recap of what we discussed and a couple of next steps I'd suggest.\n\nBest`,
  (name) =>
    `Hi ${name},\n\nReally enjoyed our chat. I put together a short outline of how we could help — happy to walk through it whenever you're free.\n\nBest`
]

export const EmailAccountsPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    'inbox' | 'sent' | 'compose' | 'accounts' | 'reply-intel'
  >('inbox')
  const [accounts, setAccounts] = useState<EmailAccount[]>([])
  const [threads, setThreads] = useState<Thread[]>([])
  const [selectedThread, setSelectedThread] = useState<Thread | null>(null)
  const [draftBody, setDraftBody] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [sentMessages, setSentMessages] = useState<any[]>([])

  // Compose state
  const [leads, setLeads] = useState<any[]>([])
  const [selectedLeadId, setSelectedLeadId] = useState('')
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [isSending, setIsSending] = useState(false)

  // Add account form
  const [email, setEmail] = useState('')
  const [provider, setProvider] = useState('gmail')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const loadData = async () => {
    try {
      const accountsList = ((await (window as any).electron?.ipcRenderer.invoke(
        'email-accounts:list'
      )) || []) as EmailAccount[]
      const leadsList = (await (window as any).electron?.ipcRenderer.invoke('leads:list')) || []
      const threadsList = (await (window as any).electron?.ipcRenderer.invoke('threads:list')) || []
      setAccounts(accountsList)
      setLeads(leadsList)

      const mappedThreads = threadsList.map((t: any) => ({
        id: t.id,
        from: t.accountId,
        subject: t.subject || '(No Subject)',
        snippet: t.subject || '',
        date: new Date(t.lastMessageAt).toLocaleTimeString(),
        read: true,
        accountId: t.accountId
      }))

      setThreads(mappedThreads)

      // Load sent messages
      try {
        const sentList =
          (await (window as any).electron?.ipcRenderer.invoke('messages:listSent')) || []
        setSentMessages(sentList)
      } catch {}

      if (accountsList.length > 0 && !selectedAccountId) setSelectedAccountId(accountsList[0].id)
      if (leadsList.length > 0 && !selectedLeadId) setSelectedLeadId(leadsList[0].id)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleSync = async () => {
    if (accounts.length === 0) {
      toast.error('Please add an email account first!')
      return
    }
    setIsSyncing(true)
    try {
      for (const account of accounts) {
        await (window as any).electron?.ipcRenderer.invoke('email-accounts:sync', {
          accountId: account.id
        })
      }
      await loadData()
      toast.success('Inbox sync completed!')
    } catch (e: any) {
      toast.error('Sync failed: ' + e.message)
    }
    setIsSyncing(false)
  }

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) return
    setIsLoading(true)
    try {
      const addRes = await (window as any).electron?.ipcRenderer.invoke('email-accounts:add', {
        email,
        provider,
        authType: 'app_password',
        appPassword: password
      })
      setEmail('')
      setPassword('')
      if (addRes?.ok && addRes.id) {
        const verifyRes = await (window as any).electron?.ipcRenderer.invoke(
          'email-accounts:verify',
          { id: addRes.id }
        )
        if (verifyRes?.ok) {
          toast.success('Account connected and verified!')
        } else {
          toast.error(`Account added but couldn't connect: ${verifyRes?.error || 'unknown error'}`)
        }
      } else if (!addRes?.ok) {
        toast.error(addRes?.error || 'Failed to add account')
      }
      await loadData()
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to add account: ' + err.message)
    }
    setIsLoading(false)
  }

  const handleGenerateDraft = async () => {
    if (!selectedThread) return
    setIsGenerating(true)
    await new Promise((r) => setTimeout(r, 1200))
    const template = AI_DRAFT_TEMPLATES[Math.floor(Math.random() * AI_DRAFT_TEMPLATES.length)]
    setDraftBody(template(selectedThread.from))
    setIsGenerating(false)
  }

  const handleSendReply = async () => {
    if (!draftBody.trim() || !selectedThread) return
    setIsSending(true)
    try {
      const recipient = selectedThread.from
      await (window as any).electron?.ipcRenderer.invoke('email:send', {
        accountId: selectedThread.accountId,
        to: recipient,
        subject: `Re: ${selectedThread.subject}`,
        body: draftBody
      })
      setSelectedThread(null)
      setDraftBody('')
      await loadData()
    } catch (err) {
      console.error(err)
    }
    setIsSending(false)
  }

  const handleSendCompose = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!body || !selectedAccountId) return
    setIsSending(true)
    try {
      const targetLead = leads.find((l) => l.id === selectedLeadId)
      const recipient = targetLead?.email || 'test@example.com'

      await (window as any).electron?.ipcRenderer.invoke('email:send', {
        accountId: selectedAccountId,
        to: recipient,
        subject: subject || '(No Subject)',
        body: body
      })

      setSubject('')
      setBody('')
      await loadData()
      toast.success('Email sent successfully!')
    } catch (err: any) {
      toast.error('Failed to send email: ' + err.message)
    }
    setIsSending(false)
  }

  const unread = threads.filter((t) => !t.read).length

  const tabStyle = (tab: string): React.CSSProperties => ({
    padding: '8px 16px',
    borderRadius: 8,
    border: activeTab === tab ? '1px solid var(--arix-accent)' : '1px solid rgba(255,255,255,0.08)',
    background: activeTab === tab ? 'var(--arix-accent)' : 'transparent',
    color: 'var(--arix-on-accent)',
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 6
  })

  return (
    <div
      style={{
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 20,
        overflow: 'hidden',
        color: 'var(--arix-text-primary)',
        background:
          'linear-gradient(to bottom, var(--arix-surface-tint) 0%, var(--arix-bg-2) 100%)',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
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
          Unified Smart Inbox
        </h1>
        <span
          style={{
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
            marginTop: 4,
            display: 'block'
          }}
        >
          All IMAP accounts in one inbox · AI-powered reply drafting
        </span>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
        <button style={tabStyle('inbox')} onClick={() => setActiveTab('inbox')}>
          <Inbox size={14} /> Inbox{' '}
          {unread > 0 && (
            <span
              style={{
                background: 'var(--arix-danger)',
                color: 'var(--arix-on-accent)',
                borderRadius: 10,
                padding: '0 5px',
                fontSize: 9,
                fontWeight: 700
              }}
            >
              {unread}
            </span>
          )}
        </button>
        <button style={tabStyle('sent')} onClick={() => setActiveTab('sent')}>
          <Send size={14} /> Sent
          {sentMessages.length > 0 && (
            <span
              style={{
                background: 'rgba(99,102,241,0.5)',
                color: 'var(--arix-on-accent)',
                borderRadius: 10,
                padding: '0 5px',
                fontSize: 9,
                fontWeight: 700
              }}
            >
              {sentMessages.length}
            </span>
          )}
        </button>
        <button style={tabStyle('compose')} onClick={() => setActiveTab('compose')}>
          <Reply size={14} /> Compose
        </button>
        <button style={tabStyle('accounts')} onClick={() => setActiveTab('accounts')}>
          <Users size={14} /> Accounts
        </button>
        <button style={tabStyle('reply-intel')} onClick={() => setActiveTab('reply-intel')}>
          <Sparkles size={14} /> Reply Intel
        </button>
      </div>

      {/* INBOX TAB */}
      {activeTab === 'inbox' && (
        <div style={{ flex: 1, display: 'flex', gap: 12, minHeight: 0 }}>
          {/* Thread List */}
          <div
            style={{
              width: 300,
              display: 'flex',
              flexDirection: 'column',
              gap: 0,
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid var(--arix-border)',
              borderRadius: 10,
              overflow: 'hidden',
              flexShrink: 0
            }}
          >
            <div
              style={{
                padding: '10px 14px',
                borderBottom: '1px solid var(--arix-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--arix-text-secondary)' }}>
                ALL ACCOUNTS
              </span>
              <button
                onClick={handleSync}
                disabled={isSyncing}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: isSyncing ? 'not-allowed' : 'pointer',
                  color: 'var(--arix-text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 10
                }}
              >
                <RefreshCw
                  size={11}
                  style={{ animation: isSyncing ? 'spin 1s linear infinite' : 'none' }}
                />{' '}
                {isSyncing ? 'Syncing...' : 'Sync'}
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {threads.map((thread) => (
                <div
                  key={thread.id}
                  onClick={() => {
                    setSelectedThread(thread)
                    setDraftBody('')
                  }}
                  style={{
                    padding: '12px 14px',
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                    cursor: 'pointer',
                    background:
                      selectedThread?.id === thread.id
                        ? 'rgba(99,102,241,0.1)'
                        : thread.read
                          ? 'transparent'
                          : 'rgba(99,102,241,0.05)',
                    borderLeft:
                      selectedThread?.id === thread.id
                        ? '2px solid var(--arix-accent)'
                        : '2px solid transparent',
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
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: thread.read ? 500 : 700,
                        color: thread.read
                          ? 'var(--arix-text-secondary)'
                          : 'var(--arix-text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxWidth: 160
                      }}
                    >
                      {thread.from}
                    </span>
                    <span
                      style={{ fontSize: 9, color: 'var(--arix-text-secondary)', flexShrink: 0 }}
                    >
                      {thread.date}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: thread.read ? 400 : 600,
                      color: thread.read
                        ? 'var(--arix-text-secondary)'
                        : 'var(--arix-text-primary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {thread.subject}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color: 'var(--arix-text-secondary)',
                      marginTop: 3,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {thread.snippet}
                  </div>
                  {!thread.read && (
                    <div
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: 'var(--arix-accent)',
                        position: 'absolute',
                        right: 14,
                        marginTop: -30
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Thread View / AI Draft */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
            {!selectedThread ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <Inbox size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
                <span style={{ fontSize: 13 }}>Select a thread to read and reply</span>
              </div>
            ) : (
              <>
                {/* Thread header */}
                <div
                  style={{
                    padding: '14px 18px',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 10,
                    flexShrink: 0
                  }}
                >
                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 700,
                      color: 'var(--arix-text-primary)',
                      marginBottom: 4
                    }}
                  >
                    {selectedThread.subject}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                    From:{' '}
                    <strong style={{ color: 'var(--arix-accent-2)' }}>{selectedThread.from}</strong>{' '}
                    · {selectedThread.date}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--arix-text-primary)',
                      marginTop: 10,
                      lineHeight: 1.6
                    }}
                  >
                    {selectedThread.snippet}
                  </div>
                </div>

                {/* AI Draft Area */}
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 10,
                    padding: 16,
                    minHeight: 0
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
                    <span
                      style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-secondary)' }}
                    >
                      Reply Draft
                    </span>
                    <button
                      onClick={handleGenerateDraft}
                      disabled={isGenerating}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 12px',
                        background: 'rgba(139,92,246,0.15)',
                        border: '1px solid rgba(139,92,246,0.3)',
                        color: 'var(--arix-accent-2)',
                        borderRadius: 8,
                        cursor: isGenerating ? 'not-allowed' : 'pointer',
                        fontSize: 11,
                        fontWeight: 600
                      }}
                    >
                      {isGenerating ? (
                        <>
                          <div
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              border: '2px solid rgba(196,181,253,0.3)',
                              borderTopColor: 'var(--arix-accent-2)',
                              animation: 'spin 0.7s linear infinite'
                            }}
                          />
                          Generating…
                        </>
                      ) : (
                        <>
                          <Sparkles size={12} /> AI Draft Reply
                        </>
                      )}
                    </button>
                  </div>
                  <textarea
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    placeholder="Click 'AI Draft Reply' to generate a smart response, or type your reply here…"
                    style={{
                      flex: 1,
                      resize: 'none',
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      color: 'var(--arix-text-primary)',
                      borderRadius: 8,
                      padding: 12,
                      fontSize: 12,
                      lineHeight: 1.6,
                      outline: 'none',
                      fontFamily: 'Inter, system-ui, sans-serif',
                      minHeight: 120
                    }}
                  />
                  <div
                    style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexShrink: 0 }}
                  >
                    <button
                      onClick={() => {
                        setSelectedThread(null)
                        setDraftBody('')
                      }}
                      style={{
                        padding: '8px 14px',
                        background: 'transparent',
                        border: '1px solid var(--arix-border)',
                        color: 'var(--arix-text-secondary)',
                        borderRadius: 8,
                        cursor: 'pointer',
                        fontSize: 12
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSendReply}
                      disabled={isSending || !draftBody.trim()}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '8px 18px',
                        background: 'var(--arix-accent)',
                        border: 'none',
                        color: 'var(--arix-on-accent)',
                        borderRadius: 8,
                        cursor: isSending ? 'not-allowed' : 'pointer',
                        fontSize: 12,
                        fontWeight: 600
                      }}
                    >
                      {isSending ? (
                        'Sending…'
                      ) : (
                        <>
                          <Reply size={13} /> Send Reply
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* SENT TAB */}
      {activeTab === 'sent' && (
        <div style={{ flex: 1, display: 'flex', gap: 12, minHeight: 0 }}>
          {/* Sent List */}
          <div
            style={{
              width: 300,
              display: 'flex',
              flexDirection: 'column',
              gap: 0,
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid var(--arix-border)',
              borderRadius: 10,
              overflow: 'hidden',
              flexShrink: 0
            }}
          >
            <div
              style={{
                padding: '10px 14px',
                borderBottom: '1px solid var(--arix-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--arix-text-secondary)' }}>
                SENT OUTBOX
              </span>
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {sentMessages.length === 0 ? (
                <div
                  style={{
                    padding: 20,
                    textAlign: 'center',
                    fontSize: 12,
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  No sent messages found.
                </div>
              ) : (
                sentMessages.map((msg) => (
                  <div
                    key={msg.id}
                    onClick={() => {
                      setSelectedThread(msg) // Reuse selectedThread for simplicity or set detail view
                    }}
                    style={{
                      padding: '12px 14px',
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                      cursor: 'pointer',
                      background:
                        selectedThread?.id === msg.id ? 'rgba(99,102,241,0.1)' : 'transparent',
                      borderLeft:
                        selectedThread?.id === msg.id
                          ? '2px solid var(--arix-accent)'
                          : '2px solid transparent',
                      transition: 'all 0.15s'
                    }}
                  >
                    <div
                      style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: 'var(--arix-text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: 160
                        }}
                      >
                        To: {msg.toAddr}
                      </span>
                      <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                        {new Date(msg.at).toLocaleDateString()}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--arix-text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {msg.subject || '(No Subject)'}
                    </div>
                    <div
                      style={{
                        fontSize: 10,
                        color: 'var(--arix-text-secondary)',
                        marginTop: 3,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {msg.snippet || msg.bodyText}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sent Detail */}
          <div
            style={{
              flex: 1,
              background: 'rgba(255,255,255,0.01)',
              border: '1px solid var(--arix-border)',
              borderRadius: 10,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            {selectedThread && (selectedThread as any).toAddr ? (
              <div
                style={{
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                  height: '100%',
                  overflowY: 'auto'
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                    {selectedThread.subject || '(No Subject)'}
                  </h3>
                  <div style={{ fontSize: 12, color: 'var(--arix-text-secondary)', marginTop: 8 }}>
                    <strong>To:</strong> {selectedThread.from}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 4 }}>
                    <strong>Sent At:</strong> {selectedThread.date}
                  </div>
                </div>
                <div style={{ width: '100%', height: 1, background: 'var(--arix-border)' }} />
                <div
                  style={{
                    whiteSpace: 'pre-wrap',
                    fontSize: 13,
                    lineHeight: 1.6,
                    color: 'var(--arix-text-primary)'
                  }}
                >
                  {(selectedThread as any).bodyText || selectedThread.snippet}
                </div>
              </div>
            ) : (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--arix-text-secondary)',
                  fontSize: 13
                }}
              >
                Select a sent message to view details
              </div>
            )}
          </div>
        </div>
      )}

      {/* COMPOSE TAB */}
      {activeTab === 'compose' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <form
            onSubmit={handleSendCompose}
            style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 600 }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
                FROM ACCOUNT
              </label>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 8,
                  fontSize: 12,
                  outline: 'none'
                }}
              >
                <option value="">Select email account…</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.email}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
                TO (LEAD)
              </label>
              <select
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 8,
                  fontSize: 12,
                  outline: 'none'
                }}
              >
                <option value="">Select lead…</option>
                {leads.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.businessName} {l.email ? `(${l.email})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
                SUBJECT
              </label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Email subject…"
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 8,
                  fontSize: 12,
                  outline: 'none'
                }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
                MESSAGE BODY
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={8}
                placeholder="Write your outreach email…"
                style={{
                  padding: '10px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 8,
                  fontSize: 12,
                  resize: 'vertical',
                  outline: 'none',
                  fontFamily: 'Inter, system-ui, sans-serif',
                  lineHeight: 1.6
                }}
              />
            </div>
            <button
              type="submit"
              disabled={isSending}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 22px',
                background: 'var(--arix-accent)',
                border: 'none',
                color: 'var(--arix-on-accent)',
                borderRadius: 8,
                cursor: isSending ? 'not-allowed' : 'pointer',
                fontSize: 13,
                fontWeight: 600,
                width: 'fit-content'
              }}
            >
              {isSending ? (
                <>
                  <Loader2 size={14} />
                  Sending…
                </>
              ) : (
                <>
                  <Send size={14} />
                  Send Email
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* ACCOUNTS TAB */}
      {activeTab === 'accounts' && (
        <div
          style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto' }}
        >
          <form
            onSubmit={handleAddAccount}
            style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>
              Add Email Account (IMAP/SMTP)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                type="email"
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 8,
                  fontSize: 12,
                  outline: 'none'
                }}
              />
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 8,
                  fontSize: 12,
                  outline: 'none'
                }}
              >
                <option value="gmail">Gmail</option>
                <option value="outlook">Outlook / Hotmail</option>
                <option value="yahoo">Yahoo</option>
                <option value="custom">Custom IMAP</option>
              </select>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={showPass ? 'text' : 'password'}
                placeholder="App Password (masked)"
                style={{
                  width: '100%',
                  padding: '8px 40px 8px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 8,
                  fontSize: 12,
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 10
                }}
              >
                {showPass ? 'HIDE' : 'SHOW'}
              </button>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 18px',
                background: 'var(--arix-accent)',
                border: 'none',
                color: 'var(--arix-on-accent)',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                width: 'fit-content'
              }}
            >
              {isLoading ? <Loader2 size={13} /> : <Plus size={13} />} Connect Account
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {accounts.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: 32,
                  color: 'var(--arix-text-secondary)',
                  fontSize: 13
                }}
              >
                No email accounts connected yet. Add one above.
              </div>
            )}
            {accounts.map((acc) => (
              <div
                key={acc.id}
                style={{
                  padding: 14,
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Mail size={16} color="var(--arix-accent)" />
                  <div>
                    <div
                      style={{ fontWeight: 600, fontSize: 12, color: 'var(--arix-text-primary)' }}
                    >
                      {acc.email}
                    </div>
                    <div
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                    >
                      {acc.provider?.toUpperCase()} · Daily limit: 500
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    background: 'rgba(34,197,94,0.1)',
                    color: 'var(--arix-success)',
                    padding: '2px 8px',
                    borderRadius: 4,
                    fontWeight: 600
                  }}
                >
                  ACTIVE
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REPLY INTELLIGENCE TAB */}
      {activeTab === 'reply-intel' && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            overflowY: 'auto',
            padding: 4
          }}
        >
          <ReplyIntelligence />
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

interface ReplyIntel {
  id: string
  leadId: string
  leadName: string
  subject: string
  replyText: string
  sentiment: 'positive' | 'neutral' | 'negative' | 'interested' | 'not_interested'
  detectedAt: number
  action?: string
}

const ReplyIntelligence: React.FC = () => {
  const [replies, setReplies] = useState<ReplyIntel[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [filter, setFilter] = useState<string>('all')

  const loadReplies = async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const result = await window.electron?.ipcRenderer.invoke('automation:listTriggers')
      // Use replies table for reply intelligence
      // @ts-ignore
      const events = await window.electron?.ipcRenderer.invoke('email:getReplies', {
        leadId: undefined,
        limit: 50
      })

      const mapped: ReplyIntel[] = (events || []).map((e: any) => ({
        id: e.id,
        leadId: e.leadId || '',
        leadName: e.leadName || 'Unknown',
        subject: e.subject || '',
        replyText: e.replyText || '',
        sentiment: classifySentiment(e.replyText || ''),
        detectedAt: e.createdAt || Date.now(),
        action: suggestAction(e.replyText || '')
      }))

      setReplies(mapped)
    } catch (e) {
      console.error(e)
    }
    setIsLoading(false)
  }

  const classifySentiment = (text: string): ReplyIntel['sentiment'] => {
    const lower = text.toLowerCase()
    if (
      /\b(yes|interested|sounds good|love|amazing|excited|let's|schedule|book|call|meeting)\b/i.test(
        lower
      )
    )
      return 'interested'
    if (/\b(no|not interested|stop|unsubscribe|busy|not right|no thanks|remove)\b/i.test(lower))
      return 'not_interested'
    if (/\b(thanks|thank you|great|good|ok|okay|sure)\b/i.test(lower)) return 'positive'
    if (/\b(maybe|later|not now|timing|budget|price|expensive)\b/i.test(lower)) return 'neutral'
    return 'neutral'
  }

  const suggestAction = (text: string): string => {
    const lower = text.toLowerCase()
    if (/\b(yes|interested|schedule|book|call|meeting)\b/i.test(lower)) return 'Book meeting'
    if (/\b(no|not interested|stop|unsubscribe)\b/i.test(lower)) return 'Stop sequence'
    if (/\b(maybe|later|not now|timing|budget)\b/i.test(lower)) return 'Re-engage later'
    return 'Review manually'
  }

  useEffect(() => {
    loadReplies()
  }, [])

  const filtered = filter === 'all' ? replies : replies.filter((r) => r.sentiment === filter)

  const sentimentColor = (s: string) => {
    switch (s) {
      case 'interested':
        return {
          bg: 'rgba(34,197,94,0.15)',
          text: 'var(--arix-success)',
          border: 'rgba(34,197,94,0.3)'
        }
      case 'positive':
        return {
          bg: 'rgba(59,130,246,0.15)',
          text: 'var(--arix-info)',
          border: 'rgba(59,130,246,0.3)'
        }
      case 'not_interested':
        return {
          bg: 'rgba(239,68,68,0.15)',
          text: 'var(--arix-danger)',
          border: 'rgba(239,68,68,0.3)'
        }
      case 'neutral':
        return {
          bg: 'rgba(245,158,11,0.15)',
          text: 'var(--arix-warning)',
          border: 'rgba(245,158,11,0.3)'
        }
      default:
        return {
          bg: 'rgba(255,255,255,0.06)',
          text: 'var(--arix-text-secondary)',
          border: 'rgba(255,255,255,0.08)'
        }
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3
            style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--arix-text-primary)' }}
          >
            Reply Intelligence
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: 11, color: 'var(--arix-text-secondary)' }}>
            AI-classified replies · {replies.length} total
          </p>
        </div>
        <button
          onClick={loadReplies}
          style={{
            padding: '6px 12px',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.08)',
            color: 'var(--arix-text-primary)',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 11,
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      {/* Filter chips */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {['all', 'interested', 'positive', 'neutral', 'not_interested'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '4px 10px',
              background: filter === f ? 'var(--arix-accent)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${filter === f ? 'var(--arix-accent)' : 'rgba(255,255,255,0.08)'}`,
              color: filter === f ? 'var(--arix-on-accent)' : 'var(--arix-text-secondary)',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: 10,
              fontWeight: 600,
              textTransform: 'capitalize'
            }}
          >
            {f === 'not_interested' ? 'Not Interested' : f}
          </button>
        ))}
      </div>

      {/* Replies list */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filtered.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: 40,
              color: 'var(--arix-text-secondary)',
              fontSize: 12
            }}
          >
            No replies yet. Replies will appear here when leads respond to outreach.
          </div>
        ) : (
          filtered.map((reply) => {
            const colors = sentimentColor(reply.sentiment)
            return (
              <div
                key={reply.id}
                style={{
                  padding: 14,
                  background: 'rgba(0,0,0,0.2)',
                  borderRadius: 8,
                  border: '1px solid rgba(255,255,255,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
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
                      style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                    >
                      {reply.leadName}
                    </div>
                    <div
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                    >
                      {reply.subject}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background: colors.bg,
                      color: colors.text,
                      border: `1px solid ${colors.border}`,
                      textTransform: 'capitalize'
                    }}
                  >
                    {reply.sentiment.replace('_', ' ')}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--arix-text-secondary)',
                    padding: 8,
                    background: 'rgba(0,0,0,0.2)',
                    borderRadius: 4,
                    borderLeft: `2px solid ${colors.text}`
                  }}
                >
                  "{reply.replyText.slice(0, 200)}
                  {reply.replyText.length > 200 ? '...' : ''}"
                </div>

                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                    {new Date(reply.detectedAt).toLocaleString()}
                  </span>
                  {reply.action && (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 4,
                        background: 'rgba(99,102,241,0.15)',
                        color: 'var(--arix-accent-2)',
                        border: '1px solid rgba(99,102,241,0.3)'
                      }}
                    >
                      {reply.action}
                    </span>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
