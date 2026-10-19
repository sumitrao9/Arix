import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface PipelineStage {
  id: string
  name: string
  status: 'pending' | 'running' | 'success' | 'failed' | 'skipped'
}

export interface CICDPipeline {
  id: string
  name: string
  repo: string
  branch: string
  stages: PipelineStage[]
  lastRun: number | null
  lastStatus: 'success' | 'failed' | 'running' | null
  environment: 'dev' | 'staging' | 'production'
  createdAt: number
  updatedAt: number
}

function now() {
  return Date.now()
}

export function getPipelines(filters?: { environment?: string }): CICDPipeline[] {
  const pipes = (store.get('cicd.pipelines') as CICDPipeline[]) || []
  let filtered = pipes
  if (filters?.environment) filtered = filtered.filter((p) => p.environment === filters.environment)
  return filtered.sort((a, b) => a.createdAt - b.createdAt)
}

export function getPipelineById(id: string): CICDPipeline | null {
  const pipes = (store.get('cicd.pipelines') as CICDPipeline[]) || []
  return pipes.find((p) => p.id === id) || null
}

export function createPipeline(options: {
  name: string
  repo?: string
  branch?: string
  stages?: PipelineStage[]
  environment?: 'dev' | 'staging' | 'production'
}): CICDPipeline {
  const stages =
    options.stages ||
    ['build', 'test', 'deploy'].map((name) => ({
      id: `st-${now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      status: 'pending' as const
    }))
  const p: CICDPipeline = {
    id: `pipe-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: options.name,
    repo: options.repo || '',
    branch: options.branch || 'main',
    stages,
    lastRun: null,
    lastStatus: null,
    environment: options.environment || 'staging',
    createdAt: now(),
    updatedAt: now()
  }
  const pipes = (store.get('cicd.pipelines') as CICDPipeline[]) || []
  pipes.push(p)
  store.set('cicd.pipelines', pipes)
  return p
}

export function updatePipeline(
  id: string,
  updates: Partial<Omit<CICDPipeline, 'id' | 'createdAt'>>
): CICDPipeline | null {
  const pipes = (store.get('cicd.pipelines') as CICDPipeline[]) || []
  const idx = pipes.findIndex((p) => p.id === id)
  if (idx === -1) return null
  pipes[idx] = { ...pipes[idx], ...updates, updatedAt: now() }
  store.set('cicd.pipelines', pipes)
  return pipes[idx]
}

export function deletePipeline(id: string): boolean {
  const pipes = (store.get('cicd.pipelines') as CICDPipeline[]) || []
  const filtered = pipes.filter((p) => p.id !== id)
  if (filtered.length === pipes.length) return false
  store.set('cicd.pipelines', filtered)
  return true
}

export function runPipeline(id: string): CICDPipeline | null {
  const pipe = getPipelineById(id)
  if (!pipe) return null
  // Simulate a run: mark stages sequentially, end success
  const stages = pipe.stages.map((s) => ({ ...s, status: 'success' as const }))
  return updatePipeline(id, {
    stages,
    lastRun: now(),
    lastStatus: 'success'
  })
}
