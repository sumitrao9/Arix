import { ipcMain } from 'electron'

export function setupInboxHandlers(container: any, db: any) {
  ipcMain.handle('inbox:check', async (_, { email }) => {
    try {
      const { checkInboxPlacement } = await import('../../services/inbox-placement')
      const result = await checkInboxPlacement(email)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('inbox:bulkCheck', async (_, { emails }) => {
    try {
      const { bulkCheckInboxPlacement } = await import('../../services/inbox-placement')
      const results = await bulkCheckInboxPlacement(emails || [])
      const avgScore =
        results.length > 0
          ? Math.round(
              results.reduce((sum: number, r: any) => sum + r.overallScore, 0) / results.length
            )
          : 0
      return {
        success: true,
        results,
        summary: {
          total: results.length,
          avgScore,
          grade: avgScore >= 80 ? 'A' : avgScore >= 60 ? 'B' : avgScore >= 40 ? 'C' : 'D'
        }
      }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('inbox:blacklists', async (_, { domain, ip }) => {
    try {
      const { checkBlacklists } = await import('../../services/inbox-placement')
      const results = await checkBlacklists(domain || '', ip || undefined)
      const listed = results.filter((r: any) => r.listed)
      return { success: true, results, listed: listed.length > 0, listedCount: listed.length }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('inbox:history', async (_, { limit }) => {
    try {
      const { getInboxPlacementHistory } = await import('../../services/inbox-placement')
      const history = await getInboxPlacementHistory(limit || 50)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('inbox:averageScore', async () => {
    try {
      const { getAverageInboxScore } = await import('../../services/inbox-placement')
      const score = await getAverageInboxScore()
      return { success: true, score }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
