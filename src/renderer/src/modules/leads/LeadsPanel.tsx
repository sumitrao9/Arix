import React, { useState, useEffect, useMemo, useCallback } from 'react'
import toast from 'react-hot-toast'
import {
  Sparkles,
  ShieldAlert,
  GitMerge,
  Plus,
  Search,
  List,
  LayoutGrid,
  Tag,
  CheckSquare,
  Square,
  Upload,
  Download,
  Mail
} from 'lucide-react'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type Row
} from '@tanstack/react-table'
import { List as VirtualList } from 'react-window'

import { SkeletonRows } from '../../components/shared/Skeleton'
import { EmptyState } from '../../components/shared/EmptyState'
import { ScoreGauge } from '../../components/shared/ScoreGauge'
import { Users } from 'lucide-react'
import { InlineValidation, ProgressOverlay } from '../../modules/feedback'

/** Fixed row height the leads table is virtualized against (see LeadRow). */
const LEAD_ROW_HEIGHT = 44

interface LeadRowProps {
  rows: Row<any>[]
  selectedLead: any
  selectLeadItem: (lead: any) => void
}

/**
 * A single virtualized table row. Cells are laid out at their column's
 * getSize() width so they align with the header row, and fixed ROW_HEIGHT so
 * react-window can offset rows without measuring them.
 */
function LeadRow({
  index,
  style,
  rows,
  selectedLead,
  selectLeadItem
}: { index: number; style: React.CSSProperties } & LeadRowProps) {
  const row = rows[index]
  const lead = row.original
  return (
    <div
      style={{
        ...style,
        display: 'flex',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
        cursor: 'pointer',
        background: selectedLead?.id === lead.id ? 'rgba(139, 92, 246, 0.1)' : 'transparent',
        transition: 'background 0.2s'
      }}
      onClick={() => selectLeadItem(lead)}
      onMouseOver={(e) => {
        if (selectedLead?.id !== lead.id)
          e.currentTarget.style.background = 'rgba(255,255,255,0.01)'
      }}
      onMouseOut={(e) => {
        if (selectedLead?.id !== lead.id) e.currentTarget.style.background = 'transparent'
      }}
    >
      {row.getVisibleCells().map((cell) => (
        <div
          key={cell.id}
          style={{
            width: cell.column.getSize(),
            padding: '0 12px',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </div>
      ))}
    </div>
  )
}

export const LeadsPanel: React.FC = () => {
  const [leads, setLeads] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedLead, setSelectedLead] = useState<any | null>(null)
  const [isCheckingHealth, setIsCheckingHealth] = useState(false)
  const [isCapturingScreenshot, setIsCapturingScreenshot] = useState(false)

  const [leadTimelineEmails, setLeadTimelineEmails] = useState<any[]>([])

  // Feedback component state
  const [emailValidation, setEmailValidation] = useState<'idle' | 'valid' | 'invalid'>('idle')
  const [bulkValidationProgress, setBulkValidationProgress] = useState(false)

  const handleCaptureScreenshot = async () => {
    if (!selectedLead || !selectedLead.website) return
    setIsCapturingScreenshot(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('leads:captureScreenshot', {
        leadId: selectedLead.id,
        website: selectedLead.website
      })
      if (res.success) {
        toast.success('Screenshot captured successfully!')
        loadLeads()
      } else {
        toast.error(res.error || 'Failed to capture screenshot')
      }
    } catch (e: any) {
      toast.error('Screenshot error: ' + e.message)
    } finally {
      setIsCapturingScreenshot(false)
    }
  }

  const checkLeadWebsiteHealth = async () => {
    if (!selectedLead || !selectedLead.website) return
    setIsCheckingHealth(true)
    try {
      const domain = selectedLead.website.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0]
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('health:checkWebsite', {
        url: domain
      })

      if (!res?.success) throw new Error(res?.error || 'Health check failed')
      const report = res.report

      let customFields = {}
      try {
        customFields = selectedLead.customFields ? JSON.parse(selectedLead.customFields) : {}
      } catch {}

      const nextCustomFields = {
        ...customFields,
        websiteHealth: {
          mxRecords: report.mxRecords,
          spf: report.spf,
          dkim: report.dkim,
          dmarc: report.dmarc,
          overallScore: report.overallScore,
          grade: report.grade,
          recommendations: report.recommendations,
          lastChecked: report.lastChecked
        }
      }

      let histArr: any[] = []
      try {
        histArr = JSON.parse(selectedLead.history || '[]')
      } catch {
        histArr = []
      }
      histArr.push({
        event: `Email deliverability checked: grade ${report.grade} (score ${report.overallScore})`,
        timestamp: Date.now()
      })

      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('leads:update', {
        leadId: selectedLead.id,
        updateData: {
          customFields: JSON.stringify(nextCustomFields),
          history: JSON.stringify(histArr)
        }
      })

      toast.success(`Email deliverability: grade ${report.grade}`)
      loadLeads()
    } catch (e: any) {
      toast.error('Health check failed: ' + e.message)
    } finally {
      setIsCheckingHealth(false)
    }
  }

  let auditLogsFromSelection: any[] = []
  if (selectedLead && selectedLead.history) {
    try {
      auditLogsFromSelection = JSON.parse(selectedLead.history)
    } catch {
      auditLogsFromSelection = []
    }
  }

  // Edit form state
  const [editNotes, setEditNotes] = useState('')
  const [editStatus, setEditStatus] = useState('New')
  const [editPriority, setEditPriority] = useState('B')
  const [newTagInput, setNewTagInput] = useState('')

  // Bulk actions selection
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<'table' | 'pipeline'>('table')
  const [isAddOpen, setIsAddOpen] = useState(false)

  // New Lead form state
  const [newBusinessName, setNewBusinessName] = useState('')
  const [newWebsite, setNewWebsite] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newAddress, setNewAddress] = useState('')
  const [newCategory, setNewCategory] = useState('')

  const loadLeads = async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const list = (await window.electron?.ipcRenderer.invoke('leads:list')) || []
      setLeads(list)
      // Keep selected lead fresh
      if (selectedLead) {
        const fresh = list.find((l: any) => l.id === selectedLead.id)
        if (fresh) setSelectedLead(fresh)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadLeads()
  }, [])

  const handleUpdateLead = async () => {
    if (!selectedLead) return
    try {
      let histArr: any[] = []
      try {
        histArr = JSON.parse(selectedLead.history || '[]')
      } catch {
        histArr = []
      }

      // Check changes for audit log
      if (editStatus !== selectedLead.status) {
        histArr.push({
          event: `Status changed from ${selectedLead.status || 'New'} to ${editStatus}`,
          timestamp: Date.now()
        })
      }
      if (editPriority !== selectedLead.priority) {
        histArr.push({
          event: `Priority changed from ${selectedLead.priority || 'B'} to ${editPriority}`,
          timestamp: Date.now()
        })
      }
      if (editNotes !== selectedLead.notes) {
        histArr.push({ event: `Lead notes updated`, timestamp: Date.now() })
      }

      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('leads:update', {
        leadId: selectedLead.id,
        updateData: {
          status: editStatus,
          priority: editPriority,
          notes: editNotes,
          history: JSON.stringify(histArr)
        }
      })
      loadLeads()
      toast.success('Lead details saved successfully!')
    } catch (err) {
      toast.error('Failed to save lead details')
    }
  }

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newBusinessName) return
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('leads:add', {
        businessName: newBusinessName,
        website: newWebsite,
        phone: newPhone,
        email: newEmail,
        address: newAddress,
        category: newCategory,
        status: 'New',
        priority: 'B'
      })
      setNewBusinessName('')
      setNewWebsite('')
      setNewPhone('')
      setNewEmail('')
      setNewAddress('')
      setNewCategory('')
      setIsAddOpen(false)
      loadLeads()
      toast.success('New lead added successfully!')
    } catch (err) {
      toast.error('Failed to add new lead')
    }
  }

  const handleBlacklistLead = async (id: string) => {
    const lead = leads.find((l) => l.id === id)
    if (!lead) return
    const value = lead.email || lead.website || lead.businessName
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('blacklist:add', {
        type: lead.email ? 'email' : lead.website ? 'domain' : 'domain',
        value,
        reason: 'CRM Manual Blacklist'
      })
      // Update status to blacklisted
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('leads:update', {
        leadId: id,
        updateData: { status: 'Lost', notes: `${lead.notes || ''}\n[Blacklisted manually]` }
      })
      loadLeads()
      toast.success(`Added ${value} to blacklist and marked lead as Lost.`)
    } catch (e) {
      toast.error('Failed to blacklist lead')
    }
  }

  const handleEnrich = async (id: string) => {
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('leads:enrich', { leadId: id })
      loadLeads()
      toast.success('Lead enrichment queued successfully!')
    } catch (e) {
      toast.error('Failed to enqueue enrichment')
    }
  }

  const handleStartDrip = async (leadId: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('automation:startDrip', {
        leadId
      })
      if (res?.success !== false) {
        toast.success('3-Touch Outreach Drip sequence queued!')
        loadLeads()
      } else {
        toast.error(res?.error || 'Failed to start drip sequence')
      }
    } catch (e: any) {
      toast.error('Failed to start drip: ' + e.message)
    }
  }

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTagInput.trim() || !selectedLead) return
    try {
      let currentTags = []
      try {
        currentTags = JSON.parse(selectedLead.tags || '[]')
      } catch {
        currentTags = []
      }

      const nextTags = [...new Set([...currentTags, newTagInput.trim()])]

      let histArr: any[] = []
      try {
        histArr = JSON.parse(selectedLead.history || '[]')
      } catch {
        histArr = []
      }
      histArr.push({ event: `Added tag: ${newTagInput.trim()}`, timestamp: Date.now() })

      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('leads:update', {
        leadId: selectedLead.id,
        updateData: {
          tags: JSON.stringify(nextTags),
          history: JSON.stringify(histArr)
        }
      })
      setNewTagInput('')
      loadLeads()
    } catch (e) {
      console.error(e)
    }
  }

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!selectedLead) return
    try {
      let currentTags = []
      try {
        currentTags = JSON.parse(selectedLead.tags || '[]')
      } catch {
        currentTags = []
      }

      const nextTags = currentTags.filter((t: string) => t !== tagToRemove)

      let histArr: any[] = []
      try {
        histArr = JSON.parse(selectedLead.history || '[]')
      } catch {
        histArr = []
      }
      histArr.push({ event: `Removed tag: ${tagToRemove}`, timestamp: Date.now() })

      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('leads:update', {
        leadId: selectedLead.id,
        updateData: {
          tags: JSON.stringify(nextTags),
          history: JSON.stringify(histArr)
        }
      })
      loadLeads()
    } catch (e) {
      console.error(e)
    }
  }

  // Stable identity: the memoized `columns` array closes over this, so an
  // inline function here would defeat that memo and reopen the render loop.
  const toggleSelectLead = useCallback((id: string) => {
    setSelectedLeadIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }, [])

  const handleBulkStatus = async (status: string) => {
    if (selectedLeadIds.length === 0) return
    try {
      for (const id of selectedLeadIds) {
        // @ts-ignore
        await window.electron?.ipcRenderer.invoke('leads:update', {
          leadId: id,
          updateData: { status }
        })
      }
      setSelectedLeadIds([])
      loadLeads()
      toast.success(`Bulk updated status to ${status} for selected leads.`)
    } catch (e) {
      toast.error('Failed to bulk update status')
    }
  }

  const handleBulkPriority = async (priority: string) => {
    if (selectedLeadIds.length === 0) return
    try {
      for (const id of selectedLeadIds) {
        // @ts-ignore
        await window.electron?.ipcRenderer.invoke('leads:update', {
          leadId: id,
          updateData: { priority }
        })
      }
      setSelectedLeadIds([])
      loadLeads()
      toast.success(`Bulk updated priority to ${priority} for selected leads.`)
    } catch (e) {
      toast.error('Failed to bulk update priority')
    }
  }

  const handleBulkEnrich = async () => {
    if (selectedLeadIds.length === 0) return
    try {
      for (const id of selectedLeadIds) {
        // @ts-ignore
        await window.electron?.ipcRenderer.invoke('leads:enrich', { leadId: id })
      }
      setSelectedLeadIds([])
      loadLeads()
      toast.success(`Queued bulk enrichment tasks.`)
    } catch (e) {
      toast.error('Failed to bulk enrich leads')
    }
  }

  const [campaigns, setCampaigns] = useState<any[]>([])
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('')

  const loadCampaignsForBulk = async () => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('drip:list')
      if (res?.success) {
        setCampaigns(res.campaigns || [])
      }
    } catch (e) {
      console.error(e)
    }
  }

  const handleBulkEnrollCampaign = async () => {
    if (selectedLeadIds.length === 0 || !selectedCampaignId) return
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('drip:enroll', {
        campaignId: selectedCampaignId,
        leadIds: selectedLeadIds
      })
      toast.success(`Enrolled ${selectedLeadIds.length} lead(s) in campaign`)
      setSelectedLeadIds([])
      setSelectedCampaignId('')
    } catch (e: any) {
      toast.error('Failed to enroll leads: ' + e.message)
    }
  }

  const handleDedupe = async () => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('leads:dedupe', { threshold: 0.8 })
      if (!res?.success) throw new Error(res?.error || 'Deduplication failed')
      toast.success(`Deduplication completed. Merged ${res.merged} duplicate entries.`)
      loadLeads()
    } catch (e: any) {
      toast.error('Deduplication failed: ' + (e.message || 'unknown error'))
    }
  }

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (event) => {
      const content = event.target?.result as string
      if (!content) return

      try {
        // @ts-ignore
        const res = await window.electron?.ipcRenderer.invoke('leads:importCSV', { content })
        if (res.success) {
          toast.success(
            `Successfully imported ${res.imported} leads! (Skipped ${res.skipped} duplicates)`
          )
          loadLeads()
        } else {
          toast.error(res.error || 'Failed to import CSV')
        }
      } catch (err) {
        toast.error('CSV import failed')
      }
    }
    reader.readAsText(file)
    // reset target value
    e.target.value = ''
  }
  const handleExportCSV = () => {
    if (leads.length === 0) {
      toast.error('No leads to export')
      return
    }

    const headers = [
      'Business Name',
      'Category',
      'Website',
      'Phone',
      'Email',
      'Address',
      'Rating',
      'Reviews',
      'Priority',
      'Status'
    ]
    const csvContent = [
      headers.join(','),
      ...leads.map((l) =>
        [
          `"${(l.businessName || '').replace(/"/g, '""')}"`,
          `"${(l.category || '').replace(/"/g, '""')}"`,
          `"${(l.website || '').replace(/"/g, '""')}"`,
          `"${(l.phone || '').replace(/"/g, '""')}"`,
          `"${(l.email || '').replace(/"/g, '""')}"`,
          `"${(l.address || '').replace(/"/g, '""')}"`,
          `"${l.rating || ''}"`,
          `"${l.reviewCount || 0}"`,
          `"${l.priority || 'B'}"`,
          `"${l.status || 'New'}"`
        ].join(',')
      )
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `leads_export_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Leads exported successfully!')
  }
  const selectLeadItem = async (lead: any) => {
    setSelectedLead(lead)
    setEditNotes(lead.notes || '')
    setEditStatus(lead.status || 'New')
    setEditPriority(lead.priority || 'B')
    setLeadTimelineEmails([])
    if (lead.email) {
      try {
        // @ts-ignore
        const allMsgs = (await window.electron?.ipcRenderer.invoke('threads:list')) || []
        const matched = allMsgs.filter(
          (m: any) =>
            (m.fromAddr && m.fromAddr.toLowerCase().includes(lead.email.toLowerCase())) ||
            (m.toAddr && m.toAddr.toLowerCase().includes(lead.email.toLowerCase()))
        )
        setLeadTimelineEmails(matched)
      } catch (e) {}
    }
  }

  // useReactTable requires referentially stable `data` and `columns`. Rebuilding
  // either array on every render makes the table recompute its row model, which
  // sets table state, which re-renders — an unbreakable loop that pegged a CPU
  // core for as long as this panel was mounted (it is in the default layout, so
  // effectively always). Keep these memoized.
  const filteredLeads = useMemo(() => {
    const q = searchTerm.toLowerCase()
    return leads.filter(
      (l) =>
        l.businessName.toLowerCase().includes(q) ||
        (l.email && l.email.toLowerCase().includes(q)) ||
        (l.website && l.website.toLowerCase().includes(q))
    )
  }, [leads, searchTerm])

  const columnHelper = useMemo(() => createColumnHelper<any>(), [])

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'select',
        header: '',
        size: 40,
        cell: (info) => {
          const id = info.row.original.id
          const isChecked = selectedLeadIds.includes(id)
          return (
            <button
              onClick={(e) => {
                e.stopPropagation()
                toggleSelectLead(id)
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--arix-text-secondary)',
                cursor: 'pointer',
                padding: 0
              }}
            >
              {isChecked ? (
                <CheckSquare size={16} color="var(--arix-accent)" />
              ) : (
                <Square size={16} />
              )}
            </button>
          )
        }
      }),
      columnHelper.accessor('businessName', {
        header: 'Business Name',
        size: 200,
        cell: (info) => (
          <span style={{ fontWeight: 600, color: 'var(--arix-text-primary)' }}>
            {info.getValue()}
          </span>
        )
      }),
      columnHelper.accessor('category', {
        header: 'Category',
        size: 130,
        cell: (info) => info.getValue() || '-'
      }),
      columnHelper.accessor('website', {
        header: 'Website',
        size: 170,
        cell: (info) => info.getValue() || '-'
      }),
      columnHelper.accessor('phone', {
        header: 'Phone',
        size: 130,
        cell: (info) => info.getValue() || '-'
      }),
      columnHelper.accessor('email', {
        header: 'Email',
        size: 190,
        cell: (info) => info.getValue() || '-'
      }),
      columnHelper.accessor('priority', {
        header: 'Priority',
        size: 80,
        cell: (info) => {
          const val = info.getValue() || 'B'
          return (
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                padding: '2px 6px',
                borderRadius: 4,
                background:
                  val === 'A'
                    ? 'rgba(239,68,68,0.15)'
                    : val === 'B'
                      ? 'rgba(245,158,11,0.15)'
                      : 'rgba(59,130,246,0.15)',
                color:
                  val === 'A'
                    ? 'var(--arix-danger)'
                    : val === 'B'
                      ? 'var(--arix-warning)'
                      : 'var(--arix-info)'
              }}
            >
              {val}
            </span>
          )
        }
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        size: 90,
        cell: (info) => {
          const val = info.getValue() || 'New'
          return (
            <span
              style={{
                fontSize: 10,
                fontWeight: 500,
                padding: '2px 6px',
                borderRadius: 4,
                background:
                  val === 'blacklisted' || val === 'Lost'
                    ? 'rgba(239,68,68,0.1)'
                    : val === 'enriched' || val === 'Won'
                      ? 'rgba(34,197,94,0.1)'
                      : 'rgba(255,255,255,0.08)',
                color:
                  val === 'blacklisted' || val === 'Lost'
                    ? 'var(--arix-danger)'
                    : val === 'enriched' || val === 'Won'
                      ? 'var(--arix-success)'
                      : 'var(--arix-text-secondary)'
              }}
            >
              {val}
            </span>
          )
        }
      })
    ],
    [columnHelper, selectedLeadIds, toggleSelectLead]
  )

  const table = useReactTable({
    data: filteredLeads,
    columns,
    getCoreRowModel: getCoreRowModel()
  })

  const pipelineStatuses = [
    'New',
    'Qualified',
    'Sent',
    'Replied',
    'Interested',
    'Call Scheduled',
    'Won',
    'Lost'
  ]

  let activeTags = []
  try {
    activeTags = JSON.parse(selectedLead?.tags || '[]')
  } catch {
    activeTags = []
  }

  let auditLogs = []
  try {
    auditLogs = JSON.parse(selectedLead?.history || '[]')
  } catch {
    auditLogs = []
  }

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
        background: 'var(--arix-bg)',
        fontFamily: 'var(--arix-font-sans)'
      }}
    >
      {/* Header bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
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
            Leads & CRM Pipeline
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            {leads.length} leads enqueued in active outreach sequences
          </span>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* View Mode Toggle */}
          <div
            style={{
              display: 'flex',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 8,
              overflow: 'hidden',
              background: 'rgba(30, 26, 47, 0.6)',
              padding: 2
            }}
          >
            <button
              onClick={() => setViewMode('table')}
              style={{
                padding: '6px 14px',
                background: viewMode === 'table' ? 'var(--arix-accent)' : 'transparent',
                border: 'none',
                color: 'var(--arix-on-accent)',
                borderRadius: 6,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                transition: 'all 0.2s'
              }}
            >
              <List size={14} /> Table
            </button>
            <button
              onClick={() => setViewMode('pipeline')}
              style={{
                padding: '6px 14px',
                background: viewMode === 'pipeline' ? 'var(--arix-accent)' : 'transparent',
                border: 'none',
                color: 'var(--arix-on-accent)',
                borderRadius: 6,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                transition: 'all 0.2s'
              }}
            >
              <LayoutGrid size={14} /> Pipeline
            </button>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'rgba(30, 26, 47, 0.6)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500,
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)')}
            onMouseOut={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
          >
            <Upload size={14} /> Import CSV
            <input
              type="file"
              accept=".csv"
              onChange={handleImportCSV}
              style={{ display: 'none' }}
            />
          </label>
          <button
            onClick={handleExportCSV}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'rgba(30, 26, 47, 0.6)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500,
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)')}
            onMouseOut={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
          >
            <Download size={14} /> Export CSV
          </button>
          <button
            onClick={handleDedupe}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'rgba(30, 26, 47, 0.6)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500,
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)')}
            onMouseOut={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
          >
            <GitMerge size={14} /> Merge Duplicates
          </button>
          <button
            onClick={async () => {
              if (selectedLeadIds.length === 0) {
                toast.error('Select leads using checkboxes first to validate emails.')
                return
              }
              setBulkValidationProgress(true)
              const loadId = toast.loading('Running bulk MX DNS lookup validations...')
              try {
                // @ts-ignore
                const res = await window.electron?.ipcRenderer.invoke('leads:validateEmails', {
                  leadIds: selectedLeadIds
                })
                if (res.success) {
                  toast.success(
                    `Validated emails! Tagged ${res.updated} invalid emails with 'Bad Email'`,
                    { id: loadId }
                  )
                  loadLeads()
                  setSelectedLeadIds([])
                } else {
                  toast.error('Validation failed: ' + res.error, { id: loadId })
                }
              } catch (e: any) {
                toast.error('Error during validation: ' + e.message, { id: loadId })
              } finally {
                setBulkValidationProgress(false)
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'rgba(30, 26, 47, 0.6)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500,
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)')}
            onMouseOut={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
          >
            <CheckSquare size={14} /> Validate Emails
          </button>
          <button
            onClick={() => setIsAddOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'var(--arix-accent)',
              border: 'none',
              color: 'var(--arix-on-accent)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(139, 92, 246, 0.25)'
            }}
          >
            <Plus size={14} /> Add Lead
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: selectedLead ? '2.1fr 0.9fr' : '1fr',
          gap: 20,
          minHeight: 0,
          position: 'relative'
        }}
      >
        {/* Left Side: Table or Kanban Board */}
        {viewMode === 'table' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              background: 'var(--arix-bg-surface)',
              backdropFilter: 'blur(20px)',
              borderRadius: 'var(--arix-radius)',
              border: '1px solid var(--arix-border)',
              padding: 18,
              minHeight: 0,
              position: 'relative'
            }}
          >
            {/* Search Input */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: 'rgba(0,0,0,0.2)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 8,
                padding: '0 12px',
                width: 280,
                flexShrink: 0
              }}
            >
              <Search size={14} color="var(--arix-text-secondary)" style={{ marginRight: 8 }} />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search leads..."
                style={{
                  width: '100%',
                  padding: '8px 0',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--arix-text-primary)',
                  outline: 'none',
                  fontSize: 12
                }}
              />
            </div>

            {/* Leads Table viewport — header + virtualized rows (react-window).
                Only the visible window of rows is mounted, so 10k+ leads stay
                smooth; the header row shares each column's getSize() so cells
                stay pixel-aligned with the virtual rows. */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.04)',
                borderRadius: 8,
                background: 'rgba(0,0,0,0.1)'
              }}
            >
              {isLoading ? (
                <div style={{ padding: 24 }}>
                  <SkeletonRows count={6} height={20} />
                </div>
              ) : filteredLeads.length === 0 ? (
                <EmptyState
                  icon={<Users size={32} />}
                  title="No leads found"
                  description="Import a CSV file, search the web via Discovery, or add your first lead manually to start."
                  actionLabel="Add First Lead"
                  onAction={() => setIsAddOpen(true)}
                />
              ) : (
                <div style={{ height: '100%', overflowX: 'auto' }}>
                  <div
                    style={{
                      minWidth: table.getTotalSize(),
                      display: 'flex',
                      flexDirection: 'column',
                      height: '100%'
                    }}
                  >
                    {/* Sticky-ish header row (fixed position above the List) */}
                    <div
                      style={{
                        display: 'flex',
                        background: 'rgba(0,0,0,0.3)',
                        borderBottom: '1px solid rgba(255,255,255,0.08)',
                        flexShrink: 0
                      }}
                    >
                      {table.getFlatHeaders().map((header) => (
                        <div
                          key={header.id}
                          style={{
                            width: header.getSize(),
                            padding: 12,
                            flexShrink: 0,
                            fontWeight: 600,
                            fontSize: 12,
                            color: 'var(--arix-text-secondary)'
                          }}
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                        </div>
                      ))}
                    </div>
                    {/* Virtualized rows: only the visible window is mounted */}
                    <div style={{ flex: 1, minHeight: 0 }}>
                      <VirtualList<LeadRowProps>
                        rowComponent={LeadRow}
                        rowCount={table.getRowModel().rows.length}
                        rowHeight={LEAD_ROW_HEIGHT}
                        rowProps={{
                          rows: table.getRowModel().rows,
                          selectedLead,
                          selectLeadItem
                        }}
                        style={{ height: '100%' }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Floating Bulk Action Bar */}
            {selectedLeadIds.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 20,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'var(--arix-elevated-solid)',
                  border: '1px solid var(--arix-accent)',
                  borderRadius: 10,
                  padding: '10px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  boxShadow: '0px 10px 30px rgba(0,0,0,0.5)',
                  zIndex: 100
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 600 }}>
                  {selectedLeadIds.length} Selected
                </span>
                <div style={{ height: 16, width: 1, background: 'rgba(255,255,255,0.1)' }} />

                <select
                  onChange={(e) => handleBulkStatus(e.target.value)}
                  defaultValue=""
                  style={{
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.3)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: 11
                  }}
                >
                  <option value="" disabled>
                    Set Pipeline Stage...
                  </option>
                  {pipelineStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  onChange={(e) => handleBulkPriority(e.target.value)}
                  defaultValue=""
                  style={{
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.3)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: 11
                  }}
                >
                  <option value="" disabled>
                    Set Priority...
                  </option>
                  <option value="A">Priority A</option>
                  <option value="B">Priority B</option>
                  <option value="C">Priority C</option>
                </select>

                <button
                  onClick={handleBulkEnrich}
                  style={{
                    padding: '6px 14px',
                    background: 'var(--arix-accent)',
                    border: 'none',
                    color: 'var(--arix-on-accent)',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 600
                  }}
                >
                  Bulk Enrich
                </button>

                <select
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  onClick={loadCampaignsForBulk}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.3)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: 11
                  }}
                >
                  <option value="" disabled>
                    Add to Campaign...
                  </option>
                  {campaigns.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.status})
                    </option>
                  ))}
                </select>

                <button
                  onClick={handleBulkEnrollCampaign}
                  disabled={!selectedCampaignId}
                  style={{
                    padding: '6px 14px',
                    background: selectedCampaignId
                      ? 'rgba(99,102,241,0.2)'
                      : 'rgba(255,255,255,0.06)',
                    border: `1px solid ${selectedCampaignId ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.08)'}`,
                    color: selectedCampaignId ? 'var(--arix-accent-2)' : 'rgba(255,255,255,0.3)',
                    borderRadius: 6,
                    cursor: selectedCampaignId ? 'pointer' : 'not-allowed',
                    fontSize: 11,
                    fontWeight: 600
                  }}
                >
                  Enroll
                </button>
              </div>
            )}
          </div>
        )}

        {/* Pipeline / Kanban View Mode */}
        {viewMode === 'pipeline' && (
          <div
            style={{ display: 'flex', gap: 16, minHeight: 0, overflowX: 'auto', paddingBottom: 8 }}
          >
            {pipelineStatuses.map((status) => {
              const statusLeads = filteredLeads.filter(
                (l) => (l.status || 'New').toLowerCase() === status.toLowerCase()
              )
              return (
                <div
                  key={status}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async (e) => {
                    e.preventDefault()
                    const leadId = e.dataTransfer.getData('text/plain')
                    if (!leadId) return
                    try {
                      // @ts-ignore
                      await window.electron?.ipcRenderer.invoke('leads:update', {
                        leadId,
                        updateData: { status }
                      })
                      loadLeads()
                      toast.success(`Moved to ${status}`)
                    } catch (err) {
                      toast.error('Failed to move lead')
                    }
                  }}
                  style={{
                    flexShrink: 0,
                    width: 260,
                    background: 'rgba(30, 26, 47, 0.4)',
                    backdropFilter: 'blur(16px)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 12,
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    minHeight: 0
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingBottom: 8,
                      borderBottom: '1px solid rgba(255,255,255,0.08)'
                    }}
                  >
                    <span
                      style={{ fontWeight: 600, fontSize: 12, color: 'var(--arix-text-primary)' }}
                    >
                      {status}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        background: 'rgba(255,255,255,0.06)',
                        padding: '2px 8px',
                        borderRadius: 10,
                        color: 'var(--arix-text-secondary)'
                      }}
                    >
                      {statusLeads.length}
                    </span>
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
                    {statusLeads.map((lead) => (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', lead.id)
                        }}
                        onClick={() => selectLeadItem(lead)}
                        style={{
                          background: 'rgba(0,0,0,0.2)',
                          border: '1px solid rgba(255,255,255,0.04)',
                          borderRadius: 8,
                          padding: 12,
                          cursor: 'grab',
                          transition: 'all 0.2s'
                        }}
                        onMouseOver={(e) =>
                          (e.currentTarget.style.borderColor = 'var(--arix-accent)')
                        }
                        onMouseOut={(e) =>
                          (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.04)')
                        }
                      >
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: 12,
                            color: 'var(--arix-text-primary)'
                          }}
                        >
                          {lead.businessName}
                        </div>
                        <div
                          style={{
                            fontSize: 10,
                            color: 'var(--arix-text-secondary)',
                            marginTop: 4
                          }}
                        >
                          {lead.website || 'No website'}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginTop: 8
                          }}
                        >
                          <span
                            style={{
                              fontSize: 9,
                              fontWeight: 600,
                              padding: '2px 6px',
                              borderRadius: 4,
                              background:
                                lead.priority === 'A'
                                  ? 'rgba(239,68,68,0.15)'
                                  : 'rgba(245,158,11,0.15)',
                              color:
                                lead.priority === 'A' ? 'var(--arix-danger)' : 'var(--arix-warning)'
                            }}
                          >
                            {lead.priority || 'B'}
                          </span>
                          {lead.enrichmentScore && (
                            <span
                              style={{
                                fontSize: 10,
                                color: 'var(--arix-success)',
                                fontWeight: 500
                              }}
                            >
                              Score: {lead.enrichmentScore}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Right Side: Lead Profile Details */}
        {selectedLead && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              background: 'rgba(30, 26, 47, 0.6)',
              backdropFilter: 'blur(16px)',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.08)',
              padding: 18,
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--arix-text-primary)'
                }}
              >
                Lead Profile Details
              </h3>
              <button
                onClick={() => setSelectedLead(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 16
                }}
              >
                ✕
              </button>
            </div>

            <hr
              style={{
                border: 'none',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                margin: 0
              }}
            />

            <div>
              <h4
                style={{
                  margin: '0 0 4px 0',
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--arix-text-primary)'
                }}
              >
                {selectedLead.businessName}
              </h4>
              <span
                style={{
                  fontSize: 10,
                  color: 'var(--arix-text-secondary)',
                  wordBreak: 'break-all'
                }}
              >
                ID: {selectedLead.id}
              </span>
            </div>

            {/* Tags Management */}
            <div>
              <label style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}>
                Tags
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {activeTags.map((t: string) => (
                  <span
                    key={t}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.04)',
                      borderRadius: 4,
                      padding: '2px 8px',
                      fontSize: 10,
                      color: 'var(--arix-text-primary)'
                    }}
                  >
                    <Tag size={10} color="var(--arix-accent)" /> {t}
                    <button
                      onClick={() => handleRemoveTag(t)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--arix-text-secondary)',
                        cursor: 'pointer',
                        fontSize: 9,
                        padding: 0
                      }}
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
              <form onSubmit={handleAddTag} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input
                  type="text"
                  placeholder="Add tag..."
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.3)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: 11,
                    outline: 'none'
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '6px 12px',
                    background: 'var(--arix-accent)',
                    border: 'none',
                    color: 'var(--arix-on-accent)',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 600
                  }}
                >
                  Add
                </button>
              </form>
            </div>

            {/* Editable Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 10, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Stage
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.3)',
                      color: 'var(--arix-text-primary)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      outline: 'none'
                    }}
                  >
                    {pipelineStatuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 10, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Priority
                  </label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.3)',
                      color: 'var(--arix-text-primary)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      outline: 'none'
                    }}
                  >
                    <option value="A">Priority A</option>
                    <option value="B">Priority B</option>
                    <option value="C">Priority C</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label
                  style={{ fontSize: 10, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                >
                  Interaction Notes
                </label>
                <textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Add notes..."
                  rows={3}
                  style={{
                    padding: 8,
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.3)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    outline: 'none'
                  }}
                />
              </div>

              <button
                onClick={handleUpdateLead}
                style={{
                  padding: '8px 16px',
                  background: 'var(--arix-accent)',
                  color: 'var(--arix-on-accent)',
                  border: 'none',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  alignSelf: 'flex-start'
                }}
              >
                Save Changes
              </button>
            </div>

            {/* Website Health Check Status Card */}
            {(() => {
              let customFields: any = {}
              try {
                customFields = selectedLead.customFields
                  ? JSON.parse(selectedLead.customFields)
                  : {}
              } catch {}
              const websiteHealth = customFields.websiteHealth

              return (
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 8,
                    padding: 12,
                    fontSize: 11,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    marginTop: 8
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        color: 'var(--arix-accent)',
                        fontSize: 10,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}
                    >
                      📧 Email Deliverability
                    </span>
                    {selectedLead.website ? (
                      <button
                        onClick={checkLeadWebsiteHealth}
                        disabled={isCheckingHealth}
                        style={{
                          background: 'rgba(99, 102, 241, 0.15)',
                          border: '1px solid rgba(99, 102, 241, 0.3)',
                          color: 'var(--arix-accent-2)',
                          padding: '3px 8px',
                          borderRadius: 4,
                          fontSize: 9,
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {isCheckingHealth ? 'Checking...' : 'Check Now'}
                      </button>
                    ) : (
                      <span style={{ color: 'var(--arix-text-secondary)', fontSize: 9 }}>
                        No Website URL
                      </span>
                    )}
                  </div>
                  {websiteHealth ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background:
                              websiteHealth.grade === 'A' || websiteHealth.grade === 'B'
                                ? 'var(--arix-success)'
                                : websiteHealth.grade === 'C'
                                  ? 'var(--arix-warning)'
                                  : 'var(--arix-danger)'
                          }}
                        />
                        <span style={{ fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                          Grade {websiteHealth.grade}
                        </span>
                        <span style={{ color: 'var(--arix-text-secondary)', marginLeft: 4 }}>
                          ({websiteHealth.overallScore}/100)
                        </span>
                      </div>
                      <div
                        style={{ display: 'flex', gap: 10, color: 'var(--arix-text-secondary)' }}
                      >
                        <span>MX: {websiteHealth.mxRecords ? '✓' : '✗'}</span>
                        <span>SPF: {websiteHealth.spf?.found ? '✓' : '✗'}</span>
                        <span>DKIM: {websiteHealth.dkim?.found ? '✓' : '✗'}</span>
                        <span>DMARC: {websiteHealth.dmarc?.found ? '✓' : '✗'}</span>
                      </div>
                      {websiteHealth.recommendations?.length > 0 && (
                        <div
                          style={{
                            color: 'var(--arix-danger)',
                            fontStyle: 'italic',
                            wordBreak: 'break-all'
                          }}
                        >
                          {websiteHealth.recommendations[0]}
                        </div>
                      )}
                      <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                        Last checked: {new Date(websiteHealth.lastChecked).toLocaleString()}
                      </div>
                    </div>
                  ) : (
                    <span style={{ color: 'var(--arix-text-secondary)', fontStyle: 'italic' }}>
                      Email deliverability (SPF/DKIM/DMARC) has not been tested.
                    </span>
                  )}
                </div>
              )
            })()}

            {/* Website Screenshot Preview Card */}
            {(() => {
              const screenshotPath = selectedLead.screenshotPath

              return (
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 8,
                    padding: 12,
                    fontSize: 11,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    marginTop: 8
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        color: 'var(--arix-accent)',
                        fontSize: 10,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}
                    >
                      📸 Website Preview
                    </span>
                    {selectedLead.website ? (
                      <button
                        onClick={handleCaptureScreenshot}
                        disabled={isCapturingScreenshot}
                        style={{
                          background: 'rgba(99, 102, 241, 0.15)',
                          border: '1px solid rgba(99, 102, 241, 0.3)',
                          color: 'var(--arix-accent-2)',
                          padding: '3px 8px',
                          borderRadius: 4,
                          fontSize: 9,
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {isCapturingScreenshot
                          ? 'Capturing...'
                          : screenshotPath
                            ? 'Regenerate'
                            : 'Capture'}
                      </button>
                    ) : (
                      <span style={{ color: 'var(--arix-text-secondary)', fontSize: 9 }}>
                        No Website URL
                      </span>
                    )}
                  </div>
                  {screenshotPath ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <img
                        src={screenshotPath}
                        alt="Website Preview"
                        style={{
                          width: '100%',
                          height: 'auto',
                          borderRadius: 6,
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          background: 'var(--arix-bg)'
                        }}
                      />
                    </div>
                  ) : (
                    <span style={{ color: 'var(--arix-text-secondary)', fontStyle: 'italic' }}>
                      No website preview captured yet.
                    </span>
                  )}
                </div>
              )
            })()}

            {/* AI Enrichment & Tech Audit Observations Card */}
            {(() => {
              let customFields: any = {}
              try {
                customFields = selectedLead.customFields
                  ? JSON.parse(selectedLead.customFields)
                  : {}
              } catch {}
              const websiteQuality = customFields.websiteQuality || {}
              const aiEnrichment = customFields.aiEnrichment || {}

              if (!websiteQuality.checked && !aiEnrichment.techStack) return null

              return (
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 8,
                    padding: 12,
                    fontSize: 11,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    marginTop: 8
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        color: 'var(--arix-accent)',
                        fontSize: 10,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}
                    >
                      ✨ AI Tech Audit
                    </span>
                    {aiEnrichment.techStack && (
                      <span
                        style={{
                          background: 'rgba(99,102,241,0.15)',
                          color: 'var(--arix-accent-2)',
                          padding: '2px 6px',
                          borderRadius: 4,
                          fontSize: 9,
                          fontWeight: 700
                        }}
                      >
                        ⚡ {aiEnrichment.techStack}
                      </span>
                    )}
                  </div>

                  {aiEnrichment.personalizedObservation && (
                    <div
                      style={{
                        background: 'rgba(0,0,0,0.2)',
                        padding: 8,
                        borderRadius: 6,
                        borderLeft: '2px solid var(--arix-accent)'
                      }}
                    >
                      <div
                        style={{
                          color: 'var(--arix-text-secondary)',
                          fontSize: 9,
                          fontWeight: 600,
                          marginBottom: 2
                        }}
                      >
                        PERSONALIZED OUTREACH HOOK:
                      </div>
                      <span
                        style={{
                          color: 'var(--arix-text-primary)',
                          fontStyle: 'italic',
                          lineHeight: 1.4
                        }}
                      >
                        "{aiEnrichment.personalizedObservation}"
                      </span>
                    </div>
                  )}

                  {websiteQuality.checked && (
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 2 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          color: websiteQuality.hasSSL
                            ? 'var(--arix-success)'
                            : 'var(--arix-warning)'
                        }}
                      >
                        <span style={{ fontSize: 12 }}>{websiteQuality.hasSSL ? '🛡️' : '⚠️'}</span>
                        <span>{websiteQuality.hasSSL ? 'SSL Secure' : 'No SSL'}</span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          color: websiteQuality.isMobileFriendly
                            ? 'var(--arix-success)'
                            : 'var(--arix-warning)'
                        }}
                      >
                        <span style={{ fontSize: 12 }}>
                          {websiteQuality.isMobileFriendly ? '📱' : '⚠️'}
                        </span>
                        <span>
                          {websiteQuality.isMobileFriendly ? 'Mobile Ready' : 'Mobile Issue'}
                        </span>
                      </div>
                      {websiteQuality.speed && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            color:
                              websiteQuality.speed === 'PASS'
                                ? 'var(--arix-success)'
                                : 'var(--arix-danger)'
                          }}
                        >
                          <span style={{ fontSize: 12 }}>⏱️</span>
                          <span>Speed: {websiteQuality.speed}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {aiEnrichment.painPoints && aiEnrichment.painPoints.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div
                        style={{
                          color: 'var(--arix-text-secondary)',
                          fontSize: 9,
                          fontWeight: 600
                        }}
                      >
                        DETECTED OPPORTUNITIES:
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        {aiEnrichment.painPoints.map((pt: string, idx: number) => (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                              color: 'var(--arix-danger)'
                            }}
                          >
                            <span>•</span>
                            <span>{pt}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}

            <hr
              style={{
                border: 'none',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                margin: 0
              }}
            />

            {/* Audit Logs Timeline */}
            <div>
              <label style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}>
                Activity History Timeline
              </label>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  marginTop: 8,
                  maxHeight: 180,
                  overflowY: 'auto',
                  background: 'rgba(0,0,0,0.2)',
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid rgba(255,255,255,0.04)'
                }}
              >
                {(() => {
                  const items: any[] = []

                  // Add audit logs
                  auditLogs.forEach((log: any) => {
                    items.push({
                      type: 'log',
                      title: log.event,
                      desc: '',
                      timestamp: log.timestamp || Date.now()
                    })
                  })

                  // Add emails
                  leadTimelineEmails.forEach((email: any) => {
                    const direction = email.direction === 'outbound' ? 'Sent' : 'Received'
                    items.push({
                      type: 'email',
                      title: `Email ${direction}`,
                      desc: `Subject: ${email.subject || 'No Subject'}`,
                      timestamp: email.at || Date.now()
                    })
                  })

                  // Add base discovery log
                  items.push({
                    type: 'base',
                    title: 'Lead Discovered',
                    desc: `Source: ${selectedLead.leadSource || 'manual'}`,
                    timestamp: selectedLead.createdAt
                  })

                  // Sort desc
                  items.sort((a, b) => b.timestamp - a.timestamp)

                  return items.map((item: any, i: number) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        gap: 10,
                        position: 'relative',
                        paddingBottom: i === items.length - 1 ? 0 : 8
                      }}
                    >
                      {/* Timeline line */}
                      {i !== items.length - 1 && (
                        <div
                          style={{
                            position: 'absolute',
                            left: 5,
                            top: 12,
                            bottom: 0,
                            width: 1,
                            background: 'rgba(255,255,255,0.08)'
                          }}
                        />
                      )}
                      {/* Dot indicator */}
                      <div
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          background:
                            item.type === 'email'
                              ? 'var(--arix-accent)'
                              : item.type === 'log'
                                ? 'var(--arix-warning)'
                                : 'var(--arix-info)',
                          marginTop: 3,
                          flexShrink: 0
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            color: 'var(--arix-text-primary)'
                          }}
                        >
                          {item.title}
                        </span>
                        {item.desc && (
                          <span
                            style={{
                              fontSize: 9,
                              color: 'var(--arix-text-secondary)',
                              marginTop: 1
                            }}
                          >
                            {item.desc}
                          </span>
                        )}
                        <span
                          style={{ fontSize: 8, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                        >
                          {new Date(item.timestamp).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))
                })()}
              </div>
            </div>

            <hr
              style={{
                border: 'none',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                margin: 0
              }}
            />

            {/* Read-Only Details */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                fontSize: 11,
                color: 'var(--arix-text-secondary)'
              }}
            >
              <div>
                <strong>Website:</strong> {selectedLead.website || '-'}
              </div>
              <div>
                <strong>Phone:</strong> {selectedLead.phone || '-'}
              </div>
              <div>
                <strong>Email:</strong> {selectedLead.email || '-'}
              </div>
              <div>
                <strong>Address:</strong> {selectedLead.address || '-'}
              </div>
              {selectedLead.screenshotPath && (
                <div style={{ marginTop: 8 }}>
                  <div
                    style={{
                      fontSize: 10,
                      color: 'var(--arix-text-secondary)',
                      marginBottom: 4,
                      fontWeight: 500
                    }}
                  >
                    WEBSITE PREVIEW
                  </div>
                  <img
                    src={selectedLead.screenshotPath}
                    alt="Website Screenshot Preview"
                    style={{
                      width: '100%',
                      maxHeight: 140,
                      objectFit: 'cover',
                      borderRadius: 8,
                      border: '1px solid rgba(255,255,255,0.08)',
                      background: 'rgba(0,0,0,0.2)'
                    }}
                  />
                </div>
              )}
              <div style={{ marginTop: 8 }}>
                <ScoreGauge score={selectedLead.enrichmentScore} />
              </div>
            </div>

            {/* Quick Actions */}
            <div style={{ display: 'flex', gap: 6, marginTop: 'auto', flexWrap: 'wrap' }}>
              <button
                onClick={() => handleStartDrip(selectedLead.id)}
                style={{
                  flex: '1 1 100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '8px',
                  background: 'linear-gradient(135deg, var(--arix-accent), var(--arix-accent-2))',
                  border: 'none',
                  color: 'var(--arix-on-accent)',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600
                }}
                title="Start 3-Touch Cold Email Drip Sequence"
              >
                <Mail size={12} /> Launch 3-Touch Outreach Drip
              </button>
              <button
                onClick={() => handleEnrich(selectedLead.id)}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '7px 8px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 10,
                  fontWeight: 500
                }}
              >
                <Sparkles size={11} /> Enrich
              </button>
              <button
                onClick={() => handleBlacklistLead(selectedLead.id)}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '7px 8px',
                  background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.2)',
                  color: 'var(--arix-danger)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 10,
                  fontWeight: 500
                }}
              >
                <ShieldAlert size={11} /> Blacklist
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Lead Dialog Modal */}
      {isAddOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div
            style={{
              width: 440,
              background: 'var(--arix-elevated-solid)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 12,
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '0 12px 40px rgba(0,0,0,0.6)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 16,
                  fontWeight: 600,
                  color: 'var(--arix-text-primary)'
                }}
              >
                Add New Lead
              </h3>
              <button
                onClick={() => setIsAddOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 18
                }}
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleAddLead}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label
                  style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                >
                  Business Name
                </label>
                <input
                  type="text"
                  value={newBusinessName}
                  onChange={(e) => setNewBusinessName(e.target.value)}
                  required
                  style={{
                    padding: '8px 12px',
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.2)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: 12,
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Website
                  </label>
                  <input
                    type="text"
                    value={newWebsite}
                    onChange={(e) => setNewWebsite(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.2)',
                      color: 'var(--arix-text-primary)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 12,
                      outline: 'none'
                    }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Category
                  </label>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.2)',
                      color: 'var(--arix-text-primary)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 12,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Phone
                  </label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.2)',
                      color: 'var(--arix-text-primary)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 12,
                      outline: 'none'
                    }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label
                    style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                  >
                    Email
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => {
                      setNewEmail(e.target.value)
                      if (e.target.value && e.target.value.includes('@')) {
                        setEmailValidation('valid')
                      } else if (e.target.value) {
                        setEmailValidation('invalid')
                      } else {
                        setEmailValidation('idle')
                      }
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.2)',
                      color: 'var(--arix-text-primary)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 12,
                      outline: 'none'
                    }}
                  />
                  <InlineValidation
                    state={emailValidation}
                    message={
                      emailValidation === 'valid'
                        ? 'Looks good'
                        : emailValidation === 'invalid'
                          ? 'Enter a valid email address'
                          : undefined
                    }
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label
                  style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                >
                  Address
                </label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.2)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: 12,
                    outline: 'none'
                  }}
                />
              </div>

              <button
                type="submit"
                style={{
                  padding: '10px',
                  background: 'var(--arix-accent)',
                  color: 'var(--arix-on-accent)',
                  border: 'none',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                  marginTop: 10
                }}
              >
                Add Lead to CRM
              </button>
            </form>
          </div>
        </div>
      )}
      <ProgressOverlay
        visible={bulkValidationProgress}
        title="Validating emails..."
        message="Running MX DNS lookups on selected leads. This may take a few moments."
        indeterminate
        onCancel={() => setBulkValidationProgress(false)}
      />
    </div>
  )
}
