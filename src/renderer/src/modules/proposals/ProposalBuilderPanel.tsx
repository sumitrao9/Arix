import React, { useState, useEffect, useCallback } from 'react'
import { DocumentTextIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type Tab = 'templates' | 'proposals'

const STATUS_COLORS: Record<string, string> = {
  draft: 'text-gray-500',
  sent: 'text-blue-500',
  viewed: 'text-purple-500',
  accepted: 'text-green-500',
  rejected: 'text-red-500',
  expired: 'text-gray-400'
}

export const ProposalBuilderPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('proposals')
  const [proposals, setProposals] = useState<any[]>([])
  const [templates, setTemplates] = useState<any[]>([])
  const [defaults, setDefaults] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [proposalsRes, templatesRes, defaultsRes, statsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('proposal:list', {}),
        window.electron?.ipcRenderer.invoke('proposal:listTemplates'),
        window.electron?.ipcRenderer.invoke('proposal:getDefaults'),
        window.electron?.ipcRenderer.invoke('proposal:stats')
      ])
      if (proposalsRes?.success) setProposals(proposalsRes.proposals || [])
      if (templatesRes?.success) setTemplates(templatesRes.templates || [])
      if (defaultsRes?.success) setDefaults(defaultsRes.templates || [])
      if (statsRes?.success) setStats(statsRes.stats)
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleAddTemplate = async (template: any) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('proposal:createTemplate', template)
      if (res?.success) {
        toast.success('Template added')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDeleteTemplate = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('proposal:deleteTemplate', { id })
    if (res?.success) await load()
  }

  const handleDeleteProposal = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('proposal:delete', { id })
    if (res?.success) await load()
  }

  const existingTemplateNames = new Set(templates.map((t) => t.name))

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      <div className="px-6 py-4 border-b border-arix-border">
        <h1 className="text-xl font-semibold text-arix-text-primary flex items-center">
          <DocumentTextIcon className="h-5 w-5 mr-2" /> Proposal Builder
        </h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          {stats
            ? `${proposals.length} proposals — ${Math.round((stats.acceptRate ?? 0) * 100)}% accept rate`
            : 'Pricing templates and proposal tracking'}
        </p>
      </div>

      <div className="px-6 border-b border-arix-border flex space-x-4">
        <button
          onClick={() => setTab('proposals')}
          className={`py-3 text-sm font-medium border-b-2 ${
            tab === 'proposals'
              ? 'border-arix-accent text-arix-accent'
              : 'border-transparent text-arix-text-secondary'
          }`}
        >
          Proposals ({proposals.length})
        </button>
        <button
          onClick={() => setTab('templates')}
          className={`py-3 text-sm font-medium border-b-2 ${
            tab === 'templates'
              ? 'border-arix-accent text-arix-accent'
              : 'border-transparent text-arix-text-secondary'
          }`}
        >
          Templates ({templates.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {tab === 'proposals' &&
          (proposals.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <DocumentTextIcon className="mx-auto h-12 w-12" />
              <p className="mt-2 text-sm">
                No proposals yet. Generate one from a lead in Leads & CRM.
              </p>
            </div>
          ) : (
            proposals.map((p) => (
              <div
                key={p.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-arix-text-primary">{p.title}</p>
                  <div className="flex items-center space-x-2 text-xs text-arix-text-secondary mt-1">
                    <span className={STATUS_COLORS[p.status]}>{p.status}</span>
                    <span>
                      • {p.currency} {p.total?.toFixed(2)}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteProposal(p.id)}
                  className="text-gray-400 hover:text-red-600"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            ))
          ))}

        {tab === 'templates' && (
          <>
            {templates.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <DocumentTextIcon className="mx-auto h-10 w-10" />
                <p className="mt-2 text-sm">No pricing templates yet.</p>
              </div>
            ) : (
              <div className="space-y-2 mb-4">
                {templates.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-medium text-arix-text-primary">{t.name}</p>
                      <p className="text-xs text-arix-text-secondary">{t.description}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteTemplate(t.id)}
                      className="text-gray-400 hover:text-red-600"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {defaults.filter((d) => !existingTemplateNames.has(d.name)).length > 0 && (
              <div>
                <p className="text-xs font-semibold text-arix-text-secondary uppercase tracking-wide mb-2">
                  Starter templates
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {defaults
                    .filter((d) => !existingTemplateNames.has(d.name))
                    .map((d, i) => (
                      <button
                        key={i}
                        onClick={() => handleAddTemplate(d)}
                        className="text-left rounded-lg border border-dashed border-arix-border p-3 hover:border-arix-accent"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-arix-text-primary">
                            {d.name}
                          </span>
                          <PlusIcon className="h-4 w-4 text-arix-accent" />
                        </div>
                        <p className="text-xs text-arix-text-secondary mt-1">{d.description}</p>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
