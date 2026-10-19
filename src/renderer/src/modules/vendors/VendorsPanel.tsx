import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  TrashIcon,
  BuildingOfficeIcon,
  PhoneIcon,
  EnvelopeIcon,
  GlobeAltIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  inactive: 'bg-arix-elevated text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  blacklisted: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
}

export const VendorsPanel: React.FC = () => {
  const [vendors, setVendors] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [slaHours, setSlaHours] = useState('')
  const [notes, setNotes] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('vendor:list', {})
      if (res?.success) setVendors(res.vendors || [])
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
    if (!name.trim() || !type.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('vendor:create', {
        name,
        type,
        contactEmail,
        contactPhone,
        website,
        slaHours: slaHours ? Number(slaHours) : null,
        notes,
        status: 'active',
        tags: []
      })
      if (res?.success) {
        toast.success('Vendor added')
        setShowForm(false)
        setName('')
        setType('')
        setContactEmail('')
        setContactPhone('')
        setWebsite('')
        setSlaHours('')
        setNotes('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('vendor:delete', { id })
    if (res?.success) await load()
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
          <h1 className="text-xl font-semibold text-arix-text-primary">Vendor Directory</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Manage subcontractors and service partners
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> Add Vendor
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Vendor name"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={type}
              onChange={(e) => setType(e.target.value)}
              placeholder="Type (e.g. hosting, dev, design)"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="Contact email"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="Contact phone"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="Website"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={slaHours}
              onChange={(e) => setSlaHours(e.target.value)}
              placeholder="SLA hours"
              type="number"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Notes"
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
              Add
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {vendors.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <BuildingOfficeIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No vendors yet.</p>
          </div>
        ) : (
          vendors.map((v) => (
            <div key={v.id} className="rounded-lg border border-arix-border bg-arix-bg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-medium text-arix-text-primary flex items-center">
                    {v.name}
                    <span
                      className={`ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[v.status] || ''}`}
                    >
                      {v.status}
                    </span>
                  </h3>
                  <p className="text-xs text-arix-text-secondary mt-1">{v.type}</p>
                  <div className="mt-2 flex items-center space-x-4 text-xs text-arix-text-secondary">
                    {v.contactEmail && (
                      <span className="flex items-center">
                        <EnvelopeIcon className="h-3 w-3 mr-1" />
                        {v.contactEmail}
                      </span>
                    )}
                    {v.contactPhone && (
                      <span className="flex items-center">
                        <PhoneIcon className="h-3 w-3 mr-1" />
                        {v.contactPhone}
                      </span>
                    )}
                    {v.website && (
                      <span className="flex items-center">
                        <GlobeAltIcon className="h-3 w-3 mr-1" />
                        {v.website}
                      </span>
                    )}
                    {v.slaHours && <span>SLA: {v.slaHours}h</span>}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(v.id)}
                  className="text-gray-400 hover:text-red-600"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
