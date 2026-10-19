import { db } from '../db/client'
import { leads, revenueAttribution } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
export type InvoiceItemType = 'service' | 'product' | 'fee' | 'other'

export interface InvoiceItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
  taxRate: number
  type: InvoiceItemType
}

export interface Invoice {
  id: string
  leadId: string
  number: string
  status: InvoiceStatus
  issueDate: number
  dueDate: number
  items: InvoiceItem[]
  subtotal: number
  taxTotal: number
  total: number
  currency: string
  notes: string
  terms: string
  paymentLink: string
  paymentStatus: string
  paidAt: number | null
  paidAmount: number
  sentAt: number | null
  createdAt: number
  updatedAt: number
  createdBy: string
}

export interface Payment {
  id: string
  invoiceId: string
  amount: number
  method: string
  reference: string
  note: string
  processedAt: number
  createdAt: number
}

export interface InvoiceStats {
  totalInvoices: number
  totalRevenue: number
  pendingAmount: number
  overdueAmount: number
  paidThisMonth: number
  paidThisYear: number
  collectionRate: number
  avgDaysToPay: number
}

const DEFAULT_TERMS =
  'Payment due within 30 days. Late fee of 1.5% per month applied to overdue balances.'

function generateInvoiceNumber(): string {
  const year = new Date().getFullYear().toString().slice(-2)
  const seq = store.get('invoicing.sequence') as number | undefined
  const nextSeq = (seq || 0) + 1
  store.set('invoicing.sequence', nextSeq)
  return `INV-${year}-${nextSeq.toString().padStart(4, '0')}`
}

function calculateTotals(items: InvoiceItem[]): {
  subtotal: number
  taxTotal: number
  total: number
} {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
  const taxTotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice * (item.taxRate / 100),
    0
  )
  const total = subtotal + taxTotal
  return {
    subtotal: Number(subtotal.toFixed(2)),
    taxTotal: Number(taxTotal.toFixed(2)),
    total: Number(total.toFixed(2))
  }
}

export function getInvoices(filters?: {
  status?: InvoiceStatus
  leadId?: string
  dateFrom?: number
  dateTo?: number
  limit?: number
}): Invoice[] {
  const invoices = (store.get('invoicing.invoices') as Invoice[]) || []
  let filtered = invoices

  if (filters?.status) {
    filtered = filtered.filter((i) => i.status === filters.status)
  }
  if (filters?.leadId) {
    filtered = filtered.filter((i) => i.leadId === filters.leadId)
  }
  if (filters?.dateFrom) {
    filtered = filtered.filter((i) => i.issueDate >= filters.dateFrom!)
  }
  if (filters?.dateTo) {
    filtered = filtered.filter((i) => i.issueDate <= filters.dateTo!)
  }

  return filtered.sort((a, b) => b.createdAt - a.createdAt).slice(0, filters?.limit || 100)
}

export function getInvoiceById(id: string): Invoice | null {
  const invoices = (store.get('invoicing.invoices') as Invoice[]) || []
  return invoices.find((i) => i.id === id) || null
}

export async function createInvoice(options: {
  leadId: string
  items: Omit<InvoiceItem, 'id'>[]
  issueDate?: number
  dueDate?: number
  notes?: string
  terms?: string
  currency?: string
  createdBy?: string
}): Promise<Invoice> {
  const now = Date.now()
  const invoiceItems: InvoiceItem[] = options.items.map((item) => ({
    ...item,
    id: `item-${now}-${Math.random().toString(36).slice(2, 8)}`
  }))

  const totals = calculateTotals(invoiceItems)

  const invoice: Invoice = {
    id: `inv-${now}-${Math.random().toString(36).slice(2, 8)}`,
    number: generateInvoiceNumber(),
    leadId: options.leadId,
    status: 'draft',
    issueDate: options.issueDate || now,
    dueDate: options.dueDate || now + 30 * 24 * 60 * 60 * 1000,
    items: invoiceItems,
    subtotal: totals.subtotal,
    taxTotal: totals.taxTotal,
    total: totals.total,
    currency: options.currency || 'USD',
    notes: options.notes || '',
    terms: options.terms || DEFAULT_TERMS,
    paymentLink: '',
    paymentStatus: 'unpaid',
    paidAt: null,
    paidAmount: 0,
    sentAt: null,
    createdAt: now,
    updatedAt: now,
    createdBy: options.createdBy || 'system'
  }

  const invoices = (store.get('invoicing.invoices') as Invoice[]) || []
  invoices.push(invoice)
  store.set('invoicing.invoices', invoices)

  // Sync to database
  try {
    const existing = await db
      .select()
      .from(revenueAttribution)
      .where(eq(revenueAttribution.leadId, invoice.leadId))
      .all()
    const attributionData = {
      id: `ra-inv-${now}-${Math.random().toString(36).slice(2, 6)}`,
      leadId: invoice.leadId,
      campaignId: '',
      source: 'invoice',
      rep: invoice.createdBy,
      dealValue: invoice.total,
      status: 'invoice_created',
      createdAt: now
    }
    if (existing.length > 0) {
      await db
        .update(revenueAttribution)
        .set(attributionData)
        .where(eq(revenueAttribution.leadId, invoice.leadId))
    } else {
      await db.insert(revenueAttribution).values(attributionData)
    }
  } catch (dbErr: any) {
    log.warn('[Invoicing] DB sync failed:', dbErr.message)
  }

  return invoice
}

export async function updateInvoice(
  id: string,
  updates: Partial<Omit<Invoice, 'id' | 'createdAt'>> & { items?: Omit<InvoiceItem, 'id'>[] }
): Promise<boolean> {
  const invoices = (store.get('invoicing.invoices') as Invoice[]) || []
  const idx = invoices.findIndex((i) => i.id === id)
  if (idx < 0) return false

  if (updates.items) {
    const invoiceItems: InvoiceItem[] = updates.items.map((item) => ({
      ...item,
      id: item.id || `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    }))
    const totals = calculateTotals(invoiceItems)
    invoices[idx] = {
      ...invoices[idx],
      ...updates,
      items: invoiceItems,
      subtotal: totals.subtotal,
      taxTotal: totals.taxTotal,
      total: totals.total,
      updatedAt: Date.now()
    }
  } else {
    invoices[idx] = { ...invoices[idx], ...updates, updatedAt: Date.now() }
  }

  store.set('invoicing.invoices', invoices)
  return true
}

export async function deleteInvoice(id: string): Promise<boolean> {
  const invoices = (store.get('invoicing.invoices') as Invoice[]) || []
  const filtered = invoices.filter((i) => i.id !== id)
  store.set('invoicing.invoices', filtered)
  return true
}

export async function sendInvoice(
  id: string
): Promise<{ success: boolean; paymentLink?: string; error?: string }> {
  const invoices = (store.get('invoicing.invoices') as Invoice[]) || []
  const idx = invoices.findIndex((i) => i.id === id)
  if (idx < 0) return { success: false, error: 'Invoice not found' }

  const paymentLink = `https://pay.arix.app/invoice/${id}`

  invoices[idx] = {
    ...invoices[idx],
    status: 'sent',
    sentAt: Date.now(),
    paymentLink,
    updatedAt: Date.now()
  }
  store.set('invoicing.invoices', invoices)

  return { success: true, paymentLink }
}

export async function recordPayment(
  id: string,
  payment: Omit<Payment, 'id' | 'createdAt'>
): Promise<{ success: boolean; error?: string }> {
  const invoices = (store.get('invoicing.invoices') as Invoice[]) || []
  const idx = invoices.findIndex((i) => i.id === id)
  if (idx < 0) return { success: false, error: 'Invoice not found' }

  const newPayment: Payment = {
    ...payment,
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now()
  }

  const payments = (store.get('invoicing.payments') as Payment[]) || []
  payments.push(newPayment)
  store.set('invoicing.payments', payments)

  const paidAmount = invoices[idx].paidAmount + payment.amount
  const isFullyPaid = paidAmount >= invoices[idx].total

  invoices[idx] = {
    ...invoices[idx],
    status: isFullyPaid ? 'paid' : invoices[idx].status,
    paymentStatus: isFullyPaid ? 'paid' : 'partial',
    paidAt: isFullyPaid ? Date.now() : invoices[idx].paidAt,
    paidAmount,
    updatedAt: Date.now()
  }
  store.set('invoicing.invoices', invoices)

  return { success: true }
}

export function getInvoiceStats(): InvoiceStats {
  const invoices = (store.get('invoicing.invoices') as Invoice[]) || []
  const payments = (store.get('invoicing.payments') as Payment[]) || []
  const now = Date.now()
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime()

  const totalRevenue = invoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + i.paidAmount, 0)

  const pendingAmount = invoices
    .filter((i) => i.status !== 'paid' && i.status !== 'cancelled')
    .reduce((sum, i) => sum + i.total - i.paidAmount, 0)

  const overdueAmount = invoices
    .filter((i) => i.status !== 'paid' && i.dueDate < now)
    .reduce((sum, i) => sum + i.total - i.paidAmount, 0)

  const paidThisMonth = invoices
    .filter((i) => i.paidAt && i.paidAt >= monthStart)
    .reduce((sum, i) => sum + i.paidAmount, 0)

  const paidThisYear = invoices
    .filter((i) => i.paidAt && i.paidAt >= new Date(new Date().getFullYear(), 0, 1).getTime())
    .reduce((sum, i) => sum + i.paidAmount, 0)

  const paidInvoices = invoices.filter((i) => i.status === 'paid')
  const collectionRate = invoices.length > 0 ? (paidInvoices.length / invoices.length) * 100 : 0

  return {
    totalInvoices: invoices.length,
    totalRevenue,
    pendingAmount,
    overdueAmount,
    paidThisMonth,
    paidThisYear,
    collectionRate,
    avgDaysToPay: 0
  }
}

export function getPayments(invoiceId?: string): Payment[] {
  const payments = (store.get('invoicing.payments') as Payment[]) || []
  if (invoiceId) return payments.filter((p) => p.invoiceId === invoiceId)
  return payments.sort((a, b) => b.createdAt - a.createdAt)
}

export async function generateInvoiceFromDeal(dealId: string): Promise<Invoice | null> {
  const deals = (store.get('pipeline.deals') as any[]) || []
  const deal = deals.find((d) => d.id === dealId)
  if (!deal) return null

  const invoice = await createInvoice({
    leadId: deal.leadId,
    items: [
      {
        description: deal.name,
        quantity: 1,
        unitPrice: deal.value,
        taxRate: 0,
        type: 'service'
      }
    ],
    notes: `Invoice for deal: ${deal.name}`,
    createdBy: deal.owner || 'system'
  })

  return invoice
}
