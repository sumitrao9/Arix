import React, { useState, useEffect } from 'react'
import { ShieldAlert, GitMerge, Trash, Loader2, Play } from 'lucide-react'

export const DedupePanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'blacklist' | 'dedupe'>('blacklist')
  const [blacklist, setBlacklist] = useState<any[]>([])
  const [isDeduplicationRunning, setIsDeduplicationRunning] = useState(false)

  // Blacklist form state
  const [newBlType, setNewBlType] = useState<'domain' | 'email' | 'phone'>('domain')
  const [newBlValue, setNewBlValue] = useState('')
  const [newBlReason, setNewBlReason] = useState('')

  const loadBlacklist = async () => {
    try {
      // @ts-ignore
      const list = (await window.electron?.ipcRenderer.invoke('blacklist:list')) || []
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
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('blacklist:add', {
        type: newBlType,
        value: newBlValue,
        reason: newBlReason
      })
      setNewBlValue('')
      setNewBlReason('')
      loadBlacklist()
      alert('Blacklist rule added successfully!')
    } catch (e: any) {
      console.error(e)
      alert('Failed to add rule: ' + e.message)
    }
  }

  const handleDeleteBlacklist = async (id: string) => {
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('blacklist:delete', { id })
      loadBlacklist()
    } catch (e) {
      console.error(e)
    }
  }

  const handleMergeDuplicates = async () => {
    setIsDeduplicationRunning(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('leads:dedupe')
      alert(`Deduplication completed! Merged ${res.mergeCount || 0} duplicate lead entries.`)
    } catch (e: any) {
      console.error(e)
      alert('Deduplication failed: ' + e.message)
    }
    setIsDeduplicationRunning(false)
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
          Deduplication & Blacklist
        </h2>
        <span
          style={{
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
            marginTop: 4,
            display: 'block'
          }}
        >
          Manage data quality policies, prevent spam outreach, and merge duplicate leads
        </span>
      </div>

      {/* Tabs Switcher */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          paddingBottom: 10,
          flexShrink: 0
        }}
      >
        <button
          onClick={() => setActiveTab('blacklist')}
          style={{
            padding: '8px 16px',
            borderRadius: 8,
            border:
              activeTab === 'blacklist'
                ? '1px solid var(--arix-accent)'
                : '1px solid rgba(255,255,255,0.08)',
            background: activeTab === 'blacklist' ? 'var(--arix-accent)' : 'transparent',
            color: '#fff',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            transition: 'all 0.2s'
          }}
        >
          <ShieldAlert size={14} /> Blacklist Rules
        </button>
        <button
          onClick={() => setActiveTab('dedupe')}
          style={{
            padding: '8px 16px',
            borderRadius: 8,
            border:
              activeTab === 'dedupe'
                ? '1px solid var(--arix-accent)'
                : '1px solid rgba(255,255,255,0.08)',
            background: activeTab === 'dedupe' ? 'var(--arix-accent)' : 'transparent',
            color: '#fff',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            transition: 'all 0.2s'
          }}
        >
          <GitMerge size={14} /> Merge Duplicates
        </button>
      </div>

      <div style={{ flex: 1, minHeight: 0 }}>
        {activeTab === 'blacklist' ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.2fr 1.8fr',
              gap: 20,
              height: '100%',
              minHeight: 0
            }}
          >
            {/* Add rule Form */}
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
                Add Blacklist Rule
              </h3>

              <form
                onSubmit={handleAddBlacklist}
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Rule Match Type
                  </label>
                  <select
                    value={newBlType}
                    onChange={(e) => setNewBlType(e.target.value as any)}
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
                    <option value="domain">Domain Name</option>
                    <option value="email">Email Address</option>
                    <option value="phone">Phone Number</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Target Value
                  </label>
                  <input
                    type="text"
                    value={newBlValue}
                    onChange={(e) => setNewBlValue(e.target.value)}
                    placeholder="e.g. spammy.com"
                    required
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.3)',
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
                    Exclusion Reason
                  </label>
                  <input
                    type="text"
                    value={newBlReason}
                    onChange={(e) => setNewBlReason(e.target.value)}
                    placeholder="e.g. Competitor"
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.3)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 12,
                      outline: 'none'
                    }}
                  />
                </div>

                <button
                  type="submit"
                  style={{
                    padding: '10px 16px',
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
                  Create Blacklist Rule
                </button>
              </form>
            </div>

            {/* List rules */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                background: 'rgba(30, 26, 47, 0.4)',
                backdropFilter: 'blur(16px)',
                borderRadius: 12,
                border: '1px solid rgba(255, 255, 255, 0.08)',
                padding: 20,
                minHeight: 0
              }}
            >
              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#fff' }}>
                Exclusion Rules ({blacklist.length})
              </h3>

              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  border: '1px solid rgba(255,255,255,0.04)',
                  borderRadius: 8,
                  background: 'rgba(0,0,0,0.1)'
                }}
              >
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: 12,
                    textAlign: 'left'
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        borderBottom: '1px solid rgba(255,255,255,0.08)'
                      }}
                    >
                      <th
                        style={{
                          padding: 12,
                          fontWeight: 600,
                          color: 'var(--arix-text-secondary)'
                        }}
                      >
                        Type
                      </th>
                      <th
                        style={{
                          padding: 12,
                          fontWeight: 600,
                          color: 'var(--arix-text-secondary)'
                        }}
                      >
                        Pattern Value
                      </th>
                      <th
                        style={{
                          padding: 12,
                          fontWeight: 600,
                          color: 'var(--arix-text-secondary)'
                        }}
                      >
                        Reason
                      </th>
                      <th
                        style={{
                          padding: 12,
                          fontWeight: 600,
                          color: 'var(--arix-text-secondary)',
                          textAlign: 'right'
                        }}
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {blacklist.map((bl) => (
                      <tr key={bl.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: 12, textTransform: 'capitalize' }}>{bl.matchType}</td>
                        <td style={{ padding: 12, fontWeight: 500, color: '#fff' }}>{bl.value}</td>
                        <td style={{ padding: 12, color: 'var(--arix-text-secondary)' }}>
                          {bl.reason || '-'}
                        </td>
                        <td style={{ padding: 12, textAlign: 'right' }}>
                          <button
                            onClick={() => handleDeleteBlacklist(bl.id)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#ef4444',
                              cursor: 'pointer',
                              padding: 4
                            }}
                          >
                            <Trash size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(30, 26, 47, 0.4)',
              backdropFilter: 'blur(16px)',
              borderRadius: 12,
              border: '1px solid rgba(255, 255, 255, 0.08)',
              padding: 40,
              height: '100%',
              boxSizing: 'border-box',
              gap: 16
            }}
          >
            <GitMerge size={48} color="var(--arix-accent)" />
            <h3 style={{ margin: 0, fontSize: 16, color: '#fff' }}>Fuzzy Duplication Detection</h3>
            <p
              style={{
                margin: 0,
                color: 'var(--arix-text-secondary)',
                fontSize: 12,
                maxWidth: 400,
                textAlign: 'center',
                lineHeight: 1.5
              }}
            >
              Scan the entire CRM database for similar website URLs, business names, or email
              targets, and merge duplicate properties automatically.
            </p>
            <button
              onClick={handleMergeDuplicates}
              disabled={isDeduplicationRunning}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '10px 24px',
                background: 'var(--arix-accent)',
                border: 'none',
                color: '#fff',
                borderRadius: 8,
                cursor: isDeduplicationRunning ? 'not-allowed' : 'pointer',
                fontSize: 12,
                fontWeight: 600
              }}
            >
              {isDeduplicationRunning ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Play size={14} />
              )}{' '}
              Run Deduplication Scan
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
