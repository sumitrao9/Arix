import { ipcMain } from 'electron'
import Store from 'electron-store'
import log from 'electron-log'
import {
  createCustomField,
  saveCustomField,
  getCustomFields,
  getCustomField,
  deleteCustomField,
  setCustomFieldValue,
  getCustomFieldValues,
  validateEntityFields,
  getFieldSchema,
  reorderFields,
  duplicateField,
  exportFieldSchema,
  importFieldSchema,
  getFieldGroups,
  getCustomFieldsStats,
  initDefaultFields,
  CustomFieldDefinition
} from '../services/custom-fields'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupCustomFieldsHandlers() {
  const ALL_CHANNELS = [
    'customFields:list',
    'customFields:save',
    'customFields:delete',
    'customFields:getSchema',
    'customFields:validate',
    'customFields:setValue',
    'customFields:getValues',
    'customFields:reorder',
    'customFields:duplicate',
    'customFields:export',
    'customFields:import',
    'customFields:getGroups',
    'customFields:getStats',
    'customFields:initDefaults'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('customFields:list', async (_, { entityType }) => {
    try {
      const fields = getCustomFields(entityType)
      return { success: true, fields }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:save', async (_, field) => {
    try {
      const newField = createCustomField(field)
      await saveCustomField(newField)
      return { success: true, field: newField }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:delete', async (_, { fieldId }) => {
    try {
      const success = await deleteCustomField(fieldId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:getSchema', async (_, { entityType }) => {
    try {
      const schema = await getFieldSchema(entityType)
      return { success: true, schema }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:validate', async (_, { entityType, data }) => {
    try {
      const result = await validateEntityFields(entityType, data)
      return { success: result.valid, ...result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:setValue', async (_, { entityType, entityId, fieldId, value }) => {
    try {
      const result = await setCustomFieldValue(entityType, entityId, fieldId, value)
      return result
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:getValues', async (_, { entityType, entityId }) => {
    try {
      const values = getCustomFieldValues(entityType, entityId)
      return { success: true, values }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:reorder', async (_, { entityType, fieldIds }) => {
    try {
      const success = await reorderFields(entityType, fieldIds)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:duplicate', async (_, { fieldId }) => {
    try {
      const field = await duplicateField(fieldId)
      return { success: !!field, field }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:export', async (_, { entityType }) => {
    try {
      const schema = await exportFieldSchema(entityType)
      return { success: true, schema }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:import', async (_, { schema }) => {
    try {
      const result = await importFieldSchema(schema)
      return { success: true, ...result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:getGroups', async (_, { entityType }) => {
    try {
      const groups = getFieldGroups(entityType)
      return { success: true, groups }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:getStats', async () => {
    try {
      const stats = await getCustomFieldsStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('customFields:initDefaults', async () => {
    try {
      await initDefaultFields()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
