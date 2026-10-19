export class BackendError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500,
    public details?: Record<string, any>
  ) {
    super(message)
    this.name = 'BackendError'
  }
}

export class ValidationError extends BackendError {
  constructor(message: string, details?: Record<string, any>) {
    super('VALIDATION_ERROR', message, 400, details)
    this.name = 'ValidationError'
  }
}

export class NotFoundError extends BackendError {
  constructor(resource: string, id?: string) {
    super('NOT_FOUND', id ? `${resource} with id ${id} not found` : `${resource} not found`, 404)
    this.name = 'NotFoundError'
  }
}

export class ForbiddenError extends BackendError {
  constructor(message: string = 'Insufficient permissions') {
    super('FORBIDDEN', message, 403)
    this.name = 'ForbiddenError'
  }
}

export class RateLimitError extends BackendError {
  constructor(retryAfterMs: number) {
    super('RATE_LIMIT_EXCEEDED', 'Too many requests', 429, { retryAfterMs })
    this.name = 'RateLimitError'
  }
}

export class ConflictError extends BackendError {
  constructor(message: string) {
    super('CONFLICT', message, 409)
    this.name = 'ConflictError'
  }
}
