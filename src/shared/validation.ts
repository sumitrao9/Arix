import { z } from 'zod'

// Lead validation schema
export const leadSchema = z.object({
  id: z.string().uuid().optional(),
  businessName: z.string().min(1, 'Business name is required'),
  category: z.string().nullable().optional(),
  website: z.string().url('Invalid website URL').or(z.string().max(0)).nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().email('Invalid email address').or(z.string().max(0)).nullable().optional(),
  address: z.string().nullable().optional(),
  googleMapsUrl: z
    .string()
    .url('Invalid Google Maps URL')
    .or(z.string().max(0))
    .nullable()
    .optional(),
  rating: z.string().nullable().optional(),
  reviewCount: z.number().int().nonnegative().nullable().optional(),
  tags: z.array(z.string()).optional(),
  priority: z.enum(['A', 'B', 'C', 'D']).default('B'),
  leadSource: z.string().default('chrome-extension'),
  status: z.enum(['New', 'Sent', 'Qualified', 'Replied', 'DNC']).default('New'),
  owner: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  dedupeKey: z.string().min(1, 'Dedupe key is required'),
  companySize: z.enum(['solo', 'small', 'mid-market', 'enterprise', 'unknown']).default('unknown'),
  enrichmentScore: z.number().min(0).max(100).nullable().optional()
})

// Job validation schema
export const jobSchema = z.object({
  id: z.string().uuid().optional(),
  type: z.string().min(1, 'Job type is required'),
  payload: z.string().refine((val) => {
    try {
      JSON.parse(val)
      return true
    } catch {
      return false
    }
  }, 'Payload must be a valid JSON string'),
  status: z.enum(['queued', 'running', 'completed', 'failed']).default('queued'),
  attempts: z.number().int().nonnegative().default(0),
  maxAttempts: z.number().int().positive().default(3),
  runAt: z.number().int().positive('runAt must be a valid timestamp'),
  lockedAt: z.number().int().positive().nullable().optional(),
  lockedBy: z.string().nullable().optional(),
  lastError: z.string().nullable().optional()
})

// IPC handler input validation schemas
export const fsPathSchema = z.object({
  path: z.string().min(1, 'Path is required')
})

export const dbAggregatesSchema = z.object({
  table: z.enum(['leads', 'messages', 'email_accounts', 'execution_logs']),
  groupBy: z.string().optional(),
  aggregate: z.enum(['count', 'sum', 'avg']).default('count')
})

export const leadAddSchema = z.object({
  businessName: z.string().min(1),
  website: z.string().url('Invalid URL').or(z.string().max(0)).nullable().optional(),
  email: z.string().email('Invalid email').or(z.string().max(0)).nullable().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  leadSource: z.string().default('manual'),
  priority: z.enum(['A', 'B', 'C', 'D']).default('B'),
  notes: z.string().nullable().optional(),
  dedupeKey: z.string().optional(),
  googleMapsUrl: z.string().url('Invalid URL').or(z.string().max(0)).nullable().optional(),
  rating: z.string().nullable().optional(),
  reviewCount: z.number().int().nonnegative().nullable().optional(),
  tags: z.array(z.string()).optional()
})

export const leadUpdateSchema = z.object({
  leadId: z.string().uuid(),
  updateData: z.record(z.string(), z.any())
})

export const emailSendSchema = z.object({
  to: z.string().email('Invalid email'),
  subject: z.string().min(1, 'Subject is required'),
  body: z.string().min(1, 'Body is required'),
  accountId: z.string().uuid().optional(),
  leadId: z.string().uuid().optional(),
  inReplyTo: z.string().optional(),
  references: z.string().optional()
})

export const vaultSetSchema = z.object({
  label: z.string().min(1, 'Label is required'),
  secretType: z.string().min(1, 'Secret type is required'),
  plaintext: z.string()
})

export const workspaceSaveSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  layout: z.record(z.string(), z.any()),
  tabs: z.any().optional()
})

export const tabCreateSchema = z.object({
  url: z.string().url('Invalid URL'),
  profileId: z.string().optional(),
  isIncognito: z.boolean().default(false)
})

export const tabNavigateSchema = z.object({
  id: z.string(),
  url: z.string().url('Invalid URL')
})

export type ValidLead = z.infer<typeof leadSchema>
export type ValidJob = z.infer<typeof jobSchema>
