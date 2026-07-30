// src/main/appLock.js
//
// App lock with PIN storage using Electron safeStorage.

const crypto = require('crypto')
const { safeStorage } = require('electron')
const { auditLog } = require('./auditLog')

const LOCK_KEY = 'app-lock-pin'

/**
 * Set up app lock with a PIN.
 * @param {string} pin - 4-6 digit PIN
 * @returns {Object} Setup result
 */
function setupAppLock(pin) {
  try {
    if (!pin || typeof pin !== 'string') {
      return { ok: false, error: 'Invalid PIN' }
    }

    const numPin = parseInt(pin)
    if (isNaN(numPin) || pin.length < 4 || pin.length > 6) {
      return { ok: false, error: 'PIN must be 4-6 digits' }
    }

    // Hash the PIN (double sha256 for security)
    const hashedPin = hashPin(pin)

    // Store encrypted hash using Electron's safeStorage
    try {
      const encrypted = safeStorage.encryptString(hashedPin)
      // Note: In a production app, store this to a secure config file
      // For now, we store it in memory
      global.appLockPin = encrypted

      auditLog('applock_setup', 'system', {})

      return { ok: true, message: 'App lock enabled' }
    } catch (err) {
      return { ok: false, error: 'Failed to encrypt PIN' }
    }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Verify app lock PIN.
 * @param {string} pin - PIN to verify
 * @returns {Object} Verification result
 */
function verifyAppLock(pin) {
  try {
    if (!global.appLockPin) {
      return { ok: false, error: 'App lock not configured' }
    }

    if (!pin || typeof pin !== 'string') {
      return { ok: false, error: 'Invalid PIN' }
    }

    // Decrypt stored hash
    let storedHash
    try {
      storedHash = safeStorage.decryptString(global.appLockPin)
    } catch (err) {
      return { ok: false, error: 'Failed to decrypt PIN' }
    }

    // Hash input PIN and compare
    const inputHash = hashPin(pin)
    const match = inputHash === storedHash

    if (!match) {
      return { ok: false, error: 'Incorrect PIN' }
    }

    return { ok: true, message: 'Unlocked' }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Disable app lock.
 * @param {string} currentPin - Current PIN for verification
 * @returns {Object} Result
 */
function disableAppLock(currentPin) {
  try {
    // Verify current PIN first
    const verified = verifyAppLock(currentPin)
    if (!verified.ok) {
      return verified
    }

    global.appLockPin = null
    auditLog('applock_disabled', 'system', {})
    return { ok: true, message: 'App lock disabled' }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Change app lock PIN.
 * @param {string} currentPin - Current PIN
 * @param {string} newPin - New PIN
 * @returns {Object} Result
 */
function changeAppLockPin(currentPin, newPin) {
  try {
    // Verify current PIN first
    const verified = verifyAppLock(currentPin)
    if (!verified.ok) {
      return verified
    }

    // Set up with new PIN
    const result = setupAppLock(newPin)
    if (result.ok) {
      auditLog('applock_changed', 'system', {})
    }
    return result
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Check if app lock is enabled.
 * @returns {boolean} Lock status
 */
function isAppLockEnabled() {
  return !!global.appLockPin
}

/**
 * Hash PIN using double SHA256.
 * @param {string} pin - PIN to hash
 * @returns {string} Hashed PIN
 */
function hashPin(pin) {
  const hash1 = crypto.createHash('sha256').update(pin).digest('hex')
  return crypto.createHash('sha256').update(hash1).digest('hex')
}

module.exports = {
  setupAppLock,
  verifyAppLock,
  disableAppLock,
  changeAppLockPin,
  isAppLockEnabled
}
