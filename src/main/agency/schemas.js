// src/main/schemas.js
//
// Zod schemas for validating forms, settings, leads, and API responses.
// Provides type-safe runtime validation and error messages.

const z = require('zod')

// Lead schema
const leadSchema = z.object({
  id: z.string().optional(),
  businessName: z.string().min(1, 'Business name is required'),
  category: z.string().optional(),
  website: z.string().url('Invalid website URL').optional().or(z.literal('')),
  phone: z.string().optional(),
  email: z.string().email('Invalid email address').optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
  status: z
    .enum(['New', 'Qualified', 'Sent', 'Replied', 'Interested', 'Call Scheduled', 'Won', 'Lost'])
    .optional(),
  priority: z.enum(['High', 'Medium', 'Low']).optional().default('Medium')
})

// Email account schema
const emailAccountSchema = z.object({
  email: z.string().email('Invalid email address'),
  appPassword: z.string().min(1, 'App password is required'),
  provider: z.enum(['gmail', 'outlook', 'imap']).optional()
})

// App settings schema
const appSettingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional().default('system'),
  timezone: z.string().optional(),
  language: z.string().optional().default('en'),
  autoBackup: z.boolean().optional().default(true),
  backupInterval: z.number().int().min(1).optional().default(24) // hours
})

// Email template schema
const emailTemplateSchema = z.object({
  name: z.string().min(1, 'Template name is required'),
  subject: z.string().min(1, 'Subject is required'),
  body: z.string().min(1, 'Body is required'),
  variables: z.record(z.string()).optional()
})

// Automation rule schema
const automationRuleSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Rule name is required'),
  trigger: z.enum(['newLead', 'leadStatusChange', 'replyReceived', 'scheduledTime']),
  action: z.enum(['sendEmail', 'updateStatus', 'addTag', 'notify']),
  condition: z.record(z.any()).optional(),
  enabled: z.boolean().optional().default(true)
})

// Browser profile schema
const browserProfileSchema = z.object({
  name: z.string().min(1, 'Profile name is required'),
  userAgent: z.string().optional(),
  proxy: z.string().url('Invalid proxy URL').optional(),
  cookies: z.array(z.record(z.any())).optional()
})

/**
 * Validate data against a schema and return result.
 * @param {Object} schema - Zod schema
 * @param {Object} data - Data to validate
 * @returns {Object} { success: boolean, data?: T, errors?: Record<string, string> }
 */
function validate(schema, data) {
  try {
    const result = schema.safeParse(data)
    if (result.success) {
      return { success: true, data: result.data }
    }
    const errors = {}
    result.error.issues.forEach((err) => {
      const path = err.path.join('.')
      errors[path] = err.message
    })
    return { success: false, errors }
  } catch (err) {
    return { success: false, errors: { _general: err.message } }
  }
}

module.exports = {
  // Schemas
  leadSchema,
  emailAccountSchema,
  appSettingsSchema,
  emailTemplateSchema,
  automationRuleSchema,
  browserProfileSchema,

  // Validation helper
  validate,

  // Type exports (for TypeScript users)
  z
}
