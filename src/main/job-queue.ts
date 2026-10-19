import { db } from './db/client'
import { jobQueue } from './db/schema'
import { eq, and, lte, asc } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import { jobSchema } from '../shared/validation'
import { logger } from './backend/logger'
import { metrics } from './backend/metrics'
import { eventBus } from './services/event-bus'

export type JobHandler = (payload: any) => Promise<void>

export class JobQueue {
  private handlers = new Map<string, JobHandler>()
  private isPolling = false
  private pollInterval: NodeJS.Timeout | null = null
  private workerId: string

  constructor() {
    this.workerId = `worker-${randomUUID().slice(0, 8)}`
  }

  /**
   * Register a handler for a specific job type
   */
  registerHandler(type: string, handler: JobHandler) {
    this.handlers.set(type, handler)
  }

  /**
   * Queue a new job with strict Zod validation
   */
  async enqueue(jobData: {
    type: string
    payload: any
    maxAttempts?: number
    runAt?: number
  }): Promise<string> {
    const id = randomUUID()
    const now = Date.now()

    const validated = jobSchema.parse({
      id,
      type: jobData.type,
      payload: JSON.stringify(jobData.payload),
      status: 'queued',
      attempts: 0,
      maxAttempts: jobData.maxAttempts ?? 3,
      runAt: jobData.runAt ?? now
    })

    await db.insert(jobQueue).values({
      id: validated.id!,
      type: validated.type,
      payload: validated.payload,
      status: validated.status,
      attempts: validated.attempts,
      maxAttempts: validated.maxAttempts,
      runAt: validated.runAt,
      createdAt: now,
      updatedAt: now
    })

    metrics.increment('jobqueue.enqueued', { type: jobData.type })
    logger.debug('Job enqueued', { module: 'jobqueue', jobType: jobData.type, entityId: id })
    eventBus.publish('job:enqueued', { id, type: jobData.type })

    return id
  }

  /**
   * Starts the polling process for execution
   */
  start(intervalMs = 5000) {
    if (this.isPolling) return
    this.isPolling = true

    logger.info('JobQueue started', {
      module: 'jobqueue',
      action: 'start',
      workerId: this.workerId
    })

    // Clean stale locks immediately on startup
    this.recoverStaleLocks()

    this.pollInterval = setInterval(async () => {
      await this.recoverStaleLocks()
      await this.processNextJob()
    }, intervalMs)
  }

  /**
   * Stops the polling loop
   */
  stop() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval)
      this.pollInterval = null
    }
    this.isPolling = false
  }

  /**
   * Finds any jobs that have been locked for more than 5 minutes and returns them to 'queued'
   */
  async recoverStaleLocks() {
    const staleTime = Date.now() - 5 * 60 * 1000 // 5 minutes ago

    try {
      await db
        .update(jobQueue)
        .set({
          status: 'queued',
          lockedAt: null,
          lockedBy: null,
          lastError: 'Lock timeout exceeded (stale process recovery)',
          updatedAt: Date.now()
        })
        .where(and(eq(jobQueue.status, 'running'), lte(jobQueue.lockedAt, staleTime)))
    } catch (err) {
      logger.error('Failed to recover stale locks', {
        module: 'jobqueue',
        action: 'recover',
        error: err as Error
      })
    }
  }

  /**
   * Claims and runs the next eligible job inside a transaction
   */
  private async processNextJob() {
    const now = Date.now()
    let jobToRun: typeof jobQueue.$inferSelect | null = null

    try {
      // Transaction-safe job claim (synchronous callback for better-sqlite3)
      db.transaction((tx) => {
        // Find next eligible job: queued and runAt <= now
        const eligible = tx
          .select()
          .from(jobQueue)
          .where(and(eq(jobQueue.status, 'queued'), lte(jobQueue.runAt, now)))
          .orderBy(asc(jobQueue.runAt))
          .limit(1)
          .all() // Synchronous fetch

        if (eligible.length > 0) {
          const target = eligible[0]

          // Lock the job immediately to running
          tx.update(jobQueue)
            .set({
              status: 'running',
              lockedAt: now,
              lockedBy: this.workerId,
              updatedAt: now
            })
            .where(eq(jobQueue.id, target.id))
            .run() // Synchronous run

          jobToRun = {
            ...target,
            status: 'running',
            lockedAt: now,
            lockedBy: this.workerId,
            updatedAt: now
          }
        }
      })
    } catch (err) {
      logger.error('Error claiming job in transaction', { module: 'jobqueue', error: err as Error })
      return
    }

    if (!jobToRun) return

    // Run the claimed job
    await this.executeJob(jobToRun)
  }

  /**
   * Execute the job handler and handle completion/errors with exponential backoff
   */
  private async executeJob(job: typeof jobQueue.$inferSelect) {
    const handler = this.handlers.get(job.type)
    if (!handler) {
      logger.warn('Job queued with no handler', {
        module: 'jobqueue',
        jobType: job.type,
        entityId: job.id
      })
      metrics.increment('jobqueue.no_handler', { type: job.type })
      await this.handleJobFailure(job, new Error(`No registered handler for job type: ${job.type}`))
      return
    }

    logger.debug('Executing job', {
      module: 'jobqueue',
      jobType: job.type,
      entityId: job.id,
      workerId: this.workerId
    })

    try {
      const parsedPayload = JSON.parse(job.payload)
      const start = Date.now()
      await handler(parsedPayload)
      const durationMs = Date.now() - start

      // Mark as completed
      await db
        .update(jobQueue)
        .set({
          status: 'completed',
          lockedAt: null,
          lockedBy: null,
          updatedAt: Date.now()
        })
        .where(eq(jobQueue.id, job.id))

      metrics.increment('jobqueue.completed', { type: job.type })
      metrics.histogram('jobqueue.duration', durationMs, { type: job.type })
      eventBus.publish('job:completed', { id: job.id, type: job.type, durationMs })
    } catch (err: any) {
      logger.error('Job execution failed', {
        module: 'jobqueue',
        jobType: job.type,
        entityId: job.id,
        error: err
      })
      metrics.increment('jobqueue.failed', { type: job.type })
      eventBus.publish('job:failed', { id: job.id, type: job.type, error: err.message })
      await this.handleJobFailure(job, err)
    }
  }

  /**
   * Handles failure with retry attempt calculations and exponential backoff
   */
  private async handleJobFailure(job: typeof jobQueue.$inferSelect, error: Error) {
    const nextAttempt = job.attempts + 1
    const now = Date.now()

    if (nextAttempt >= job.maxAttempts) {
      // Hard fail
      await db
        .update(jobQueue)
        .set({
          status: 'failed',
          attempts: nextAttempt,
          lastError: error.message || String(error),
          lockedAt: null,
          lockedBy: null,
          updatedAt: now
        })
        .where(eq(jobQueue.id, job.id))
    } else {
      // Exponential backoff: 2^attempt * 5 seconds (5s, 10s, 20s...)
      const backoffSec = Math.pow(2, nextAttempt) * 5
      const nextRunAt = now + backoffSec * 1000

      await db
        .update(jobQueue)
        .set({
          status: 'queued', // Return to queued
          attempts: nextAttempt,
          runAt: nextRunAt,
          lastError: error.message || String(error),
          lockedAt: null,
          lockedBy: null,
          updatedAt: now
        })
        .where(eq(jobQueue.id, job.id))
    }
  }
}
