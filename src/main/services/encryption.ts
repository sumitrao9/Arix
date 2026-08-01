import { safeStorage } from 'electron'

export class EncryptionService {
  /**
   * Encrypts a plaintext string using Electron's native safeStorage.
   * Throws an error if encryption is not available.
   */
  static encrypt(plaintext: string): string {
    if (!safeStorage || !safeStorage.isEncryptionAvailable()) {
      throw new Error(
        'OS-level credential encryption (safeStorage) is unavailable in this environment.'
      )
    }
    const encryptedBuffer = safeStorage.encryptString(plaintext)
    return encryptedBuffer.toString('base64')
  }

  /**
   * Decrypts a base64 encoded ciphertext string using Electron's native safeStorage.
   * Throws an error if decryption fails or is unavailable.
   */
  static decrypt(ciphertextBase64: string): string {
    if (!safeStorage || !safeStorage.isEncryptionAvailable()) {
      throw new Error(
        'OS-level credential decryption (safeStorage) is unavailable. Cannot decrypt stored secrets.'
      )
    }
    try {
      const buffer = Buffer.from(ciphertextBase64, 'base64')
      return safeStorage.decryptString(buffer)
    } catch (error) {
      throw new Error(
        `Failed to decrypt credential payload: ${error instanceof Error ? error.message : String(error)}`
      )
    }
  }
}
