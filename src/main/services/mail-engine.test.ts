import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../db/client', () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          get: vi.fn(() => null)
        }))
      }))
    })),
    update: vi.fn(() => ({
      set: vi.fn(() => ({
        where: vi.fn(() => ({
          run: vi.fn()
        }))
      }))
    })),
    insert: vi.fn(() => ({
      values: vi.fn(() => ({
        onConflictDoUpdate: vi.fn(() => ({
          run: vi.fn()
        })),
        run: vi.fn()
      }))
    }))
  }
}))

const mockGetAccountRaw = vi.fn(() => ({
  id: 'acc-1',
  email: 'test@example.com',
  dailySendDate: '',
  dailySendCount: 0,
  status: 'active'
}))

const mockGetProvider = vi.fn(() => ({
  sendMail: vi.fn(() => ({ ok: true, messageId: 'msg-123' }))
}))

vi.mock('./email-account-manager', () => ({
  EmailAccountManager: class MockEmailAccountManager {
    getAccountRaw = mockGetAccountRaw
    getProvider = mockGetProvider
  }
}))

import { MailEngine } from './mail-engine'

describe('MailEngine', () => {
  let engine: MailEngine

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetAccountRaw.mockReturnValue({
      id: 'acc-1',
      email: 'test@example.com',
      dailySendDate: '',
      dailySendCount: 0,
      status: 'active'
    })
    mockGetProvider.mockReturnValue({
      sendMail: vi.fn(() => ({ ok: true, messageId: 'msg-123' }))
    })
    engine = new MailEngine()
  })

  describe('send', () => {
    it('returns error when account not found', async () => {
      mockGetAccountRaw.mockReturnValueOnce(null as any)
      const result = await engine.send('acc-missing', {
        to: 'lead@example.com',
        subject: 'Test',
        body: 'Body'
      })
      expect(result.ok).toBe(false)
      expect(result.error).toBe('Email account not found')
    })

    it('blocks blacklisted recipients', async () => {
      const { db } = await import('../db/client')
      vi.mocked(db.select).mockReturnValueOnce({
        from: vi.fn(() => ({
          where: vi.fn(() => ({
            get: vi.fn(() => ({ matchType: 'email', value: 'lead@example.com', reason: 'Test' }))
          }))
        }))
      } as any)
      const result = await engine.send('acc-1', {
        to: 'lead@example.com',
        subject: 'Test',
        body: 'Body'
      })
      expect(result.ok).toBe(false)
      expect(result.blacklisted).toBe(true)
      expect(result.error).toContain('do-not-contact list')
    })

    it('blocks daily limit exceeded', async () => {
      const today = new Date().toISOString().slice(0, 10)
      const customManager = {
        getAccountRaw: vi.fn(() => ({
          id: 'acc-1',
          email: 'test@example.com',
          dailySendDate: today,
          dailySendCount: 1000,
          status: 'active',
          createdAt: Date.now() - 86400000
        })),
        getProvider: vi.fn(() => null)
      } as any
      const limitEngine = new MailEngine({ accountManager: customManager })
      const result = await limitEngine.send('acc-1', {
        to: 'lead@example.com',
        subject: 'Test',
        body: 'Body'
      })
      expect(result.ok).toBe(false)
      expect(result.limitReached).toBe(true)
      expect(result.error).toContain('Daily send limit reached')
    })

    it('sends successfully through provider', async () => {
      const result = await engine.send('acc-1', {
        to: 'lead@example.com',
        subject: 'Test',
        body: 'Body'
      })
      expect(result.ok).toBe(true)
      expect(result.messageId).toBe('msg-123')
    })

    it('returns error when provider missing', async () => {
      mockGetProvider.mockReturnValueOnce(null as any)
      const noProviderEngine = new MailEngine()
      const result = await noProviderEngine.send('acc-1', {
        to: 'lead@example.com',
        subject: 'Test',
        body: 'Body'
      })
      expect(result.ok).toBe(false)
      expect(result.error).toBe('Could not load provider/credentials for this account')
    })
  })
})
