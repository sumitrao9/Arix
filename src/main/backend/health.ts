import log from 'electron-log'
import { db } from '../db/client'
import { leads, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import { eventBus } from '../services/event-bus'

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy'
  checks: Record<string, { status: 'pass' | 'fail'; message?: string; latencyMs?: number }>
  timestamp: number
}

export async function runHealthChecks(): Promise<HealthStatus> {
  const checks: Record<string, { status: 'pass' | 'fail'; message?: string; latencyMs?: number }> =
    {}
  let failCount = 0

  // Check database
  const dbStart = Date.now()
  try {
    await db.select().from(leads).limit(1).all()
    checks.database = { status: 'pass', latencyMs: Date.now() - dbStart }
  } catch (err: any) {
    checks.database = { status: 'fail', message: err.message, latencyMs: Date.now() - dbStart }
    failCount++
  }

  // Check event bus
  const eventStart = Date.now()
  try {
    eventBus.publish('health:check', { timestamp: Date.now() })
    checks.eventBus = { status: 'pass', latencyMs: Date.now() - eventStart }
  } catch (err: any) {
    checks.eventBus = { status: 'fail', message: err.message, latencyMs: Date.now() - eventStart }
    failCount++
  }

  // Check email accounts
  const emailStart = Date.now()
  try {
    const accounts = await db.select().from(emailAccounts).all()
    checks.emailAccounts = {
      status: 'pass',
      message: `${accounts.length} account(s) configured`,
      latencyMs: Date.now() - emailStart
    }
  } catch (err: any) {
    checks.emailAccounts = {
      status: 'fail',
      message: err.message,
      latencyMs: Date.now() - emailStart
    }
    failCount++
  }

  const status: HealthStatus = {
    status: failCount === 0 ? 'healthy' : failCount === 1 ? 'degraded' : 'unhealthy',
    checks,
    timestamp: Date.now()
  }

  log.info(`Health check: ${status.status}`, checks)
  return status
}
