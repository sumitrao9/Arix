import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type CustomFieldType =
  | 'text'
  | 'textarea'
  | 'email'
  | 'phone'
  | 'url'
  | 'number'
  | 'currency'
  | 'date'
  | 'datetime'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'json'
export type EntityType = 'lead' | 'account' | 'contact' | 'deal' | 'activity' | 'note'
export type VisibilityScope = 'all' | 'admin' | 'manager' | 'rep' | 'owner'

export interface CustomFieldOption {
  value: string
  label: string
  color?: string
  order: number
}

export interface CustomFieldDefinition {
  id: string
  name: string
  label: string
  description?: string
  entityType: EntityType
  fieldType: CustomFieldType
  options?: CustomFieldOption[]
  validation: {
    required: boolean
    minLength?: number
    maxLength?: number
    min?: number
    max?: number
    pattern?: string
    patternMessage?: string
    unique: boolean
  }
  defaultValue?: any
  placeholder?: string
  helpText?: string
  visibility: {
    scope: VisibilityScope
    roles: string[]
    hideFromExport: boolean
  }
  display: {
    order: number
    width: 'full' | 'half' | 'third'
    group: string
  }
  system: boolean
  active: boolean
  createdAt: number
  updatedAt: number
}

export interface CustomFieldValue {
  fieldId: string
  value: any
  validated: boolean
  errors: string[]
  lastModified: number
}

export interface FieldValidationResult {
  valid: boolean
  value: any
  errors: Array<{ field: string; message: string; code: string }>
}

export function createCustomField(
  options: Omit<CustomFieldDefinition, 'id' | 'createdAt' | 'updatedAt'>
): CustomFieldDefinition {
  return {
    id: `field-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...options,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}

export async function saveCustomField(field: CustomFieldDefinition): Promise<boolean> {
  try {
    const fields = getCustomFields()
    const idx = fields.findIndex((f) => f.id === field.id)
    if (idx >= 0) fields[idx] = field
    else fields.push(field)
    store.set('customFields.definitions', fields)
    return true
  } catch {
    return false
  }
}

export function getCustomFields(entityType?: EntityType): CustomFieldDefinition[] {
  const fields = (store.get('customFields.definitions') as CustomFieldDefinition[]) || []
  let filtered = fields.filter((f) => f.active)
  if (entityType) filtered = filtered.filter((f) => f.entityType === entityType)
  return filtered.sort((a, b) => a.display.order - b.display.order)
}

export function getCustomField(fieldId: string): CustomFieldDefinition | undefined {
  return ((store.get('customFields.definitions') as CustomFieldDefinition[]) || []).find(
    (f) => f.id === fieldId
  )
}

export async function deleteCustomField(fieldId: string): Promise<boolean> {
  try {
    const fields = (
      (store.get('customFields.definitions') as CustomFieldDefinition[]) || []
    ).filter((f) => f.id !== fieldId)
    store.set('customFields.definitions', fields)
    const allLeads = await db.select().from(leads).all()
    for (const lead of allLeads) {
      if (lead.customFields) {
        const cf = JSON.parse(lead.customFields)
        delete cf[fieldId]
        await db
          .update(leads)
          .set({ customFields: JSON.stringify(cf), updatedAt: Date.now() })
          .where(eq(leads.id, lead.id))
      }
    }
    return true
  } catch {
    return false
  }
}

export async function setCustomFieldValue(
  entityType: EntityType,
  entityId: string,
  fieldId: string,
  rawValue: any,
  role: string = 'rep'
): Promise<FieldValidationResult> {
  const field = getCustomField(fieldId)
  if (!field)
    return {
      valid: false,
      value: null,
      errors: [{ field: fieldId, message: 'Field not found', code: 'NOT_FOUND' }]
    }

  if (!canEditField(field, role)) {
    return {
      valid: false,
      value: null,
      errors: [{ field: fieldId, message: 'Insufficient permissions', code: 'FORBIDDEN' }]
    }
  }

  const validation = validateFieldValue(field, rawValue)
  if (!validation.valid) return validation

  const table = getEntityTable(entityType)
  if (!table)
    return {
      valid: false,
      value: null,
      errors: [{ field: fieldId, message: 'Entity type not supported', code: 'UNSUPPORTED_ENTITY' }]
    }

  try {
    const record = await db
      .select()
      .from(table)
      .where(eq(table.id, entityId))
      .then((r) => r[0])
    if (!record)
      return {
        valid: false,
        value: null,
        errors: [{ field: fieldId, message: 'Entity not found', code: 'NOT_FOUND' }]
      }

    const customFields = (record as any).customFields
      ? JSON.parse((record as any).customFields)
      : {}
    customFields[fieldId] = { value: validation.value, lastModified: Date.now() }
    await db
      .update(table)
      .set({ customFields: JSON.stringify(customFields), updatedAt: Date.now() })
      .where(eq(table.id, entityId))
    return { valid: true, value: validation.value, errors: [] }
  } catch (err: any) {
    return {
      valid: false,
      value: null,
      errors: [{ field: fieldId, message: err.message, code: 'DB_ERROR' }]
    }
  }
}

export function getCustomFieldValues(
  entityType: EntityType,
  entityId: string
): Record<string, CustomFieldValue> {
  const fields = getCustomFields(entityType)
  const values: Record<string, CustomFieldValue> = {}

  for (const field of fields) {
    values[field.id] = {
      fieldId: field.id,
      value: field.defaultValue,
      validated: false,
      errors: [],
      lastModified: 0
    }
  }

  return values
}

export async function validateEntityFields(
  entityType: EntityType,
  data: Record<string, any>,
  role: string = 'rep'
): Promise<FieldValidationResult> {
  const fields = getCustomFields(entityType)
  const errors: FieldValidationResult['errors'] = []
  const validatedData: Record<string, any> = {}

  for (const field of fields) {
    if (!canViewField(field, role)) continue

    const rawValue = data[field.id]
    const result = validateFieldValue(field, rawValue)

    if (!result.valid) {
      errors.push(...result.errors)
    } else {
      validatedData[field.id] = result.value
    }

    if (
      field.validation.required &&
      (rawValue === undefined || rawValue === null || rawValue === '')
    ) {
      errors.push({ field: field.label, message: `${field.label} is required`, code: 'REQUIRED' })
    }
  }

  return { valid: errors.length === 0, value: validatedData, errors }
}

export async function getFieldSchema(entityType: EntityType): Promise<CustomFieldDefinition[]> {
  return getCustomFields(entityType)
}

export async function reorderFields(entityType: EntityType, fieldIds: string[]): Promise<boolean> {
  const fields = getCustomFields(entityType)
  const idMap = new Map(fields.map((f) => [f.id, f]))
  const reordered: CustomFieldDefinition[] = []

  for (let i = 0; i < fieldIds.length; i++) {
    const field = idMap.get(fieldIds[i])
    if (field) {
      field.display.order = i
      reordered.push(field)
    }
  }

  const remaining = fields
    .filter((f) => !fieldIds.includes(f.id))
    .sort((a, b) => a.display.order - b.display.order)
  const allFields = (store.get('customFields.definitions') as CustomFieldDefinition[]) || []
  const otherFields = allFields.filter((f) => f.entityType !== entityType)

  store.set('customFields.definitions', [...otherFields, ...reordered, ...remaining])
  return true
}

export async function duplicateField(fieldId: string): Promise<CustomFieldDefinition | null> {
  const field = getCustomField(fieldId)
  if (!field) return null

  const duplicate = createCustomField({
    ...field,
    name: `${field.name} (Copy)`,
    label: `${field.label} (Copy)`,
    system: false
  })

  await saveCustomField(duplicate)
  return duplicate
}

export async function exportFieldSchema(entityType?: EntityType): Promise<CustomFieldDefinition[]> {
  const fields = entityType
    ? getCustomFields(entityType)
    : (store.get('customFields.definitions') as CustomFieldDefinition[]) || []
  return fields
}

export async function importFieldSchema(
  schema: CustomFieldDefinition[]
): Promise<{ imported: number; skipped: number; errors: string[] }> {
  let imported = 0
  let skipped = 0
  const errors: string[] = []

  for (const field of schema) {
    try {
      const existing = getCustomField(field.id)
      if (existing) {
        existing.name = field.name
        existing.label = field.label
        existing.fieldType = field.fieldType
        existing.options = field.options
        existing.validation = field.validation
        await saveCustomField(existing)
        skipped++
      } else {
        const newField = createCustomField(field)
        await saveCustomField(newField)
        imported++
      }
    } catch (err: any) {
      errors.push(`Failed to import ${field.name}: ${err.message}`)
    }
  }

  return { imported, skipped, errors }
}

export async function getDefaultFields(): Promise<CustomFieldDefinition[]> {
  const now = Date.now()
  return [
    createCustomField({
      name: 'company_size',
      label: 'Company Size',
      entityType: 'lead',
      fieldType: 'select',
      options: [
        { value: 'solo', label: 'Solo', order: 0 },
        { value: 'small', label: 'Small (2-10)', order: 1 },
        { value: 'mid-market', label: 'Mid-Market (11-50)', order: 2 },
        { value: 'enterprise', label: 'Enterprise (50+)', order: 3 }
      ],
      validation: { required: false, unique: false },
      display: { order: 0, width: 'half', group: 'Company' },
      visibility: { scope: 'all', roles: [], hideFromExport: false },
      system: true,
      active: true
    }),
    createCustomField({
      name: 'decision_maker_name',
      label: 'Decision Maker Name',
      entityType: 'lead',
      fieldType: 'text',
      validation: { required: false, unique: false },
      display: { order: 1, width: 'half', group: 'Contact' },
      visibility: { scope: 'all', roles: [], hideFromExport: false },
      system: true,
      active: true
    }),
    createCustomField({
      name: 'budget_range',
      label: 'Budget Range',
      entityType: 'lead',
      fieldType: 'select',
      options: [
        { value: 'under-1k', label: 'Under $1,000', order: 0 },
        { value: '1k-5k', label: '$1,000 - $5,000', order: 1 },
        { value: '5k-20k', label: '$5,000 - $20,000', order: 2 },
        { value: '20k-100k', label: '$20,000 - $100,000', order: 3 },
        { value: '100k-plus', label: '$100,000+', order: 4 }
      ],
      validation: { required: false, unique: false },
      display: { order: 2, width: 'half', group: 'Deal' },
      visibility: { scope: 'all', roles: [], hideFromExport: false },
      system: true,
      active: true
    }),
    createCustomField({
      name: 'pain_points',
      label: 'Pain Points',
      entityType: 'lead',
      fieldType: 'textarea',
      validation: { required: false, maxLength: 2000, unique: false },
      display: { order: 3, width: 'full', group: 'Notes' },
      visibility: { scope: 'all', roles: [], hideFromExport: false },
      system: true,
      active: true
    }),
    createCustomField({
      name: 'demo_date',
      label: 'Demo Date',
      entityType: 'lead',
      fieldType: 'datetime',
      validation: { required: false, unique: false },
      display: { order: 4, width: 'half', group: 'Schedule' },
      visibility: { scope: 'all', roles: [], hideFromExport: false },
      system: true,
      active: true
    })
  ]
}

export async function initDefaultFields(): Promise<void> {
  const defaults = await getDefaultFields()
  for (const field of defaults) {
    const existing = getCustomField(field.id)
    if (!existing) await saveCustomField(field)
  }
}

export function getFieldGroups(entityType: EntityType): string[] {
  const fields = getCustomFields(entityType)
  const groups = new Set(fields.map((f) => f.display.group))
  return Array.from(groups).sort()
}

export async function getCustomFieldsStats(): Promise<{
  totalFields: number
  byEntity: Record<string, number>
  byType: Record<string, number>
  systemFields: number
  customFields: number
  fieldsWithValidation: number
  fieldsWithOptions: number
}> {
  const fields = (store.get('customFields.definitions') as CustomFieldDefinition[]) || []
  const byEntity: Record<string, number> = {}
  const byType: Record<string, number> = {}

  fields.forEach((f) => {
    byEntity[f.entityType] = (byEntity[f.entityType] || 0) + 1
    byType[f.fieldType] = (byType[f.fieldType] || 0) + 1
  })

  return {
    totalFields: fields.length,
    byEntity,
    byType,
    systemFields: fields.filter((f) => f.system).length,
    customFields: fields.filter((f) => !f.system).length,
    fieldsWithValidation: fields.filter((f) => f.validation.required || f.validation.pattern)
      .length,
    fieldsWithOptions: fields.filter((f) => f.options && f.options.length > 0).length
  }
}

function validateFieldValue(field: CustomFieldDefinition, rawValue: any): FieldValidationResult {
  const errors: FieldValidationResult['errors'] = []
  let value = rawValue

  if (value === undefined || value === null || value === '') {
    if (field.validation.required) {
      return {
        valid: false,
        value: null,
        errors: [{ field: field.label, message: `${field.label} is required`, code: 'REQUIRED' }]
      }
    }
    return { valid: true, value: field.defaultValue || null, errors: [] }
  }

  switch (field.fieldType) {
    case 'email':
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
        errors.push({ field: field.label, message: 'Invalid email format', code: 'INVALID_EMAIL' })
      }
      value = String(value).toLowerCase().trim()
      break
    case 'phone':
      value = String(value)
        .replace(/[^\d+()-\s]/g, '')
        .trim()
      if (field.validation.pattern && !new RegExp(field.validation.pattern).test(value)) {
        errors.push({
          field: field.label,
          message: field.validation.patternMessage || 'Invalid phone format',
          code: 'INVALID_PHONE'
        })
      }
      break
    case 'url':
      try {
        value = new URL(String(value)).toString()
      } catch {
        errors.push({ field: field.label, message: 'Invalid URL format', code: 'INVALID_URL' })
      }
      break
    case 'number':
    case 'currency': {
      const num = Number(value)
      if (isNaN(num))
        errors.push({ field: field.label, message: 'Must be a number', code: 'INVALID_NUMBER' })
      else {
        if (field.validation.min !== undefined && num < field.validation.min)
          errors.push({
            field: field.label,
            message: `Must be >= ${field.validation.min}`,
            code: 'MIN_VALUE'
          })
        if (field.validation.max !== undefined && num > field.validation.max)
          errors.push({
            field: field.label,
            message: `Must be <= ${field.validation.max}`,
            code: 'MAX_VALUE'
          })
        value = field.fieldType === 'currency' ? Math.round(num * 100) / 100 : num
      }
      break
    }
    case 'date':
    case 'datetime': {
      const d = new Date(value)
      if (isNaN(d.getTime()))
        errors.push({ field: field.label, message: 'Invalid date format', code: 'INVALID_DATE' })
      else value = d.getTime()
      break
    }
    case 'select':
      if (field.options && !field.options.some((o) => o.value === value)) {
        errors.push({
          field: field.label,
          message: 'Invalid option selected',
          code: 'INVALID_OPTION'
        })
      }
      break
    case 'multiselect': {
      const arr = Array.isArray(value) ? value : [value]
      if (field.options) {
        const invalid = arr.filter((v) => !field.options!.some((o) => o.value === v))
        if (invalid.length > 0)
          errors.push({
            field: field.label,
            message: `Invalid options: ${invalid.join(', ')}`,
            code: 'INVALID_OPTIONS'
          })
      }
      value = arr
      break
    }
    case 'textarea':
    case 'text':
      value = String(value)
      if (field.validation.minLength && value.length < field.validation.minLength) {
        errors.push({
          field: field.label,
          message: `Minimum ${field.validation.minLength} characters`,
          code: 'MIN_LENGTH'
        })
      }
      if (field.validation.maxLength && value.length > field.validation.maxLength) {
        errors.push({
          field: field.label,
          message: `Maximum ${field.validation.maxLength} characters`,
          code: 'MAX_LENGTH'
        })
      }
      if (field.validation.pattern && !new RegExp(field.validation.pattern).test(value)) {
        errors.push({
          field: field.label,
          message: field.validation.patternMessage || 'Invalid format',
          code: 'PATTERN_MISMATCH'
        })
      }
      break
  }

  return { valid: errors.length === 0, value, errors }
}

function canEditField(field: CustomFieldDefinition, role: string): boolean {
  const scope = field.visibility.scope
  if (scope === 'all') return true
  const roleHierarchy = ['rep', 'manager', 'admin']
  const userLevel = roleHierarchy.indexOf(role)
  const requiredLevel = roleHierarchy.indexOf(scope)
  return userLevel >= requiredLevel
}

function canViewField(field: CustomFieldDefinition, role: string): boolean {
  return canEditField(field, role)
}

function getEntityTable(entityType: EntityType): any {
  switch (entityType) {
    case 'lead':
      return leads
    default:
      return null
  }
}
