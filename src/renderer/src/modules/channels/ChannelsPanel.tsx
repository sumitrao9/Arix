import React, { useState } from 'react'
import { PhoneIcon, ChatBubbleLeftRightIcon } from '@heroicons/react/24/solid'
import { PanelShell } from '../../components/shared/PanelShell'
import { CallsPanel } from '../calls/CallsPanel'
import { SocialPanel } from '../social/SocialPanel'

type Tab = 'calls' | 'social'

const TABS: { id: Tab; label: string; icon: React.ComponentType<any> }[] = [
  { id: 'calls', label: 'Calls', icon: PhoneIcon },
  { id: 'social', label: 'Social', icon: ChatBubbleLeftRightIcon }
]

// Calls and Social are the non-email ways you reach a lead, so they belong
// together rather than as two sidebar entries.
//
// Both are also unbacked: there is no telephony provider and no social API
// wired up, so their records are samples you create by hand. That is stated
// once here instead of being discovered per-panel, and it is why these two
// share one entry rather than occupying two.
export const ChannelsPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('calls')

  return (
    <PanelShell
      title="Channels"
      subtitle="Calls and social conversations alongside email"
      icon={<PhoneIcon className="h-5 w-5" />}
      toolbar={
        <div className="flex flex-col gap-2 w-full">
          <div
            className="px-3 py-2 rounded text-xs"
            style={{
              border: '1px solid var(--arix-border)',
              background: 'var(--arix-warning-soft)',
              color: 'var(--arix-text-secondary)'
            }}
          >
            No telephony or social provider is connected yet, so entries here are samples you add
            manually — they are not synced from a real account.
          </div>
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
        </div>
      }
    >
      <div className="p-6">
        {tab === 'calls' && <CallsPanel />}
        {tab === 'social' && <SocialPanel />}
      </div>
    </PanelShell>
  )
}

export default ChannelsPanel
