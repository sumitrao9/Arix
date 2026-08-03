import React, { useState, useEffect } from 'react'
import { GitMerge, Eye, CheckCircle2, XCircle } from 'lucide-react'

interface LeadLike {
  id: string
  businessName: string
  email?: string
  phone?: string
  website?: string
  address?: string
  category?: string
  status?: string
  priority?: string
  tags?: string
}

interface DuplicateLeadMergeProps {
  leads: LeadLike[]
  onMerge?: (keepId: string, dropIds: string[]) => void
}

export const DuplicateLeadMerge: React.FC<DuplicateLeadMergeProps> = ({ leads, onMerge }) => {
  const [selectedKeep, setSelectedKeep] = useState<string | null>(null)
  const [selectedDrop, setSelectedDrop] = useState<Set<string>>(new Set())
  const [isMerging, setIsMerging] = useState(false)

  const toggleDrop = (id: string) => {
    setSelectedDrop((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleMerge = () => {
    if (!selectedKeep || selectedDrop.size === 0 || !onMerge) return
    setIsMerging(true)
    onMerge(selectedKeep, Array.from(selectedDrop))
    setSelectedKeep(null)
    setSelectedDrop(new Set())
    setIsMerging(false)
  }

  const getFieldValue = (lead: LeadLike, field: keyof LeadLike) => {
    const val = lead[field]
    if (typeof val === 'string') return val || '-'
    return String(val ?? '-')
  }

  if (leads.length < 2) {
    return (
      <div
        style={{
          padding: 16,
          textAlign: 'center',
          color: 'var(--arix-text-secondary)',
          fontSize: 11
        }}
      >
        <GitMerge size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
        <p>Select at least 2 leads to preview duplicates.</p>
      </div>
    )
  }

  const fields: (keyof LeadLike)[] = [
    'businessName',
    'email',
    'phone',
    'website',
    'address',
    'category',
    'status',
    'priority'
  ]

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
        <Eye size={14} /> Duplicate Merge Preview
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        {leads.map((lead) => (
          <div
            key={lead.id}
            style={{
              background: 'var(--arix-bg-surface)',
              border: `1px solid ${
                selectedKeep === lead.id
                  ? 'var(--arix-accent)'
                  : selectedDrop.has(lead.id)
                    ? '#ef4444'
                    : 'var(--arix-border)'
              }`,
              borderRadius: 8,
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 6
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
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--arix-text-primary)'
                }}
              >
                {lead.businessName}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => setSelectedKeep(lead.id)}
                  style={{
                    padding: '4px 8px',
                    background: selectedKeep === lead.id ? 'var(--arix-accent)' : 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: selectedKeep === lead.id ? '#fff' : 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    fontSize: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <CheckCircle2 size={10} /> Keep
                </button>
                <button
                  onClick={() => toggleDrop(lead.id)}
                  style={{
                    padding: '4px 8px',
                    background: selectedDrop.has(lead.id) ? '#ef4444' : 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: selectedDrop.has(lead.id) ? '#fff' : 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    fontSize: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <XCircle size={10} /> Drop
                </button>
              </div>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 4,
                fontSize: 10,
                color: 'var(--arix-text-secondary)'
              }}
            >
              {fields.map((field) => (
                <div key={field}>
                  <span style={{ opacity: 0.6 }}>{field}: </span>
                  <span>{getFieldValue(lead, field)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={handleMerge}
        disabled={!selectedKeep || selectedDrop.size === 0 || isMerging}
        style={{
          padding: '10px 16px',
          background: 'var(--arix-accent)',
          color: '#fff',
          border: 'none',
          borderRadius: 6,
          cursor: 'pointer',
          fontSize: 12,
          fontWeight: 600,
          opacity: (!selectedKeep || selectedDrop.size === 0) ? 0.5 : 1
        }}
      >
        <GitMerge size={14} style={{ marginRight: 6 }} />
        Merge {selectedDrop.size} into {selectedKeep ? 'selected' : '...'}
      </button>
    </div>
  )
}
