import { ipcMain } from 'electron'

export function setupFollowupHandlers(container: any, db: any) {
  ipcMain.handle('followup:getSuggestions', async (_, { leadId }) => {
    try {
      const { getFollowUpSuggestionsForLead } = await import('../../services/follow-up-suggestions')
      const suggestions = await getFollowUpSuggestionsForLead(leadId)
      return { success: true, suggestions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('followup:getTopActions', async (_, { limit }) => {
    try {
      const { getTopSuggestedActions } = await import('../../services/follow-up-suggestions')
      const actions = await getTopSuggestedActions(limit || 20)
      return { success: true, actions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('followup:markCompleted', async (_, { suggestionId }) => {
    try {
      const { markSuggestionCompleted } = await import('../../services/follow-up-suggestions')
      const success = await markSuggestionCompleted(suggestionId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('followup:getStats', async () => {
    try {
      const { getFollowUpStats } = await import('../../services/follow-up-suggestions')
      const stats = await getFollowUpStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('followup:getRules', async () => {
    try {
      const { getFollowUpRules } = await import('../../services/follow-up-suggestions')
      const rules = await getFollowUpRules()
      return { success: true, rules }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
