import React, { useState } from 'react'
import { BoltIcon, QueueListIcon, Cog6ToothIcon } from '@heroicons/react/24/solid'
import { PanelShell } from '../../components/shared/PanelShell'
import { AutomationsPanel } from '../automations/AutomationsPanel'
import { JobsPanel } from '../jobs/JobsPanel'
import { AutomationConfigPanel } from '../automation-config/AutomationConfigPanel'

type Tab = 'workflows' | 'queue' | 'policies'

const TABS: { id: Tab; label: string; icon: React.ComponentType<any> }[] = [
  { id: 'workflows', label: 'Workflows', icon: BoltIcon },
  { id: 'queue', label: 'Queue', icon: QueueListIcon },
  { id: 'policies', label: 'Policies & Alerts', icon: Cog6ToothIcon }
]

// Automation was split across three sidebar entries that are really one
// lifecycle: build the workflow, watch it run, govern what happens when it
// fails. Worse, the governing half (retry policies and Slack alerts) was filed
// under TEAM while the other two sat under AUTOMATION -- so tuning a retry
// meant leaving the queue you were debugging it from.
export const AutomationHubPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('workflows')

  return (
    <PanelShell
      title="Automation"
      subtitle="Build workflows, watch the queue, and tune retries in one place"
      icon={<BoltIcon className="h-5 w-5" />}
      scroll={false}
      toolbar={
        <div className="flex space-x-4">
          {TABS.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`py-1 text-sm font-medium border-b-2 flex items-center gap-1.5 ${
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
      }
    >
      <div className="flex-1 overflow-hidden min-h-0 h-full">
        {tab === 'workflows' && <AutomationsPanel />}
        {tab === 'queue' && <JobsPanel />}
        {tab === 'policies' && <AutomationConfigPanel />}
      </div>
    </PanelShell>
  )
}

export default AutomationHubPanel
