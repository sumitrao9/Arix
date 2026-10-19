import Store from 'electron-store'
import log from 'electron-log'
import { eventBus } from '../services/event-bus'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface AuditEntry {
  id: string
  action: string
  module: string
  userId?: string
  entityId?: string
  entityType?: string
  before?: any
  after?: any
  ip?: string
  userAgent?: string
  timestamp: number
}

export class AuditLogger {
  private prefix = 'audit.'

  async log(entry: Omit<AuditEntry, 'id' | 'timestamp'>) {
    const audit: AuditEntry = {
      ...entry,
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now()
    }

    const logs = (store.get(`${this.prefix}logs`) as AuditEntry[]) || []
    logs.push(audit)
    store.set(`${this.prefix}logs`, logs.slice(-5000))

    log.info(`[AUDIT] ${entry.module}.${entry.action}`, {
      userId: entry.userId,
      entityId: entry.entityId,
      entityType: entry.entityType
    })

    eventBus.publish('audit:logged', audit)
    return audit
  }

  getLogs(filters?: { module?: string; action?: string; limit?: number }): AuditEntry[] {
    const logs = (store.get(`${this.prefix}logs`) as AuditEntry[]) || []
    let filtered = logs

    if (filters?.module) {
      filtered = filtered.filter((l) => l.module === filters.module)
    }
    if (filters?.action) {
      filtered = filtered.filter((l) => l.action === filters.action)
    }

    return filtered.sort((a, b) => b.timestamp - a.timestamp).slice(0, filters?.limit || 100)
  }

  clear() {
    store.delete(`${this.prefix}logs`)
  }
}

export const audit = new AuditLogger()
