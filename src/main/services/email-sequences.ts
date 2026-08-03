import { db } from '../db/client'
import { emailSequences, leads, messages } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export interface SequenceStep {
  id?: string
  type: 'email' | 'wait' | 'task' | 'condition'
  delay?: number
  delayUnit?: 'minutes' | 'hours' | 'days'
  subject?: string
  body?: string
  condition?: string
}

export interface EmailSequence {
  id: string
  leadId: string
  accountId: string
  name: string
  steps: SequenceStep[]
  currentStep: number
  status: string | null
  startedAt: number
  lastTouchAt: number | null
  createdAt: number
  updatedAt: number
}

export async function getSequences(leadId?: string): Promise<EmailSequence[]> {
  const rows = leadId
    ? db.select().from(emailSequences).where(eq(emailSequences.leadId, leadId)).all()
    : db.select().from(emailSequences).all()
  return rows.map((row) => ({
    ...row,
    steps: JSON.parse(row.steps || '[]'),
    currentStep: row.currentStep ?? 0
  }))
}

export async function getSequence(id: string): Promise<EmailSequence | null> {
  const row = db.select().from(emailSequences).where(eq(emailSequences.id, id)).get()
  if (!row) return null
  return { ...row, steps: JSON.parse(row.steps || '[]'), currentStep: row.currentStep ?? 0 }
}

export async function createSequence(params: {
  leadId: string
  accountId: string
  name: string
  steps: SequenceStep[]
}): Promise<EmailSequence | null> {
  const id = randomUUID()
  await db.insert(emailSequences).values({
    id,
    leadId: params.leadId,
    accountId: params.accountId,
    name: params.name,
    steps: JSON.stringify(params.steps),
    currentStep: 0,
    status: 'active',
    startedAt: Date.now(),
    lastTouchAt: null,
    createdAt: Date.now(),
    updatedAt: Date.now()
  })
  return getSequence(id)
}

export async function updateSequence(
  id: string,
  updates: Partial<{ name: string; steps: SequenceStep[]; currentStep: number; status: string }>
): Promise<EmailSequence | null> {
  const existing = await getSequence(id)
  if (!existing) return null
  const updateValues: any = { ...updates, updatedAt: Date.now() }
  if (updates.steps) {
    updateValues.steps = JSON.stringify(updates.steps)
  }
  await db.update(emailSequences).set(updateValues).where(eq(emailSequences.id, id))
  return await getSequence(id)
}

export async function deleteSequence(id: string): Promise<void> {
  await db.delete(emailSequences).where(eq(emailSequences.id, id))
}

export async function advanceSequence(id: string): Promise<EmailSequence | null> {
  const seq = await getSequence(id)
  if (!seq) return null
  const steps = seq.steps
  const currentStep = seq.currentStep ?? 0
  const nextStep = currentStep + 1
  if (nextStep >= steps.length) {
    await db
      .update(emailSequences)
      .set({ status: 'completed', currentStep: nextStep, updatedAt: Date.now() })
      .where(eq(emailSequences.id, id))
  } else {
    await db
      .update(emailSequences)
      .set({ currentStep: nextStep, lastTouchAt: Date.now(), updatedAt: Date.now() })
      .where(eq(emailSequences.id, id))
  }
  return await getSequence(id)
}

export async function getSequenceTimeline(leadId: string): Promise<any[]> {
  const seqs = await getSequences(leadId)
  const timeline: any[] = []
  for (const seq of seqs) {
    const steps = seq.steps
    for (let i = 0; i < steps.length; i++) {
      timeline.push({
        sequenceId: seq.id,
        sequenceName: seq.name,
        stepIndex: i,
        step: steps[i],
        completed: i < seq.currentStep,
        current: i === seq.currentStep,
        status: seq.status
      })
    }
  }
  return timeline.sort((a, b) => a.stepIndex - b.stepIndex)
}
