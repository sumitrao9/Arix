import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface RetryPolicy {
  id: string
  name: string
  maxRetries: number
  baseDelay: number
  maxDelay: number
  backoffStrategy: 'linear' | 'exponential' | 'fixed'
  circuitBreakerEnabled: boolean
  circuitBreakerThreshold: number
  status: 'active' | 'paused' | 'error'
  createdAt: number
  updatedAt: number
}

const KEY = 'retryPolicies.policies'

export function getRetryPolicies(): RetryPolicy[] {
  return (store.get(KEY) as RetryPolicy[]) || []
}

export function createRetryPolicy(options: {
  name: string
  maxRetries?: number
  baseDelay?: number
  maxDelay?: number
  backoffStrategy?: RetryPolicy['backoffStrategy']
  circuitBreakerEnabled?: boolean
  circuitBreakerThreshold?: number
}): RetryPolicy {
  const now = Date.now()
  const policy: RetryPolicy = {
    id: `retry-${now}-${Math.random().toString(36).slice(2, 9)}`,
    name: options.name,
    maxRetries: options.maxRetries ?? 3,
    baseDelay: options.baseDelay ?? 1000,
    maxDelay: options.maxDelay ?? 30000,
    backoffStrategy: options.backoffStrategy ?? 'exponential',
    circuitBreakerEnabled: options.circuitBreakerEnabled ?? true,
    circuitBreakerThreshold: options.circuitBreakerThreshold ?? 5,
    status: 'active',
    createdAt: now,
    updatedAt: now
  }
  const policies = getRetryPolicies()
  policies.unshift(policy)
  store.set(KEY, policies)
  return policy
}

export function updateRetryPolicy(id: string, updates: Partial<RetryPolicy>): RetryPolicy | null {
  const policies = getRetryPolicies()
  const idx = policies.findIndex((p) => p.id === id)
  if (idx === -1) return null
  policies[idx] = { ...policies[idx], ...updates, updatedAt: Date.now() }
  store.set(KEY, policies)
  return policies[idx]
}

export function deleteRetryPolicy(id: string): boolean {
  const policies = getRetryPolicies()
  const next = policies.filter((p) => p.id !== id)
  if (next.length === policies.length) return false
  store.set(KEY, next)
  return true
}
