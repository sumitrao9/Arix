import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface ProposalTemplate {
  id: string
  name: string
  description: string
  category: string
  content: string
  variables: string[]
  pricingRules: PricingRule[]
  terms: string[]
  validDays: number
  isDefault: boolean
  createdAt: number
  updatedAt: number
}

export interface PricingRule {
  id: string
  name: string
  type: 'fixed' | 'percentage' | 'tiered' | 'dynamic'
  value: number
  unit?: string
  conditions?: Record<string, any>
  appliesTo: string[]
}

export interface Proposal {
  id: string
  leadId: string
  templateId: string
  title: string
  content: string
  pricing: ProposalPricing[]
  subtotal: number
  tax: number
  discount: number
  total: number
  currency: string
  status: 'draft' | 'sent' | 'viewed' | 'accepted' | 'rejected' | 'expired'
  validUntil: number
  sentAt?: number
  viewedAt?: number
  respondedAt?: number
  createdAt: number
  updatedAt: number
}

export interface ProposalPricing {
  id: string
  item: string
  description: string
  quantity: number
  unitPrice: number
  discount: number
  total: number
}

export interface ProposalStats {
  totalProposals: number
  sentProposals: number
  acceptedProposals: number
  rejectedProposals: number
  avgValue: number
  acceptanceRate: number
  avgResponseTime: number
  byStatus: Record<string, number>
  byTemplate: Array<{
    templateId: string
    templateName: string
    count: number
    acceptanceRate: number
  }>
}

export function createProposalTemplate(options: {
  name: string
  description?: string
  category?: string
  content: string
  variables?: string[]
  pricingRules?: PricingRule[]
  terms?: string[]
  validDays?: number
  isDefault?: boolean
}): ProposalTemplate {
  const now = Date.now()
  return {
    id: `template-${now}-${Math.random().toString(36).slice(2, 9)}`,
    name: options.name,
    description: options.description || '',
    category: options.category || 'general',
    content: options.content,
    variables: options.variables || [],
    pricingRules: options.pricingRules || [],
    terms: options.terms || [],
    validDays: options.validDays || 30,
    isDefault: options.isDefault || false,
    createdAt: now,
    updatedAt: now
  }
}

export async function saveProposalTemplate(template: ProposalTemplate): Promise<boolean> {
  try {
    const templates = getProposalTemplates()
    const idx = templates.findIndex((t) => t.id === template.id)
    if (idx >= 0) templates[idx] = template
    else templates.push(template)
    store.set('proposals.templates', templates)
    return true
  } catch {
    return false
  }
}

export function getProposalTemplates(): ProposalTemplate[] {
  return (store.get('proposals.templates') as ProposalTemplate[]) || []
}

export function getProposalTemplate(templateId: string): ProposalTemplate | undefined {
  return getProposalTemplates().find((t) => t.id === templateId)
}

export async function deleteProposalTemplate(templateId: string): Promise<boolean> {
  try {
    store.set(
      'proposals.templates',
      getProposalTemplates().filter((t) => t.id !== templateId)
    )
    return true
  } catch {
    return false
  }
}

export function createProposal(options: {
  leadId: string
  templateId: string
  pricing: Omit<ProposalPricing, 'id' | 'total'>[]
  discount?: number
  tax?: number
  currency?: string
}): Proposal {
  const template = getProposalTemplate(options.templateId)
  if (!template) throw new Error('Template not found')

  const lead = db.select().from(leads).where(eq(leads.id, options.leadId)).get()
  if (!lead) throw new Error('Lead not found')

  const now = Date.now()
  const subtotal = options.pricing.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
  const discount = options.discount || 0
  const taxRate = options.tax || 0
  const tax = (subtotal - discount) * (taxRate / 100)
  const total = subtotal - discount + tax

  const pricing: ProposalPricing[] = options.pricing.map((item) => ({
    id: `pricing-${now}-${Math.random().toString(36).slice(2, 9)}`,
    item: item.item,
    description: item.description,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    discount: item.discount,
    total: item.quantity * item.unitPrice - item.discount
  }))

  let content = template.content
  content = content.replace(/\{\{company\}\}/g, lead.businessName || '')
  content = content.replace(/\{\{contact\}\}/g, lead.firstName || '')
  content = content.replace(/\{\{email\}\}/g, lead.email || '')
  content = content.replace(/\{\{date\}\}/g, new Date().toLocaleDateString())
  content = content.replace(/\{\{total\}\}/g, `$${total.toFixed(2)}`)
  content = content.replace(/\{\{subtotal\}\}/g, `$${subtotal.toFixed(2)}`)

  const title = `Proposal for ${lead.businessName || 'Lead'}`

  return {
    id: `proposal-${now}-${Math.random().toString(36).slice(2, 9)}`,
    leadId: options.leadId,
    templateId: options.templateId,
    title,
    content,
    pricing,
    subtotal,
    tax,
    discount,
    total,
    currency: options.currency || 'USD',
    status: 'draft',
    validUntil: now + template.validDays * 24 * 60 * 60 * 1000,
    createdAt: now,
    updatedAt: now
  }
}

export async function saveProposal(proposal: Proposal): Promise<boolean> {
  try {
    const proposals = getProposals()
    const idx = proposals.findIndex((p) => p.id === proposal.id)
    if (idx >= 0) proposals[idx] = proposal
    else proposals.push(proposal)
    store.set('proposals.proposals', proposals)
    return true
  } catch {
    return false
  }
}

export function getProposals(leadId?: string): Proposal[] {
  const proposals = (store.get('proposals.proposals') as Proposal[]) || []
  if (leadId) return proposals.filter((p) => p.leadId === leadId)
  return proposals.sort((a, b) => b.createdAt - a.createdAt)
}

export function getProposal(proposalId: string): Proposal | undefined {
  return getProposals().find((p) => p.id === proposalId)
}

export async function updateProposalStatus(
  proposalId: string,
  status: Proposal['status']
): Promise<boolean> {
  const proposal = getProposal(proposalId)
  if (!proposal) return false
  proposal.status = status
  proposal.updatedAt = Date.now()
  if (status === 'sent') proposal.sentAt = Date.now()
  if (status === 'viewed') proposal.viewedAt = Date.now()
  if (status === 'accepted' || status === 'rejected') proposal.respondedAt = Date.now()
  await saveProposal(proposal)
  return true
}

export async function deleteProposal(proposalId: string): Promise<boolean> {
  try {
    store.set(
      'proposals.proposals',
      getProposals().filter((p) => p.id !== proposalId)
    )
    return true
  } catch {
    return false
  }
}

export async function getProposalStats(): Promise<ProposalStats> {
  const proposals = getProposals()
  const templates = getProposalTemplates()
  const sent = proposals.filter((p) => p.status === 'sent' || p.status === 'viewed')
  const accepted = proposals.filter((p) => p.status === 'accepted')
  const rejected = proposals.filter((p) => p.status === 'rejected')

  const avgValue =
    proposals.length > 0
      ? Math.round(proposals.reduce((sum, p) => sum + p.total, 0) / proposals.length)
      : 0
  const acceptanceRate = sent.length > 0 ? Math.round((accepted.length / sent.length) * 100) : 0

  const responseTimes = accepted
    .filter((p) => p.sentAt && p.respondedAt)
    .map((p) => p.respondedAt! - p.sentAt!)
  const avgResponseTime =
    responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : 0

  const templateStats = templates
    .map((t) => {
      const templateProposals = proposals.filter((p) => p.templateId === t.id)
      const templateAccepted = templateProposals.filter((p) => p.status === 'accepted').length
      const templateSent = templateProposals.filter(
        (p) => p.status === 'sent' || p.status === 'viewed'
      )
      return {
        templateId: t.id,
        templateName: t.name,
        count: templateProposals.length,
        acceptanceRate:
          templateSent.length > 0 ? Math.round((templateAccepted / templateSent.length) * 100) : 0
      }
    })
    .filter((t) => t.count > 0)

  const byStatus: Record<string, number> = {}
  proposals.forEach((p) => {
    byStatus[p.status] = (byStatus[p.status] || 0) + 1
  })

  return {
    totalProposals: proposals.length,
    sentProposals: sent.length,
    acceptedProposals: accepted.length,
    rejectedProposals: rejected.length,
    avgValue,
    acceptanceRate,
    avgResponseTime,
    byStatus,
    byTemplate: templateStats
  }
}

export async function getDefaultTemplates(): Promise<ProposalTemplate[]> {
  const now = Date.now()
  return [
    createProposalTemplate({
      name: 'Standard Proposal',
      description: 'General purpose proposal template',
      category: 'general',
      content: `
# Proposal for {{company}}

Dear {{contact}},

Thank you for your interest in our services. We are pleased to present the following proposal for {{company}}.

## Overview
[Add your proposal overview here]

## Services
[Add your services description here]

## Pricing
Total: \${{total}}

## Terms
- Valid until: {{date}}
- Payment terms: Net 30
- This proposal is valid for 30 days

Please sign and return to accept this proposal.

Best regards,
Sales Team
      `,
      variables: ['company', 'contact', 'email', 'date', 'total'],
      terms: ['Payment due within 30 days', 'Services as described', 'Cancellation policy applies'],
      validDays: 30,
      isDefault: true
    }),
    createProposalTemplate({
      name: 'Demo Follow-up Proposal',
      description: 'Proposal template after demo',
      category: 'demo',
      content: `
# Follow-up Proposal for {{company}}

Hi {{contact}},

Following our demo, here is a tailored proposal for {{company}}.

## What We Discussed
[Summarize key points from demo]

## Recommended Solution
[Add recommended solution here]

## Investment
Total: \${{total}}

## Next Steps
1. Review and sign proposal
2. Schedule onboarding call
3. Begin implementation

Looking forward to working together!

Best regards
      `,
      variables: ['company', 'contact', 'email', 'date', 'total'],
      terms: ['Payment due within 30 days', 'Implementation begins within 5 business days'],
      validDays: 14,
      isDefault: true
    }),
    createProposalTemplate({
      name: 'Enterprise Proposal',
      description: 'Enterprise-level proposal with detailed pricing',
      category: 'enterprise',
      content: `
# Enterprise Proposal - {{company}}

Dear {{contact}},

We are pleased to present this enterprise proposal for {{company}}.

## Executive Summary
[Add executive summary]

## Scope of Work
[Add detailed scope]

## Investment Breakdown
Total Investment: \${{total}}

## SLA & Support
- 99.9% uptime guarantee
- 24/7 priority support
- Dedicated account manager

## Terms
[Add enterprise terms]

We look forward to a successful partnership.

Best regards
      `,
      variables: ['company', 'contact', 'email', 'date', 'total'],
      terms: ['Enterprise SLA applies', 'Quarterly business reviews', 'Annual contract'],
      validDays: 60,
      isDefault: true
    })
  ]
}

export async function calculateProposalPricing(
  basePrice: number,
  rules: PricingRule[],
  quantity: number = 1
): Promise<number> {
  let total = basePrice * quantity

  for (const rule of rules) {
    if (rule.type === 'fixed') {
      total += rule.value
    } else if (rule.type === 'percentage') {
      total += total * (rule.value / 100)
    } else if (rule.type === 'tiered') {
      if (quantity > 100) total += total * (rule.value / 100)
      else if (quantity > 50) total += total * (rule.value / 200)
    }
  }

  return Math.round(total * 100) / 100
}

export function applyDiscount(
  amount: number,
  discountType: 'fixed' | 'percentage',
  discountValue: number
): number {
  if (discountType === 'fixed') {
    return Math.max(0, amount - discountValue)
  } else {
    return Math.round(amount * (1 - discountValue / 100) * 100) / 100
  }
}
