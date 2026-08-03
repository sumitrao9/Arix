import React, { useState, useEffect } from 'react'
import { MessageSquare, Hash, AtSign, RefreshCw, Plus, Trash2 } from 'lucide-react'

interface SocialMention {
  id: string
  platform: 'twitter' | 'linkedin' | 'instagram'
  author: string
  handle: string
  content: string
  sentiment: 'positive' | 'neutral' | 'negative'
  timestamp: number
}

interface SocialProfile {
  id: string
  platform: string
  handle: string
  name: string
  followers: number
  enriched: boolean
}

interface DMResponse {
  id: string
  platform: string
  trigger: string
  template: string
  enabled: boolean
}

const MENTIONS_KEY = 'arix-social-mentions'
const PROFILES_KEY = 'arix-social-profiles'
const DMS_KEY = 'arix-social-dms'

export const SocialPanel: React.FC = () => {
  const [mentions, setMentions] = useState<SocialMention[]>([])
  const [profiles, setProfiles] = useState<SocialProfile[]>([])
  const [dms, setDms] = useState<DMResponse[]>([])
  const [activeTab, setActiveTab] = useState<'mentions' | 'profiles' | 'automation'>('mentions')

  useEffect(() => {
    try {
      const rawMentions = localStorage.getItem(MENTIONS_KEY)
      if (rawMentions) setMentions(JSON.parse(rawMentions))
      const rawProfiles = localStorage.getItem(PROFILES_KEY)
      if (rawProfiles) setProfiles(JSON.parse(rawProfiles))
      const rawDms = localStorage.getItem(DMS_KEY)
      if (rawDms) setDms(JSON.parse(rawDms))
    } catch {
      // ignore
    }
  }, [])

  const persistMentions = (next: SocialMention[]) => {
    setMentions(next)
    localStorage.setItem(MENTIONS_KEY, JSON.stringify(next))
  }

  const persistProfiles = (next: SocialProfile[]) => {
    setProfiles(next)
    localStorage.setItem(PROFILES_KEY, JSON.stringify(next))
  }

  const persistDms = (next: DMResponse[]) => {
    setDms(next)
    localStorage.setItem(DMS_KEY, JSON.stringify(next))
  }

  const simulateMention = () => {
    const platforms: SocialMention['platform'][] = ['twitter', 'linkedin', 'instagram']
    const sentiments: SocialMention['sentiment'][] = ['positive', 'neutral', 'negative']
    const mention: SocialMention = {
      id: `mention-${Date.now()}`,
      platform: platforms[Math.floor(Math.random() * platforms.length)],
      author: 'User ' + Math.floor(Math.random() * 1000),
      handle: `@user${Math.floor(Math.random() * 1000)}`,
      content: 'This is a simulated social media mention about your brand or product.',
      sentiment: sentiments[Math.floor(Math.random() * sentiments.length)],
      timestamp: Date.now()
    }
    persistMentions([mention, ...mentions])
  }

  const enrichProfile = (id: string) => {
    persistProfiles(profiles.map((p) => (p.id === id ? { ...p, enriched: true } : p)))
  }

  const toggleDM = (id: string) => {
    persistDms(dms.map((d) => (d.id === id ? { ...d, enabled: !d.enabled } : d)))
  }

  const addProfile = () => {
    const profile: SocialProfile = {
      id: `profile-${Date.now()}`,
      platform: 'twitter',
      handle: `@newuser${Math.floor(Math.random() * 1000)}`,
      name: 'New User',
      followers: Math.floor(Math.random() * 10000),
      enriched: false
    }
    persistProfiles([...profiles, profile])
  }

  const sentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return '#22c55e'
      case 'negative':
        return '#ef4444'
      default:
        return '#f59e0b'
    }
  }

  const platformIcon = (platform: string) => {
    switch (platform) {
      case 'twitter':
        return <MessageSquare size={14} />
      case 'linkedin':
        return <AtSign size={14} />
      case 'instagram':
        return <Hash size={14} />
      default:
        return <MessageSquare size={14} />
    }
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
          gap: 8
        }}
      >
        <MessageSquare size={18} /> Social Listening & Engagement
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '1px solid var(--arix-border)'
        }}
      >
        {(['mentions', 'profiles', 'automation'] as const).map((tab) => (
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
        {activeTab === 'mentions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              onClick={simulateMention}
              style={{
                padding: '8px 12px',
                background: 'var(--arix-accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <RefreshCw size={12} /> Simulate Mention
            </button>

            {mentions.length === 0 && (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <MessageSquare size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                <p>No mentions yet. Start tracking social media mentions.</p>
              </div>
            )}

            {mentions.map((mention) => (
              <div
                key={mention.id}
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
                    alignItems: 'flex-start',
                    marginBottom: 6
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--arix-text-primary)'
                    }}
                  >
                    {platformIcon(mention.platform)}
                    {mention.author}
                  </div>
                  <span
                    style={{
                      fontSize: 9,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background: `${sentimentColor(mention.sentiment)}20`,
                      color: sentimentColor(mention.sentiment),
                      textTransform: 'capitalize'
                    }}
                  >
                    {mention.sentiment}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                  {mention.content}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: 'var(--arix-text-secondary)',
                    marginTop: 4,
                    opacity: 0.7
                  }}
                >
                  {mention.handle} • {new Date(mention.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'profiles' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              onClick={addProfile}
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
              Add Profile
            </button>

            {profiles.length === 0 && (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <AtSign size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                <p>No social profiles tracked yet.</p>
              </div>
            )}

            {profiles.map((profile) => (
              <div
                key={profile.id}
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
                    {profile.name}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    {profile.handle} • {profile.followers.toLocaleString()} followers
                  </div>
                </div>
                <button
                  onClick={() => enrichProfile(profile.id)}
                  disabled={profile.enriched}
                  style={{
                    padding: '4px 10px',
                    background: profile.enriched ? 'rgba(34,197,94,0.15)' : 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: profile.enriched ? '#22c55e' : 'var(--arix-text-secondary)',
                    cursor: profile.enriched ? 'default' : 'pointer',
                    fontSize: 10
                  }}
                >
                  {profile.enriched ? 'Enriched' : 'Enrich'}
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'automation' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {dms.length === 0 && (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <MessageSquare size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                <p>No DM automation rules configured.</p>
              </div>
            )}

            {dms.map((dm) => (
              <div
                key={dm.id}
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
                    {dm.trigger}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    {dm.platform} • {dm.template.slice(0, 50)}...
                  </div>
                </div>
                <button
                  onClick={() => toggleDM(dm.id)}
                  style={{
                    padding: '4px 10px',
                    background: dm.enabled ? 'rgba(34,197,94,0.15)' : 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: dm.enabled ? '#22c55e' : 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    fontSize: 10
                  }}
                >
                  {dm.enabled ? 'ON' : 'OFF'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
