import { ipcMain } from 'electron'

export function setupNurtureHandlers(container: any, db: any) {
  ipcMain.handle('nurture:listWorkflows', async () => {
    try {
      const { getNurtureWorkflows } = await import('../../services/nurture-workflows')
      const workflows = getNurtureWorkflows()
      return { success: true, workflows }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:createWorkflow', async (_, body) => {
    try {
      const { createNurtureWorkflow, saveNurtureWorkflow } =
        await import('../../services/nurture-workflows')
      const workflow = createNurtureWorkflow(body)
      await saveNurtureWorkflow(workflow)
      return { success: true, workflow }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:getWorkflow', async (_, { id }) => {
    try {
      const { getNurtureWorkflow } = await import('../../services/nurture-workflows')
      const workflow = getNurtureWorkflow(id)
      return { success: true, workflow }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:updateWorkflow', async (_, body) => {
    try {
      const { saveNurtureWorkflow } = await import('../../services/nurture-workflows')
      const success = await saveNurtureWorkflow(body)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:deleteWorkflow', async (_, { id }) => {
    try {
      const { deleteNurtureWorkflow } = await import('../../services/nurture-workflows')
      const success = await deleteNurtureWorkflow(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:startWorkflow', async (_, { id }) => {
    try {
      const { updateNurtureWorkflowStatus } = await import('../../services/nurture-workflows')
      const success = await updateNurtureWorkflowStatus(id, 'active')
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:pauseWorkflow', async (_, { id }) => {
    try {
      const { updateNurtureWorkflowStatus } = await import('../../services/nurture-workflows')
      const success = await updateNurtureWorkflowStatus(id, 'paused')
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:enrollLead', async (_, { leadId, workflowId }) => {
    try {
      const { enrollLeadInWorkflow } = await import('../../services/nurture-workflows')
      const enrollment = await enrollLeadInWorkflow(leadId, workflowId)
      return { success: !!enrollment, enrollment }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:getEnrollments', async (_, { leadId, workflowId } = {}) => {
    try {
      const { getEnrollmentsForLead, getEnrollmentsForWorkflow } =
        await import('../../services/nurture-workflows')
      let enrollments: any[] = []
      if (leadId) enrollments = getEnrollmentsForLead(leadId)
      else if (workflowId) enrollments = getEnrollmentsForWorkflow(workflowId)
      return { success: true, enrollments }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:checkTriggers', async (_, { leadId, triggerType, data }) => {
    try {
      const { checkNurtureTriggers } = await import('../../services/nurture-workflows')
      await checkNurtureTriggers(leadId, triggerType, data)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:processQueue', async () => {
    try {
      const { processNurtureQueue } = await import('../../services/nurture-workflows')
      const result = await processNurtureQueue()
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:getDefaults', async () => {
    try {
      const { getDefaultWorkflows } = await import('../../services/nurture-workflows')
      const workflows = await getDefaultWorkflows()
      return { success: true, workflows }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:stats', async () => {
    try {
      const { getNurtureStats } = await import('../../services/nurture-workflows')
      const stats = await getNurtureStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
