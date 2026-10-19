export { getContainer, setContainerValues } from './container'
export {
  BackendError,
  ValidationError,
  NotFoundError,
  ForbiddenError,
  RateLimitError,
  ConflictError
} from './errors'
export {
  successResponse,
  errorResponse,
  validationErrorResponse,
  notFoundResponse,
  forbiddenResponse,
  rateLimitResponse,
  conflictResponse
} from './responses'
export type { ApiResponse } from './responses'
export {
  validateString,
  validateNumber,
  validateEmail,
  validateUrl,
  validateEnum,
  validateSchema
} from './validation'
export type { ValidationResult } from './validation'
export {
  withLogging,
  withErrorHandling,
  withValidation,
  wrapHandler,
  registerWithMiddleware,
  getMainWindow,
  sendToRenderer
} from './middleware'
export type { MiddlewareContext, NextFn } from './middleware'
export { authMiddleware, rbacMiddleware } from './auth'
export type { AuthContext } from './auth'
export { rateLimit } from './rate-limiter'
export type { RateLimitOptions } from './rate-limiter'
export { metrics } from './metrics'
export type { MetricEntry } from './metrics'
export { logger } from './logger'
export type { LogContext } from './logger'
export { runHealthChecks } from './health'
export type { HealthStatus } from './health'
export {
  addRoute,
  getRoute,
  getAllRoutes,
  registerRoutes,
  registerParameterizedRoute
} from './router'
export type { RouteDefinition, RouteContext } from './router'
export { runMigrations, getAppliedMigrations } from './migrations'
export { withTransaction, batchInsert } from './transactions'
export { cache } from './cache'
export { store, getStore } from './store'
export { audit } from './audit'
export type { AuditEntry } from './audit'
export { initializeBackend } from './init'
export { registerShutdownHook, gracefulShutdown, setupShutdownHandlers } from './shutdown'
export { withTimeout } from './timeout'
export type { TimeoutError } from './timeout'
export {
  startAutomationScheduler,
  stopAutomationScheduler,
  registerCheck
} from './automation-scheduler'
export type { ScheduledCheck } from './automation-scheduler'
