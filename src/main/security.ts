import { app } from 'electron'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import * as dns from 'dns'

const ALLOWED_BASES = [
  () => path.resolve(app.getPath('userData')),
  () => path.resolve(os.homedir())
]

function pathIsUnder(resolvedBase: string, resolvedTarget: string): boolean {
  const relative = path.relative(resolvedBase, resolvedTarget)
  return !relative.startsWith('..')
}

export function isSafePath(targetPath: string): boolean {
  if (!targetPath || targetPath.includes('\0')) return false

  const resolved = path.resolve(targetPath)

  for (const getBase of ALLOWED_BASES) {
    const basePath = getBase()
    let realBase: string
    try {
      realBase = fs.realpathSync(basePath)
    } catch {
      realBase = basePath
    }

    try {
      const realTarget = fs.realpathSync(resolved)
      if (pathIsUnder(realBase, realTarget)) return true
    } catch {
      if (pathIsUnder(realBase, resolved)) return true
    }
  }

  return false
}

// --- SSRF protection -------------------------------------------------------

function ipV4ToLong(ip: string): number | null {
  const parts = ip.split('.')
  if (parts.length !== 4) return null
  let result = 0
  for (const part of parts) {
    const n = Number(part)
    if (!Number.isInteger(n) || n < 0 || n > 255) return null
    result = (result << 8) | n
  }
  return result >>> 0
}

// Inclusive [start, end] ranges (IPv4) that are never valid outbound targets.
const BLOCKED_IPV4_RANGES: Array<[number, number]> = [
  [0x00000000, 0x00ffffff], // 0.0.0.0/8
  [0x0a000000, 0x0affffff], // 10.0.0.0/8
  [0x64400000, 0x647fffff], // 100.64.0.0/10 (CGNAT)
  [0x7f000000, 0x7fffffff], // 127.0.0.0/8 (loopback)
  [0xa9fe0000, 0xa9feffff], // 169.254.0.0/16 (link-local)
  [0xac100000, 0xac1fffff], // 172.16.0.0/12
  [0xc0000000, 0xc00000ff], // 192.0.0.0/24
  [0xc0a80000, 0xc0a8ffff], // 192.168.0.0/16
  [0xc6120000, 0xc613ffff], // 198.18.0.0/15 (benchmarking)
  [0xe0000000, 0xefffffff], // 224.0.0.0/4 (multicast)
  [0xf0000000, 0xffffffff] // 240.0.0.0/4 (reserved)
]

function isPrivateOrReservedIp(address: string): boolean {
  if (address.includes(':')) {
    // Block IPv6 by default except globally-routable ranges. Conservatively
    // block link-local/unique-local/loopback.
    const lower = address.toLowerCase()
    if (lower === '::1') return true
    if (lower.startsWith('fe80')) return true
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true
    if (lower.startsWith('::')) return true
    return false
  }
  const long = ipV4ToLong(address)
  if (long === null) return true // unparseable -> block
  for (const [start, end] of BLOCKED_IPV4_RANGES) {
    if (long >= start && long <= end) return true
  }
  return false
}

/**
 * Validates that an outbound URL is safe to fetch — blocks non-http(s)
 * protocols and resolves the hostname to ensure it does not point at a
 * private / reserved / loopback address (SSRF protection).
 */
export async function isUrlSafe(url: string): Promise<boolean> {
  if (!url || typeof url !== 'string') return false
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false
  const hostname = parsed.hostname
  if (!hostname) return false
  // IP-literal hostname: check directly.
  if (ipV4ToLong(hostname) !== null || hostname.includes(':')) {
    return !isPrivateOrReservedIp(hostname)
  }
  try {
    const addresses = await dns.promises.lookup(hostname, { all: true })
    if (!addresses.length) return false
    return !addresses.some((a) => isPrivateOrReservedIp(a.address))
  } catch {
    return false
  }
}
