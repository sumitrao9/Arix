import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  TrashIcon,
  GiftIcon,
  UserGroupIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

export const ReferralsPanel: React.FC = () => {
  const [referrals, setReferrals] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [referrerName, setReferrerName] = useState('')
  const [refereeName, setRefereeName] = useState('')
  const [program, setProgram] = useState('default')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [listRes, statsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('referral:list', {}),
        window.electron?.ipcRenderer.invoke('referral:stats', {})
      ])
      if (listRes?.success) setReferrals(listRes.referrals || [])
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

  const handleCreate = async () => {
    if (!referrerName.trim() || !refereeName.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('referral:create', {
        referrerName,
        refereeName,
        program,
        status: 'pending'
      })
      if (res?.success) {
        toast.success('Referral created')
        setShowForm(false)
        setReferrerName('')
        setRefereeName('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleIssueReward = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('referral:issueReward', {
      referralId: id
    })
    if (res?.success) {
      toast.success('Reward issued')
      await load()
    }
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      <div className="px-6 py-4 border-b border-arix-border flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-arix-text-primary">Referral Program</h1>
          <p className="text-sm text-arix-text-secondary mt-1">Track referrals and issue rewards</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Referral
        </button>
      </div>

      {stats && (
        <div className="px-6 py-3 border-b border-arix-border bg-arix-surface flex items-center space-x-6">
          <div className="flex items-center text-sm">
            <UserGroupIcon className="h-4 w-4 mr-1 text-gray-400" />
            Total:{' '}
            <span className="font-semibold ml-1">{stats.totalReferrals || referrals.length}</span>
          </div>
          <div className="text-sm text-arix-text-secondary">Converted: {stats.converted || 0}</div>
        </div>
      )}

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              value={referrerName}
              onChange={(e) => setReferrerName(e.target.value)}
              placeholder="Referrer name"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={refereeName}
              onChange={(e) => setRefereeName(e.target.value)}
              placeholder="Referee name"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <input
            value={program}
            onChange={(e) => setProgram(e.target.value)}
            placeholder="Program"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-2 border border-arix-border rounded-md text-sm font-medium text-arix-text-primary bg-arix-bg"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              className="px-3 py-2 border border-transparent rounded-md text-sm font-medium text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
            >
              Create
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {referrals.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <GiftIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No referrals yet.</p>
          </div>
        ) : (
          referrals.map((r) => (
            <div
              key={r.id}
              className="rounded-lg border border-arix-border bg-arix-bg p-3 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-arix-text-primary">
                  {r.referrerName} → {r.refereeName}
                </p>
                <p className="text-xs text-arix-text-secondary">
                  {r.program} • {r.status}
                </p>
              </div>
              {r.status !== 'converted' && (
                <button
                  onClick={() => handleIssueReward(r.id)}
                  className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                >
                  <CurrencyDollarIcon className="h-3 w-3" />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
