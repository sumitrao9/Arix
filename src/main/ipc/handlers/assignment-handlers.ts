import { ipcMain } from 'electron'
import Store from 'electron-store'
import { leads } from '../../db/schema'
import { eq } from 'drizzle-orm'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupAssignmentHandlers(container: any, db: any) {
  ipcMain.handle('assignment:listOwners', async () => {
    try {
      const { getOwners } = await import('../../services/lead-assignment')
      const owners = getOwners()
      return { success: true, owners }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:createOwner', async (_, body) => {
    try {
      const { createOwner, saveOwner } = await import('../../services/lead-assignment')
      const owner = createOwner(body)
      await saveOwner(owner)
      return { success: true, owner }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:deleteOwner', async (_, { id }) => {
    try {
      const { deleteOwner } = await import('../../services/lead-assignment')
      const success = await deleteOwner(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:updateOwner', async (_, body) => {
    try {
      const { saveOwner } = await import('../../services/lead-assignment')
      const success = await saveOwner(body)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:listRules', async () => {
    try {
      const { getRules } = await import('../../services/lead-assignment')
      const rules = getRules()
      return { success: true, rules }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:createRule', async (_, body) => {
    try {
      const { createRule, saveRule } = await import('../../services/lead-assignment')
      const rule = createRule(body)
      await saveRule(rule)
      return { success: true, rule }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:deleteRule', async (_, { id }) => {
    try {
      const { deleteRule } = await import('../../services/lead-assignment')
      const success = await deleteRule(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:updateRule', async (_, body) => {
    try {
      const { saveRule } = await import('../../services/lead-assignment')
      const success = await saveRule(body)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:assignLead', async (_, { leadId, strategy }) => {
    try {
      const { assignLead } = await import('../../services/lead-assignment')
      const result = await assignLead(leadId, strategy)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:autoAssign', async (_, { strategy }) => {
    try {
      const { autoAssignUnassignedLeads } = await import('../../services/lead-assignment')
      const results = await autoAssignUnassignedLeads(strategy)
      const assignedCount = results.filter((r: any) => r.success).length
      return { success: true, results, assignedCount }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:bulkAssign', async (_, { leadIds, strategy }) => {
    try {
      const { assignLeadsBulk } = await import('../../services/lead-assignment')
      const results = await assignLeadsBulk(leadIds, strategy)
      return { success: true, results, assignedCount: results.filter((r) => r.success).length }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:reassignLead', async (_, { leadId, newOwnerId }) => {
    try {
      const { reassignLead } = await import('../../services/lead-assignment')
      const success = await reassignLead(leadId, newOwnerId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:stats', async () => {
    try {
      const { getAssignmentStats } = await import('../../services/lead-assignment')
      const stats = await getAssignmentStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
