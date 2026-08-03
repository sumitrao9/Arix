import { ipcMain } from 'electron'

export function setupProposalHandlers(container: any, db: any) {
  ipcMain.handle('proposal:list', async (_, { leadId } = {}) => {
    try {
      const { getProposals } = await import('../../services/proposal-builder')
      const proposals = getProposals(leadId)
      return { success: true, proposals }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:create', async (_, body) => {
    try {
      const { createProposal, saveProposal } = await import('../../services/proposal-builder')
      const proposal = createProposal(body)
      await saveProposal(proposal)
      return { success: true, proposal }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:get', async (_, { id }) => {
    try {
      const { getProposal } = await import('../../services/proposal-builder')
      const proposal = getProposal(id)
      return { success: true, proposal }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:delete', async (_, { id }) => {
    try {
      const { deleteProposal } = await import('../../services/proposal-builder')
      const success = await deleteProposal(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:calculatePricing', async (_, body) => {
    try {
      const { calculateProposalPricing } = await import('../../services/proposal-builder')
      const total = await calculateProposalPricing(body.basePrice, body.rules || [], body.quantity)
      return { success: true, total }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:listTemplates', async () => {
    try {
      const { getProposalTemplates } = await import('../../services/proposal-builder')
      const templates = getProposalTemplates()
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:createTemplate', async (_, body) => {
    try {
      const { createProposalTemplate, saveProposalTemplate } =
        await import('../../services/proposal-builder')
      const template = createProposalTemplate(body)
      await saveProposalTemplate(template)
      return { success: true, template }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:deleteTemplate', async (_, { id }) => {
    try {
      const { deleteProposalTemplate } = await import('../../services/proposal-builder')
      const success = await deleteProposalTemplate(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:getDefaults', async () => {
    try {
      const { getDefaultTemplates } = await import('../../services/proposal-builder')
      const templates = await getDefaultTemplates()
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:stats', async () => {
    try {
      const { getProposalStats } = await import('../../services/proposal-builder')
      const stats = await getProposalStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:updateStatus', async (_, { proposalId, status }) => {
    try {
      const { updateProposalStatus } = await import('../../services/proposal-builder')
      const success = await updateProposalStatus(proposalId, status)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
