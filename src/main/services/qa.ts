import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type TestStatus = 'draft' | 'active' | 'deprecated'
export type TestPriority = 'low' | 'medium' | 'high' | 'critical'
export type RunResult = 'passed' | 'failed' | 'skipped' | 'blocked'

export interface QualityGate {
  blockDeploy: boolean
  minPassRate: number
}

export interface TestCase {
  id: string
  title: string
  description: string
  module: string
  priority: TestPriority
  status: TestStatus
  steps: string[]
  expectedResult: string
  qualityGate: QualityGate
  lastRun?: RunResult
  lastRunAt?: number
  createdAt: number
  updatedAt: number
}

function now() {
  return Date.now()
}

export function getTestCases(filters?: { module?: string; status?: TestStatus }): TestCase[] {
  const cases = (store.get('qa.testcases') as TestCase[]) || []
  let filtered = cases
  if (filters?.module) filtered = filtered.filter((c) => c.module === filters.module)
  if (filters?.status) filtered = filtered.filter((c) => c.status === filters.status)
  return filtered.sort((a, b) => a.createdAt - b.createdAt)
}

export function getTestCaseById(id: string): TestCase | null {
  const cases = (store.get('qa.testcases') as TestCase[]) || []
  return cases.find((c) => c.id === id) || null
}

export function createTestCase(options: {
  title: string
  description?: string
  module?: string
  priority?: TestPriority
  steps?: string[]
  expectedResult?: string
  qualityGate?: QualityGate
}): TestCase {
  const t: TestCase = {
    id: `tc-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: options.title,
    description: options.description || '',
    module: options.module || 'general',
    priority: options.priority || 'medium',
    status: 'draft',
    steps: options.steps || [],
    expectedResult: options.expectedResult || '',
    qualityGate: options.qualityGate || { blockDeploy: false, minPassRate: 80 },
    createdAt: now(),
    updatedAt: now()
  }
  const cases = (store.get('qa.testcases') as TestCase[]) || []
  cases.push(t)
  store.set('qa.testcases', cases)
  return t
}

export function updateTestCase(
  id: string,
  updates: Partial<Omit<TestCase, 'id' | 'createdAt'>>
): TestCase | null {
  const cases = (store.get('qa.testcases') as TestCase[]) || []
  const idx = cases.findIndex((c) => c.id === id)
  if (idx === -1) return null
  cases[idx] = { ...cases[idx], ...updates, updatedAt: now() }
  store.set('qa.testcases', cases)
  return cases[idx]
}

export function deleteTestCase(id: string): boolean {
  const cases = (store.get('qa.testcases') as TestCase[]) || []
  const filtered = cases.filter((c) => c.id !== id)
  if (filtered.length === cases.length) return false
  store.set('qa.testcases', filtered)
  return true
}

export function runTestCase(id: string, result: RunResult): TestCase | null {
  return updateTestCase(id, { lastRun: result, lastRunAt: now() })
}

export function getQualityGate(moduleName?: string): {
  total: number
  passing: number
  passRate: number
  wouldBlock: boolean
} {
  const cases = (store.get('qa.testcases') as TestCase[]) || []
  const scoped = moduleName ? cases.filter((c) => c.module === moduleName) : cases
  const passing = scoped.filter((c) => c.lastRun === 'passed').length
  const total = scoped.length
  const passRate = total > 0 ? Math.round((passing / total) * 100) : 100
  const blocking = scoped.find((c) => c.qualityGate?.blockDeploy && c.lastRun !== 'passed')
  return {
    total,
    passing,
    passRate,
    wouldBlock: !!blocking
  }
}
