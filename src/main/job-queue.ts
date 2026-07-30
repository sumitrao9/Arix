import { db } from './db/client'
import { jobQueue } from './db/schema'
import { eq, and, lte, asc } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import { jobSchema } from '../shared/validation'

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

    return id
  }

  /**
   * Starts the polling process for execution
   */
  start(intervalMs = 5000) {
    if (this.isPolling) return
    this.isPolling = true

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
      console.error('Failed to recover stale locks:', err)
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
      console.error('Error claiming job in transaction:', err)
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
      await this.handleJobFailure(job, new Error(`No registered handler for job type: ${job.type}`))
      return
    }

    try {
      const parsedPayload = JSON.parse(job.payload)
      await handler(parsedPayload)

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
    } catch (err: any) {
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
