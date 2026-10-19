import React, { useState } from 'react'
import { CubeIcon, ArrowsRightLeftIcon, PuzzlePieceIcon } from '@heroicons/react/24/solid'
import { PanelShell } from '../../components/shared/PanelShell'
import { IntegrationMarketplacePanel } from '../integration-marketplace/IntegrationMarketplacePanel'
import { CRMSyncPanel } from '../crm-sync/CRMSyncPanel'
import { PluginMarketplacePanel } from '../plugins/PluginMarketplacePanel'

type Tab = 'marketplace' | 'crm-sync' | 'plugins'

const TABS: { id: Tab; label: string; icon: React.ComponentType<any> }[] = [
  { id: 'marketplace', label: 'Marketplace', icon: CubeIcon },
  { id: 'crm-sync', label: 'CRM Sync', icon: ArrowsRightLeftIcon },
  { id: 'plugins', label: 'Plugins', icon: PuzzlePieceIcon }
]

// Both panels are about connecting Arix to external systems — browsing/
// configuring integrations and syncing CRM data are the same job from the
// user's side, so they share one entry instead of two.
//
// Plugins joined them for the same reason: installing a plugin and enabling an
// integration are both "extend Arix with something external", and keeping them
// apart meant two places to look for the same intent.
export const IntegrationsHubPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('marketplace')

  return (
    <PanelShell
      title="Integrations"
      subtitle="Connect external tools and keep CRM data in sync"
      icon={<CubeIcon className="h-5 w-5" />}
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
      <div className="flex-1 overflow-hidden h-full">
        {tab === 'marketplace' && <IntegrationMarketplacePanel />}
        {tab === 'crm-sync' && <CRMSyncPanel />}
        {tab === 'plugins' && <PluginMarketplacePanel />}
      </div>
    </PanelShell>
  )
}

export default IntegrationsHubPanel
