import { ipcMain } from 'electron'
import {
  createSLATemplate,
  saveSLATemplate,
  getSLATemplates,
  getSLATemplate,
  deleteSLATemplate,
  startTimer,
  completeTimer,
  checkSLAs,
  escalateTimer,
  getActiveTimers,
  getTimer,
  getEscalations,
  getTemplate,
  getSLAStats,
  initializeDefaultTemplates,
  cancelAllTimersForLead,
  triggerOnStatusChange,
  getSLAEscalations,
  resolveEscalation
} from '../services/sla-manager'

export function setupSLAHandlers() {
  const ALL_CHANNELS = [
    'sla:templates',
    'sla:saveTemplate',
    'sla:deleteTemplate',
    'sla:startTimer',
    'sla:check',
    'sla:escalate',
    'sla:stats',
    'sla:initDefaults',
    'sla:cancelTimers',
    'sla:triggerStatus',
    'sla:getEscalations',
    'sla:resolveEscalation',
    'sla:getTimers'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('sla:templates', async () => {
    try {
      const templates = getSLATemplates()
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sla:saveTemplate', async (_, template) => {
    try {
      const newTemplate = createSLATemplate(template)
      await saveSLATemplate(newTemplate)
      return { success: true, template: newTemplate }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sla:deleteTemplate', async (_, { templateId }) => {
    try {
      const success = await deleteSLATemplate(templateId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sla:startTimer', async (_, { leadId, templateId }) => {
    try {
      const timer = await startTimer(leadId, templateId)
      return { success: !!timer, timer }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sla:check', async () => {
    try {
      const result = await checkSLAs()
      return { success: true, ...result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // checkSLAs() only returns run counts (checked/breached/escalated), not the
  // timer list -- nothing ever exposed getActiveTimers() to the renderer, so
  // the panel's "timers" state silently held the sla:check summary object
  // instead of an array.
  ipcMain.handle('sla:getTimers', async () => {
    try {
      const timers = getActiveTimers()
      return { success: true, timers }
    } catch (err: any) {
      return { success: false, error: err.message, timers: [] }
    }
  })

  ipcMain.handle('sla:escalate', async (_, { timerId, action, target }) => {
    try {
      const success = await escalateTimer(timerId, action, target)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sla:stats', async () => {
    try {
      const stats = await getSLAStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sla:initDefaults', async () => {
    try {
      await initializeDefaultTemplates()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sla:cancelTimers', async (_, { leadId }) => {
    try {
      await cancelAllTimersForLead(leadId)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sla:triggerStatus', async (_, { leadId, newStatus }) => {
    try {
      await triggerOnStatusChange(leadId, newStatus)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sla:getEscalations', async (_, { leadId } = {}) => {
    try {
      const escalations = await getSLAEscalations(leadId)
      return { success: true, escalations }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sla:resolveEscalation', async (_, { escalationId }) => {
    try {
      const resolved = await resolveEscalation(escalationId)
      if (!resolved) return { success: false, error: 'Escalation not found' }
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
