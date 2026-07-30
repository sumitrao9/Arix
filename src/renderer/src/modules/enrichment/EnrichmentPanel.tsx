import React, { useState, useEffect } from 'react'
import {
  Sparkles,
  AlertCircle,
  Loader2,
  Users,
  Award,
  CheckSquare,
  Square,
  RefreshCw
} from 'lucide-react'

export const EnrichmentPanel: React.FC = () => {
  const [leads, setLeads] = useState<any[]>([])
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null)
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([])
  const [isEnriching, setIsEnriching] = useState(false)

  const loadLeads = async () => {
    try {
      // @ts-ignore
      const list = (await window.electron?.ipcRenderer.invoke('leads:list')) || []
      setLeads(list)
      if (list.length > 0 && !selectedLeadId) {
        setSelectedLeadId(list[0].id)
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadLeads()
  }, [])

  const handleEnrichSingle = async (id: string) => {
    setIsEnriching(true)
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('leads:enrich', { leadId: id })
      alert('Lead enrichment completed successfully!')
      await loadLeads()
    } catch (e: any) {
      console.error(e)
      alert('Enrichment failed: ' + e.message)
    }
    setIsEnriching(false)
  }

  const handleBulkEnrich = async () => {
    if (selectedLeadIds.length === 0) return
    setIsEnriching(true)
    try {
      let success = 0
      for (const id of selectedLeadIds) {
        // @ts-ignore
        await window.electron?.ipcRenderer.invoke('leads:enrich', { leadId: id })
        success++
      }
      alert(`Successfully enqueued enrichment for ${success} lead(s).`)
      setSelectedLeadIds([])
      await loadLeads()
    } catch (e: any) {
      console.error(e)
      alert('Bulk enrichment failed: ' + e.message)
    }
    setIsEnriching(false)
  }

  const handleRetryFailures = async () => {
    // Find leads with no enrichmentScore or low opportunity scores
    const failedOrUnscored = leads.filter((l) => !l.enrichmentScore)
    if (failedOrUnscored.length === 0) {
      alert('No failed or unscored leads detected in the database.')
      return
    }
    setIsEnriching(true)
    try {
      let success = 0
      for (const lead of failedOrUnscored) {
        // @ts-ignore
        await window.electron?.ipcRenderer.invoke('leads:enrich', { leadId: lead.id })
        success++
      }
      alert(`Re-enqueued enrichment for ${success} failed/unscored lead(s).`)
      await loadLeads()
    } catch (e: any) {
      console.error(e)
      alert('Retry failed: ' + e.message)
    }
    setIsEnriching(false)
  }

  const toggleSelectLead = (id: string) => {
    setSelectedLeadIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const toggleSelectAll = () => {
    if (selectedLeadIds.length === leads.length) {
      setSelectedLeadIds([])
    } else {
      setSelectedLeadIds(leads.map((l) => l.id))
    }
  }

  const selectedLead = leads.find((l) => l.id === selectedLeadId)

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
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Lead Enrichment Engine</h2>
          <span style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
            Gather firmographic details, search decision-makers, and calculate scoring using
            AgencyOS automation pipeline
          </span>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleRetryFailures}
            disabled={isEnriching}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: isEnriching ? 'not-allowed' : 'pointer',
              fontSize: 12,
              fontWeight: 500
            }}
          >
            <RefreshCw size={14} className={isEnriching ? 'animate-spin' : ''} /> Retry Failed Runs
          </button>

          {selectedLeadIds.length > 0 && (
            <button
              onClick={handleBulkEnrich}
              disabled={isEnriching}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                background: 'var(--arix-accent)',
                border: 'none',
                color: '#fff',
                borderRadius: 8,
                cursor: isEnriching ? 'not-allowed' : 'pointer',
                fontSize: 12,
                fontWeight: 500
              }}
            >
              <Sparkles size={14} /> Bulk Enrich Selected ({selectedLeadIds.length})
            </button>
          )}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 1.5fr',
          gap: 16,
          minHeight: 0
        }}
      >
        {/* Left: Leads List */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            background: 'var(--arix-bg-surface)',
            borderRadius: 12,
            border: '1px solid var(--arix-border)',
            padding: 16,
            minHeight: 0
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid var(--arix-border)',
              paddingBottom: 8
            }}
          >
            <h3
              style={{
                margin: 0,
                fontSize: 14,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <Users size={16} color="var(--arix-accent)" /> Leads List
            </h3>
            {leads.length > 0 && (
              <button
                onClick={toggleSelectAll}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: 11,
                  gap: 4
                }}
              >
                {selectedLeadIds.length === leads.length ? (
                  <CheckSquare size={14} color="var(--arix-accent)" />
                ) : (
                  <Square size={14} />
                )}{' '}
                Select All
              </button>
            )}
          </div>

          <div
            style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            {leads.length === 0 ? (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)',
                  fontSize: 13
                }}
              >
                No leads available. Please add some leads in the CRM panel first.
              </div>
            ) : (
              leads.map((lead) => (
                <div
                  key={lead.id}
                  onClick={() => setSelectedLeadId(lead.id)}
                  style={{
                    padding: 12,
                    background:
                      selectedLeadId === lead.id ? 'var(--arix-bg-elevated)' : 'transparent',
                    border:
                      selectedLeadId === lead.id
                        ? '1px solid var(--arix-accent)'
                        : '1px solid var(--arix-border)',
                    borderRadius: 8,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    if (selectedLeadId !== lead.id)
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                  }}
                  onMouseOut={(e) => {
                    if (selectedLeadId !== lead.id)
                      e.currentTarget.style.borderColor = 'var(--arix-border)'
                  }}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleSelectLead(lead.id)
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--arix-text-secondary)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      padding: 0
                    }}
                  >
                    {selectedLeadIds.includes(lead.id) ? (
                      <CheckSquare size={16} color="var(--arix-accent)" />
                    ) : (
                      <Square size={16} />
                    )}
                  </button>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{lead.businessName}</div>
                    <div
                      style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 4 }}
                    >
                      {lead.website || 'No website'} | {lead.status || 'New'}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Enrichment Actions & Details */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            background: 'var(--arix-bg-elevated)',
            borderRadius: 12,
            border: '1px solid var(--arix-border)',
            padding: 20,
            minHeight: 0,
            overflowY: 'auto'
          }}
        >
          {selectedLead ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start'
                }}
              >
                <div>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: 16, fontWeight: 600 }}>
                    {selectedLead.businessName}
                  </h3>
                  <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                    Status: {selectedLead.status}
                  </span>
                </div>
                <button
                  onClick={() => handleEnrichSingle(selectedLead.id)}
                  disabled={isEnriching}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 16px',
                    background: 'var(--arix-accent)',
                    border: 'none',
                    color: '#fff',
                    borderRadius: 8,
                    cursor: isEnriching ? 'not-allowed' : 'pointer',
                    fontSize: 12,
                    fontWeight: 600
                  }}
                >
                  {isEnriching ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Sparkles size={14} />
                  )}
                  {isEnriching ? 'Enriching...' : 'Enrich Profile'}
                </button>
              </div>

              <hr
                style={{ border: 'none', borderBottom: '1px solid var(--arix-border)', margin: 0 }}
              />

              {/* Opportunity Score Indicator */}
              <div
                style={{
                  background: 'var(--arix-bg-surface)',
                  padding: 16,
                  borderRadius: 8,
                  border: '1px solid var(--arix-border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16
                }}
              >
                <Award
                  size={36}
                  color={(selectedLead.enrichmentScore || 0) >= 40 ? '#22c55e' : '#a09cbb'}
                />
                <div>
                  <div style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                    Opportunity & Data Quality Score
                  </div>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 600,
                      marginTop: 2,
                      color:
                        (selectedLead.enrichmentScore || 0) >= 70
                          ? '#22c55e'
                          : (selectedLead.enrichmentScore || 0) >= 40
                            ? '#f59e0b'
                            : '#a09cbb'
                    }}
                  >
                    {selectedLead.enrichmentScore
                      ? `${selectedLead.enrichmentScore}/100`
                      : 'Not Enriched / Scored yet'}
                  </div>
                </div>
              </div>

              {/* Data Table */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                <h4
                  style={{
                    margin: '0 0 4px 0',
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  Firmographics & Contacts
                </h4>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div
                    style={{
                      background: 'var(--arix-bg)',
                      padding: 12,
                      borderRadius: 6,
                      border: '1px solid var(--arix-border)'
                    }}
                  >
                    <div
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 2 }}
                    >
                      CATEGORY
                    </div>
                    <div style={{ fontWeight: 500 }}>{selectedLead.category || '-'}</div>
                  </div>
                  <div
                    style={{
                      background: 'var(--arix-bg)',
                      padding: 12,
                      borderRadius: 6,
                      border: '1px solid var(--arix-border)'
                    }}
                  >
                    <div
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 2 }}
                    >
                      EST. COMPANY SIZE
                    </div>
                    <div style={{ fontWeight: 500 }}>{selectedLead.companySize || '-'}</div>
                  </div>
                  <div
                    style={{
                      background: 'var(--arix-bg)',
                      padding: 12,
                      borderRadius: 6,
                      border: '1px solid var(--arix-border)'
                    }}
                  >
                    <div
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 2 }}
                    >
                      PHONE
                    </div>
                    <div style={{ fontWeight: 500 }}>{selectedLead.phone || '-'}</div>
                  </div>
                  <div
                    style={{
                      background: 'var(--arix-bg)',
                      padding: 12,
                      borderRadius: 6,
                      border: '1px solid var(--arix-border)'
                    }}
                  >
                    <div
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 2 }}
                    >
                      EMAILS
                    </div>
                    <div style={{ fontWeight: 500, wordBreak: 'break-all' }}>
                      {selectedLead.email || '-'}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--arix-bg)',
                    padding: 12,
                    borderRadius: 6,
                    border: '1px solid var(--arix-border)',
                    marginTop: 4
                  }}
                >
                  <div
                    style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 2 }}
                  >
                    SCORING RATIONALE & SCORE EXPLANATION
                  </div>
                  <div style={{ fontSize: 12, lineHeight: '1.4' }}>
                    {selectedLead.scoreExplanation ||
                      'Run enrichment to analyze and score this business opportunity.'}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--arix-text-secondary)',
                gap: 8,
                height: '100%'
              }}
            >
              <AlertCircle size={32} style={{ opacity: 0.4 }} />
              <div>Select a lead to view enrichment profile</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
