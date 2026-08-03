import React, { useState, useEffect } from 'react'
import { Timeline, Mail, Phone, ExternalLink, MessageSquare, Star } from 'lucide-react'

interface TimelineEvent {
  id: string
  type: 'email' | 'call' | 'website' | 'note' | 'tag'
  title: string
  description?: string
  timestamp: number
}

interface LeadInteractionTimelineProps {
  leadId?: string
  events?: TimelineEvent[]
}

const TYPE_CONFIG: Record<string, { icon: React.ReactNode; color: string }> = {
  email: { icon: <Mail size={12} />, color: '#3b82f6' },
  call: { icon: <Phone size={12} />, color: '#22c55e' },
  website: { icon: <ExternalLink size={12} />, color: '#a855f7' },
  note: { icon: <MessageSquare size={12} />, color: '#f59e0b' },
  tag: { icon: <Star size={12} />, color: '#ef4444' }
}

export const LeadInteractionTimeline: React.FC<LeadInteractionTimelineProps> = ({
  leadId,
  events: externalEvents
}) => {
  const [events, setEvents] = useState<TimelineEvent[]>([])

  useEffect(() => {
    if (externalEvents) {
      setEvents(externalEvents)
      return
    }
    try {
      const raw = localStorage.getItem(`arix-lead-timeline-${leadId || 'global'}`)
      if (raw) setEvents(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [leadId, externalEvents])

  const sorted = [...events].sort((a, b) => b.timestamp - a.timestamp)

  const formatDate = (ts: number) => {
    const d = new Date(ts)
    return (
      d.toLocaleDateString() +
      ' ' +
      d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    )
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        <Timeline size={14} /> Interaction Timeline
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 0,
          position: 'relative',
          paddingLeft: 16
        }}
      >
        {sorted.length === 0 && (
          <div
            style={{
              padding: 16,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            <Timeline size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
            <p>No interactions recorded yet.</p>
          </div>
        )}
        {sorted.map((event, idx) => {
          const config = TYPE_CONFIG[event.type] || TYPE_CONFIG.note
          return (
            <div
              key={event.id}
              style={{
                position: 'relative',
                paddingLeft: 20,
                paddingBottom: 16,
                borderLeft: idx < sorted.length - 1 ? '1px solid var(--arix-border)' : 'none'
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: -6,
                  top: 2,
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: config.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {config.icon}
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  padding: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--arix-text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <span
                    style={{
                      color: config.color,
                      textTransform: 'capitalize'
                    }}
                  >
                    {event.type}
                  </span>
                  {event.title}
                </div>
                {event.description && (
                  <div
                    style={{
                      fontSize: 10,
                      color: 'var(--arix-text-secondary)'
                    }}
                  >
                    {event.description}
                  </div>
                )}
                <div
                  style={{
                    fontSize: 9,
                    color: 'var(--arix-text-secondary)',
                    opacity: 0.7
                  }}
                >
                  {formatDate(event.timestamp)}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
