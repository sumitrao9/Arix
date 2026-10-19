import React, { useState, useEffect, useCallback } from 'react'
import { FireIcon, ArrowTrendingUpIcon, CheckIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type Tab = 'hot-leads' | 'nurture' | 'follow-ups'

export const LeadIntelligencePanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('hot-leads')
  const [hotLeads, setHotLeads] = useState<any[]>([])
  const [nurtureLeads, setNurtureLeads] = useState<any[]>([])
  const [followUps, setFollowUps] = useState<any[]>([])
  const [accuracy, setAccuracy] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [hotRes, nurtureRes, followRes, accRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('predictive:hotLeads', { threshold: 70 }),
        window.electron?.ipcRenderer.invoke('predictive:nurtureLeads', {}),
        window.electron?.ipcRenderer.invoke('followup:getTopActions', { limit: 20 }),
        window.electron?.ipcRenderer.invoke('predictive:accuracy', {})
      ])
      if (hotRes?.success) setHotLeads(hotRes.leads || [])
      if (nurtureRes?.success) setNurtureLeads(nurtureRes.leads || [])
      if (followRes?.success) setFollowUps(followRes.actions || [])
      if (accRes?.success) setAccuracy(accRes.accuracy)
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleCompleteFollowUp = async (suggestionId: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('followup:markCompleted', {
      suggestionId
    })
    if (res?.success) {
      toast.success('Marked done')
      await load()
    }
  }

  const TABS: { id: Tab; label: string }[] = [
    { id: 'hot-leads', label: `Hot Leads (${hotLeads.length})` },
    { id: 'nurture', label: `Needs Nurture (${nurtureLeads.length})` },
    { id: 'follow-ups', label: `Follow-up Suggestions (${followUps.length})` }
  ]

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
          <FireIcon className="h-5 w-5 mr-2 text-orange-500" /> Lead Intelligence
        </h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          AI predictive scoring and follow-up recommendations
          {accuracy && ` — model accuracy ${Math.round(accuracy.rate ?? accuracy)}%`}
        </p>
      </div>

      <div className="px-6 border-b border-arix-border flex space-x-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`py-3 text-sm font-medium border-b-2 ${
              tab === t.id
                ? 'border-arix-accent text-arix-accent'
                : 'border-transparent text-arix-text-secondary hover:text-arix-text-primary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {tab === 'hot-leads' &&
          (hotLeads.length === 0 ? (
            <EmptyState icon={FireIcon} text="No hot leads detected yet." />
          ) : (
            hotLeads.map((l) => (
              <div
                key={l.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-arix-text-primary">
                    {l.businessName || l.email || l.id}
                  </p>
                  <p className="text-xs text-arix-text-secondary">{l.email}</p>
                </div>
                <span className="text-sm font-semibold text-orange-500">
                  {l.predictiveScore ?? l.score}
                </span>
              </div>
            ))
          ))}

        {tab === 'nurture' &&
          (nurtureLeads.length === 0 ? (
            <EmptyState icon={ArrowTrendingUpIcon} text="No leads currently need nurturing." />
          ) : (
            nurtureLeads.map((l) => (
              <div
                key={l.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-arix-text-primary">
                    {l.businessName || l.email || l.id}
                  </p>
                  <p className="text-xs text-arix-text-secondary">{l.email}</p>
                </div>
                <span className="text-sm font-semibold text-blue-500">
                  {l.predictiveScore ?? l.score}
                </span>
              </div>
            ))
          ))}

        {tab === 'follow-ups' &&
          (followUps.length === 0 ? (
            <EmptyState icon={CheckIcon} text="No follow-up suggestions right now." />
          ) : (
            followUps.map((f) => (
              <div
                key={f.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-arix-text-primary">
                    {f.action || f.title}
                  </p>
                  <p className="text-xs text-arix-text-secondary">{f.reason || f.leadId}</p>
                </div>
                <button
                  onClick={() => handleCompleteFollowUp(f.id)}
                  className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 hover:bg-green-200"
                >
                  Done
                </button>
              </div>
            ))
          ))}
      </div>
    </div>
  )
}

const EmptyState: React.FC<{ icon: React.ComponentType<any>; text: string }> = ({
  icon: Icon,
  text
}) => (
  <div className="text-center py-12 text-gray-400">
    <Icon className="mx-auto h-12 w-12" />
    <p className="mt-2 text-sm">{text}</p>
  </div>
)
