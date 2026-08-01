import { safeStorage } from 'electron'
import * as crypto from 'crypto'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

const PIN_STORE_KEY = 'app-lock-pin-encrypted'
const PIN_SALT_KEY = 'app-lock-pin-salt'
const LOCKOUT_KEY = 'app-lock-lockout'
const MAX_ATTEMPTS = 3
const LOCKOUT_DURATION_MS = 5 * 60 * 1000 // 5 minutes
const PBKDF2_ITERATIONS = 100000
const KEY_LENGTH = 32

function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex')
}

function deriveKey(pin: string, salt: string): Buffer {
  return crypto.pbkdf2Sync(pin, salt, PBKDF2_ITERATIONS, KEY_LENGTH, 'sha256')
}

export class AppLockService {
  static isEncryptionAvailable(): boolean {
    return safeStorage.isEncryptionAvailable()
  }

  static isEnabled(): boolean {
    return store.has(PIN_STORE_KEY)
  }

  static isLockedOut(): boolean {
    const lockout = store.get(LOCKOUT_KEY) as { until: number; attempts: number } | undefined
    if (!lockout) return false
    if (Date.now() < lockout.until) {
      return true
    }
    store.delete(LOCKOUT_KEY)
    return false
  }

  static getRemainingLockoutMs(): number {
    const lockout = store.get(LOCKOUT_KEY) as { until: number; attempts: number } | undefined
    if (!lockout) return 0
    const remaining = lockout.until - Date.now()
    return remaining > 0 ? remaining : 0
  }

  static setup(pin: string): { success: boolean; error?: string } {
    try {
      if (!pin || typeof pin !== 'string' || pin.length < 4 || pin.length > 6) {
        return { success: false, error: 'PIN must be 4-6 digits' }
      }

      if (!/^\d+$/.test(pin)) {
        return { success: false, error: 'PIN must contain only numbers' }
      }

      if (!safeStorage.isEncryptionAvailable()) {
        return { success: false, error: 'OS-level encryption is not available' }
      }

      const salt = generateSalt()
      const key = deriveKey(pin, salt)
      const encryptedBuffer = safeStorage.encryptString(key.toString('hex'))
      store.set(PIN_STORE_KEY, encryptedBuffer.toString('hex'))
      store.set(PIN_SALT_KEY, salt)
      store.delete(LOCKOUT_KEY)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message || 'Encryption failed' }
    }
  }

  static validate(pin: string): { success: boolean; error?: string; lockoutRemainingMs?: number } {
    try {
      if (!this.isEnabled()) {
        return { success: false, error: 'App lock is not enabled' }
      }

      if (this.isLockedOut()) {
        return {
          success: false,
          error: 'Too many failed attempts. Try again later.',
          lockoutRemainingMs: this.getRemainingLockoutMs()
        }
      }

      const storedHex = store.get(PIN_STORE_KEY) as string
      const salt = store.get(PIN_SALT_KEY) as string
      if (!storedHex || !salt) {
        return { success: false, error: 'Stored PIN not found' }
      }

      if (!safeStorage.isEncryptionAvailable()) {
        return { success: false, error: 'OS-level encryption is not available' }
      }

      const encryptedBuffer = Buffer.from(storedHex, 'hex')
      const storedKeyHex = safeStorage.decryptString(encryptedBuffer)
      const inputKey = deriveKey(pin, salt)

      if (storedKeyHex === inputKey.toString('hex')) {
        store.delete(LOCKOUT_KEY)
        return { success: true }
      }

      const lockout = (store.get(LOCKOUT_KEY) as
        { until: number; attempts: number } | undefined) || {
        until: 0,
        attempts: 0
      }
      lockout.attempts += 1
      if (lockout.attempts >= MAX_ATTEMPTS) {
        lockout.until = Date.now() + LOCKOUT_DURATION_MS
        lockout.attempts = 0
      }
      store.set(LOCKOUT_KEY, lockout)

      return {
        success: false,
        error: `Incorrect PIN. ${MAX_ATTEMPTS - lockout.attempts} attempts remaining before lockout.`,
        lockoutRemainingMs: lockout.until > Date.now() ? lockout.until - Date.now() : 0
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Decryption failed' }
    }
  }

  static disable(pin: string): { success: boolean; error?: string } {
    const val = this.validate(pin)
    if (!val.success) {
      return val
    }
    store.delete(PIN_STORE_KEY)
    store.delete(PIN_SALT_KEY)
    store.delete(LOCKOUT_KEY)
    return { success: true }
  }
}
