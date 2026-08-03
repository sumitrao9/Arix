import { db } from '../db/client'
import { autoResponderRules, emailAccounts, messages, threads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export interface AutoResponderRule {
  id: string
  accountId: string
  name: string
  enabled: number
  matchSubject: string | null
  matchFrom: string | null
  responseSubject: string
  responseBody: string
  responseBodyHtml: string | null
  cooldownHours: number | null
  lastRespondedAt: number | null
  createdAt: number
  updatedAt: number
}

export async function getRules(accountId?: string): Promise<AutoResponderRule[]> {
  if (accountId) {
    return db
      .select()
      .from(autoResponderRules)
      .where(eq(autoResponderRules.accountId, accountId))
      .all()
  }
  return db.select().from(autoResponderRules).all()
}

export async function getRule(id: string): Promise<AutoResponderRule | null> {
  return db.select().from(autoResponderRules).where(eq(autoResponderRules.id, id)).get() || null
}

export async function createRule(params: {
  accountId: string
  name: string
  matchSubject?: string
  matchFrom?: string
  responseSubject: string
  responseBody: string
  responseBodyHtml?: string
  cooldownHours?: number
}): Promise<void> {
  await db.insert(autoResponderRules).values({
    id: randomUUID(),
    accountId: params.accountId,
    name: params.name,
    enabled: 1,
    matchSubject: params.matchSubject || null,
    matchFrom: params.matchFrom || null,
    responseSubject: params.responseSubject,
    responseBody: params.responseBody,
    responseBodyHtml: params.responseBodyHtml || null,
    cooldownHours: params.cooldownHours || 168,
    lastRespondedAt: null,
    createdAt: Date.now(),
    updatedAt: Date.now()
  })
}

export async function updateRule(
  id: string,
  updates: Partial<AutoResponderRule>
): Promise<AutoResponderRule | null> {
  const existing = await db
    .select()
    .from(autoResponderRules)
    .where(eq(autoResponderRules.id, id))
    .get()
  if (!existing) return null
  await db
    .update(autoResponderRules)
    .set({ ...updates, updatedAt: Date.now() })
    .where(eq(autoResponderRules.id, id))
  return existing
}

export async function deleteRule(id: string): Promise<void> {
  await db.delete(autoResponderRules).where(eq(autoResponderRules.id, id))
}

export async function toggleRule(id: string, enabled: boolean): Promise<void> {
  await db
    .update(autoResponderRules)
    .set({ enabled: enabled ? 1 : 0, updatedAt: Date.now() })
    .where(eq(autoResponderRules.id, id))
}

export async function checkAutoResponder(
  fromAddr: string,
  subject: string,
  accountId: string
): Promise<{ shouldRespond: boolean; rule: AutoResponderRule | null }> {
  const rules = await getRules(accountId)
  const now = Date.now()

  for (const rule of rules) {
    if (!rule.enabled) continue

    if ((rule.cooldownHours || 0) > 0 && rule.lastRespondedAt) {
      const hoursSinceLast = (now - rule.lastRespondedAt) / (1000 * 60 * 60)
      if (hoursSinceLast < (rule.cooldownHours || 0)) continue
    }

    if (rule.matchSubject && !subject.toLowerCase().includes(rule.matchSubject.toLowerCase())) {
      continue
    }

    if (rule.matchFrom && !fromAddr.toLowerCase().includes(rule.matchFrom.toLowerCase())) {
      continue
    }

    return { shouldRespond: true, rule }
  }

  return { shouldRespond: false, rule: null }
}
