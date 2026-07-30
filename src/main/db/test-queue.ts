import { JobQueue } from '../job-queue'
import { db } from './client'
import { jobQueue } from './schema'
import { eq } from 'drizzle-orm'

async function runQueueTest() {
  console.log('--- Starting Resilient Job Queue Test ---')

  // Clear any existing jobs from previous runs
  await db.delete(jobQueue)

  const queue = new JobQueue()
  let executionCount = 0

  // 1. Register Handler (failing on 1st run, succeeding on 2nd)
  queue.registerHandler('test-task', async (payload: { message: string }) => {
    executionCount++
    console.log(`[Handler] Executing test-task with payload:`, payload)

    if (executionCount === 1) {
      console.log('[Handler] Simulating task failure on first attempt...')
      throw new Error('Database connection timeout (simulated)')
    }

    console.log('[Handler] Simulating task success on second attempt!')
  })

  // 2. Test Zod validation rejection
  try {
    console.log('[Test] Queueing invalid job (bad payload)...')
    await queue.enqueue({
      type: 'test-task',
      payload: undefined as any // Should trigger validation failure
    })
  } catch (err: any) {
    console.log(`[Test] Success: Job validation rejected invalid payload correctly: ${err.message}`)
  }

  // 3. Queue a valid job
  console.log('[Test] Queueing valid job...')
  const jobId = await queue.enqueue({
    type: 'test-task',
    payload: { message: 'hello world' },
    maxAttempts: 3
  })
  console.log(`[Test] Job enqueued with ID: ${jobId}`)

  // 4. Run first execution (should fail and queue for retry)
  console.log('[Test] Starting worker...')
  queue.start(1000) // Poll every 1s

  // Wait for 1st execution to trigger and backoff to calculate
  await new Promise((resolve) => setTimeout(resolve, 2500))

  // Check DB status of the job
  let job = (await db.select().from(jobQueue).where(eq(jobQueue.id, jobId)))[0]
  console.log(
    `[DB Status] Attempts: ${job.attempts}, Status: ${job.status}, Next RunAt: ${new Date(job.runAt).toLocaleTimeString()}, Last Error: ${job.lastError}`
  )

  if (job.status === 'queued' && job.attempts === 1) {
    console.log('[Test] Success: Job returned to queued status for retry with backoff.')
  } else {
    console.error('[Test] Failure: Job state was not correctly updated for retry.')
    process.exit(1)
  }

  // 5. Worker Restart Recovery
  console.log('[Test] Simulating worker crash/restart...')
  queue.stop()

  // Set job status to running and locked to simulate a crashed active job
  await db
    .update(jobQueue)
    .set({
      status: 'running',
      lockedAt: Date.now() - 6 * 60 * 1000, // Locked 6 minutes ago (stale > 5 mins)
      lockedBy: 'dead-worker',
      runAt: Date.now() - 1000 // Set runAt to past so it executes immediately on recovery
    })
    .where(eq(jobQueue.id, jobId))

  console.log('[Test] Worker restarted. Recovering stale locks...')
  const newQueueInstance = new JobQueue()
  newQueueInstance.registerHandler('test-task', async (payload) => {
    console.log(`[New Worker] Executing test-task:`, payload)
  })

  // start worker to recover and process
  newQueueInstance.start(1000)

  // Wait to allow stale lock recovery & execution
  await new Promise((resolve) => setTimeout(resolve, 3000))

  job = (await db.select().from(jobQueue).where(eq(jobQueue.id, jobId)))[0]
  console.log(`[DB Status Post-Recovery] Attempts: ${job.attempts}, Status: ${job.status}`)

  if (job.status === 'completed') {
    console.log(
      '[Test] Success: Worker successfully recovered the stale crashed job and executed it to completion!'
    )
  } else {
    console.error(`[Test] Failure: Job ended in unexpected state: ${job.status}`)
    process.exit(1)
  }

  newQueueInstance.stop()
  console.log('--- Resilient Job Queue Test Passed ---')
  process.exit(0)
}

runQueueTest().catch((err) => {
  console.error('Test script crashed:', err)
  process.exit(1)
})
