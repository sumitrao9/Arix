import React, { useState } from 'react'
import { FolderIcon, DocumentDuplicateIcon, UserGroupIcon } from '@heroicons/react/24/solid'
import { PanelShell } from '../../components/shared/PanelShell'
import { ProjectTemplatesPanel } from '../project-templates/ProjectTemplatesPanel'
import { ClientPortalPanel } from '../client-portal/ClientPortalPanel'
import { WorkPanel } from '../work/WorkPanel'

type Tab = 'work' | 'templates' | 'portal'

const TABS: { id: Tab; label: string; icon: React.ComponentType<any> }[] = [
  { id: 'work', label: 'Work', icon: FolderIcon },
  { id: 'templates', label: 'Templates', icon: DocumentDuplicateIcon },
  { id: 'portal', label: 'Client Portal', icon: UserGroupIcon }
]

// A project template is how a project starts and the client portal is how the
// same project is shown to the client -- one thing at three moments, filed as
// three sidebar entries. Work (tasks, milestones, tracked time) is what the
// project actually consists of, so it leads.
export const ProjectsHubPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('work')

  return (
    <PanelShell
      title="Projects"
      subtitle="Delivery work, the templates it starts from, and what the client sees"
      icon={<FolderIcon className="h-5 w-5" />}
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
        {tab === 'work' && <WorkPanel />}
        {tab === 'templates' && <ProjectTemplatesPanel />}
        {tab === 'portal' && <ClientPortalPanel />}
      </div>
    </PanelShell>
  )
}

export default ProjectsHubPanel
