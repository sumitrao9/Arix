import React, { useState, useEffect } from 'react'
import {
  Cookie,
  Wifi,
  Shield,
  Monitor,
  Code,
  Image,
  Search,
  Settings,
  Users,
  ChevronDown,
  ChevronRight,
  ExternalLink
} from 'lucide-react'
import { CookieManager } from './CookieManager'
import { ProxyHealthMonitor } from './ProxyHealthMonitor'
import { CaptchaSolverConfig } from './CaptchaSolverConfig'
import { FingerprintSettings } from './FingerprintSettings'
import { HeadlessSettings } from './HeadlessSettings'
import { ScraperTemplates } from './ScraperTemplates'
import { ScreenshotDiff } from './ScreenshotDiff'
import { ScraperValidation } from './ScraperValidation'

export type BrowserTool =
  | 'cookies'
  | 'proxy'
  | 'captcha'
  | 'fingerprint'
  | 'headless'
  | 'templates'
  | 'scrapediff'
  | 'validation'

interface BrowserRendererProps {
  activeTab: { id: string; url: string; profileId: string } | null
  scrapedResults: any[]
  onValidateResults: (rows: Record<string, any>[]) => void
}

const TOOLS: Array<{ id: BrowserTool; label: string; icon: React.ReactNode; description: string }> =
  [
    {
      id: 'cookies',
      label: 'Cookies',
      icon: <Cookie size={12} />,
      description: 'Manage browser cookies'
    },
    {
      id: 'proxy',
      label: 'Proxy Health',
      icon: <Wifi size={12} />,
      description: 'Monitor proxy servers'
    },
    {
      id: 'captcha',
      label: 'CAPTCHA Solver',
      icon: <Shield size={12} />,
      description: 'Auto-solve CAPTCHAs'
    },
    {
      id: 'fingerprint',
      label: 'Fingerprint',
      icon: <Monitor size={12} />,
      description: 'Browser fingerprint masking'
    },
    {
      id: 'headless',
      label: 'Headless Mode',
      icon: <Monitor size={12} />,
      description: 'Headless browser automation'
    },
    {
      id: 'templates',
      label: 'Scraper Templates',
      icon: <Code size={12} />,
      description: 'Save scraping rules'
    },
    {
      id: 'scrapediff',
      label: 'Screenshot Diff',
      icon: <Image size={12} />,
      description: 'Compare page screenshots'
    },
    {
      id: 'validation',
      label: 'Validation',
      icon: <Search size={12} />,
      description: 'Validate scraped data'
    }
  ]

export const BrowserRenderer: React.FC<BrowserRendererProps> = ({
  activeTab,
  scrapedResults,
  onValidateResults
}) => {
  const [activeTool, setActiveTool] = useState<BrowserTool>('cookies')
  const [expanded, setExpanded] = useState(true)

  const renderTool = () => {
    switch (activeTool) {
      case 'cookies':
        return <CookieManager profileId={activeTab?.profileId || 'default'} />
      case 'proxy':
        return <ProxyHealthMonitor profileId={activeTab?.profileId || null} />
      case 'captcha':
        return <CaptchaSolverConfig profileId={activeTab?.profileId || null} />
      case 'fingerprint':
        return <FingerprintSettings profileId={activeTab?.profileId || 'default'} />
      case 'headless':
        return <HeadlessSettings profileId={activeTab?.profileId || 'default'} />
      case 'templates':
        return <ScraperTemplates activeTabId={activeTab?.id || null} />
      case 'scrapediff':
        return <ScreenshotDiff leadId={activeTab?.id} />
      case 'validation':
        return (
          <ScraperValidation
            results={scrapedResults}
            onValidate={onValidateResults}
            templates={[]}
          />
        )
      default:
        return <CookieManager profileId={activeTab?.profileId || 'default'} />
    }
  }

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        color: 'var(--arix-text-primary)'
      }}
    >
      <div
        style={{
          padding: '8px 12px',
          borderBottom: '1px solid var(--arix-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', gap: 2 }}>
          {TOOLS.map((tool) => (
            <button
              key={tool.id}
              onClick={() => setActiveTool(tool.id)}
              title={tool.description}
              style={{
                padding: '6px 10px',
                background: activeTool === tool.id ? 'rgba(59,130,238,0.2)' : 'transparent',
                border: `1px solid ${activeTool === tool.id ? 'var(--arix-accent)' : 'var(--arix-border)'}`,
                borderRadius: 4,
                color: activeTool === tool.id ? 'var(--arix-info)' : 'var(--arix-text-secondary)',
                fontSize: 10,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              {tool.icon} {tool.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          style={{
            padding: 2,
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer'
          }}
        >
          {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        </button>
      </div>

      {expanded && <div style={{ flex: 1, overflow: 'hidden' }}>{renderTool()}</div>}
    </div>
  )
}
