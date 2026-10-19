import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type Likelihood = 'low' | 'medium' | 'high'
export type Impact = 'low' | 'medium' | 'high'
export type RiskStatus = 'open' | 'mitigated' | 'closed'

export interface RiskRegister {
  id: string
  title: string
  description: string
  category: string
  likelihood: Likelihood
  impact: Impact
  score: number
  mitigation: string
  owner: string
  status: RiskStatus
  createdAt: number
  updatedAt: number
}

export interface Dependency {
  id: string
  fromNode: string
  toNode: string
  type: string
  label: string
  createdAt: number
  updatedAt: number
}

function now() {
  return Date.now()
}
function scoreFor(likelihood: Likelihood, impact: Impact): number {
  const map = { low: 1, medium: 2, high: 3 }
  return map[likelihood] * map[impact]
}

export function getRisks(filters?: { status?: RiskStatus; category?: string }): RiskRegister[] {
  const risks = (store.get('risk.register') as RiskRegister[]) || []
  let filtered = risks
  if (filters?.status) filtered = filtered.filter((r) => r.status === filters.status)
  if (filters?.category) filtered = filtered.filter((r) => r.category === filters.category)
  return filtered.sort((a, b) => b.score - a.score)
}

export function getRiskById(id: string): RiskRegister | null {
  const risks = (store.get('risk.register') as RiskRegister[]) || []
  return risks.find((r) => r.id === id) || null
}

export function createRisk(options: {
  title: string
  description?: string
  category?: string
  likelihood?: Likelihood
  impact?: Impact
  mitigation?: string
  owner?: string
}): RiskRegister {
  const likelihood = options.likelihood || 'medium'
  const impact = options.impact || 'medium'
  const r: RiskRegister = {
    id: `risk-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: options.title,
    description: options.description || '',
    category: options.category || 'general',
    likelihood,
    impact,
    score: scoreFor(likelihood, impact),
    mitigation: options.mitigation || '',
    owner: options.owner || '',
    status: 'open',
    createdAt: now(),
    updatedAt: now()
  }
  const risks = (store.get('risk.register') as RiskRegister[]) || []
  risks.push(r)
  store.set('risk.register', risks)
  return r
}

export function updateRisk(
  id: string,
  updates: Partial<Omit<RiskRegister, 'id' | 'createdAt'>>
): RiskRegister | null {
  const risks = (store.get('risk.register') as RiskRegister[]) || []
  const idx = risks.findIndex((r) => r.id === id)
  if (idx === -1) return null
  const merged = { ...risks[idx], ...updates }
  if (updates.likelihood || updates.impact) {
    merged.score = scoreFor(
      (updates.likelihood as Likelihood) || risks[idx].likelihood,
      (updates.impact as Impact) || risks[idx].impact
    )
  }
  merged.updatedAt = now()
  risks[idx] = merged
  store.set('risk.register', risks)
  return risks[idx]
}

export function deleteRisk(id: string): boolean {
  const risks = (store.get('risk.register') as RiskRegister[]) || []
  const filtered = risks.filter((r) => r.id !== id)
  if (filtered.length === risks.length) return false
  store.set('risk.register', filtered)
  return true
}

export function getDependencies(): Dependency[] {
  return (store.get('risk.dependencies') as Dependency[]) || []
}

export function addDependency(options: {
  fromNode: string
  toNode: string
  type?: string
  label?: string
}): Dependency {
  const d: Dependency = {
    id: `dep-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    fromNode: options.fromNode,
    toNode: options.toNode,
    type: options.type || 'depends_on',
    label: options.label || '',
    createdAt: now(),
    updatedAt: now()
  }
  const deps = getDependencies()
  deps.push(d)
  store.set('risk.dependencies', deps)
  return d
}

export function removeDependency(id: string): boolean {
  const deps = getDependencies()
  const filtered = deps.filter((d) => d.id !== id)
  if (filtered.length === deps.length) return false
  store.set('risk.dependencies', filtered)
  return true
}
