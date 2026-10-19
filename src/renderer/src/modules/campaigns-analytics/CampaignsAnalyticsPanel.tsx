import React, { useState, useEffect } from 'react'
import { randomInt, clearAllSampleData } from '../../lib/sample-data'
import {
  TrendingUp,
  Mail,
  MousePointer,
  Eye,
  DollarSign,
  Users,
  BarChart3,
  Calendar
} from 'lucide-react'
import { LazyBarChart, LazyDoughnutChart, LazyLineChart } from '../../components/shared/LazyChart'

const CHART_DEFAULTS = {
  plugins: { legend: { labels: { color: 'var(--arix-text-secondary)', font: { size: 11 } } } },
  scales: {
    x: {
      ticks: { color: 'var(--arix-text-secondary)', font: { size: 10 } },
      grid: { color: 'rgba(255,255,255,0.04)' }
    },
    y: {
      ticks: { color: 'var(--arix-text-secondary)', font: { size: 10 } },
      grid: { color: 'rgba(255,255,255,0.04)' }
    }
  },
  maintainAspectRatio: false,
  responsive: true
}

const DOUGHNUT_DEFAULTS = {
  plugins: {
    legend: {
      position: 'bottom' as const,
      labels: { color: 'var(--arix-text-secondary)', font: { size: 10 }, padding: 12 }
    }
  },
  maintainAspectRatio: false,
  responsive: true
}

interface CampaignMetric {
  id: string
  name: string
  sent: number
  opens: number
  clicks: number
  replies: number
  revenue: number
  cost: number
  date: string
}

const STORAGE_KEY = 'arix-campaign-analytics'

export const CampaignsAnalyticsPanel: React.FC = () => {
  const [campaigns, setCampaigns] = useState<CampaignMetric[]>([])
  const [activeTab, setActiveTab] = useState<'overview' | 'cohort' | 'channels'>('overview')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setCampaigns(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [])

  const persist = (next: CampaignMetric[]) => {
    setCampaigns(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const addDemoCampaign = () => {
    const campaign: CampaignMetric = {
      id: `camp-${Date.now()}`,
      name: `Campaign ${campaigns.length + 1}`,
      sent: randomInt(100, 599),
      opens: randomInt(50, 249),
      clicks: randomInt(10, 89),
      replies: randomInt(5, 34),
      revenue: randomInt(500, 5499),
      cost: randomInt(100, 599),
      date: new Date().toISOString().split('T')[0]
    }
    persist([...campaigns, campaign])
  }

  const totalSent = campaigns.reduce((sum, c) => sum + c.sent, 0)
  const totalOpens = campaigns.reduce((sum, c) => sum + c.opens, 0)
  const totalClicks = campaigns.reduce((sum, c) => sum + c.clicks, 0)
  const totalReplies = campaigns.reduce((sum, c) => sum + c.replies, 0)
  const totalRevenue = campaigns.reduce((sum, c) => sum + c.revenue, 0)
  const totalCost = campaigns.reduce((sum, c) => sum + c.cost, 0)
  const roi = totalCost > 0 ? ((totalRevenue - totalCost) / totalCost) * 100 : 0

  const openRate = totalSent > 0 ? (totalOpens / totalSent) * 100 : 0
  const clickRate = totalSent > 0 ? (totalClicks / totalSent) * 100 : 0
  const replyRate = totalSent > 0 ? (totalReplies / totalSent) * 100 : 0

  const barData = {
    labels: campaigns.map((c) => c.name),
    datasets: [
      {
        label: 'Opens',
        data: campaigns.map((c) => c.opens),
        backgroundColor: 'rgba(99, 102, 241, 0.7)'
      },
      {
        label: 'Clicks',
        data: campaigns.map((c) => c.clicks),
        backgroundColor: 'rgba(34, 197, 94, 0.7)'
      },
      {
        label: 'Replies',
        data: campaigns.map((c) => c.replies),
        backgroundColor: 'rgba(245, 158, 11, 0.7)'
      }
    ]
  }

  const roiData = {
    labels: campaigns.map((c) => c.name),
    datasets: [
      {
        label: 'Revenue',
        data: campaigns.map((c) => c.revenue),
        borderColor: 'var(--arix-success)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        fill: true
      },
      {
        label: 'Cost',
        data: campaigns.map((c) => c.cost),
        borderColor: 'var(--arix-danger)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        fill: true
      }
    ]
  }

  const channelData = {
    labels: ['Email', 'LinkedIn', 'Twitter', 'Cold Call'],
    datasets: [
      {
        data: [45, 25, 15, 15],
        // eslint-disable-next-line no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues
        backgroundColor: ['#3b82f6', '#0a84ff', '#1da1f2', '#22c55e']
      }
    ]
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
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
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
          <BarChart3 size={18} /> Campaign Analytics & ROI
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={addDemoCampaign}
            style={{
              padding: '6px 12px',
              background: 'var(--arix-accent)',
              color: 'var(--arix-on-accent)',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 600
            }}
          >
            + Add sample campaign
          </button>
          {campaigns.length > 0 && (
            <button
              onClick={() => {
                clearAllSampleData()
                persist([])
              }}
              title="Clears sample data in Calls, Social, Deliverability and Campaign Analytics"
              style={{
                padding: '6px 12px',
                background: 'transparent',
                color: 'var(--arix-text-secondary)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600
              }}
            >
              Clear all sample data
            </button>
          )}
        </div>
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
        No campaign tracking provider is connected here yet — these metrics are generated samples.
        Real performance lives in Outreach Performance.
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 12
        }}
      >
        {[
          {
            label: 'Total Sent',
            value: totalSent,
            icon: <Mail size={14} />,
            color: 'var(--arix-info)'
          },
          {
            label: 'Open Rate',
            value: `${openRate.toFixed(1)}%`,
            icon: <Eye size={14} />,
            color: 'var(--arix-success)'
          },
          {
            label: 'Click Rate',
            value: `${clickRate.toFixed(1)}%`,
            icon: <MousePointer size={14} />,
            color: 'var(--arix-warning)'
          },
          {
            label: 'ROI',
            value: `${roi.toFixed(1)}%`,
            icon: <DollarSign size={14} />,
            color: 'var(--arix-accent)'
          }
        ].map((stat) => (
          <div
            key={stat.label}
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: stat.color }}>
              {stat.icon}
              <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                {stat.label}
              </span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '1px solid var(--arix-border)'
        }}
      >
        {(['overview', 'cohort', 'channels'] as const).map((tab) => (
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

      <div style={{ flex: 1, overflowY: 'auto', minHeight: 200 }}>
        {campaigns.length === 0 ? (
          <div
            style={{
              padding: 40,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)'
            }}
          >
            <BarChart3 size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
            <p>No campaigns yet. Add a campaign to see analytics.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {activeTab === 'overview' && (
              <div style={{ height: 300 }}>
                <LazyBarChart data={barData} options={CHART_DEFAULTS} />
              </div>
            )}
            {activeTab === 'cohort' && (
              <div style={{ height: 300 }}>
                <LazyLineChart data={roiData} options={CHART_DEFAULTS} />
              </div>
            )}
            {activeTab === 'channels' && (
              <div style={{ height: 300, display: 'flex', justifyContent: 'center' }}>
                <LazyDoughnutChart data={channelData} options={DOUGHNUT_DEFAULTS} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
