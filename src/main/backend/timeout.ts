export class TimeoutError extends Error {
  constructor(public timeoutMs: number) {
    super(`Operation timed out after ${timeoutMs}ms`)
    this.name = 'TimeoutError'
  }
}

export function withTimeout(timeoutMs: number) {
  return async (_ctx: any, next: () => Promise<any>) => {
    const timer = setTimeout(() => {
      throw new TimeoutError(timeoutMs)
    }, timeoutMs)

    try {
      return await Promise.race([
        next(),
        new Promise((_, reject) => setTimeout(() => reject(new TimeoutError(timeoutMs)), timeoutMs))
      ])
    } finally {
      clearTimeout(timer)
    }
  }
}
