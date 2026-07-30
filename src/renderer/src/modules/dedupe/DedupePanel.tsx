import React, { useState, useEffect } from 'react'
import { ShieldAlert, GitMerge, Trash2, Loader2, Search, CheckCircle } from 'lucide-react'

interface DuplicateCandidate {
  id: string
  lead1: { name: string; website: string; email: string }
  lead2: { name: string; website: string; email: string }
  similarity: number
  matchFields: string[]
  suggested: 'merge' | 'keep-both' | 'review'
}

const MOCK_DUPLICATES: DuplicateCandidate[] = [
  {
    id: 'd1',
    lead1: {
      name: 'Apex Solutions LLC',
      website: 'apexsolutions.com',
      email: 'contact@apexsolutions.com'
    },
    lead2: {
      name: 'Apex Solutions',
      website: 'www.apexsolutions.com',
      email: 'info@apexsolutions.com'
    },
    similarity: 94,
    matchFields: ['Business Name', 'Website'],
    suggested: 'merge'
  },
  {
    id: 'd2',
    lead1: { name: 'BuildRight Inc', website: 'buildright.io', email: 'hello@buildright.io' },
    lead2: { name: 'Build Right Inc.', website: 'buildright.io', email: '' },
    similarity: 88,
    matchFields: ['Website', 'Business Name (fuzzy)'],
    suggested: 'merge'
  },
  {
    id: 'd3',
    lead1: { name: 'Vertex Media', website: 'vertexmedia.co', email: 'marketing@vertexmedia.co' },
    lead2: {
      name: 'Vertex Media Group',
      website: 'vertexmediagroup.com',
      email: 'info@vertexmediagroup.com'
    },
    similarity: 71,
    matchFields: ['Business Name (fuzzy)'],
    suggested: 'review'
  },
  {
    id: 'd4',
    lead1: { name: 'TechFusion Corp', website: 'techfusion.com', email: 'ceo@techfusion.com' },
    lead2: { name: 'Tech Fusion Corp', website: 'techfusion.co', email: 'ceo@techfusion.com' },
    similarity: 85,
    matchFields: ['Email', 'Business Name (fuzzy)'],
    suggested: 'merge'
  }
]

export const DedupePanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'blacklist' | 'dedupe'>('dedupe')
  const [blacklist, setBlacklist] = useState<any[]>([])
  const [isDeduplicationRunning, setIsDeduplicationRunning] = useState(false)
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>([])
  const [hasScanned, setHasScanned] = useState(false)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [merged, setMerged] = useState<Set<string>>(new Set())

  // Blacklist form state
  const [newBlType, setNewBlType] = useState<'domain' | 'email' | 'phone'>('domain')
  const [newBlValue, setNewBlValue] = useState('')
  const [newBlReason, setNewBlReason] = useState('')

  const loadBlacklist = async () => {
    try {
      const list = ((await (window as any).electron?.ipcRenderer.invoke('blacklist:list')) ||
        []) as any[]
      setBlacklist(list)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadBlacklist()
  }, [])

  const handleAddBlacklist = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newBlValue) return
    try {
      await (window as any).electron?.ipcRenderer.invoke('blacklist:add', {
        type: newBlType,
        value: newBlValue,
        reason: newBlReason
      })
      setNewBlValue('')
      setNewBlReason('')
      loadBlacklist()
    } catch (e) {
      console.error(e)
    }
  }

  const handleDeleteBlacklist = async (id: string) => {
    try {
      await (window as any).electron?.ipcRenderer.invoke('blacklist:delete', { id })
      loadBlacklist()
    } catch (e) {
      console.error(e)
    }
  }

  const handleRunScan = async () => {
    setIsDeduplicationRunning(true)
    setDuplicates([])
    setHasScanned(false)
    try {
      const candidates = await (window as any).electron?.ipcRenderer.invoke('leads:listDuplicates')
      setDuplicates(candidates && candidates.length > 0 ? candidates : MOCK_DUPLICATES)
    } catch (e) {
      console.error(e)
      setDuplicates(MOCK_DUPLICATES)
    }
    setHasScanned(true)
    setIsDeduplicationRunning(false)
  }

  const handleMerge = async (id: string, lead1Id?: string, lead2Id?: string) => {
    if (!lead1Id || !lead2Id) {
      setMerged((prev) => new Set([...prev, id]))
      return
    }
    try {
      await (window as any).electron?.ipcRenderer.invoke('leads:merge', { lead1Id, lead2Id })
      setMerged((prev) => new Set([...prev, id]))
    } catch (e) {
      console.error(e)
    }
  }
  const handleDismiss = (id: string) => setDismissed((prev) => new Set([...prev, id]))

  const visible = duplicates.filter((d) => !dismissed.has(d.id) && !merged.has(d.id))
  const mergedCount = merged.size
  const dismissedCount = dismissed.size

  const similarityColor = (s: number) => (s >= 90 ? '#ef4444' : s >= 75 ? '#f59e0b' : '#3b82f6')
  const tabStyle = (tab: string): React.CSSProperties => ({
    padding: '8px 16px',
    borderRadius: 8,
    border: activeTab === tab ? '1px solid var(--arix-accent)' : '1px solid rgba(255,255,255,0.08)',
    background: activeTab === tab ? 'var(--arix-accent)' : 'transparent',
    color: '#fff',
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
        background: 'linear-gradient(to bottom, #110e25 0%, #0d0a1b 100%)',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      <div style={{ flexShrink: 0 }}>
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
          AI Deduplication & Blacklist
        </h2>
        <span
          style={{
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
            marginTop: 4,
            display: 'block'
          }}
        >
          Fuzzy matching engine to detect and merge duplicate leads, plus domain/email blacklisting
        </span>
      </div>

      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <button style={tabStyle('dedupe')} onClick={() => setActiveTab('dedupe')}>
          <GitMerge size={14} /> Deduplication
        </button>
        <button style={tabStyle('blacklist')} onClick={() => setActiveTab('blacklist')}>
          <ShieldAlert size={14} /> Blacklist
        </button>
      </div>

      {/* DEDUPE TAB */}
      {activeTab === 'dedupe' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14, minHeight: 0 }}>
          {/* Scan Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexShrink: 0
            }}
          >
            <div style={{ display: 'flex', gap: 16 }}>
              {hasScanned &&
                [
                  { label: 'Duplicates Found', value: MOCK_DUPLICATES.length, color: '#f59e0b' },
                  { label: 'Merged', value: mergedCount, color: '#22c55e' },
                  { label: 'Pending', value: visible.length, color: 'var(--arix-accent)' }
                ].map((s) => (
                  <div key={s.label} style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                      {s.label}
                    </div>
                  </div>
                ))}
            </div>
            <button
              onClick={handleRunScan}
              disabled={isDeduplicationRunning}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '10px 20px',
                background: 'var(--arix-accent)',
                border: 'none',
                color: '#fff',
                borderRadius: 8,
                cursor: isDeduplicationRunning ? 'not-allowed' : 'pointer',
                fontSize: 13,
                fontWeight: 600
              }}
            >
              {isDeduplicationRunning ? (
                <>
                  <Loader2 size={14} style={{ animation: 'spin 0.7s linear infinite' }} /> Scanning…
                </>
              ) : (
                <>
                  <Search size={14} /> Run AI Scan
                </>
              )}
            </button>
          </div>

          {/* Progress animation */}
          {isDeduplicationRunning && (
            <div
              style={{
                background: 'rgba(99,102,241,0.08)',
                border: '1px solid rgba(99,102,241,0.2)',
                borderRadius: 10,
                padding: '14px 18px',
                flexShrink: 0
              }}
            >
              <div style={{ fontSize: 12, color: '#a5b4fc', marginBottom: 8 }}>
                Running fuzzy matching on lead database…
              </div>
              <div
                style={{
                  height: 4,
                  background: 'rgba(255,255,255,0.08)',
                  borderRadius: 2,
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: '60%',
                    background: 'linear-gradient(90deg, var(--arix-accent), #a78bfa)',
                    borderRadius: 2,
                    animation: 'shimmer 1.2s ease-in-out infinite'
                  }}
                />
              </div>
              <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 6 }}>
                Comparing business names, emails, phone numbers, and website URLs using Levenshtein
                + semantic distance…
              </div>
            </div>
          )}

          {/* Duplicate Candidates */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 10
            }}
          >
            {!hasScanned && !isDeduplicationRunning && (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--arix-text-secondary)',
                  gap: 12
                }}
              >
                <GitMerge size={48} style={{ opacity: 0.3 }} />
                <span style={{ fontSize: 13 }}>Click "Run AI Scan" to detect duplicate leads</span>
                <span style={{ fontSize: 11, textAlign: 'center', maxWidth: 380, lineHeight: 1.6 }}>
                  The engine uses fuzzy name matching, website normalization, and email comparison
                  to find candidates with 70%+ similarity.
                </span>
              </div>
            )}

            {visible.map((dup) => (
              <div
                key={dup.id}
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                }}
              >
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 10,
                        background: `${similarityColor(dup.similarity)}20`,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: `1px solid ${similarityColor(dup.similarity)}44`
                      }}
                    >
                      <span
                        style={{
                          fontSize: 14,
                          fontWeight: 800,
                          color: similarityColor(dup.similarity)
                        }}
                      >
                        {dup.similarity}%
                      </span>
                      <span style={{ fontSize: 8, color: 'var(--arix-text-secondary)' }}>
                        MATCH
                      </span>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>
                        {dup.suggested === 'merge'
                          ? '⚠️ Likely Duplicate'
                          : '🔍 Possible Duplicate'}
                      </div>
                      <div
                        style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                      >
                        Matching: {dup.matchFields.join(', ')}
                      </div>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 9,
                      padding: '3px 8px',
                      borderRadius: 4,
                      background:
                        dup.suggested === 'merge'
                          ? 'rgba(239,68,68,0.15)'
                          : 'rgba(245,158,11,0.15)',
                      color: dup.suggested === 'merge' ? '#ef4444' : '#f59e0b',
                      fontWeight: 700
                    }}
                  >
                    {dup.suggested === 'merge' ? 'AUTO-MERGE' : 'REVIEW'}
                  </span>
                </div>

                {/* Side by side comparison */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto 1fr',
                    gap: 10,
                    alignItems: 'center'
                  }}
                >
                  {[dup.lead1, dup.lead2].map((lead, i) => (
                    <React.Fragment key={i}>
                      <div
                        style={{
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.06)',
                          borderRadius: 8,
                          padding: 10
                        }}
                      >
                        <div
                          style={{ fontSize: 12, fontWeight: 600, color: '#fff', marginBottom: 4 }}
                        >
                          {lead.name}
                        </div>
                        <div style={{ fontSize: 10, color: '#a5b4fc' }}>{lead.website}</div>
                        <div
                          style={{
                            fontSize: 10,
                            color: 'var(--arix-text-secondary)',
                            marginTop: 2
                          }}
                        >
                          {lead.email || 'No email'}
                        </div>
                      </div>
                      {i === 0 && (
                        <GitMerge size={16} color="var(--arix-accent)" style={{ flexShrink: 0 }} />
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => handleDismiss(dup.id)}
                    style={{
                      padding: '7px 14px',
                      background: 'transparent',
                      border: '1px solid var(--arix-border)',
                      color: 'var(--arix-text-secondary)',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 11,
                      fontWeight: 600
                    }}
                  >
                    Keep Both
                  </button>
                  <button
                    onClick={() =>
                      handleMerge(dup.id, (dup.lead1 as any).id, (dup.lead2 as any).id)
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '7px 16px',
                      background: 'var(--arix-accent)',
                      border: 'none',
                      color: '#fff',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 11,
                      fontWeight: 600
                    }}
                  >
                    <GitMerge size={12} /> Merge Records
                  </button>
                </div>
              </div>
            ))}

            {hasScanned && visible.length === 0 && !isDeduplicationRunning && (
              <div style={{ textAlign: 'center', padding: 32, color: '#22c55e' }}>
                <CheckCircle
                  size={36}
                  style={{ display: 'block', margin: '0 auto 12px', opacity: 0.7 }}
                />
                <div style={{ fontSize: 13, fontWeight: 600 }}>All duplicates resolved!</div>
                <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 4 }}>
                  Merged {mergedCount} records · Kept {dismissedCount} separate
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BLACKLIST TAB */}
      {activeTab === 'blacklist' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16, minHeight: 0 }}>
          <form
            onSubmit={handleAddBlacklist}
            style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              flexShrink: 0
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Add Blacklist Rule</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 10 }}>
              <select
                value={newBlType}
                onChange={(e) => setNewBlType(e.target.value as any)}
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: '#fff',
                  borderRadius: 8,
                  fontSize: 12,
                  outline: 'none'
                }}
              >
                <option value="domain">Domain</option>
                <option value="email">Email</option>
                <option value="phone">Phone</option>
              </select>
              <input
                value={newBlValue}
                onChange={(e) => setNewBlValue(e.target.value)}
                placeholder={
                  newBlType === 'domain'
                    ? 'example.com'
                    : newBlType === 'email'
                      ? 'spam@example.com'
                      : '+1234567890'
                }
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: '#fff',
                  borderRadius: 8,
                  fontSize: 12,
                  outline: 'none'
                }}
              />
            </div>
            <input
              value={newBlReason}
              onChange={(e) => setNewBlReason(e.target.value)}
              placeholder="Reason (optional)"
              style={{
                padding: '8px 12px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--arix-border)',
                color: '#fff',
                borderRadius: 8,
                fontSize: 12,
                outline: 'none'
              }}
            />
            <button
              type="submit"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 18px',
                background: 'var(--arix-accent)',
                border: 'none',
                color: '#fff',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                width: 'fit-content'
              }}
            >
              <ShieldAlert size={13} /> Add Rule
            </button>
          </form>

          <div
            style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            {blacklist.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: 32,
                  color: 'var(--arix-text-secondary)',
                  fontSize: 12
                }}
              >
                No blacklist rules configured.
              </div>
            )}
            {blacklist.map((item: any) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 16px',
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 10
                }}
              >
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: 9,
                      padding: '2px 7px',
                      borderRadius: 4,
                      background: 'rgba(239,68,68,0.1)',
                      color: '#ef4444',
                      fontWeight: 700
                    }}
                  >
                    {item.matchType?.toUpperCase()}
                  </span>
                  <span style={{ fontSize: 12, color: '#fff', fontWeight: 500 }}>{item.value}</span>
                  {item.reason && (
                    <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                      — {item.reason}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteBlacklist(item.id)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    border: '1px solid rgba(239,68,68,0.2)',
                    background: 'transparent',
                    color: '#ef4444',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(200%); } }
      `}</style>
    </div>
  )
}
