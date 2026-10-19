import React, { useState, useEffect } from 'react'
import { Shield, Mail, AlertTriangle, CheckCircle2, XCircle, RefreshCw } from 'lucide-react'
import { randomInt, randomPortionOf, pickRandom, clearAllSampleData } from '../../lib/sample-data'

interface DomainReputation {
  domain: string
  score: number
  status: 'good' | 'warning' | 'critical'
  lastChecked: number
}

interface WarmupProgress {
  email: string
  day: number
  sent: number
  opened: number
  spamScore: number
  status: 'active' | 'paused' | 'completed'
}

interface BounceRecord {
  email: string
  type: 'hard' | 'soft'
  reason: string
  timestamp: number
}

const REPUTATION_KEY = 'arix-domain-reputation'
const WARMUP_KEY = 'arix-warmup-progress'
const BOUNCES_KEY = 'arix-bounce-records'

export const DeliverabilityPanel: React.FC = () => {
  const [reputations, setReputations] = useState<DomainReputation[]>([])
  const [warmupList, setWarmupList] = useState<WarmupProgress[]>([])
  const [bounces, setBounces] = useState<BounceRecord[]>([])
  const [activeTab, setActiveTab] = useState<'reputation' | 'warmup' | 'bounces'>('reputation')
  const [newDomain, setNewDomain] = useState('')
  const [newEmail, setNewEmail] = useState('')

  useEffect(() => {
    try {
      const rawRep = localStorage.getItem(REPUTATION_KEY)
      if (rawRep) setReputations(JSON.parse(rawRep))
      const rawWarm = localStorage.getItem(WARMUP_KEY)
      if (rawWarm) setWarmupList(JSON.parse(rawWarm))
      const rawBounce = localStorage.getItem(BOUNCES_KEY)
      if (rawBounce) setBounces(JSON.parse(rawBounce))
    } catch {
      // ignore
    }
  }, [])

  const persistReputations = (next: DomainReputation[]) => {
    setReputations(next)
    localStorage.setItem(REPUTATION_KEY, JSON.stringify(next))
  }

  const persistWarmup = (next: WarmupProgress[]) => {
    setWarmupList(next)
    localStorage.setItem(WARMUP_KEY, JSON.stringify(next))
  }

  const persistBounces = (next: BounceRecord[]) => {
    setBounces(next)
    localStorage.setItem(BOUNCES_KEY, JSON.stringify(next))
  }

  const addDomain = () => {
    if (!newDomain.trim()) return
    const rep: DomainReputation = {
      domain: newDomain.trim(),
      // No real reputation provider is wired up -- this score is a sample.
      score: randomInt(60, 99),
      status: 'good',
      lastChecked: Date.now()
    }
    persistReputations([...reputations, rep])
    setNewDomain('')
  }

  const startWarmup = () => {
    if (!newEmail.trim()) return
    const warmup: WarmupProgress = {
      email: newEmail.trim(),
      day: 1,
      sent: 0,
      opened: 0,
      spamScore: 0,
      status: 'active'
    }
    persistWarmup([...warmupList, warmup])
    setNewEmail('')
  }

  const simulateWarmup = () => {
    persistWarmup(
      warmupList.map((w) => {
        if (w.status !== 'active') return w
        const newDay = Math.min(w.day + 1, 30)
        const sent = w.sent + randomInt(1, 10)
        const opened = randomPortionOf(sent, 0.4, 0.7)
        const spamScore = randomInt(0, 2)
        return {
          ...w,
          day: newDay,
          sent,
          opened,
          spamScore,
          status: newDay >= 30 ? 'completed' : 'active'
        }
      })
    )
  }

  const addBounce = () => {
    const bounce: BounceRecord = {
      email: 'user@example.com',
      type: pickRandom(['hard', 'soft'] as const),
      reason: 'Mailbox full',
      timestamp: Date.now()
    }
    persistBounces([bounce, ...bounces])
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          justifyContent: 'space-between'
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Shield size={18} /> Email Warm-up & Deliverability
        </span>
        {(reputations.length > 0 || bounces.length > 0) && (
          <button
            onClick={() => {
              clearAllSampleData()
              persistReputations([])
              persistBounces([])
            }}
            title="Clears sample data in Calls, Social, Deliverability and Campaign Analytics"
            style={{
              padding: '4px 10px',
              background: 'transparent',
              color: 'var(--arix-text-secondary)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 500
            }}
          >
            Clear all sample data
          </button>
        )}
      </div>
      <div
        style={{
          padding: '6px 10px',
          borderRadius: 6,
          border: '1px solid var(--arix-border)',
          background: 'var(--arix-warning-soft)',
          color: 'var(--arix-text-secondary)',
          fontSize: 11
        }}
      >
        No reputation or warm-up provider is connected yet — scores and warm-up progress here are
        generated samples.
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '1px solid var(--arix-border)'
        }}
      >
        {(['reputation', 'warmup', 'bounces'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '8px 12px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab ? '2px solid var(--arix-accent)' : 'none',
              color: activeTab === tab ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: activeTab === tab ? 600 : 400,
              textTransform: 'capitalize'
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {activeTab === 'reputation' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                placeholder="Domain name"
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: '#fff',
                  fontSize: 12,
                  outline: 'none'
                }}
              />
              <button
                onClick={addDomain}
                style={{
                  padding: '8px 12px',
                  background: 'var(--arix-accent)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600
                }}
              >
                Track Domain
              </button>
            </div>

            {reputations.length === 0 && (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <Shield size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                <p>No domains tracked. Add a domain to monitor reputation.</p>
              </div>
            )}

            {reputations.map((rep) => (
              <div
                key={rep.domain}
                style={{
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  padding: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                    {rep.domain}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    Score: {rep.score}/100
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    padding: '2px 8px',
                    borderRadius: 4,
                    background:
                      rep.status === 'good'
                        ? 'rgba(34,197,94,0.15)'
                        : rep.status === 'warning'
                          ? 'rgba(245,158,11,0.15)'
                          : 'rgba(239,68,68,0.15)',
                    color:
                      rep.status === 'good'
                        ? 'var(--arix-success)'
                        : rep.status === 'warning'
                          ? 'var(--arix-warning)'
                          : 'var(--arix-danger)',
                    textTransform: 'capitalize'
                  }}
                >
                  {rep.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'warmup' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email address"
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: '#fff',
                  fontSize: 12,
                  outline: 'none'
                }}
              />
              <button
                onClick={startWarmup}
                style={{
                  padding: '8px 12px',
                  background: 'var(--arix-accent)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600
                }}
              >
                Start Warmup
              </button>
              <button
                onClick={simulateWarmup}
                style={{
                  padding: '8px 12px',
                  background: 'transparent',
                  color: 'var(--arix-text-secondary)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 11
                }}
              >
                <RefreshCw size={12} />
              </button>
            </div>

            {warmupList.length === 0 && (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <Mail size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                <p>No warmup activities. Start warming up an email account.</p>
              </div>
            )}

            {warmupList.map((w) => (
              <div
                key={w.email}
                style={{
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  padding: 12
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                    {w.email}
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background:
                        w.status === 'completed'
                          ? 'rgba(34,197,94,0.15)'
                          : w.status === 'paused'
                            ? 'rgba(245,158,11,0.15)'
                            : 'rgba(59,130,246,0.15)',
                      color:
                        w.status === 'completed'
                          ? 'var(--arix-success)'
                          : w.status === 'paused'
                            ? 'var(--arix-warning)'
                            : 'var(--arix-info)',
                      textTransform: 'capitalize'
                    }}
                  >
                    {w.status}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    gap: 16,
                    fontSize: 10,
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  <span>Day {w.day}/30</span>
                  <span>Sent: {w.sent}</span>
                  <span>Opened: {w.opened}</span>
                  <span>Spam Score: {w.spamScore}/10</span>
                </div>
                <div
                  style={{
                    height: 4,
                    background: 'rgba(255,255,255,0.08)',
                    borderRadius: 2,
                    overflow: 'hidden',
                    marginTop: 8
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${(w.day / 30) * 100}%`,
                      background: 'var(--arix-accent)',
                      borderRadius: 2
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'bounces' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              onClick={addBounce}
              style={{
                padding: '8px 12px',
                background: 'var(--arix-accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600
              }}
            >
              Simulate Bounce
            </button>

            {bounces.length === 0 && (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <AlertTriangle size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                <p>No bounces recorded.</p>
              </div>
            )}

            {bounces.map((bounce) => (
              <div
                key={bounce.timestamp}
                style={{
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  padding: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                    {bounce.email}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    {bounce.reason}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    padding: '2px 8px',
                    borderRadius: 4,
                    background:
                      bounce.type === 'hard' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)',
                    color: bounce.type === 'hard' ? 'var(--arix-danger)' : 'var(--arix-warning)',
                    textTransform: 'capitalize'
                  }}
                >
                  {bounce.type} bounce
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
