import { describe, it, expect, vi } from 'vitest'

vi.mock('electron', () => ({
  app: {
    getPath: () => 'C:\\Users\\SY\\AppData\\Roaming\\arix'
  }
}))

import { isSafePath } from './security'

describe('isSafePath', () => {
  it('allows paths within userData', () => {
    const base = 'C:\\Users\\SY\\AppData\\Roaming\\arix'
    const safe = `${base}\\notes\\test.md`
    expect(isSafePath(safe)).toBe(true)
  })

  it('blocks path traversal outside userData', () => {
    const base = 'C:\\Users\\SY\\AppData\\Roaming\\arix'
    const traversal = `${base}\\..\\..\\..\\Windows\\System32\\cmd.exe`
    expect(isSafePath(traversal)).toBe(false)
  })

  it('blocks absolute paths outside userData', () => {
    const outside = 'C:\\Windows\\System32\\cmd.exe'
    expect(isSafePath(outside)).toBe(false)
  })

  it('blocks null bytes', () => {
    expect(isSafePath('C:\\Users\\SY\\test\0evil')).toBe(false)
  })

  it('blocks empty paths', () => {
    expect(isSafePath('')).toBe(false)
  })
})
