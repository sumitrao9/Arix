import { ipcMain } from 'electron'

export function setupSocialHandlers(container: any, db: any) {
  ipcMain.handle('social:scrapeLinkedIn', async (_, { linkedinUrl }) => {
    try {
      const { scrapeLinkedInCompany } = await import('../../services/social-scraper')
      const data = await scrapeLinkedInCompany(linkedinUrl)
      return { success: !!data, data }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:scrapeTwitter', async (_, { username }) => {
    try {
      const { scrapeTwitterProfile } = await import('../../services/social-scraper')
      const data = await scrapeTwitterProfile(username)
      return { success: !!data, data }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:scrapeCrunchbase', async (_, { crunchbaseUrl }) => {
    try {
      const { scrapeCrunchbase } = await import('../../services/social-scraper')
      const data = await scrapeCrunchbase(crunchbaseUrl)
      return { success: !!data, data }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:scrapeAndEnrich', async (_, { leadId, data }) => {
    try {
      const { enrichLeadFromSocial } = await import('../../services/social-scraper')
      const result = await enrichLeadFromSocial(leadId, data)
      return { success: !!result, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:enrich', async (_, { leadId, data }) => {
    try {
      const { enrichLeadFromSocial } = await import('../../services/social-scraper')
      const result = await enrichLeadFromSocial(leadId, data)
      return { success: !!result, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:stats', async () => {
    try {
      const { getSocialEnrichmentStats } = await import('../../services/social-scraper')
      const stats = await getSocialEnrichmentStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:history', async (_, { leadId }) => {
    try {
      const { getSocialEnrichmentHistory } = await import('../../services/social-scraper')
      const history = await getSocialEnrichmentHistory(leadId)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
