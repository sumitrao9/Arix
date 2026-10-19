import {
  BackendError,
  ValidationError,
  NotFoundError,
  ForbiddenError,
  RateLimitError,
  ConflictError
} from './errors'

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  code?: string
  field?: string
  details?: Record<string, any>
  meta?: {
    requestId: string
    timestamp: number
    durationMs: number
  }
}

export function successResponse<T>(
  data: T,
  meta?: { requestId?: string; durationMs?: number }
): ApiResponse<T> {
  return {
    success: true,
    data,
    meta: {
      requestId: meta?.requestId || `req-${Date.now()}`,
      timestamp: Date.now(),
      durationMs: meta?.durationMs || 0
    }
  }
}

export function errorResponse(
  error: BackendError | Error,
  meta?: { requestId?: string; durationMs?: number }
): ApiResponse {
  if (error instanceof BackendError) {
    return {
      success: false,
      error: error.message,
      code: error.code,
      details: error.details,
      meta: {
        requestId: meta?.requestId || `req-${Date.now()}`,
        timestamp: Date.now(),
        durationMs: meta?.durationMs || 0
      }
    }
  }
  return {
    success: false,
    error: error.message || 'Unknown error',
    code: 'INTERNAL_ERROR',
    meta: {
      requestId: meta?.requestId || `req-${Date.now()}`,
      timestamp: Date.now(),
      durationMs: meta?.durationMs || 0
    }
  }
}

export function validationErrorResponse(
  message: string,
  field?: string,
  details?: Record<string, any>,
  meta?: { requestId?: string; durationMs?: number }
): ApiResponse {
  const error = new ValidationError(message, details)
  if (field) {
    error.details = { ...error.details, field }
  }
  return errorResponse(error, meta)
}

export function notFoundResponse(
  resource: string,
  id?: string,
  meta?: { requestId?: string; durationMs?: number }
): ApiResponse {
  return errorResponse(new NotFoundError(resource, id), meta)
}

export function forbiddenResponse(
  message?: string,
  meta?: { requestId?: string; durationMs?: number }
): ApiResponse {
  return errorResponse(new ForbiddenError(message), meta)
}

export function rateLimitResponse(
  retryAfterMs: number,
  meta?: { requestId?: string; durationMs?: number }
): ApiResponse {
  return errorResponse(new RateLimitError(retryAfterMs), meta)
}

export function conflictResponse(
  message: string,
  meta?: { requestId?: string; durationMs?: number }
): ApiResponse {
  return errorResponse(new ConflictError(message), meta)
}
