import React, { useState } from 'react'
import { CodeBracketIcon, CommandLineIcon, ArrowPathIcon } from '@heroicons/react/24/solid'
import { PanelShell } from '../../components/shared/PanelShell'
import { EditorView } from '../../components/EditorView'
import { TerminalView } from '../../components/TerminalView'
import { GitPanel } from '../git/GitPanel'

type Tab = 'editor' | 'terminal' | 'git'

const TABS: { id: Tab; label: string; icon: React.ComponentType<any> }[] = [
  { id: 'editor', label: 'Editor', icon: CodeBracketIcon },
  { id: 'terminal', label: 'Terminal', icon: CommandLineIcon },
  { id: 'git', label: 'Source Control', icon: ArrowPathIcon }
]

// Editor, Terminal and Source Control were three sidebar entries, but nobody
// edits code without running it and committing it -- they are one workbench,
// not three destinations. Grouped the way every code tool groups them, so
// moving between them is a tab rather than a hunt through the sidebar.
export const WorkbenchPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('editor')

  return (
    <PanelShell
      title="Workbench"
      subtitle="Edit, run and commit without leaving the panel"
      icon={<CodeBracketIcon className="h-5 w-5" />}
      // Monaco and xterm size themselves against their container and manage
      // their own scrolling -- an outer overflow-y-auto would fight both.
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
        {tab === 'editor' && <EditorView />}
        {tab === 'terminal' && <TerminalView />}
        {tab === 'git' && <GitPanel />}
      </div>
    </PanelShell>
  )
}

export default WorkbenchPanel
