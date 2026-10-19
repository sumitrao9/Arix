import React, { useState, useEffect, useCallback } from 'react'
import {
  FileText,
  Plus,
  Send,
  DollarSign,
  Calendar,
  CreditCard,
  Edit,
  Trash2,
  Download,
  Search,
  Filter,
  MoreHorizontal,
  FileCheck,
  Clock,
  AlertCircle,
  BarChart3
} from 'lucide-react'

interface InvoiceItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
  taxRate: number
  type: string
}

interface Invoice {
  id: string
  leadId: string
  number: string
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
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

interface Payment {
  id: string
  invoiceId: string
  amount: number
  method: string
  reference: string
  note: string
  processedAt: number
  createdAt: number
}

interface InvoiceStats {
  totalInvoices: number
  totalRevenue: number
  pendingAmount: number
  overdueAmount: number
  paidThisMonth: number
  paidThisYear: number
  collectionRate: number
  avgDaysToPay: number
}

type FormItem = Omit<InvoiceItem, 'id'>

const STATUS_COLORS: Record<string, string> = {
  draft: '#94a3b8',
  sent: 'var(--arix-info)',
  paid: 'var(--arix-success)',
  overdue: 'var(--arix-danger)',
  cancelled: '#6b7280'
}

const STATUS_ICONS: Record<string, React.ReactNode> = {
  draft: <FileText size={12} />,
  sent: <Send size={12} />,
  paid: <FileCheck size={12} />,
  overdue: <AlertCircle size={12} />,
  cancelled: <Trash2 size={12} />
}

export const InvoicingPanel: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [stats, setStats] = useState<InvoiceStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'invoices' | 'payments' | 'stats'>('invoices')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const [form, setForm] = useState<{
    leadId: string
    items: FormItem[]
    notes: string
    terms: string
    dueDate: string
  }>({
    leadId: '',
    items: [{ description: '', quantity: 1, unitPrice: 0, taxRate: 0, type: 'service' }],
    notes: '',
    terms: '',
    dueDate: ''
  })

  const loadInvoices = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [invoicesRes, statsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('invoice:list', {}),
        window.electron?.ipcRenderer.invoke('invoice:stats')
      ])
      if (invoicesRes?.success) setInvoices(invoicesRes.invoices)
      if (statsRes?.success) setStats(statsRes.stats)
    } catch (e) {
      console.error('Failed to load invoices:', e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loadPayments = useCallback(async () => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('invoice:payments', {})
      if (res?.success) setPayments(res.payments)
    } catch (e) {
      console.error('Failed to load payments:', e)
    }
  }, [])

  useEffect(() => {
    loadInvoices()
    loadPayments()
  }, [loadInvoices, loadPayments])

  const handleCreateInvoice = async () => {
    if (!form.leadId || form.items.length === 0) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('invoice:create', {
        leadId: form.leadId,
        items: form.items,
        notes: form.notes,
        terms: form.terms,
        dueDate: form.dueDate ? new Date(form.dueDate).getTime() : undefined
      })
      if (res?.success) {
        await loadInvoices()
        setShowCreateForm(false)
        setEditingInvoice(null)
        setForm({
          leadId: '',
          items: [{ description: '', quantity: 1, unitPrice: 0, taxRate: 0, type: 'service' }],
          notes: '',
          terms: '',
          dueDate: ''
        })
      }
    } catch (e) {
      console.error('Failed to create invoice:', e)
    }
  }

  const handleSendInvoice = async (id: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('invoice:send', { id })
      if (res?.success) {
        await loadInvoices()
      }
    } catch (e) {
      console.error('Failed to send invoice:', e)
    }
  }

  const handleRecordPayment = async (id: string, amount: number) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('invoice:recordPayment', {
        id,
        payment: {
          amount,
          method: 'manual',
          reference: '',
          note: '',
          processedAt: Date.now()
        }
      })
      if (res?.success) {
        await loadInvoices()
        await loadPayments()
      }
    } catch (e) {
      console.error('Failed to record payment:', e)
    }
  }

  const handleDeleteInvoice = async (id: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('invoice:delete', { id })
      if (res?.success) {
        await loadInvoices()
      }
    } catch (e) {
      console.error('Failed to delete invoice:', e)
    }
  }

  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { description: '', quantity: 1, unitPrice: 0, taxRate: 0, type: 'service' }
      ]
    }))
  }

  const updateItem = (index: number, field: string, value: any) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    }))
  }

  const removeItem = (index: number) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }))
  }

  const calculateTotal = (items: FormItem[]) => {
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
    const tax = items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice * (item.taxRate / 100),
      0
    )
    return subtotal + tax
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
  }

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleDateString()
  }

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      inv.number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.leadId?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || inv.status === statusFilter
    return matchesSearch && matchesStatus
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-white/50 text-sm">Loading invoices...</div>
      </div>
    )
  }

  return (
    <div
      className="flex h-full flex-col"
      style={{
        background: 'var(--arix-bg-surface)',
        color: 'var(--arix-text-primary)'
      }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-3 border-b"
        style={{ borderColor: 'var(--arix-border)' }}
      >
        <FileText size={18} className="text-white/60" />
        <h1 className="text-base font-semibold">Invoicing</h1>
        <div className="flex-1" />
        <button
          onClick={() => setShowCreateForm(true)}
          className="px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1"
          style={{ background: 'var(--arix-accent)', color: '#fff' }}
        >
          <Plus size={12} />
          New Invoice
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-4 pt-3 border-b" style={{ borderColor: 'var(--arix-border)' }}>
        {(['invoices', 'payments', 'stats'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors capitalize ${
              activeTab === tab
                ? 'border-white/60 text-white'
                : 'border-transparent text-white/40 hover:text-white/60'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {activeTab === 'invoices' && (
          <div className="space-y-3">
            {/* Filters */}
            <div className="flex gap-2 items-center">
              <div className="relative">
                <Search
                  size={12}
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-white/40"
                />
                <input
                  type="text"
                  placeholder="Search invoices..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-6 pr-2 py-1 rounded text-xs"
                  style={{
                    background: 'var(--arix-bg-hover)',
                    border: '1px solid var(--arix-border)'
                  }}
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2 py-1 rounded text-xs"
                style={{
                  background: 'var(--arix-bg-hover)',
                  border: '1px solid var(--arix-border)'
                }}
              >
                <option value="all">All Status</option>
                <option value="draft">Draft</option>
                <option value="sent">Sent</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {/* Invoice List */}
            {filteredInvoices.length === 0 ? (
              <div className="text-center py-8 text-white/40 text-sm">No invoices found</div>
            ) : (
              <div className="space-y-2">
                {filteredInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-3 rounded-lg flex items-center justify-between"
                    style={{
                      background: 'var(--arix-bg-hover)',
                      border: '1px solid var(--arix-border)'
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center"
                        style={{
                          background: STATUS_COLORS[inv.status] + '20',
                          color: STATUS_COLORS[inv.status]
                        }}
                      >
                        {STATUS_ICONS[inv.status]}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{inv.number}</div>
                        <div className="text-xs text-white/40">
                          Lead: {inv.leadId} · Due: {formatDate(inv.dueDate)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-sm font-bold">{formatCurrency(inv.total)}</div>
                        <span
                          className="text-xs px-2 py-0.5 rounded-full"
                          style={{
                            background: STATUS_COLORS[inv.status] + '20',
                            color: STATUS_COLORS[inv.status]
                          }}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        {inv.status === 'draft' && (
                          <button
                            onClick={() => handleSendInvoice(inv.id)}
                            className="p-1 rounded hover:bg-white/10"
                            title="Send"
                          >
                            <Send size={12} />
                          </button>
                        )}
                        {inv.status !== 'paid' && inv.status !== 'draft' && (
                          <button
                            onClick={() => handleRecordPayment(inv.id, inv.total - inv.paidAmount)}
                            className="p-1 rounded hover:bg-white/10"
                            title="Record Payment"
                          >
                            <CreditCard size={12} />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteInvoice(inv.id)}
                          className="p-1 rounded hover:bg-white/10"
                          title="Delete"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="space-y-2">
            {payments.length === 0 ? (
              <div className="text-center py-8 text-white/40 text-sm">No payments recorded</div>
            ) : (
              payments.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-lg flex items-center justify-between"
                  style={{
                    background: 'var(--arix-bg-hover)',
                    border: '1px solid var(--arix-border)'
                  }}
                >
                  <div>
                    <div className="text-sm font-medium">Payment #{p.id.slice(-6)}</div>
                    <div className="text-xs text-white/40">
                      Invoice: {p.invoiceId.slice(-8)} · Method: {p.method}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold">{formatCurrency(p.amount)}</div>
                    <div className="text-xs text-white/40">{formatDate(p.processedAt)}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'stats' && stats && (
          <div className="grid grid-cols-4 gap-4">
            <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
              <div className="flex items-center gap-2 mb-2">
                <FileText size={14} className="text-white/60" />
                <span className="text-xs text-white/40">Total Invoices</span>
              </div>
              <div className="text-xl font-bold">{stats.totalInvoices}</div>
            </div>
            <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
              <div className="flex items-center gap-2 mb-2">
                <DollarSign size={14} className="text-white/60" />
                <span className="text-xs text-white/40">Total Revenue</span>
              </div>
              <div className="text-xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
            </div>
            <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
              <div className="flex items-center gap-2 mb-2">
                <Clock size={14} className="text-white/60" />
                <span className="text-xs text-white/40">Pending</span>
              </div>
              <div className="text-xl font-bold">{formatCurrency(stats.pendingAmount)}</div>
            </div>
            <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle size={14} className="text-white/60" />
                <span className="text-xs text-white/40">Overdue</span>
              </div>
              <div className="text-xl font-bold">{formatCurrency(stats.overdueAmount)}</div>
            </div>
            <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 size={14} className="text-white/60" />
                <span className="text-xs text-white/40">Collection Rate</span>
              </div>
              <div className="text-xl font-bold">{Math.round(stats.collectionRate)}%</div>
            </div>
            <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
              <div className="flex items-center gap-2 mb-2">
                <Calendar size={14} className="text-white/60" />
                <span className="text-xs text-white/40">Paid This Month</span>
              </div>
              <div className="text-xl font-bold">{formatCurrency(stats.paidThisMonth)}</div>
            </div>
            <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
              <div className="flex items-center gap-2 mb-2">
                <Calendar size={14} className="text-white/60" />
                <span className="text-xs text-white/40">Paid This Year</span>
              </div>
              <div className="text-xl font-bold">{formatCurrency(stats.paidThisYear)}</div>
            </div>
            <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
              <div className="flex items-center gap-2 mb-2">
                <Clock size={14} className="text-white/60" />
                <span className="text-xs text-white/40">Avg Days to Pay</span>
              </div>
              <div className="text-xl font-bold">{stats.avgDaysToPay || '-'}</div>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Invoice Form */}
      {showCreateForm && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.5)' }}
        >
          <div
            className="p-5 rounded-lg w-96 overflow-y-auto max-h-[80vh]"
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)'
            }}
          >
            <h3 className="text-sm font-semibold mb-4">
              {editingInvoice ? 'Edit Invoice' : 'New Invoice'}
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-white/40 mb-1">Lead ID</label>
                <input
                  type="text"
                  value={form.leadId}
                  onChange={(e) => setForm((prev) => ({ ...prev, leadId: e.target.value }))}
                  placeholder="e.g. lead-123"
                  className="w-full px-2 py-1.5 rounded text-xs"
                  style={{
                    background: 'var(--arix-bg-hover)',
                    border: '1px solid var(--arix-border)'
                  }}
                />
              </div>

              <div>
                <label className="block text-white/40 mb-1">Due Date</label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm((prev) => ({ ...prev, dueDate: e.target.value }))}
                  className="w-full px-2 py-1.5 rounded text-xs"
                  style={{
                    background: 'var(--arix-bg-hover)',
                    border: '1px solid var(--arix-border)'
                  }}
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-white/40">Line Items</label>
                  <button
                    onClick={addItem}
                    className="text-xs px-2 py-0.5 rounded"
                    style={{ background: 'var(--arix-bg-hover)' }}
                  >
                    + Add Item
                  </button>
                </div>
                {form.items.map((item, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-4 gap-1 mb-2"
                    style={{ gridTemplateColumns: '2fr 1fr 1fr auto' }}
                  >
                    <input
                      type="text"
                      placeholder="Description"
                      value={item.description}
                      onChange={(e) => updateItem(i, 'description', e.target.value)}
                      className="px-2 py-1 rounded text-xs"
                      style={{
                        background: 'var(--arix-bg-hover)',
                        border: '1px solid var(--arix-border)'
                      }}
                    />
                    <input
                      type="number"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => updateItem(i, 'quantity', parseFloat(e.target.value) || 1)}
                      className="px-2 py-1 rounded text-xs"
                      style={{
                        background: 'var(--arix-bg-hover)',
                        border: '1px solid var(--arix-border)'
                      }}
                    />
                    <input
                      type="number"
                      placeholder="$"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(i, 'unitPrice', parseFloat(e.target.value) || 0)}
                      className="px-2 py-1 rounded text-xs"
                      style={{
                        background: 'var(--arix-bg-hover)',
                        border: '1px solid var(--arix-border)'
                      }}
                    />
                    <button
                      onClick={() => removeItem(i)}
                      className="text-red-400 hover:text-red-300"
                    >
                      ×
                    </button>
                  </div>
                ))}

                <div className="border-t pt-2 mt-2" style={{ borderColor: 'var(--arix-border)' }}>
                  <div className="flex justify-between text-xs py-1">
                    <span className="text-white/40">Subtotal</span>
                    <span>
                      {formatCurrency(
                        form.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Total</span>
                    <span>{formatCurrency(calculateTotal(form.items))}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-white/40 mb-1">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes..."
                  className="w-full px-2 py-1.5 rounded text-xs resize-none"
                  style={{
                    background: 'var(--arix-bg-hover)',
                    border: '1px solid var(--arix-border)'
                  }}
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-white/40 mb-1">Terms</label>
                <textarea
                  value={form.terms}
                  onChange={(e) => setForm((prev) => ({ ...prev, terms: e.target.value }))}
                  placeholder="Payment terms..."
                  className="w-full px-2 py-1.5 rounded text-xs resize-none"
                  style={{
                    background: 'var(--arix-bg-hover)',
                    border: '1px solid var(--arix-border)'
                  }}
                  rows={2}
                />
              </div>
            </div>

            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setShowCreateForm(false)}
                className="flex-1 py-1.5 rounded text-xs"
                style={{ background: 'var(--arix-bg-hover)' }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateInvoice}
                className="flex-1 py-1.5 rounded text-xs font-medium"
                style={{ background: 'var(--arix-accent)', color: '#fff' }}
              >
                {editingInvoice ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
