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

export type ValidLead = z.infer<typeof leadSchema>
export type ValidJob = z.infer<typeof jobSchema>
