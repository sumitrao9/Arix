import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'
import log from 'electron-log'
import { eventBus } from './event-bus'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type DocumentStatus = 'draft' | 'generated' | 'sent' | 'signed' | 'expired' | 'cancelled'
export type DocFieldType =
  'text' | 'number' | 'date' | 'currency' | 'select' | 'multiselect' | 'boolean' | 'html'

export interface DocumentTemplate {
  id: string
  name: string
  description: string
  category: string
  content: string
  contentType: 'html' | 'markdown' | 'text'
  variables: string[]
  fieldDefinitions: Record<string, DocFieldType>
  defaultValues: Record<string, any>
  styling: Record<string, any>
  footer: string
  isPublic: boolean
  createdBy: string
  usageCount: number
  createdAt: number
  updatedAt: number
}

export interface Document {
  id: string
  templateId: string
  leadId: string
  title: string
  content: string
  status: DocumentStatus
  generatedAt: number
  sentAt?: number
  signedAt?: number
  signedBy?: string
  expiresAt?: number
  viewToken?: string
  downloadUrl?: string
  metadata: Record<string, any>
  createdAt: number
  updatedAt: number
}

export interface SignatureRequest {
  id: string
  documentId: string
  signerEmail: string
  signerName: string
  status: 'pending' | 'sent' | 'signed' | 'declined' | 'expired'
  signingUrl?: string
  viewedAt?: number
  signedAt?: number
  declinedAt?: number
  expiration: number
  reminders: number
  createdAt: number
  updatedAt: number
}

export function createDocumentTemplate(options: {
  name: string
  description?: string
  category?: string
  content: string
  contentType?: DocumentTemplate['contentType']
  variables?: string[]
  fieldDefinitions?: Record<string, DocFieldType>
  defaultValues?: Record<string, any>
  styling?: Record<string, any>
  footer?: string
  isPublic?: boolean
  createdBy?: string
}): DocumentTemplate {
  return {
    id: `tmpl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: options.name,
    description: options.description || '',
    category: options.category || 'general',
    content: options.content,
    contentType: options.contentType || 'html',
    variables: options.variables || [],
    fieldDefinitions: options.fieldDefinitions || {},
    defaultValues: options.defaultValues || {},
    styling: options.styling || {},
    footer: options.footer || '',
    isPublic: options.isPublic ?? true,
    createdBy: options.createdBy || 'system',
    usageCount: 0,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}

export async function saveDocumentTemplate(template: DocumentTemplate): Promise<boolean> {
  try {
    const templates = getDocumentTemplates()
    const idx = templates.findIndex((t) => t.id === template.id)
    if (idx >= 0) templates[idx] = template
    else templates.push(template)
    store.set('documents.templates', templates)
    return true
  } catch {
    return false
  }
}

export function getDocumentTemplates(category?: string): DocumentTemplate[] {
  const templates = (store.get('documents.templates') as DocumentTemplate[]) || []
  let filtered = templates
  if (category) filtered = filtered.filter((t) => t.category === category)
  return filtered.sort((a, b) => b.updatedAt - a.updatedAt)
}

export function getDocumentTemplate(templateId: string): DocumentTemplate | undefined {
  return getDocumentTemplates().find((t) => t.id === templateId)
}

export async function deleteDocumentTemplate(templateId: string): Promise<boolean> {
  try {
    store.set(
      'documents.templates',
      getDocumentTemplates().filter((t) => t.id !== templateId)
    )
    return true
  } catch {
    return false
  }
}

export async function generateDocument(
  templateId: string,
  leadId: string,
  options?: { variableOverrides?: Record<string, any>; fileName?: string; status?: DocumentStatus }
): Promise<Document> {
  const template = getDocumentTemplate(templateId)
  if (!template) throw new Error('Template not found')

  const lead = await db
    .select()
    .from(leads)
    .where(eq(leads.id, leadId))
    .then((r) => r[0])
  if (!lead) throw new Error('Lead not found')

  const variables = {
    company: lead.businessName || '',
    name: `${lead.firstName || ''} ${lead.lastName || ''}`.trim(),
    firstName: lead.firstName || '',
    lastName: lead.lastName || '',
    email: lead.email || '',
    phone: lead.phone || '',
    website: lead.website || '',
    address: lead.address || '',
    category: lead.category || '',
    leadSource: lead.leadSource || '',
    date: new Date().toLocaleDateString(),
    today: new Date().toISOString().split('T')[0],
    ...(options?.variableOverrides || {})
  }

  let content = template.content
  for (const [key, value] of Object.entries(variables)) {
    content = content.replace(new RegExp(`{{${key}}}`, 'g'), String(value || ''))
  }

  const document: Document = {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    templateId,
    leadId,
    title: options?.fileName || template.name,
    content,
    status: options?.status || 'generated',
    generatedAt: Date.now(),
    metadata: { fileName: options?.fileName, variables },
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  const documents = getDocuments()
  documents.push(document)
  store.set('documents.docs', documents.slice(-5000))

  template.usageCount++
  template.updatedAt = Date.now()
  await saveDocumentTemplate(template)

  eventBus.publish('doc:generated', { documentId: document.id, leadId, templateId })
  return document
}

export function getDocuments(leadId?: string, templateId?: string): Document[] {
  const docs = (store.get('documents.docs') as Document[]) || []
  let filtered = docs
  if (leadId) filtered = filtered.filter((d) => d.leadId === leadId)
  if (templateId) filtered = filtered.filter((d) => d.templateId === templateId)
  return filtered.sort((a, b) => b.createdAt - a.createdAt)
}

export function getDocument(docId: string): Document | undefined {
  return getDocuments().find((d) => d.id === docId)
}

export async function updateDocumentStatus(
  docId: string,
  status: DocumentStatus
): Promise<boolean> {
  const docs = getDocuments()
  const idx = docs.findIndex((d) => d.id === docId)
  if (idx < 0) return false
  docs[idx].status = status
  docs[idx].updatedAt = Date.now()
  if (status === 'sent' && !docs[idx].sentAt) docs[idx].sentAt = Date.now()
  if (status === 'signed' && !docs[idx].signedAt) docs[idx].signedAt = Date.now()
  store.set('documents.docs', docs)
  return true
}

export async function deleteDocument(docId: string): Promise<boolean> {
  try {
    store.set(
      'documents.docs',
      getDocuments().filter((d) => d.id !== docId)
    )
    return true
  } catch {
    return false
  }
}

export async function createSignatureRequest(
  documentId: string,
  signerEmail: string,
  signerName: string,
  options?: { reminders?: number; expirationDays?: number }
): Promise<SignatureRequest> {
  const document = getDocument(documentId)
  if (!document) throw new Error('Document not found')

  const signingUrl = `https://docs.arix.app/sign/${documentId}?token=${Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64').slice(0, 20)}`

  const request: SignatureRequest = {
    id: `sign-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    documentId,
    signerEmail,
    signerName,
    status: 'sent',
    signingUrl,
    expiration: Date.now() + (options?.expirationDays || 7) * 24 * 60 * 60 * 1000,
    reminders: options?.reminders || 3,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  const requests = getSignatureRequests()
  requests.push(request)
  store.set('documents.signatureRequests', requests.slice(-1000))

  await updateDocumentStatus(documentId, 'sent')
  eventBus.publish('doc:sent-for-signature', { documentId, signerEmail })
  return request
}

export function getSignatureRequests(documentId?: string): SignatureRequest[] {
  const requests = (store.get('documents.signatureRequests') as SignatureRequest[]) || []
  if (documentId) return requests.filter((r) => r.documentId === documentId)
  return requests.sort((a, b) => b.createdAt - a.createdAt)
}

export async function recordSignature(documentId: string, signerName: string): Promise<boolean> {
  const request = getSignatureRequests(documentId)[0]
  if (!request) return false
  request.status = 'signed'
  request.signedAt = Date.now()
  request.signerName = signerName
  request.updatedAt = Date.now()

  const requests = getSignatureRequests()
  const idx = requests.findIndex((r) => r.id === request.id)
  if (idx >= 0) requests[idx] = request
  store.set('documents.signatureRequests', requests)

  await updateDocumentStatus(documentId, 'signed')
  return true
}

export function getDefaultTemplates(): DocumentTemplate[] {
  const now = Date.now()
  return [
    createDocumentTemplate({
      name: 'Sales Proposal',
      description: 'Professional sales proposal template',
      category: 'proposals',
      content: `
<!DOCTYPE html>
<html>
<head><title>Proposal for {{company}}</title></head>
<body>
<h1>Proposal for {{company}}</h1>
<p>Dear {{firstName}},</p>
<p>Thank you for your interest. We are pleased to present...</p>
<h2>Scope</h2>
<p>[Add scope details here]</p>
<h2>Investment</h2>
<p>Total: {{total}}</p>
<h2>Terms</h2>
<p>{{terms}}</p>
<p>Valid through: {{validUntil}}</p>
</body>
</html>
      `,
      contentType: 'html',
      variables: [
        'company',
        'firstName',
        'lastName',
        'email',
        'phone',
        'website',
        'date',
        'total',
        'terms',
        'validUntil'
      ],
      fieldDefinitions: { total: 'currency', date: 'date', validUntil: 'date' },
      styling: { fontFamily: 'Arial', fontSize: '14px', color: '#333' },
      footer: '&copy; {{date}} Your Company. All rights reserved.',
      isPublic: true
    }),
    createDocumentTemplate({
      name: 'NDA / Confidentiality Agreement',
      description: 'Mutual NDA template',
      category: 'legal',
      content: `
<!DOCTYPE html>
<html>
<head><title>Confidentiality Agreement</title></head>
<body>
<h1>MUTUAL CONFIDENTIALITY AGREEMENT</h1>
<p>This Agreement is made between {{company}} ("Disclosing Party") and {{signerName}} ("Receiving Party") on {{date}}.</p>
<h2>1. Definition of Confidential Information</h2>
<p>[Confidential information definition]</p>
<h2>2. Obligations</h2>
<p>[Obligations text]</p>
<h2>3. Term</h2>
<p>This Agreement shall remain in effect for two years from {{date}}.</p>
</body>
</html>
      `,
      contentType: 'html',
      variables: ['company', 'firstName', 'lastName', 'email', 'phone', 'date', 'signerName'],
      fieldDefinitions: { date: 'date' },
      styling: { fontFamily: 'Times New Roman', fontSize: '12pt', color: '#000' },
      isPublic: true
    }),
    createDocumentTemplate({
      name: 'Invoice',
      description: 'Professional invoice template',
      category: 'finance',
      content: `
<!DOCTYPE html>
<html>
<head><title>Invoice for {{company}}</title></head>
<body>
<h1>INVOICE</h1>
<p><strong>To:</strong> {{company}}, {{address}}</p>
<p><strong>Date:</strong> {{date}}</p>
<p><strong>Due Date:</strong> {{dueDate}}</p>
<table border="1" cellpadding="5">
<tr><th>Item</th><th>Quantity</th><th>Unit Price</th><th>Total</th></tr>
<tr><td>{{item1}}</td><td>{{qty1}}</td><td>{{price1}}</td><td>{{total1}}</td></tr>
</table>
<h2>Grand Total: {{grandTotal}}</h2>
</body>
</html>
      `,
      contentType: 'html',
      variables: [
        'company',
        'address',
        'date',
        'dueDate',
        'item1',
        'qty1',
        'price1',
        'total1',
        'grandTotal'
      ],
      fieldDefinitions: { date: 'date', dueDate: 'date', grandTotal: 'currency' },
      styling: { fontFamily: 'Helvetica', fontSize: '14px', color: '#333' },
      isPublic: true
    })
  ]
}

export async function initDefaultTemplates(): Promise<void> {
  const defaults = getDefaultTemplates()
  for (const tmpl of defaults) {
    const existing = getDocumentTemplate(tmpl.id)
    if (!existing) await saveDocumentTemplate(tmpl)
  }
}

export async function getDocStats(): Promise<{
  totalTemplates: number
  totalDocuments: number
  sentDocuments: number
  signedDocuments: number
  byCategory: Record<string, number>
  byStatus: Record<string, number>
  pendingSignatures: number
  monthlyGenerated: number
}> {
  const templates = getDocumentTemplates()
  const docs = getDocuments()
  const signatures = getSignatureRequests()
  const now = Date.now()
  const monthStart = now - 30 * 24 * 60 * 60 * 1000

  const byCategory: Record<string, number> = {}
  const byStatus: Record<string, number> = {}

  templates.forEach((t) => {
    byCategory[t.category] = (byCategory[t.category] || 0) + 1
  })
  docs.forEach((d) => {
    byStatus[d.status] = (byStatus[d.status] || 0) + 1
  })

  return {
    totalTemplates: templates.length,
    totalDocuments: docs.length,
    sentDocuments: docs.filter((d) => d.status === 'sent').length,
    signedDocuments: docs.filter((d) => d.status === 'signed').length,
    byCategory,
    byStatus,
    pendingSignatures: signatures.filter((s) => s.status === 'sent' || s.status === 'pending')
      .length,
    monthlyGenerated: docs.filter((d) => d.createdAt >= monthStart).length
  }
}
