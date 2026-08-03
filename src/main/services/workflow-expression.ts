import { Parser } from 'expr-eval'

const parser = new Parser({
  // Disallow function calls and member access to prevent code injection via
  // user-controlled workflow expressions (e.g. constructor, __proto__, etc.)
  functions: {},
  unaryOps: { '-': (a: number) => -a, '+': (a: number) => a },
  binaryOps: {
    '+': (a: number, b: number) => a + b,
    '-': (a: number, b: number) => a - b,
    '*': (a: number, b: number) => a * b,
    '/': (a: number, b: number) => a / b,
    '%': (a: number, b: number) => a % b,
    '^': (a: number, b: number) => Math.pow(a, b),
    '==': (a: any, b: any) => a === b,
    '!=': (a: any, b: any) => a !== b,
    '>': (a: number, b: number) => a > b,
    '<': (a: number, b: number) => a < b,
    '>=': (a: number, b: number) => a >= b,
    '<=': (a: number, b: number) => a <= b,
    and: (a: any, b: any) => Boolean(a && b),
    or: (a: any, b: any) => Boolean(a || b)
  }
} as any)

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
