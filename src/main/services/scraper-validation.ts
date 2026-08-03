import { db } from '../db/client'
import { randomUUID } from 'crypto'
import { text, integer, sqliteTable } from 'drizzle-orm/sqlite-core'
import { eq, desc } from 'drizzle-orm'

export const scraperValidationLog = sqliteTable('scraper_validation_log', {
  id: text('id').primaryKey(),
  rowData: text('row_data').notNull(),
  errors: text('errors').notNull(),
  isValid: integer('is_valid', { mode: 'boolean' }).default(false),
  confidence: integer('confidence').default(0),
  validatedAt: integer('validated_at').notNull()
})

export interface ValidationResult {
  valid: boolean
  errors: string[]
  confidence: number
}

export interface BatchValidationResult {
  total: number
  valid: number
  invalid: number
  duplicates: number
  validRows: Record<string, any>[]
  invalidRows: Array<{ row: Record<string, any>; errors: string[] }>
}

export class ScraperValidator {
  private requiredFields = ['businessName']
  private contactFields = ['email', 'phone', 'website']

  validateRow(row: Record<string, any>): ValidationResult {
    const errors: string[] = []
    let confidence = 100

    for (const field of this.requiredFields) {
      if (!row[field] || row[field] === '') {
        errors.push(`Missing required field: ${field}`)
        confidence -= 30
      }
    }

    const hasContact = this.contactFields.some((f) => row[f] && row[f] !== '')
    if (!hasContact) {
      errors.push('No contact information (email, phone, or website)')
      confidence -= 20
    }

    if (row.email && row.email !== '') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(row.email)) {
        errors.push(`Invalid email format: ${row.email}`)
        confidence -= 15
      }
    }

    if (row.website && row.website !== '') {
      try {
        new URL(row.website.startsWith('http') ? row.website : `https://${row.website}`)
      } catch {
        errors.push(`Invalid URL format: ${row.website}`)
        confidence -= 15
      }
    }

    if (row.phone && row.phone !== '') {
      const phoneRegex = /^[\d\s+().-]{7,}$/
      const clean = row.phone.replace(/[\s+().-]/g, '')
      if (clean.length < 7) {
        errors.push(`Phone number too short: ${row.phone}`)
        confidence -= 10
      }
    }

    const garbagePatterns = ['lorem ipsum', 'example.com', 'test@test', 'noemail']
    for (const field of ['businessName', 'email', 'phone', 'address']) {
      if (row[field] && garbagePatterns.some((g) => row[field].toLowerCase().includes(g))) {
        errors.push(`Garbage value detected in ${field}: ${row[field]}`)
        confidence -= 25
      }
    }

    confidence = Math.max(0, Math.min(100, confidence))
    return { valid: errors.length === 0, errors, confidence }
  }

  async validateBatch(rows: Record<string, any>[]): Promise<BatchValidationResult> {
    const validRows: Record<string, any>[] = []
    const invalidRows: Array<{ row: Record<string, any>; errors: string[] }> = []
    const seenKeys = new Set<string>()
    let duplicates = 0

    for (const row of rows) {
      const result = this.validateRow(row)

      const dedupeKey = row.email || row.website || JSON.stringify(row.businessName)
      if (seenKeys.has(dedupeKey)) {
        duplicates++
        invalidRows.push({ row, errors: ['Duplicate entry'] })
        continue
      }
      seenKeys.add(dedupeKey)

      try {
        await db.insert(scraperValidationLog).values({
          id: randomUUID(),
          rowData: JSON.stringify(row),
          errors: JSON.stringify(result.errors),
          isValid: result.valid,
          confidence: result.confidence,
          validatedAt: Date.now()
        })
      } catch (e) {
        console.error('[ScraperValidation] Failed to insert validation result:', e)
      }

      if (result.valid) {
        validRows.push({ ...row, confidence: result.confidence })
      } else {
        invalidRows.push({ row, errors: result.errors })
      }
    }

    return {
      total: rows.length,
      valid: validRows.length,
      invalid: invalidRows.length,
      duplicates,
      validRows,
      invalidRows
    }
  }

  filterValid(rows: Record<string, any>[]): Record<string, any>[] {
    return rows.filter((row) => this.validateRow(row).valid)
  }

  suggestCorrections(row: Record<string, any>): Record<string, string> {
    const corrections: Record<string, string> = {}

    if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
      corrections.email = 'Fix email format — ensure it matches user@domain.tld pattern'
    }
    if (row.website && !row.website.startsWith('http')) {
      corrections.website = `https://${row.website}`
    }
    if (row.phone && row.phone.replace(/[\s+().-]/g, '').length < 7) {
      corrections.phone = 'Phone number is too short — verify the number is complete'
    }
    if (!row.businessName || row.businessName === '') {
      corrections.businessName = 'Business name is required'
    }

    return corrections
  }
}

export const scraperValidator = new ScraperValidator()
