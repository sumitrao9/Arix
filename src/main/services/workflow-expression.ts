import { Parser } from 'expr-eval'

const parser = new Parser()

export function evaluateCondition(expr: string, ctx: Record<string, any>): boolean {
  if (!expr) return false
  try {
    const sanitized = expr
      .replace(/\{lead\.businessName\}/g, sanitizeValue(ctx.lead?.businessName))
      .replace(/\{lead\.email\}/g, sanitizeValue(ctx.lead?.email))
      .replace(/\{lead\.category\}/g, sanitizeValue(ctx.lead?.category))
      .replace(/\{lead\.status\}/g, sanitizeValue(ctx.lead?.status))
      .replace(/\{lead\.score\}/g, sanitizeValue(ctx.lead?.enrichmentScore ?? 0))
      .replace(/\{lead\.priority\}/g, sanitizeValue(ctx.lead?.priority ?? 'B'))
      .replace(/\{variables\.(\w+)\}/g, (_, key) => sanitizeValue(ctx.variables?.[key] ?? ''))
      .replace(/\{payload\.(\w+)\}/g, (_, key) => sanitizeValue(ctx.payload?.[key] ?? ''))
    const result = parser.evaluate(sanitized)
    return Boolean(result)
  } catch {
    return false
  }
}

export function evaluateExpression(expr: string, ctx: Record<string, any>): any {
  if (!expr) return ''
  try {
    const sanitized = expr
      .replace(/\{lead\.businessName\}/g, sanitizeValue(ctx.lead?.businessName))
      .replace(/\{lead\.email\}/g, sanitizeValue(ctx.lead?.email))
      .replace(/\{lead\.category\}/g, sanitizeValue(ctx.lead?.category))
      .replace(/\{variables\.(\w+)\}/g, (_, key) => sanitizeValue(ctx.variables?.[key] ?? ''))
      .replace(/\{payload\.(\w+)\}/g, (_, key) => sanitizeValue(ctx.payload?.[key] ?? ''))
    return parser.evaluate(sanitized)
  } catch {
    return ''
  }
}

function sanitizeValue(val: any): string {
  if (val === null || val === undefined) return ''
  if (typeof val === 'number') return String(val)
  if (typeof val === 'boolean') return val ? 'true' : 'false'
  const str = String(val)
  return str.replace(/[^\w\s\-_.]/g, '')
}