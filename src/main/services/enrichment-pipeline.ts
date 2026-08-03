import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface PipelineStep {
  id: string
  name: string
  type: 'scrape' | 'categorize' | 'score' | 'enrich' | 'validate' | 'tag' | 'assign' | 'webhook'
  config: Record<string, any>
  enabled: boolean
  order: number
  onError: 'skip' | 'stop' | 'retry'
  retryCount?: number
}

export interface PipelineResult {
  leadId: string
  stepId: string
  status: 'success' | 'skipped' | 'failed' | 'waiting'
  data?: any
  error?: string
  durationMs: number
}

export interface PipelineRun {
  id: string
  leadId: string
  startedAt: number
  completedAt?: number
  steps: PipelineResult[]
  overallStatus: 'running' | 'completed' | 'failed' | 'partial'
  totalDurationMs?: number
}

const DEFAULT_PIPELINE: PipelineStep[] = [
  { id: 's1', name: 'Website Scrape', type: 'scrape', config: { extractEmails: true, extractPhones: true, extractSocial: true }, enabled: true, order: 1, onError: 'skip' },
  { id: 's2', name: 'Auto Categorize', type: 'categorize', config: { useKeywords: true, useTechStack: true }, enabled: true, order: 2, onError: 'skip' },
  { id: 's3', name: 'Lead Score', type: 'score', config: { useAllDimensions: true, updateDB: true }, enabled: true, order: 3, onError: 'skip' },
  { id: 's4', name: 'Validate Email', type: 'validate', config: { checkMX: true, checkDisposable: true, minScore: 40 }, enabled: true, order: 4, onError: 'skip' },
  { id: 's5', name: 'Auto Tag', type: 'tag', config: { autoTagHighValue: true, autoTagIndustry: true }, enabled: true, order: 5, onError: 'skip' },
  { id: 's6', name: 'Assign Owner', type: 'assign', config: { roundRobin: true, defaultOwner: '' }, enabled: false, order: 6, onError: 'skip' }
]

export function createPipeline(steps?: PipelineStep[]): PipelineStep[] {
  return steps ? [...steps] : DEFAULT_PIPELINE.map(s => ({ ...s }))
}

export function addPipelineStep(pipeline: PipelineStep[], step: PipelineStep): PipelineStep[] {
  return [...pipeline, step].sort((a, b) => a.order - b.order)
}

export function removePipelineStep(pipeline: PipelineStep[], stepId: string): PipelineStep[] {
  return pipeline.filter(s => s.id !== stepId)
}

export function updatePipelineStep(pipeline: PipelineStep[], stepId: string, updates: Partial<PipelineStep>): PipelineStep[] {
  return pipeline.map(s => s.id === stepId ? { ...s, ...updates } : s)
}

export async function executePipeline(leadId: string, pipeline?: PipelineStep[]): Promise<PipelineRun> {
  const runId = `pipeline-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`
  const startedAt = Date.now()
  const steps = pipeline || createPipeline()
  const results: PipelineResult[] = []

  for (const step of steps) {
    if (!step.enabled) continue
    const stepStart = Date.now()
    try {
      const result = await executePipelineStep(leadId, step)
      results.push({ ...result, durationMs: Date.now() - stepStart })
      if (result.status === 'failed' && step.onError === 'stop') break
      if (result.status === 'waiting') break
    } catch (err: any) {
      results.push({ leadId, stepId: step.id, status: 'failed', error: err.message, durationMs: Date.now() - stepStart })
      if (step.onError === 'stop') break
    }
  }

  const completedAt = Date.now()
  const overallStatus = results.every(r => r.status === 'success') ? 'completed' : results.some(r => r.status === 'failed') ? 'failed' : 'partial'

  return {
    id: runId,
    leadId,
    startedAt,
    completedAt,
    steps: results,
    overallStatus,
    totalDurationMs: completedAt - startedAt
  }
}

async function executePipelineStep(leadId: string, step: PipelineStep): Promise<PipelineResult> {
  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)).limit(1))[0]
  if (!lead) return { leadId, stepId: step.id, status: 'failed', error: 'Lead not found', durationMs: 0 }

  switch (step.type) {
    case 'scrape': {
      const { ScraperService } = await import('./scraper')
      if (lead.website) await ScraperService.scrapeWebsite(lead.website)
      return { leadId, stepId: step.id, status: 'success', durationMs: 0 }
    }
    case 'categorize': {
      const textToAnalyze = `${lead.businessName} ${lead.category || ''} ${lead.notes || ''}`
      const lowerText = textToAnalyze.toLowerCase()
      const categoryKeywords: Record<string, string[]> = {
        tech: ['software', 'technology', 'saas', 'digital', 'automation', 'agency'],
        finance: ['finance', 'banking', 'investment', 'accounting', 'fintech'],
        healthcare: ['healthcare', 'medical', 'hospital', 'clinic', 'pharma'],
        legal: ['legal', 'law', 'attorney', 'lawyer', 'compliance'],
        manufacturing: ['manufacturing', 'factory', 'industrial', 'production'],
        retail: ['retail', 'store', 'shop', 'ecommerce', 'sales'],
        education: ['education', 'school', 'university', 'learning', 'training']
      }
      let detectedCategory = lead.category || 'general'
      for (const [category, keywords] of Object.entries(categoryKeywords)) {
        if (keywords.some(kw => lowerText.includes(kw))) { detectedCategory = category; break }
      }
      await db.update(leads).set({ category: detectedCategory, updatedAt: Date.now() }).where(eq(leads.id, leadId))
      return { leadId, stepId: step.id, status: 'success', data: { category: detectedCategory }, durationMs: 0 }
    }
    case 'score': {
      const { scoreLead } = await import('./lead-scorer')
      const scoreResult = scoreLead(leadId)
      return { leadId, stepId: step.id, status: 'success', data: scoreResult, durationMs: 0 }
    }
    case 'validate': {
      const { checkEmailDeliverability } = await import('./deliverability')
      if (lead.email) {
        const result = await checkEmailDeliverability(lead.email)
        if (result.deliverabilityScore < (step.config.minScore || 40)) {
          return { leadId, stepId: step.id, status: 'failed', error: `Email score too low: ${result.deliverabilityScore}`, durationMs: 0 }
        }
        return { leadId, stepId: step.id, status: 'success', data: result, durationMs: 0 }
      }
      return { leadId, stepId: step.id, status: 'skipped', error: 'No email to validate', durationMs: 0 }
    }
    case 'tag': {
      const tags: string[] = []
      if (step.config.autoTagHighValue) {
        const { scoreLead } = await import('./lead-scorer')
        const score = scoreLead(leadId)
        if (score.percentage >= 70) tags.push('high-value')
        else if (score.percentage >= 40) tags.push('warm')
        else tags.push('cold')
      }
      if (step.config.autoTagIndustry && lead.category) tags.push(lead.category.toLowerCase())
      const currentTags = lead.tags ? JSON.parse(lead.tags) : []
      const mergedTags = [...new Set([...currentTags, ...tags])]
      await db.update(leads).set({ tags: JSON.stringify(mergedTags), updatedAt: Date.now() }).where(eq(leads.id, leadId))
      return { leadId, stepId: step.id, status: 'success', data: { tags: mergedTags }, durationMs: 0 }
    }
    case 'assign': {
      const owner = step.config.defaultOwner || 'unassigned'
      await db.update(leads).set({ owner, updatedAt: Date.now() }).where(eq(leads.id, leadId))
      return { leadId, stepId: step.id, status: 'success', data: { owner }, durationMs: 0 }
    }
    case 'webhook': {
      const webhookUrl = step.config.url
      if (webhookUrl) {
        const { ExternalWebhookService } = await import('./external-webhook-service')
        await ExternalWebhookService.send(webhookUrl, { leadId, lead, step: step.name })
      }
      return { leadId, stepId: step.id, status: 'success', durationMs: 0 }
    }
    default:
      return { leadId, stepId: step.id, status: 'skipped', error: `Unknown step type: ${step.type}`, durationMs: 0 }
  }
}

export async function runPipelineForLead(leadId: string, pipelineSteps?: PipelineStep[]): Promise<PipelineRun> {
  return executePipeline(leadId, pipelineSteps)
}

export async function runPipelineForAllLeads(pipelineSteps?: PipelineStep[], batchSize: number = 50): Promise<PipelineRun[]> {
  const allLeads = await db.select().from(leads).limit(batchSize)
  const runs: PipelineRun[] = []
  for (const lead of allLeads) {
    const run = await executePipeline(lead.id, pipelineSteps)
    runs.push(run)
  }
  return runs
}

export function savePipelineConfig(pipelineSteps: PipelineStep[]): void {
  store.set('enrichmentPipeline.config', pipelineSteps)
}

export function loadPipelineConfig(): PipelineStep[] {
  const saved = store.get('enrichmentPipeline.config') as PipelineStep[] | undefined
  return saved || createPipeline()
}

export function getPipelineStats(runs: PipelineRun[]): {
  totalRuns: number
  completed: number
  failed: number
  partial: number
  avgDurationMs: number
  stepSuccessRates: Record<string, number>
} {
  const totalRuns = runs.length
  const completed = runs.filter(r => r.overallStatus === 'completed').length
  const failed = runs.filter(r => r.overallStatus === 'failed').length
  const partial = runs.filter(r => r.overallStatus === 'partial').length
  const avgDurationMs = totalRuns > 0 ? Math.round(runs.reduce((sum, r) => sum + (r.totalDurationMs || 0), 0) / totalRuns) : 0

  const stepStats: Record<string, { success: number; total: number }> = {}
  for (const run of runs) {
    for (const step of run.steps) {
      if (!stepStats[step.stepId]) stepStats[step.stepId] = { success: 0, total: 0 }
      stepStats[step.stepId].total++
      if (step.status === 'success') stepStats[step.stepId].success++
    }
  }

  const stepSuccessRates: Record<string, number> = {}
  for (const [stepId, stats] of Object.entries(stepStats)) {
    stepSuccessRates[stepId] = stats.total > 0 ? Math.round((stats.success / stats.total) * 100) : 0
  }

  return { totalRuns, completed, failed, partial, avgDurationMs, stepSuccessRates }
}

export function getDefaultPipeline(): PipelineStep[] {
  return DEFAULT_PIPELINE.map(s => ({ ...s }))
}