import { describe, it, expect, vi } from 'vitest'
import * as path from 'path'
import * as os from 'os'

// userData is placed in the OS temp dir so the path-traversal cases are
// platform-neutral: the temp dir is never under $HOME on macOS/Linux and on
// Windows it is under the user profile (like the real app).
vi.mock('electron', () => ({
  app: {
    getPath: () => require('path').join(require('os').tmpdir(), 'arix-test-userdata')
  }
}))

vi.mock('dns', () => ({
  promises: {
    lookup: vi.fn(async (hostname: string) => {
      if (hostname === 'localhost') return [{ address: '127.0.0.1', family: 4 }]
      if (hostname === 'private.local') return [{ address: '192.168.1.1', family: 4 }]
      if (hostname === 'metadata.internal') return [{ address: '169.254.169.254', family: 4 }]
      if (hostname === 'public.com') return [{ address: '93.184.216.34', family: 4 }]
      return [{ address: '93.184.216.34', family: 4 }]
    })
  }
}))

import { isSafePath, isUrlSafe } from './security'

describe('isSafePath', () => {
  const userData = path.join(os.tmpdir(), 'arix-test-userdata')
  const home = os.homedir()

  it('allows paths within userData', () => {
    expect(isSafePath(path.join(userData, 'notes', 'test.md'))).toBe(true)
  })

  it('allows paths within the home directory', () => {
    expect(isSafePath(path.join(home, 'Documents', 'project'))).toBe(true)
  })

  it('allows the home directory itself', () => {
    expect(isSafePath(home)).toBe(true)
  })

  it('allows paths under home but outside userData', () => {
    expect(isSafePath(path.join(home, 'AppData', 'Local', 'Temp', 'evil.txt'))).toBe(true)
  })

  it('blocks path traversal escaping userData', () => {
    const escape = path.join(userData, '..', '..', '..', '..', '..', 'escaped.txt')
    expect(isSafePath(escape)).toBe(false)
  })

  it('blocks paths outside both userData and home', () => {
    // Climb above $HOME (-> filesystem root) and drop a file there.
    const outside = path.resolve(path.join(home, '..', '..', 'outside.txt'))
    expect(isSafePath(outside)).toBe(false)
  })

  it('blocks null bytes', () => {
    expect(isSafePath(path.join(home, 'test\0evil'))).toBe(false)
  })

  it('blocks empty paths', () => {
    expect(isSafePath('')).toBe(false)
  })
})

describe('isUrlSafe (SSRF guard)', () => {
  it('allows public http(s) URLs', async () => {
    expect(await isUrlSafe('https://public.com/api')).toBe(true)
    expect(await isUrlSafe('http://public.com')).toBe(true)
  })

  it('blocks non-http(s) protocols', async () => {
    expect(await isUrlSafe('ftp://public.com')).toBe(false)
    expect(await isUrlSafe('file:///etc/passwd')).toBe(false)
  })

  it('blocks invalid URLs', async () => {
    expect(await isUrlSafe('not-a-url')).toBe(false)
    expect(await isUrlSafe('')).toBe(false)
  })

  it('blocks loopback / localhost', async () => {
    expect(await isUrlSafe('http://localhost:3000')).toBe(false)
    expect(await isUrlSafe('http://127.0.0.1')).toBe(false)
  })

  it('blocks private IP ranges', async () => {
    expect(await isUrlSafe('http://192.168.1.1')).toBe(false)
    expect(await isUrlSafe('http://10.0.0.1/admin')).toBe(false)
    expect(await isUrlSafe('http://private.local')).toBe(false)
  })

  it('blocks cloud metadata endpoints', async () => {
    expect(await isUrlSafe('http://169.254.169.254/latest/meta-data')).toBe(false)
  })

  it('blocks IP-literal private addresses', async () => {
    expect(await isUrlSafe('http://172.16.0.1')).toBe(false)
  })
})
