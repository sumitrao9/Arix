import simpleGit from 'simple-git'
import { safeStorage } from 'electron'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export class GitService {
  static getCredentials() {
    const username = (store.get('git_username') as string) || ''
    const encryptedToken = (store.get('git_token') as string) || ''
    let token = ''
    if (encryptedToken && safeStorage.isEncryptionAvailable()) {
      try {
        token = safeStorage.decryptString(Buffer.from(encryptedToken, 'hex'))
      } catch (e) {
        console.error('Failed to decrypt token:', e)
      }
    } else {
      token = encryptedToken
    }
    return { username, token }
  }

  static saveCredentials(username: string, token: string) {
    store.set('git_username', username)
    if (safeStorage.isEncryptionAvailable() && token) {
      const encrypted = safeStorage.encryptString(token).toString('hex')
      store.set('git_token', encrypted)
    } else {
      store.set('git_token', token)
    }
  }

  static async getStatus() {
    const git = simpleGit()
    const status = await git.status()
    return JSON.parse(JSON.stringify(status))
  }

  static async getLog() {
    const git = simpleGit()
    const log = await git.log({ max: 20 })
    return JSON.parse(JSON.stringify(log))
  }

  static async commitAndPush(message: string) {
    const git = simpleGit()
    const { username, token } = this.getCredentials()

    await git.add('.')
    await git.commit(message)

    if (username && token) {
      const remotes = await git.getRemotes(true)
      const origin = remotes.find((r) => r.name === 'origin')
      if (origin && origin.refs.push) {
        let pushUrl = origin.refs.push
        if (pushUrl.startsWith('https://')) {
          const urlWithoutProto = pushUrl.substring(8)
          const cleanUrl = urlWithoutProto.includes('@')
            ? urlWithoutProto.split('@')[1]
            : urlWithoutProto
          pushUrl = `https://${encodeURIComponent(username)}:${encodeURIComponent(token)}@${cleanUrl}`
        }
        await git.push(pushUrl, 'master')
        return { success: true }
      }
    }

    await git.push('origin', 'master')
    return { success: true }
  }
}
