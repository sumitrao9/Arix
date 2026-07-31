import { safeStorage } from 'electron'
import * as crypto from 'crypto'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

const PIN_STORE_KEY = 'app-lock-pin-encrypted'

function hashPin(pin: string): string {
  const hash1 = crypto.createHash('sha256').update(pin).digest('hex')
  return crypto.createHash('sha256').update(hash1).digest('hex')
}

export class AppLockService {
  static isEncryptionAvailable(): boolean {
    return safeStorage.isEncryptionAvailable()
  }

  static isEnabled(): boolean {
    return store.has(PIN_STORE_KEY)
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

      const hashed = hashPin(pin)
      const encryptedBuffer = safeStorage.encryptString(hashed)
      // Store as hex representation
      store.set(PIN_STORE_KEY, encryptedBuffer.toString('hex'))
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message || 'Encryption failed' }
    }
  }

  static validate(pin: string): { success: boolean; error?: string } {
    try {
      if (!this.isEnabled()) {
        return { success: false, error: 'App lock is not enabled' }
      }

      const storedHex = store.get(PIN_STORE_KEY) as string
      if (!storedHex) {
        return { success: false, error: 'Stored PIN not found' }
      }

      if (!safeStorage.isEncryptionAvailable()) {
        return { success: false, error: 'OS-level encryption is not available' }
      }

      const encryptedBuffer = Buffer.from(storedHex, 'hex')
      const storedHash = safeStorage.decryptString(encryptedBuffer)
      const inputHash = hashPin(pin)

      if (storedHash === inputHash) {
        return { success: true }
      } else {
        return { success: false, error: 'Incorrect PIN' }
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
    return { success: true }
  }
}
