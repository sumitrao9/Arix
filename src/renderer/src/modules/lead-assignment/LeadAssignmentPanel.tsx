import React, { useState } from 'react'
import { MapPinIcon, ArrowPathRoundedSquareIcon } from '@heroicons/react/24/solid'
import { TerritoriesPanel } from '../territories/TerritoriesPanel'
import { LeadRoutingPanel } from '../lead-routing/LeadRoutingPanel'

type Tab = 'territories' | 'routing'

const TABS: { id: Tab; label: string; icon: React.ComponentType<any> }[] = [
  { id: 'territories', label: 'Territories', icon: MapPinIcon },
  { id: 'routing', label: 'Lead Routing', icon: ArrowPathRoundedSquareIcon }
]

// Territories (who owns which geography) and lead routing (which rules send
// a lead to whom) are two halves of the same "who gets this lead" decision.
export const LeadAssignmentPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('territories')

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      <div className="px-6 py-4 border-b border-arix-border">
        <h1 className="text-xl font-semibold text-arix-text-primary">Lead Assignment</h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          Territory ownership and automatic routing rules
        </p>
      </div>
      <div className="px-6 border-b border-arix-border flex space-x-4">
        {TABS.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`py-3 text-sm font-medium border-b-2 flex items-center gap-1.5 ${
                tab === t.id
                  ? 'border-arix-accent text-arix-accent'
                  : 'border-transparent text-arix-text-secondary hover:text-arix-text-primary'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          )
        })}
      </div>
      <div className="flex-1 overflow-hidden">
        {tab === 'territories' && <TerritoriesPanel />}
        {tab === 'routing' && <LeadRoutingPanel />}
      </div>
    </div>
  )
}
