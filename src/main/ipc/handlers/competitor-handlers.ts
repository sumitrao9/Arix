import { ipcMain } from 'electron'

export function setupCompetitorHandlers(container: any, db: any) {
  ipcMain.handle('competitor:list', async () => {
    try {
      const { getCompetitors } = await import('../../services/competitor-intelligence')
      const competitors = getCompetitors()
      return { success: true, competitors }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:create', async (_, body) => {
    try {
      const { createCompetitor, saveCompetitor } =
        await import('../../services/competitor-intelligence')
      const competitor = createCompetitor(body)
      await saveCompetitor(competitor)
      return { success: true, competitor }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:update', async (_, body) => {
    try {
      const { getCompetitors, saveCompetitor } =
        await import('../../services/competitor-intelligence')
      const list = getCompetitors()
      const competitor = list.find((c) => c.id === body.id)
      if (!competitor) return { success: false, error: 'Competitor not found' }
      const updated = { ...competitor, ...body, updatedAt: Date.now() }
      const success = await saveCompetitor(updated)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:delete', async (_, { id }) => {
    try {
      const { deleteCompetitor } = await import('../../services/competitor-intelligence')
      const success = await deleteCompetitor(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:get', async (_, { id }) => {
    try {
      const { getCompetitors } = await import('../../services/competitor-intelligence')
      const competitor = getCompetitors().find((c) => c.id === id)
      return { success: true, competitor }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:detectMentions', async (_, { content, competitorId }) => {
    try {
      const { detectCompetitorMentions } = await import('../../services/competitor-intelligence')
      const matches = detectCompetitorMentions(content, competitorId)
      return { success: true, mentions: matches }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:getMentions', async (_, { competitorId }) => {
    try {
      const { getCompetitorMentions } = await import('../../services/competitor-intelligence')
      const mentions = getCompetitorMentions(competitorId)
      return { success: true, mentions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:getInsight', async (_, { competitorId }) => {
    try {
      const { getCompetitorInsight } = await import('../../services/competitor-intelligence')
      const insight = getCompetitorInsight(competitorId)
      return { success: true, insight }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:getAllInsights', async () => {
    try {
      const { getAllCompetitorInsights } = await import('../../services/competitor-intelligence')
      const insights = getAllCompetitorInsights()
      return { success: true, insights }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:getStats', async () => {
    try {
      const { getCompetitorStats } = await import('../../services/competitor-intelligence')
      const stats = await getCompetitorStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:scanEmails', async () => {
    try {
      const { scanEmailsForCompetitors } = await import('../../services/competitor-intelligence')
      const results = await scanEmailsForCompetitors()
      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:addDefaults', async () => {
    try {
      const { addDefaultCompetitors } = await import('../../services/competitor-intelligence')
      await addDefaultCompetitors()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
