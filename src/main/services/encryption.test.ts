import { describe, it, expect } from 'vitest'
import { EncryptionService } from '../services/encryption'

describe('EncryptionService', () => {
  it('encrypts and decrypts a string', () => {
    const plaintext = 'my-secret-api-key-12345'
    const encrypted = EncryptionService.encrypt(plaintext)
    expect(encrypted).not.toBe(plaintext)
    expect(encrypted).not.toContain('my-secret')

    const decrypted = EncryptionService.decrypt(encrypted)
    expect(decrypted).toBe(plaintext)
  })

  it('returns null for invalid encrypted payload', () => {
    expect(EncryptionService.decrypt('not-valid-encrypted-data')).toBeNull()
  })

  it('handles empty string', () => {
    const encrypted = EncryptionService.encrypt('')
    expect(encrypted).toBe('')
    expect(EncryptionService.decrypt('')).toBe('')
  })
})
