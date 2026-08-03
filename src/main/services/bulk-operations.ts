import { db } from '../db/client'
import { leads, leadAssignments, leadRoutingRules } from '../db/schema'
import { eq, sql } from 'drizzle-orm'
import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type ImportFormat = 'csv' | 'json' | 'xlsx'
export type ExportFormat = 'csv' | 'json' | 'xlsx'
export type ImportStatus = 'idle' | 'running' | 'paused' | 'completed' | 'failed' | 'rolled-back'
export type FieldType =
  'text' | 'email' | 'phone' | 'url' | 'number' | 'date' | 'select' | 'multiselect' | 'boolean'

export interface FieldMapping {
  sourceColumn: string
  targetField: string
  transform?: 'uppercase' | 'lowercase' | 'trim' | 'email' | 'phone' | 'url' | 'none'
  defaultValue?: any
  required: boolean
}

export interface ImportJob {
  id: string
  name: string
  format: ImportFormat
  status: ImportStatus
  totalRows: number
  processedRows: number
  importedRows: number
  skippedRows: number
  errorRows: number
  errors: Array<{ row: number; field?: string; message: string; raw?: any }>
  fieldMappings: FieldMapping[]
  dedupeStrategy: 'skip' | 'update' | 'merge' | 'create-new'
  validationMode: 'strict' | 'lenient'
  rollbackAvailable: boolean
  createdAt: number
  startedAt?: number
  completedAt?: number
  cancelledAt?: number
}

export interface ExportJob {
  id: string
  name: string
  format: ExportFormat
  filters: Record<string, any>
  selectedFields: string[]
  includeDeleted?: boolean
  status: ImportStatus
  totalRows: number
  exportedRows: number
  createdAt: number
  startedAt?: number
  completedAt?: number
}

export interface ImportPreview {
  headers: string[]
  sampleRows: any[]
  detectedMappings: FieldMapping[]
  issues: Array<{ row: number; field?: string; message: string; severity: 'error' | 'warning' }>
  estimatedImport: { valid: number; duplicates: number; errors: number }
}

export const KNOWN_FIELD_ALIASES: Record<string, string[]> = {
  businessName: [
    'business_name',
    'businessname',
    'company',
    'company_name',
    'organization',
    'org',
    'firm',
    'account',
    'account_name'
  ],
  firstName: ['first_name', 'firstname', 'fname', 'given_name'],
  lastName: ['last_name', 'lastname', 'lname', 'surname', 'family_name'],
  email: ['email', 'e-mail', 'email_address', 'mail', 'e_mail'],
  phone: ['phone', 'telephone', 'tel', 'mobile', 'cell', 'phone_number'],
  website: ['website', 'web', 'url', 'site', 'domain', 'homepage'],
  address: ['address', 'street', 'street_address', 'location', 'addr'],
  category: ['category', 'niche', 'industry', 'vertical', 'segment', 'type'],
  leadSource: ['lead_source', 'source', 'origin', 'channel', 'referrer'],
  status: ['status', 'stage', 'lead_status', 'state'],
  priority: ['priority', 'tier', 'rank'],
  rating: ['rating', 'stars', 'score', 'review_rating'],
  reviewCount: ['review_count', 'reviewcount', 'reviews', 'num_reviews', 'total_reviews'],
  companySize: ['company_size', 'size', 'employees', 'headcount', 'org_size'],
  decisionMaker: ['decision_maker', 'dm_name', 'contact_name', 'primary_contact'],
  linkedinUrl: ['linkedin_url', 'linkedin', 'linkedin_profile'],
  notes: ['notes', 'comments', 'description', 'remarks', 'internal_notes'],
  tags: ['tags', 'labels', 'topics', 'keywords'],
  googleMapsUrl: ['google_maps_url', 'google_maps', 'maps_url', 'gmap_url']
}

export const FIELD_TYPES: Record<string, FieldType> = {
  businessName: 'text',
  firstName: 'text',
  lastName: 'text',
  email: 'email',
  phone: 'phone',
  website: 'url',
  address: 'text',
  category: 'text',
  leadSource: 'text',
  status: 'select',
  priority: 'select',
  rating: 'text',
  reviewCount: 'number',
  companySize: 'select',
  notes: 'text',
  tags: 'multiselect',
  googleMapsUrl: 'url',
  linkedinUrl: 'url',
  decisionMaker: 'text',
  owner: 'text',
  customFields: 'text'
}

export function createImportJob(options: {
  name: string
  format: ImportFormat
  fieldMappings?: FieldMapping[]
  dedupeStrategy?: ImportJob['dedupeStrategy']
  validationMode?: ImportJob['validationMode']
}): ImportJob {
  return {
    id: `import-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: options.name,
    format: options.format,
    status: 'idle',
    totalRows: 0,
    processedRows: 0,
    importedRows: 0,
    skippedRows: 0,
    errorRows: 0,
    errors: [],
    fieldMappings: options.fieldMappings || [],
    dedupeStrategy: options.dedupeStrategy || 'skip',
    validationMode: options.validationMode || 'lenient',
    rollbackAvailable: false,
    createdAt: Date.now()
  }
}

export function createExportJob(options: {
  name: string
  format: ExportFormat
  filters?: Record<string, any>
  selectedFields?: string[]
}): ExportJob {
  return {
    id: `export-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: options.name,
    format: options.format,
    filters: options.filters || {},
    selectedFields: options.selectedFields || Object.keys(KNOWN_FIELD_ALIASES),
    status: 'idle',
    totalRows: 0,
    exportedRows: 0,
    createdAt: Date.now()
  }
}

export function previewImport(rawContent: string, format: ImportFormat): ImportPreview {
  const lines = rawContent.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length === 0) {
    return {
      headers: [],
      sampleRows: [],
      detectedMappings: [],
      issues: [],
      estimatedImport: { valid: 0, duplicates: 0, errors: 0 }
    }
  }

  const headers = parseCsvLine(lines[0]).map((h) =>
    h
      .trim()
      .replace(/^["']|["']$/g, '')
      .toLowerCase()
  )
  const sampleRows: any[] = []
  for (let i = 1; i < Math.min(lines.length, 6); i++) {
    const values = parseCsvLine(lines[i])
    const row: any = {}
    headers.forEach((h, idx) => {
      row[h] = (values[idx] || '').trim()
    })
    sampleRows.push(row)
  }

  const detectedMappings = detectMappings(headers)
  const issues: ImportPreview['issues'] = []
  let validCount = 0
  let errorCount = 0

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i])
    if (values.length === 0 || values.every((v) => !v.trim())) continue
    const rowIssues = validateRow(values, headers, detectedMappings, i + 1)
    if (rowIssues.some((issue) => issue.severity === 'error')) errorCount++
    else validCount++
    issues.push(...rowIssues)
  }

  return {
    headers,
    sampleRows,
    detectedMappings,
    issues: issues.slice(0, 50),
    estimatedImport: { valid: validCount, duplicates: 0, errors: errorCount }
  }
}

export async function runImport(
  job: ImportJob,
  rawContent: string,
  onProgress?: (job: ImportJob) => void
): Promise<ImportJob> {
  job.status = 'running'
  job.startedAt = Date.now()
  job.rollbackAvailable = false
  saveJob(job)

  const lines = rawContent.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length <= 1) {
    job.status = 'failed'
    job.errors.push({ row: 0, message: 'Empty or invalid file' })
    saveJob(job)
    return job
  }

  const headers = parseCsvLine(lines[0]).map((h) =>
    h
      .trim()
      .replace(/^["']|["']$/g, '')
      .toLowerCase()
  )
  job.totalRows = Math.max(0, lines.length - 1)
  const mappings = job.fieldMappings.length > 0 ? job.fieldMappings : detectMappings(headers)

  const rollbackPayload: any[] = []
  const existingEmails = new Set(
    (await db.select().from(leads).all()).map((l: any) => (l.email || '').toLowerCase().trim())
  )
  const existingWebsites = new Set(
    (await db.select().from(leads).all()).map((l: any) => (l.website || '').toLowerCase().trim())
  )

  for (let i = 1; i < lines.length; i++) {
    if ((job as any).status === 'paused') {
      await waitForResume(job)
    }
    if ((job as any).status === 'failed') break

    const values = parseCsvLine(lines[i])
    if (values.length === 0 || values.every((v) => !v.trim())) continue

    const rowObj = buildRowObject(values, headers, mappings)
    const rowIssues = validateRow(values, headers, mappings, i + 1)
    const hasError = rowIssues.some(
      (issue) => issue.severity === 'error' && job.validationMode === 'strict'
    )

    if (hasError) {
      job.errorRows++
      job.errors.push(
        ...rowIssues.map((issue) => ({ row: i + 1, field: issue.field, message: issue.message }))
      )
    } else {
      const dedupeKey = buildDedupeKey(rowObj)
      const isDuplicate = isExistingLead(rowObj, existingEmails, existingWebsites)

      if (isDuplicate && job.dedupeStrategy === 'skip') {
        job.skippedRows++
        continue
      }

      try {
        const now = Date.now()
        const id = `lead-${now}-${Math.random().toString(36).slice(2, 8)}`
        const leadData = {
          id,
          businessName: rowObj.businessName || 'Unknown',
          category: rowObj.category || null,
          website: rowObj.website || null,
          phone: rowObj.phone || null,
          email: rowObj.email || null,
          address: rowObj.address || null,
          leadSource: rowObj.leadSource || 'csv-import',
          status: rowObj.status || 'New',
          priority: rowObj.priority || 'B',
          rating: rowObj.rating || null,
          reviewCount: rowObj.reviewCount ? parseInt(rowObj.reviewCount) : null,
          companySize: rowObj.companySize || null,
          notes: rowObj.notes || null,
          tags: rowObj.tags ? JSON.stringify(rowObj.tags) : null,
          dedupeKey,
          createdAt: now,
          updatedAt: now
        }

        if (isDuplicate && (job.dedupeStrategy === 'update' || job.dedupeStrategy === 'merge')) {
          const existing = await db
            .select()
            .from(leads)
            .where(eq(leads.email, rowObj.email!))
            .limit(1)
            .then((r) => r[0])
          if (existing) {
            const updateData: any = { updatedAt: now }
            if (job.dedupeStrategy === 'merge') {
              Object.entries(rowObj).forEach(([key, val]) => {
                if (val && !existing[key]) updateData[key] = val
              })
            } else {
              Object.entries(rowObj).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') updateData[key] = val
              })
            }
            rollbackPayload.push({ action: 'update', id: existing.id, previous: { ...existing } })
            await db.update(leads).set(updateData).where(eq(leads.id, existing.id))
          }
        } else {
          rollbackPayload.push({ action: 'insert', id, data: leadData })
          await db.insert(leads).values(leadData)
        }

        job.importedRows++
      } catch (err: any) {
        job.errorRows++
        job.errors.push({ row: i + 1, message: `DB error: ${err.message}` })
      }
    }

    job.processedRows++
    if (onProgress && i % 10 === 0) onProgress({ ...job })
  }

  job.completedAt = Date.now()
  job.rollbackAvailable = rollbackPayload.length > 0 && job.dedupeStrategy !== 'create-new'
  job.status = job.errorRows === 0 ? 'completed' : 'completed'
  saveJob(job)
  store.set(`import.rollback.${job.id}`, rollbackPayload)

  log.info(
    `[BulkOps] Import ${job.id}: ${job.importedRows} imported, ${job.skippedRows} skipped, ${job.errorRows} errors`
  )
  return job
}

export async function rollbackImport(jobId: string): Promise<boolean> {
  const job = getJob(jobId)
  if (!job || !(job as any).rollbackAvailable) return false

  const rollbackPayload = (store.get(`import.rollback.${job.id}`) as any[]) || []
  try {
    for (const action of rollbackPayload.reverse()) {
      if (action.action === 'insert') {
        await db.delete(leads).where(eq(leads.id, action.id))
      } else if (action.action === 'update') {
        await db.update(leads).set(action.previous).where(eq(leads.id, action.id))
      }
    }
    job.status = 'rolled-back'
    ;(job as any).rollbackAvailable = false
    saveJob(job)
    store.delete(`import.rollback.${job.id}`)
    return true
  } catch (err: any) {
    log.error('[BulkOps] Rollback failed:', err.message)
    return false
  }
}

export async function runExport(
  job: ExportJob,
  onProgress?: (job: ExportJob) => void
): Promise<ExportJob> {
  job.status = 'running'
  job.startedAt = Date.now()
  saveJob(job)

  try {
    const allLeads = await db.select().from(leads).all()
    const selectedFields =
      job.selectedFields.length > 0 ? job.selectedFields : Object.keys(KNOWN_FIELD_ALIASES)
    const filtered = applyFilters(allLeads, job.filters)
    job.totalRows = filtered.length

    if (job.format === 'csv') {
      const csvContent = generateCsv(filtered, selectedFields)
      store.set(`export.${job.id}.content`, csvContent)
      store.set(`export.${job.id}.mime`, 'text/csv')
      store.set(`export.${job.id}.filename`, `${job.name.replace(/\s+/g, '_')}.csv`)
    } else if (job.format === 'json') {
      const jsonContent = JSON.stringify(
        filtered.map((l) => pickFields(l, selectedFields)),
        null,
        2
      )
      store.set(`export.${job.id}.content`, jsonContent)
      store.set(`export.${job.id}.mime`, 'application/json')
      store.set(`export.${job.id}.filename`, `${job.name.replace(/\s+/g, '_')}.json`)
    }

    job.exportedRows = filtered.length
    job.status = 'completed'
    job.completedAt = Date.now()
    saveJob(job)
    return job
  } catch (err: any) {
    job.status = 'failed'
    saveJob(job)
    throw err
  }
}

export function getExportContent(
  jobId: string
): { content: string; mime: string; filename: string } | null {
  const content = store.get(`export.${jobId}.content`) as string | undefined
  const mime = store.get(`export.${jobId}.mime`) as string | undefined
  const filename = store.get(`export.${jobId}.filename`) as string | undefined
  if (!content) return null
  return { content, mime: mime || 'text/plain', filename: filename || `export-${jobId}` }
}

export function getJob(jobId: string): ImportJob | ExportJob | undefined {
  const jobs = (store.get('bulk.jobs') as Array<ImportJob | ExportJob>) || []
  return jobs.find((j) => j.id === jobId)
}

export function getAllJobs(): Array<ImportJob | ExportJob> {
  return ((store.get('bulk.jobs') as Array<ImportJob | ExportJob>) || []).sort(
    (a, b) => b.createdAt - a.createdAt
  )
}

export function getImportHistory(limit = 50): ImportJob[] {
  return getAllJobs()
    .filter((j) => 'importedRows' in j)
    .slice(0, limit) as ImportJob[]
}

export function getExportHistory(limit = 50): ExportJob[] {
  return getAllJobs()
    .filter((j) => 'exportedRows' in j)
    .slice(0, limit) as ExportJob[]
}

export function getFieldMappingsForHeaders(headers: string[]): FieldMapping[] {
  return detectMappings(headers)
}

export function validateFieldMappings(
  mappings: FieldMapping[],
  availableHeaders: string[]
): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  for (const mapping of mappings) {
    if (
      mapping.required &&
      !availableHeaders.some((h) => h.toLowerCase() === mapping.sourceColumn.toLowerCase())
    ) {
      errors.push(`Required column "${mapping.sourceColumn}" not found in file`)
    }
  }
  return { valid: errors.length === 0, errors }
}

export function getSupportedFormats(): { import: ImportFormat[]; export: ExportFormat[] } {
  return {
    import: ['csv', 'json'],
    export: ['csv', 'json']
  }
}

export function getLeadExportFields(): Array<{ field: string; label: string; type: FieldType }> {
  return Object.entries(KNOWN_FIELD_ALIASES).map(([field, aliases]) => ({
    field,
    label: field.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()),
    type: FIELD_TYPES[field] || 'text'
  }))
}

function saveJob(job: ImportJob | ExportJob): void {
  const jobs = getAllJobs()
  const idx = jobs.findIndex((j) => j.id === job.id)
  if (idx >= 0) jobs[idx] = job
  else jobs.push(job)
  store.set('bulk.jobs', jobs.slice(-100))
}

function detectMappings(headers: string[]): FieldMapping[] {
  const mappings: FieldMapping[] = []
  const usedTargets = new Set<string>()

  for (const header of headers) {
    const lower = header.toLowerCase().trim()
    for (const [targetField, aliases] of Object.entries(KNOWN_FIELD_ALIASES)) {
      if (usedTargets.has(targetField)) continue
      if (aliases.some((a) => lower === a || lower.includes(a) || a.includes(lower))) {
        mappings.push({
          sourceColumn: header,
          targetField,
          transform: getTransformForField(targetField),
          required: ['businessName', 'email'].includes(targetField),
          defaultValue:
            targetField === 'priority' ? 'B' : targetField === 'status' ? 'New' : undefined
        })
        usedTargets.add(targetField)
        break
      }
    }
  }

  return mappings
}

function getTransformForField(field: string): FieldMapping['transform'] {
  if (field === 'email') return 'email'
  if (field === 'phone') return 'phone'
  if (field === 'website') return 'url'
  if (['businessName', 'firstName', 'lastName', 'address', 'category'].includes(field))
    return 'trim'
  return 'none'
}

function buildRowObject(
  values: string[],
  headers: string[],
  mappings: FieldMapping[]
): Record<string, any> {
  const row: Record<string, any> = {}
  const headerMap = new Map(headers.map((h, i) => [h.toLowerCase().trim(), values[i] || '']))

  for (const mapping of mappings) {
    const sourceKey = mapping.sourceColumn.toLowerCase().trim()
    let value = headerMap.get(sourceKey) || mapping.defaultValue || ''

    if (mapping.transform === 'trim') value = value.trim()
    else if (mapping.transform === 'uppercase') value = value.toUpperCase()
    else if (mapping.transform === 'lowercase') value = value.toLowerCase()
    else if (mapping.transform === 'email') value = value.toLowerCase().trim()
    else if (mapping.transform === 'url') {
      value = value.trim()
      if (value && !value.match(/^https?:\/\//)) value = 'https://' + value
    } else if (mapping.transform === 'phone') value = value.replace(/[^\d+()-\s]/g, '').trim()

    if (value) row[mapping.targetField] = value
  }

  return row
}

function validateRow(
  values: string[],
  headers: string[],
  mappings: FieldMapping[],
  rowNumber: number
): ImportPreview['issues'] {
  const issues: ImportPreview['issues'] = []
  const headerMap = new Map(headers.map((h, i) => [h.toLowerCase().trim(), values[i] || '']))

  for (const mapping of mappings) {
    if (!mapping.required) continue
    const sourceKey = mapping.sourceColumn.toLowerCase().trim()
    const value = headerMap.get(sourceKey) || ''
    if (!value || !value.trim()) {
      issues.push({
        row: rowNumber,
        field: mapping.targetField,
        message: `Required field "${mapping.targetField}" is empty`,
        severity: 'error'
      })
    } else if (mapping.transform === 'email' && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(value))
        issues.push({
          row: rowNumber,
          field: mapping.targetField,
          message: `Invalid email: "${value}"`,
          severity: 'error'
        })
    } else if (mapping.transform === 'url' && value) {
      try {
        new URL(value)
      } catch (_e) {
        issues.push({
          row: rowNumber,
          field: mapping.targetField,
          message: `Invalid URL: "${value}"`,
          severity: 'warning'
        })
      }
    }
  }

  return issues
}

function buildDedupeKey(row: Record<string, any>): string {
  const email = (row.email || '').toLowerCase().trim()
  const website = (row.website || '').toLowerCase().trim()
  return email || website || `${row.businessName || 'unknown'}-${Date.now()}`
}

function isExistingLead(
  row: Record<string, any>,
  emailSet: Set<string>,
  websiteSet: Set<string>
): boolean {
  const email = (row.email || '').toLowerCase().trim()
  const website = (row.website || '').toLowerCase().trim()
  if (email && emailSet.has(email)) return true
  if (website && websiteSet.has(website)) return true
  return false
}

function applyFilters(leads: any[], filters: Record<string, any>): any[] {
  return leads.filter((lead) => {
    for (const [key, value] of Object.entries(filters)) {
      if (value === undefined || value === null || value === '') continue
      if (Array.isArray(value)) {
        if (!value.includes(lead[key])) return false
      } else if (typeof value === 'string') {
        if (
          !String(lead[key] || '')
            .toLowerCase()
            .includes(value.toLowerCase())
        )
          return false
      } else {
        if (lead[key] !== value) return false
      }
    }
    return true
  })
}

function pickFields(lead: any, fields: string[]): Record<string, any> {
  const picked: Record<string, any> = {}
  for (const field of fields) {
    if (field in lead) picked[field] = lead[field]
    else {
      const aliasKey = Object.keys(KNOWN_FIELD_ALIASES).find((k) => k === field)
      if (aliasKey) picked[field] = lead[aliasKey]
    }
  }
  return picked
}

function generateCsv(data: any[], fields: string[]): string {
  if (data.length === 0) return ''
  const headers = fields.join(',')
  const rows = data.map((row) =>
    fields
      .map((f) => {
        const val = String(row[f] ?? '')
        return val.includes(',') || val.includes('"') || val.includes('\n')
          ? `"${val.replace(/"/g, '""')}"`
          : val
      })
      .join(',')
  )
  return [headers, ...rows].join('\n')
}

function waitForResume(job: ImportJob): Promise<void> {
  return new Promise((resolve) => {
    const check = setInterval(() => {
      if (!getJob(job.id) || getJob(job.id)!.status !== 'paused') {
        clearInterval(check)
        resolve()
      }
    }, 500)
  })
}

export async function cancelImport(jobId: string): Promise<boolean> {
  const job = getJob(jobId) as ImportJob | undefined
  if (!job || !['running', 'paused'].includes(job.status)) return false
  job.status = 'failed'
  job.cancelledAt = Date.now()
  saveJob(job)
  return true
}

export async function pauseImport(jobId: string): Promise<boolean> {
  const job = getJob(jobId) as ImportJob | undefined
  if (!job || job.status !== 'running') return false
  job.status = 'paused'
  saveJob(job)
  return true
}

export async function resumeImport(jobId: string): Promise<boolean> {
  const job = getJob(jobId) as ImportJob | undefined
  if (!job || job.status !== 'paused') return false
  job.status = 'running'
  saveJob(job)
  return true
}

export function clearJobHistory(): void {
  store.delete('bulk.jobs')
}

export function getBulkStats(): {
  totalJobs: number
  totalImported: number
  totalExported: number
  lastImport?: ImportJob
  lastExport?: ExportJob
} {
  const jobs = getAllJobs()
  const imports = jobs.filter((j) => 'importedRows' in j) as ImportJob[]
  const exports = jobs.filter((j) => 'exportedRows' in j) as ExportJob[]
  return {
    totalJobs: jobs.length,
    totalImported: imports.reduce((sum, j) => sum + j.importedRows, 0),
    totalExported: exports.reduce((sum, j) => sum + j.exportedRows, 0),
    lastImport: imports[0],
    lastExport: exports[0]
  }
}

function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current)
      current = ''
    } else {
      current += char
    }
  }
  result.push(current)
  return result
}
