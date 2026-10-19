import React, { useState } from 'react'
import { Puzzle, Download, Star, Search, Code2, Globe, Zap, BarChart3, Mail } from 'lucide-react'

interface Plugin {
  id: string
  name: string
  description: string
  author: string
  version: string
  stars: number
  downloads: number
  category: string
  icon: React.ReactNode
  installed: boolean
  tags: string[]
}

const INITIAL_PLUGINS: Plugin[] = [
  {
    id: 'gmaps-scraper',
    name: 'Google Maps Turbo Scraper',
    description:
      'Enhanced Google Maps extraction with anti-detection headers, proxy rotation, and schema parsing.',
    author: 'arix-labs',
    version: '2.4.1',
    stars: 4.9,
    downloads: 12400,
    category: 'Scraping',
    // eslint-disable-next-line no-restricted-syntax -- distinct per-plugin badge color, part of a fixed multi-hue set
    icon: <Globe size={20} color="#34d399" />,
    installed: true,
    tags: ['scraper', 'google', 'maps']
  },
  {
    id: 'linkedin-enricher',
    name: 'LinkedIn Profile Enricher',
    description:
      'Enrich leads with LinkedIn profile data, job titles, and company info via headless browser.',
    author: 'community',
    version: '1.2.0',
    stars: 4.7,
    downloads: 8900,
    category: 'Enrichment',
    // eslint-disable-next-line no-restricted-syntax -- distinct per-plugin badge color, part of a fixed multi-hue set
    icon: <Zap size={20} color="#60a5fa" />,
    installed: false,
    tags: ['linkedin', 'enrichment', 'profiles']
  },
  {
    id: 'email-validator',
    name: 'Bulk Email Validator',
    description:
      'Real-time MX record validation, disposable address detection, and deliverability scoring.',
    author: 'arix-labs',
    version: '3.0.2',
    stars: 4.8,
    downloads: 19200,
    category: 'Email',
    // eslint-disable-next-line no-restricted-syntax -- distinct per-plugin badge color, part of a fixed multi-hue set
    icon: <Mail size={20} color="#f472b6" />,
    installed: true,
    tags: ['email', 'validation', 'deliverability']
  },
  {
    id: 'analytics-pro',
    name: 'Analytics Pro Dashboard',
    description:
      'Advanced campaign analytics with funnel visualization, cohort analysis, and A/B test tracking.',
    author: 'devforge',
    version: '1.0.4',
    stars: 4.6,
    downloads: 5400,
    category: 'Analytics',
    icon: <BarChart3 size={20} color="var(--arix-warning)" />,
    installed: false,
    tags: ['analytics', 'charts', 'reporting']
  },
  {
    id: 'ai-copywriter',
    name: 'AI Email Copywriter',
    description:
      'GPT-powered outreach copy generation with tone, personalization, and subject line optimization.',
    author: 'aitools',
    version: '2.1.0',
    stars: 4.5,
    downloads: 7800,
    category: 'AI',
    // eslint-disable-next-line no-restricted-syntax -- distinct per-plugin badge color, part of a fixed multi-hue set
    icon: <Code2 size={20} color="#a78bfa" />,
    installed: false,
    tags: ['ai', 'copywriting', 'email']
  },
  {
    id: 'crm-sync',
    name: 'CRM Sync Bridge',
    description: 'Bidirectional sync with HubSpot, Salesforce, and Pipedrive via webhook or OAuth.',
    author: 'bridgeware',
    version: '1.5.3',
    stars: 4.4,
    downloads: 3200,
    category: 'Integration',
    // eslint-disable-next-line no-restricted-syntax -- distinct per-plugin badge color, part of a fixed multi-hue set
    icon: <Puzzle size={20} color="#fb923c" />,
    installed: false,
    tags: ['crm', 'sync', 'integration']
  },
  {
    id: 'webhook-trigger',
    name: 'Webhook Trigger Engine',
    description:
      'Fire outbound webhooks on any lead event — new lead, enrichment complete, email opened.',
    author: 'community',
    version: '1.0.1',
    stars: 4.3,
    downloads: 2100,
    category: 'Automation',
    // eslint-disable-next-line no-restricted-syntax -- distinct per-plugin badge color, part of a fixed multi-hue set
    icon: <Zap size={20} color="#34d399" />,
    installed: false,
    tags: ['webhook', 'trigger', 'automation']
  }
]

const CATEGORIES = [
  'All',
  'Scraping',
  'Enrichment',
  'Email',
  'Analytics',
  'AI',
  'Integration',
  'Automation'
]

export const PluginMarketplacePanel: React.FC = () => {
  const [plugins, setPlugins] = useState<Plugin[]>(INITIAL_PLUGINS)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [installing, setInstalling] = useState<string | null>(null)

  const filtered = plugins.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      p.tags.some((t) => t.includes(search.toLowerCase()))
    const matchCat = activeCategory === 'All' || p.category === activeCategory
    return matchSearch && matchCat
  })

  const handleToggle = async (id: string) => {
    const plugin = plugins.find((p) => p.id === id)
    if (!plugin) return
    if (plugin.installed) {
      setPlugins((prev) => prev.map((p) => (p.id === id ? { ...p, installed: false } : p)))
      return
    }
    setInstalling(id)
    await new Promise((r) => setTimeout(r, 1200))
    setPlugins((prev) =>
      prev.map((p) => (p.id === id ? { ...p, installed: true, downloads: p.downloads + 1 } : p))
    )
    setInstalling(null)
  }

  const installedCount = plugins.filter((p) => p.installed).length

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
        background:
          'linear-gradient(to bottom, var(--arix-surface-tint) 0%, var(--arix-bg-2) 100%)',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      {/* Header */}
      <div style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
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
              Plugin Marketplace
            </h1>
            <span
              style={{
                fontSize: 12,
                color: 'var(--arix-text-secondary)',
                marginTop: 4,
                display: 'block'
              }}
            >
              Extend Arix with community plugins, scrapers, AI tools, and CRM integrations
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                background: 'rgba(99,102,241,0.15)',
                border: '1px solid rgba(99,102,241,0.3)',
                fontSize: 11,
                color: 'var(--arix-accent-2)',
                fontWeight: 600
              }}
            >
              {installedCount} Installed
            </div>
            <div
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--arix-border)',
                fontSize: 11,
                color: 'var(--arix-text-secondary)',
                fontWeight: 600
              }}
            >
              {plugins.length} Available
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <Search
          size={14}
          style={{
            position: 'absolute',
            left: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--arix-text-secondary)'
          }}
        />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search plugins by name, tag, or feature..."
          style={{
            width: '100%',
            paddingLeft: 32,
            padding: '9px 9px 9px 32px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid var(--arix-border)',
            color: 'var(--arix-text-primary)',
            borderRadius: 8,
            fontSize: 12,
            outline: 'none',
            boxSizing: 'border-box'
          }}
        />
      </div>

      {/* Categories */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flexShrink: 0 }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            style={{
              padding: '5px 12px',
              borderRadius: 20,
              border:
                activeCategory === cat
                  ? '1px solid var(--arix-accent)'
                  : '1px solid rgba(255,255,255,0.1)',
              background: activeCategory === cat ? 'var(--arix-accent)' : 'transparent',
              color: 'var(--arix-on-accent)',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Plugin List */}
      <div
        style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        {filtered.map((plugin) => (
          <div
            key={plugin.id}
            style={{
              background: 'var(--arix-bg-elevated)',
              border: `1px solid ${plugin.installed ? 'rgba(99,102,241,0.4)' : 'var(--arix-border)'}`,
              borderRadius: 12,
              padding: '16px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              transition: 'border-color 0.2s'
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: 'rgba(255,255,255,0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {plugin.icon}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                  {plugin.name}
                </span>
                <span
                  style={{
                    fontSize: 9,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'rgba(255,255,255,0.08)',
                    color: 'var(--arix-text-secondary)',
                    fontWeight: 600
                  }}
                >
                  v{plugin.version}
                </span>
                {plugin.installed && (
                  <span
                    style={{
                      fontSize: 9,
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: 'rgba(34,197,94,0.15)',
                      color: 'var(--arix-success)',
                      fontWeight: 600
                    }}
                  >
                    INSTALLED
                  </span>
                )}
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 11,
                  color: 'var(--arix-text-secondary)',
                  lineHeight: 1.5
                }}
              >
                {plugin.description}
              </p>
              <div
                style={{
                  display: 'flex',
                  gap: 12,
                  marginTop: 6,
                  fontSize: 10,
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <span>by {plugin.author}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Star size={9} fill="var(--arix-warning)" color="var(--arix-warning)" />{' '}
                  {plugin.stars}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Download size={9} /> {plugin.downloads.toLocaleString()}
                </span>
                <span
                  style={{
                    padding: '1px 5px',
                    borderRadius: 3,
                    background: 'rgba(255,255,255,0.06)',
                    fontSize: 9
                  }}
                >
                  {plugin.category}
                </span>
              </div>
            </div>
            <button
              onClick={() => handleToggle(plugin.id)}
              disabled={installing === plugin.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                background: plugin.installed ? 'rgba(239,68,68,0.1)' : 'var(--arix-accent)',
                border: plugin.installed ? '1px solid rgba(239,68,68,0.3)' : 'none',
                color: plugin.installed ? 'var(--arix-danger)' : 'var(--arix-on-accent)',
                borderRadius: 8,
                cursor: installing === plugin.id ? 'not-allowed' : 'pointer',
                fontSize: 11,
                fontWeight: 600,
                flexShrink: 0,
                minWidth: 90
              }}
            >
              {installing === plugin.id ? (
                <>
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      border: '2px solid rgba(255,255,255,0.3)',
                      borderTopColor: 'var(--arix-on-accent)',
                      animation: 'spin 0.7s linear infinite'
                    }}
                  />
                  Installing…
                </>
              ) : plugin.installed ? (
                'Uninstall'
              ) : (
                <>
                  <Download size={12} /> Install
                </>
              )}
            </button>
          </div>
        ))}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
