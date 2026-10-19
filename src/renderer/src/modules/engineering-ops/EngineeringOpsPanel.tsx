import React, { useState } from 'react'
import { ShieldCheckIcon, BoltIcon, ShieldExclamationIcon } from '@heroicons/react/24/solid'
import { QAPanel } from '../qa/QAPanel'
import { CICDPanel } from '../cicd/CICDPanel'
import { RiskPanel } from '../risk/RiskPanel'

type Tab = 'qa' | 'cicd' | 'risk'

const TABS: { id: Tab; label: string; icon: React.ComponentType<any> }[] = [
  { id: 'qa', label: 'QA & Quality Gates', icon: ShieldCheckIcon },
  { id: 'cicd', label: 'CI/CD Pipelines', icon: BoltIcon },
  { id: 'risk', label: 'Risk & Dependencies', icon: ShieldExclamationIcon }
]

// QA, CI/CD, and Risk are all delivery-health concerns a project lead checks
// together — unified so switching between them is a tab click, not three
// separate sidebar hunts.
export const EngineeringOpsPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('qa')

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      <div className="px-6 py-4 border-b border-arix-border">
        <h1 className="text-xl font-semibold text-arix-text-primary">Engineering Ops</h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          Test coverage, deployment pipelines, and delivery risk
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
        {tab === 'qa' && <QAPanel />}
        {tab === 'cicd' && <CICDPanel />}
        {tab === 'risk' && <RiskPanel />}
      </div>
    </div>
  )
}
