import React from 'react'

export const LiveWorkers: React.FC = () => {
  const workers = [
    { name: 'Browser Agent', status: 'Active', color: 'var(--arix-success)' },
    { name: 'Data Scraper', status: 'Active', color: 'var(--arix-success)' },
    { name: 'Email Sender', status: 'Active', color: 'var(--arix-success)' },
    { name: 'File Monitor', status: 'Idle', color: 'var(--arix-warning)' }
  ]

  return (
    <div style={{ padding: '16px', color: '#e2e0ed', fontFamily: 'Inter, sans-serif' }}>
      <ul
        style={{
          listStyle: 'none',
          padding: 0,
          margin: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        {workers.map((w, i) => (
          <li
            key={i}
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <span style={{ fontSize: '13px' }}>{w.name}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: w.color,
                  boxShadow: `0 0 8px ${w.color}`
                }}
              />
              <span style={{ fontSize: '12px', color: w.color }}>{w.status}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export const BackgroundJobs: React.FC = () => {
  const jobs = [
    { name: 'Database Backup', eta: 'In 2h' },
    { name: 'Report Generation', eta: 'In 15m' },
    { name: 'Logs Cleanup', eta: 'In 1h' },
    { name: 'Analytics Sync', eta: 'In 30m' }
  ]

  return (
    <div style={{ padding: '16px', color: '#e2e0ed', fontFamily: 'Inter, sans-serif' }}>
      <ul
        style={{
          listStyle: 'none',
          padding: 0,
          margin: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        {jobs.map((j, i) => (
          <li
            key={i}
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <span style={{ fontSize: '13px' }}>{j.name}</span>
            <span style={{ fontSize: '12px', color: '#a09cbb' }}>{j.eta}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
