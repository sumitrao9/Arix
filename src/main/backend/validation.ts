export type ValidationResult = { valid: true } | { valid: false; error: string; field?: string }

export function validateString(
  value: any,
  field: string,
  options?: { min?: number; max?: number; required?: boolean }
): ValidationResult {
  if (options?.required && (value === undefined || value === null || value === '')) {
    return { valid: false, error: `${field} is required`, field }
  }
  if (value === undefined || value === null) {
    return { valid: true }
  }
  if (typeof value !== 'string') {
    return { valid: false, error: `${field} must be a string`, field }
  }
  if (options?.min !== undefined && value.length < options.min) {
    return { valid: false, error: `${field} must be at least ${options.min} characters`, field }
  }
  if (options?.max !== undefined && value.length > options.max) {
    return { valid: false, error: `${field} must be at most ${options.max} characters`, field }
  }
  return { valid: true }
}

export function validateNumber(
  value: any,
  field: string,
  options?: { min?: number; max?: number; required?: boolean; integer?: boolean }
): ValidationResult {
  if (options?.required && (value === undefined || value === null || value === '')) {
    return { valid: false, error: `${field} is required`, field }
  }
  if (value === undefined || value === null) {
    return { valid: true }
  }
  const num = Number(value)
  if (Number.isNaN(num)) {
    return { valid: false, error: `${field} must be a number`, field }
  }
  if (options?.integer && !Number.isInteger(num)) {
    return { valid: false, error: `${field} must be an integer`, field }
  }
  if (options?.min !== undefined && num < options.min) {
    return { valid: false, error: `${field} must be >= ${options.min}`, field }
  }
  if (options?.max !== undefined && num > options.max) {
    return { valid: false, error: `${field} must be <= ${options.max}`, field }
  }
  return { valid: true }
}

export function validateEmail(value: any, field: string = 'email'): ValidationResult {
  const result = validateString(value, field, { required: false })
  if (!result.valid) return result
  if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return { valid: false, error: `${field} must be a valid email address`, field }
  }
  return { valid: true }
}

export function validateUrl(value: any, field: string = 'url'): ValidationResult {
  const result = validateString(value, field, { required: false })
  if (!result.valid) return result
  if (value && !/^https?:\/\//i.test(value)) {
    return { valid: false, error: `${field} must be a valid URL`, field }
  }
  return { valid: true }
}

export function validateEnum<T extends readonly string[]>(
  value: any,
  field: string,
  allowed: T
): ValidationResult {
  if (value === undefined || value === null) {
    return { valid: true }
  }
  if (!allowed.includes(value)) {
    return { valid: false, error: `${field} must be one of: ${allowed.join(', ')}`, field }
  }
  return { valid: true }
}

export function validateSchema<T extends Record<string, any>>(
  data: T,
  schema: Record<
    keyof T,
    {
      type: 'string' | 'number' | 'boolean' | 'email' | 'url' | 'enum'
      required?: boolean
      min?: number
      max?: number
      allowed?: string[]
    }
  >
): ValidationResult {
  for (const [field, rules] of Object.entries(schema)) {
    const value = data[field]
    switch (rules.type) {
      case 'string': {
        const r = validateString(value, field, {
          min: rules.min,
          max: rules.max,
          required: rules.required
        })
        if (!r.valid) return r
        break
      }
      case 'number': {
        const r = validateNumber(value, field, {
          min: rules.min,
          max: rules.max,
          required: rules.required
        })
        if (!r.valid) return r
        break
      }
      case 'email': {
        const r = validateEmail(value, field)
        if (!r.valid) return r
        break
      }
      case 'url': {
        const r = validateUrl(value, field)
        if (!r.valid) return r
        break
      }
      case 'enum': {
        const r = validateEnum(value, field, rules.allowed || [])
        if (!r.valid) return r
        break
      }
      case 'boolean': {
        if (value !== undefined && typeof value !== 'boolean') {
          return { valid: false, error: `${field} must be a boolean`, field }
        }
        break
      }
    }
  }
  return { valid: true }
}
