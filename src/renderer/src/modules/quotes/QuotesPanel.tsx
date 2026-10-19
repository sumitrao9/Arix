import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { FileText, Plus, Trash2, CheckCircle2, XCircle, Download, Send } from 'lucide-react'

interface QuoteItem {
  id: string
  name: string
  quantity: number
  unitPrice: number
}

interface Quote {
  id: string
  leadName: string
  items: QuoteItem[]
  status: 'draft' | 'sent' | 'approved' | 'rejected' | 'ordered'
  createdAt: number
  total: number
}

interface Order {
  id: string
  quoteId: string
  leadName: string
  status: 'pending' | 'processing' | 'shipped' | 'delivered'
  trackingNumber?: string
  createdAt: number
}

const QUOTES_KEY = 'arix-quotes'
const ORDERS_KEY = 'arix-orders'

export const QuotesPanel: React.FC = () => {
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [activeTab, setActiveTab] = useState<'quotes' | 'orders'>('quotes')
  const [isQuoteFormOpen, setIsQuoteFormOpen] = useState(false)
  const [leadName, setLeadName] = useState('')
  const [itemName, setItemName] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [unitPrice, setUnitPrice] = useState(0)

  useEffect(() => {
    try {
      const rawQuotes = localStorage.getItem(QUOTES_KEY)
      if (rawQuotes) setQuotes(JSON.parse(rawQuotes))
      const rawOrders = localStorage.getItem(ORDERS_KEY)
      if (rawOrders) setOrders(JSON.parse(rawOrders))
    } catch {
      // ignore
    }
  }, [])

  const persistQuotes = (next: Quote[]) => {
    setQuotes(next)
    localStorage.setItem(QUOTES_KEY, JSON.stringify(next))
  }

  const persistOrders = (next: Order[]) => {
    setOrders(next)
    localStorage.setItem(ORDERS_KEY, JSON.stringify(next))
  }

  const createQuote = () => {
    if (!leadName.trim() || !itemName.trim() || quantity <= 0 || unitPrice <= 0) return
    const item: QuoteItem = {
      id: `item-${Date.now()}`,
      name: itemName.trim(),
      quantity,
      unitPrice
    }
    const quote: Quote = {
      id: `quote-${Date.now()}`,
      leadName: leadName.trim(),
      items: [item],
      status: 'draft',
      createdAt: Date.now(),
      total: quantity * unitPrice
    }
    persistQuotes([...quotes, quote])
    setLeadName('')
    setItemName('')
    setQuantity(1)
    setUnitPrice(0)
    setIsQuoteFormOpen(false)
  }

  const updateQuoteStatus = (id: string, status: Quote['status']) => {
    persistQuotes(quotes.map((q) => (q.id === id ? { ...q, status } : q)))
    if (status === 'approved') {
      const quote = quotes.find((q) => q.id === id)
      if (quote) {
        const order: Order = {
          id: `order-${Date.now()}`,
          quoteId: id,
          leadName: quote.leadName,
          status: 'pending',
          createdAt: Date.now()
        }
        persistOrders([...orders, order])
      }
    }
  }

  const updateOrderStatus = (id: string, status: Order['status'], trackingNumber?: string) => {
    persistOrders(orders.map((o) => (o.id === id ? { ...o, status, trackingNumber } : o)))
  }

  const generatePDF = (quote: Quote) => {
    toast.success(
      `Generating PDF for ${quote.id} — $${quote.total.toFixed(2)}, ${quote.items.length} item${quote.items.length === 1 ? '' : 's'}`
    )
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--arix-text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <FileText size={18} /> Quote & Order Management
        </div>
        {activeTab === 'quotes' && (
          <button
            onClick={() => setIsQuoteFormOpen(true)}
            style={{
              padding: '6px 12px',
              background: 'var(--arix-accent)',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <Plus size={12} /> New Quote
          </button>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '1px solid var(--arix-border)'
        }}
      >
        <button
          onClick={() => setActiveTab('quotes')}
          style={{
            padding: '8px 12px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'quotes' ? '2px solid var(--arix-accent)' : 'none',
            color: activeTab === 'quotes' ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: activeTab === 'quotes' ? 600 : 400
          }}
        >
          Quotes ({quotes.length})
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          style={{
            padding: '8px 12px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'orders' ? '2px solid var(--arix-accent)' : 'none',
            color: activeTab === 'orders' ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: activeTab === 'orders' ? 600 : 400
          }}
        >
          Orders ({orders.length})
        </button>
      </div>

      {isQuoteFormOpen && (
        <div
          style={{
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <input
            value={leadName}
            onChange={(e) => setLeadName(e.target.value)}
            placeholder="Lead / Company name"
            style={{
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <input
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="Item name"
            style={{
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              placeholder="Qty"
              style={{
                flex: 1,
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: '#fff',
                fontSize: 12,
                outline: 'none'
              }}
            />
            <input
              type="number"
              min={0}
              step={0.01}
              value={unitPrice}
              onChange={(e) => setUnitPrice(Number(e.target.value))}
              placeholder="Unit price"
              style={{
                flex: 1,
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: '#fff',
                fontSize: 12,
                outline: 'none'
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button
              onClick={() => setIsQuoteFormOpen(false)}
              style={{
                padding: '6px 12px',
                background: 'transparent',
                color: 'var(--arix-text-secondary)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11
              }}
            >
              Cancel
            </button>
            <button
              onClick={createQuote}
              style={{
                padding: '6px 12px',
                background: 'var(--arix-accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600
              }}
            >
              Create Quote
            </button>
          </div>
        </div>
      )}

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        {activeTab === 'quotes' &&
          quotes.map((quote) => (
            <div
              key={quote.id}
              style={{
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 8,
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                    {quote.leadName}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    {quote.items.length} items • Total: ${quote.total.toFixed(2)}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    padding: '2px 8px',
                    borderRadius: 4,
                    background:
                      quote.status === 'approved'
                        ? 'rgba(34,197,94,0.15)'
                        : quote.status === 'rejected'
                          ? 'rgba(239,68,68,0.15)'
                          : quote.status === 'sent'
                            ? 'rgba(245,158,11,0.15)'
                            : 'rgba(255,255,255,0.06)',
                    color:
                      quote.status === 'approved'
                        ? 'var(--arix-success)'
                        : quote.status === 'rejected'
                          ? 'var(--arix-danger)'
                          : quote.status === 'sent'
                            ? 'var(--arix-warning)'
                            : 'var(--arix-text-secondary)',
                    textTransform: 'capitalize'
                  }}
                >
                  {quote.status}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {quote.items.map((item) => (
                  <span
                    key={item.id}
                    style={{
                      fontSize: 10,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background: 'rgba(255,255,255,0.06)',
                      color: 'var(--arix-text-secondary)'
                    }}
                  >
                    {item.name} x{item.quantity}
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => updateQuoteStatus(quote.id, 'sent')}
                  style={{
                    padding: '4px 8px',
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    fontSize: 10
                  }}
                >
                  <Send size={10} style={{ marginRight: 4 }} />
                  Send
                </button>
                <button
                  onClick={() => updateQuoteStatus(quote.id, 'approved')}
                  style={{
                    padding: '4px 8px',
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-success)',
                    cursor: 'pointer',
                    fontSize: 10
                  }}
                >
                  <CheckCircle2 size={10} style={{ marginRight: 4 }} />
                  Approve
                </button>
                <button
                  onClick={() => generatePDF(quote)}
                  style={{
                    padding: '4px 8px',
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    fontSize: 10
                  }}
                >
                  <Download size={10} style={{ marginRight: 4 }} />
                  PDF
                </button>
                <button
                  onClick={() => persistQuotes(quotes.filter((q) => q.id !== quote.id))}
                  style={{
                    padding: '4px 8px',
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-danger)',
                    cursor: 'pointer',
                    fontSize: 10
                  }}
                >
                  <Trash2 size={10} />
                </button>
              </div>
            </div>
          ))}

        {activeTab === 'orders' &&
          orders.map((order) => (
            <div
              key={order.id}
              style={{
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 8,
                padding: 12,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                  {order.leadName}
                </div>
                <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                  {order.trackingNumber || 'No tracking'} •{' '}
                  {new Date(order.createdAt).toLocaleDateString()}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span
                  style={{
                    fontSize: 10,
                    padding: '2px 8px',
                    borderRadius: 4,
                    background:
                      order.status === 'delivered'
                        ? 'rgba(34,197,94,0.15)'
                        : order.status === 'shipped'
                          ? 'rgba(59,130,246,0.15)'
                          : 'rgba(245,158,11,0.15)',
                    color:
                      order.status === 'delivered'
                        ? 'var(--arix-success)'
                        : order.status === 'shipped'
                          ? 'var(--arix-info)'
                          : 'var(--arix-warning)',
                    textTransform: 'capitalize'
                  }}
                >
                  {order.status}
                </span>
                {order.status === 'pending' && (
                  <button
                    onClick={() => updateOrderStatus(order.id, 'processing')}
                    style={{
                      padding: '4px 8px',
                      background: 'transparent',
                      border: '1px solid var(--arix-border)',
                      borderRadius: 4,
                      color: 'var(--arix-text-secondary)',
                      cursor: 'pointer',
                      fontSize: 10
                    }}
                  >
                    Process
                  </button>
                )}
              </div>
            </div>
          ))}
      </div>
    </div>
  )
}
