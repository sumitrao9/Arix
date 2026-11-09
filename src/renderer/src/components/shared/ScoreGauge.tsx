import React from 'react'

interface ScoreGaugeProps {
  score: number | null | undefined
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({ score }) => {
  const finalScore = score !== null && score !== undefined ? score : 0
  const radius = 35
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (finalScore / 100) * circumference

  let color = '#ef4444' // Red
  let label = 'Low Opportunity'
  if (finalScore >= 70) {
    color = '#10b981' // Green
    label = 'High Opportunity'
  } else if (finalScore >= 40) {
    color = '#f59e0b' // Yellow
    label = 'Medium Opportunity'
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(255, 255, 255, 0.02)',
        border: '1px solid rgba(255, 255, 255, 0.04)',
        borderRadius: 12,
        padding: '12px 8px',
        width: '100%',
        boxSizing: 'border-box'
      }}
    >
      <div style={{ position: 'relative', width: 90, height: 90 }}>
        <svg style={{ transform: 'rotate(-90deg)', width: 90, height: 90 }}>
          <circle
            cx="45"
            cy="45"
            r={radius}
            stroke="rgba(255, 255, 255, 0.04)"
            strokeWidth="8"
            fill="transparent"
          />
          <circle
            cx="45"
            cy="45"
            r={radius}
            stroke={color}
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            fontWeight: 700,
            color: '#fff'
          }}
        >
          {score !== null && score !== undefined ? `${finalScore}%` : '--'}
        </div>
      </div>
      <div style={{ fontSize: 10, color, fontWeight: 600, marginTop: 4 }}>
        {score !== null && score !== undefined ? label : 'Unscored Lead'}
      </div>
    </div>
  )
}
