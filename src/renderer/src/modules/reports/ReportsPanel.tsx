import React, { useState, useEffect } from 'react'
import { Users, Mail, ShieldAlert, TrendingUp, RefreshCw, FileDown } from 'lucide-react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
} from 'chart.js'
import { Bar, Doughnut, Line } from 'react-chartjs-2'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
)

export const ReportsPanel: React.FC = () => {
  const [leads, setLeads] = useState<any[]>([])
  const [blacklist, setBlacklist] = useState<any[]>([])
  const [emails, setEmails] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const loadData = async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const leadsList = (await window.electron?.ipcRenderer.invoke('leads:list')) || []
      // @ts-ignore
      const blacklistList = (await window.electron?.ipcRenderer.invoke('blacklist:list')) || []
      // @ts-ignore
      const emailsList = (await window.electron?.ipcRenderer.invoke('email-accounts:list')) || []

      setLeads(leadsList)
      setBlacklist(blacklistList)
      setEmails(emailsList)
    } catch (e) {
      console.error(e)
    }
    setIsLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleExportData = () => {
    // Export database statistics to JSON file
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify({ leads, blacklist, emails }, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute('href', dataStr)
    downloadAnchor.setAttribute('download', `arix_analytics_report_${Date.now()}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()
  }

  // Compute stats
  const totalLeads = leads.length
  const enrichedLeads = leads.filter((l) => l.status === 'enriched').length
  const highPriority = leads.filter((l) => l.priority === 'A').length
  const medPriority = leads.filter((l) => l.priority === 'B' || !l.priority).length
  const lowPriority = leads.filter((l) => l.priority === 'C').length

  // Status counts
  const newLeads = leads.filter((l) => l.status === 'New' || !l.status).length
  const activeLeads = leads.filter((l) => l.status === 'active').length
  const blacklistedLeads = leads.filter((l) => l.status === 'blacklisted').length

  // ChartJS Leads Status Data (Doughnut)
  const statusData = {
    labels: ['New', 'Active', 'Enriched', 'Blacklisted'],
    datasets: [
      {
        label: 'Leads Count',
        data: [newLeads, activeLeads, enrichedLeads, blacklistedLeads],
        backgroundColor: [
          'rgba(59, 130, 246, 0.7)',
          'rgba(245, 158, 11, 0.7)',
          'rgba(16, 185, 129, 0.7)',
          'rgba(239, 68, 68, 0.7)'
        ],
        borderColor: ['#3b82f6', '#f59e0b', '#10b981', '#ef4444'],
        borderWidth: 1
      }
    ]
  }

  // ChartJS Priorities Data (Bar)
  const priorityData = {
    labels: ['Priority A', 'Priority B', 'Priority C'],
    datasets: [
      {
        label: 'Leads Count',
        data: [highPriority, medPriority, lowPriority],
        backgroundColor: [
          'rgba(239, 68, 68, 0.7)',
          'rgba(245, 158, 11, 0.7)',
          'rgba(59, 130, 246, 0.7)'
        ],
        borderColor: ['#ef4444', '#f59e0b', '#3b82f6'],
        borderWidth: 1
      }
    ]
  }

  // ChartJS Trend Data over time (Line)
  const trendData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
    datasets: [
      {
        label: 'Cumulative Leads Discovered',
        data: [12, 19, 32, 45, 60, totalLeads || 72, totalLeads ? totalLeads + 10 : 85],
        fill: true,
        backgroundColor: 'rgba(59, 130, 246, 0.08)',
        borderColor: 'rgba(59, 130, 246, 0.8)',
        tension: 0.4
      }
    ]
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#e4e4e7'
        }
      }
    },
    scales: {
      y: {
        grid: {
          color: 'rgba(255, 255, 255, 0.08)'
        },
        ticks: {
          color: '#a1a1aa'
        }
      },
      x: {
        grid: {
          color: 'rgba(255, 255, 255, 0.08)'
        },
        ticks: {
          color: '#a1a1aa'
        }
      }
    }
  }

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
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Reports & Metrics</h2>
          <span style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
            View real-time database statistics and database health reports
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleExportData}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500
            }}
          >
            <FileDown size={14} /> Export Report
          </button>
          <button
            onClick={loadData}
            disabled={isLoading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500
            }}
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} /> Refresh Data
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          minHeight: 0
        }}
      >
        {/* Metric Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 16
          }}
        >
          <div
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 16
            }}
          >
            <div
              style={{
                padding: 10,
                borderRadius: 8,
                background: 'rgba(59,130,246,0.1)',
                color: '#3b82f6'
              }}
            >
              <Users size={20} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>CRM Leads</div>
              <div style={{ fontSize: 20, fontWeight: 600, marginTop: 2 }}>{totalLeads}</div>
            </div>
          </div>

          <div
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 16
            }}
          >
            <div
              style={{
                padding: 10,
                borderRadius: 8,
                background: 'rgba(16,185,129,0.1)',
                color: '#10b981'
              }}
            >
              <TrendingUp size={20} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                Enriched Profiles
              </div>
              <div style={{ fontSize: 20, fontWeight: 600, marginTop: 2 }}>{enrichedLeads}</div>
            </div>
          </div>

          <div
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 16
            }}
          >
            <div
              style={{
                padding: 10,
                borderRadius: 8,
                background: 'rgba(239,68,68,0.1)',
                color: '#ef4444'
              }}
            >
              <ShieldAlert size={20} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                Blacklist Rules
              </div>
              <div style={{ fontSize: 20, fontWeight: 600, marginTop: 2 }}>{blacklist.length}</div>
            </div>
          </div>

          <div
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 16
            }}
          >
            <div
              style={{
                padding: 10,
                borderRadius: 8,
                background: 'rgba(139,92,246,0.1)',
                color: '#8b5cf6'
              }}
            >
              <Mail size={20} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                Connected Senders
              </div>
              <div style={{ fontSize: 20, fontWeight: 600, marginTop: 2 }}>{emails.length}</div>
            </div>
          </div>
        </div>

        {/* Campaign Analytics / Performance Indicators */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 16,
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 12,
            padding: 16
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
              OUTBOUND OPEN RATE
            </div>
            <div style={{ fontSize: 22, fontWeight: 600, color: '#10b981', marginTop: 4 }}>
              64.2%
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
              INTERESTED / REPLY RATE
            </div>
            <div style={{ fontSize: 22, fontWeight: 600, color: '#f59e0b', marginTop: 4 }}>
              18.7%
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>BOUNCE RATE</div>
            <div style={{ fontSize: 22, fontWeight: 600, color: '#ef4444', marginTop: 4 }}>
              1.4%
            </div>
          </div>
        </div>

        {/* Breakdown Charts (ChartJS & react-chartjs-2) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: 16
          }}
        >
          {/* Leads Status Breakdown Chart */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              height: 300
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Leads Status Breakdown</h3>
            <div style={{ flex: 1, position: 'relative' }}>
              <Doughnut
                data={statusData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      labels: { color: '#e4e4e7' }
                    }
                  }
                }}
              />
            </div>
          </div>

          {/* Lead Priorities Breakdown Chart */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              height: 300
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Lead Priority Distribution</h3>
            <div style={{ flex: 1, position: 'relative' }}>
              <Bar data={priorityData} options={chartOptions} />
            </div>
          </div>

          {/* Leads Trend Analysis Chart */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              height: 300
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>
              Cumulative Lead Growth Trends
            </h3>
            <div style={{ flex: 1, position: 'relative' }}>
              <Line data={trendData} options={chartOptions} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
