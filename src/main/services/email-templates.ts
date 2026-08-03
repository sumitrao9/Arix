import { db } from '../db/client'
import { emailTemplates } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export interface TemplateVariable {
  name: string
  label: string
  example: string
  type: 'text' | 'number' | 'date' | 'url' | 'boolean'
}

const BUILT_IN_VARIABLES: TemplateVariable[] = [
  { name: 'businessName', label: 'Business Name', example: 'Acme Corp', type: 'text' },
  { name: 'leadName', label: 'Lead Name', example: 'John Doe', type: 'text' },
  { name: 'leadEmail', label: 'Lead Email', example: 'john@example.com', type: 'text' },
  { name: 'leadCompany', label: 'Lead Company', example: 'Example Inc', type: 'text' },
  { name: 'leadPhone', label: 'Lead Phone', example: '+1-555-0123', type: 'text' },
  { name: 'leadWebsite', label: 'Lead Website', example: 'https://example.com', type: 'url' },
  { name: 'leadCity', label: 'Lead City', example: 'New York', type: 'text' },
  { name: 'leadState', label: 'Lead State', example: 'NY', type: 'text' },
  { name: 'senderName', label: 'Sender Name', example: 'Jane Smith', type: 'text' },
  { name: 'senderTitle', label: 'Sender Title', example: 'Sales Director', type: 'text' },
  { name: 'senderEmail', label: 'Sender Email', example: 'jane@company.com', type: 'text' },
  { name: 'date', label: 'Current Date', example: 'August 2, 2026', type: 'text' },
  { name: 'year', label: 'Current Year', example: '2026', type: 'number' },
  { name: 'customField1', label: 'Custom Field 1', example: '', type: 'text' },
  { name: 'customField2', label: 'Custom Field 2', example: '', type: 'text' }
]

export async function listTemplates(filters?: {
  category?: string
  search?: string
  page?: number
  pageSize?: number
}): Promise<{ templates: any[]; total: number }> {
  let query = db.select().from(emailTemplates)

  if (filters?.category && filters.category !== 'all') {
    query = query.where(eq(emailTemplates.category, filters.category)) as typeof query
  }

  if (filters?.search) {
    const search = `%${filters.search}%`
    query = query.where(eq(emailTemplates.name, search)) as typeof query
  }

  const all = query.all()
  const total = all.length

  const page = filters?.page || 1
  const pageSize = filters?.pageSize || 20
  const start = (page - 1) * pageSize
  const templates = all.slice(start, start + pageSize)

  return {
    templates: templates.map((t) => ({
      ...t,
      variables: t.variables ? JSON.parse(t.variables) : []
    })),
    total
  }
}

export async function getTemplate(id: string): Promise<any | null> {
  const t = db.select().from(emailTemplates).where(eq(emailTemplates.id, id)).get()
  if (!t) return null
  return {
    ...t,
    variables: t.variables ? JSON.parse(t.variables) : []
  }
}

export async function createTemplate(params: {
  name: string
  description?: string
  category?: string
  subject: string
  body: string
  bodyHtml?: string
  variables?: string[]
  rating?: number
}): Promise<any> {
  const vars = params.variables || extractVariables(params.body)
  return db
    .insert(emailTemplates)
    .values({
      id: randomUUID(),
      name: params.name,
      description: params.description || '',
      category: params.category || 'general',
      subject: params.subject,
      body: params.body,
      bodyHtml: params.bodyHtml || '',
      variables: JSON.stringify(vars),
      rating: params.rating || 0,
      usageCount: 0,
      isPublic: 1,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
    .run()
}

export async function updateTemplate(
  id: string,
  updates: Partial<{
    name: string
    description: string
    category: string
    subject: string
    body: string
    bodyHtml: string
    variables: string[]
    rating: number
  }>
): Promise<any> {
  const existing = db.select().from(emailTemplates).where(eq(emailTemplates.id, id)).get()
  if (!existing) return null

  const vars = updates.variables
    ? updates.variables
    : updates.body
      ? extractVariables(updates.body)
      : existing.variables
        ? JSON.parse(existing.variables)
        : []

  return db
    .update(emailTemplates)
    .set({
      ...updates,
      variables: JSON.stringify(vars),
      updatedAt: Date.now()
    })
    .where(eq(emailTemplates.id, id))
    .run()
}

export async function deleteTemplate(id: string): Promise<void> {
  db.delete(emailTemplates).where(eq(emailTemplates.id, id)).run()
}

export async function incrementUsage(id: string): Promise<void> {
  const existing = db.select().from(emailTemplates).where(eq(emailTemplates.id, id)).get()
  if (existing) {
    db.update(emailTemplates)
      .set({ usageCount: (existing.usageCount || 0) + 1, updatedAt: Date.now() })
      .where(eq(emailTemplates.id, id))
      .run()
  }
}

export async function rateTemplate(id: string, rating: number): Promise<void> {
  db.update(emailTemplates)
    .set({ rating, updatedAt: Date.now() })
    .where(eq(emailTemplates.id, id))
    .run()
}

export function getTemplateCategories(): string[] {
  return [
    'general',
    'proposal',
    'follow-up',
    'intro',
    'meeting',
    'thank-you',
    'demo',
    'trial',
    'renewal',
    'custom'
  ]
}

export function getBuiltInVariables(): TemplateVariable[] {
  return BUILT_IN_VARIABLES
}

export function interpolateTemplate(body: string, variables: Record<string, string>): string {
  let result = body
  for (const [key, value] of Object.entries(variables)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value)
  }
  return result
}

function extractVariables(body: string): string[] {
  const varRegex = /\{\{(\w+)\}\}/g
  const matches: string[] = []
  let match
  while ((match = varRegex.exec(body)) !== null) {
    if (!matches.includes(match[1])) {
      matches.push(match[1])
    }
  }
  return matches
}
