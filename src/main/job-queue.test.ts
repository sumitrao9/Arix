import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./db/client', () => ({
  db: {
    transaction: vi.fn((fn: any) =>
      fn({
        select: vi.fn(() => ({
          from: vi.fn(() => ({
            where: vi.fn(() => ({
              orderBy: vi.fn(() => ({
                limit: vi.fn(() => ({
                  all: vi.fn(() => [])
                }))
              }))
            }))
          }))
        })),
        update: vi.fn(() => ({
          set: vi.fn(() => ({
            where: vi.fn(() => ({
              run: vi.fn()
            }))
          }))
        }))
      })
    ),
    update: vi.fn(() => ({
      set: vi.fn(() => ({
        where: vi.fn(() => ({
          run: vi.fn()
        }))
      }))
    })),
    insert: vi.fn(() => ({
      values: vi.fn(() => ({
        run: vi.fn()
      }))
    }))
  }
}))

import { JobQueue } from './job-queue'

describe('JobQueue', () => {
  let queue: JobQueue

  beforeEach(() => {
    vi.clearAllMocks()
    queue = new JobQueue()
  })

  describe('registerHandler', () => {
    it('stores handler by type', () => {
      const handler = vi.fn()
      queue.registerHandler('test-job', handler)
      expect(queue['handlers'].get('test-job')).toBe(handler)
    })
  })

  describe('enqueue', () => {
    it('creates a job with default values', async () => {
      const id = await queue.enqueue({
        type: 'test-job',
        payload: { foo: 'bar' }
      })
      expect(id).toBeDefined()
      expect(typeof id).toBe('string')
    })

    it('accepts custom maxAttempts and runAt', async () => {
      const future = Date.now() + 60000
      const id = await queue.enqueue({
        type: 'test-job',
        payload: { foo: 'bar' },
        maxAttempts: 5,
        runAt: future
      })
      expect(id).toBeDefined()
    })

    it('rejects invalid job data via zod', async () => {
      await expect(
        queue.enqueue({
          type: '',
          payload: 'not-json'
        } as any)
      ).rejects.toThrow()
    })
  })

  describe('start/stop', () => {
    it('starts polling', () => {
      queue.start(1000)
      expect(queue['isPolling']).toBe(true)
      expect(queue['pollInterval']).not.toBeNull()
    })

    it('stops polling', () => {
      queue.start(1000)
      queue.stop()
      expect(queue['isPolling']).toBe(false)
      expect(queue['pollInterval']).toBeNull()
    })

    it('does not start twice', () => {
      queue.start(1000)
      const firstInterval = queue['pollInterval']
      queue.start(1000)
      expect(queue['pollInterval']).toBe(firstInterval)
    })
  })

  describe('recoverStaleLocks', () => {
    it('recovers stale locks without throwing', async () => {
      await expect(queue.recoverStaleLocks()).resolves.toBeUndefined()
    })
  })
})
