import { ipcMain } from 'electron'
import { executeCrawl, planDomainCrawl } from '../services/crawler'

export function setupCrawlerHandlers() {
  ipcMain.handle('crawler:plan', async (_, { domain }) => {
    try {
      const plan = await planDomainCrawl(domain)
      return { success: plan.status !== 'failed', ...plan }
    } catch (err: any) {
      return {
        success: false,
        domain,
        urls: [],
        totalUrls: 0,
        crawlDelay: 1000,
        status: 'failed',
        error: err.message
      }
    }
  })

  ipcMain.handle('crawler:crawl', async (_, { plan, options = {} }) => {
    try {
      const result = await executeCrawl(plan, options)
      return { success: result.status !== 'failed', ...result }
    } catch (err: any) {
      return {
        success: false,
        domain: plan?.domain,
        urlsCrawled: 0,
        leadsFound: 0,
        status: 'failed',
        error: err.message,
        leads: []
      }
    }
  })
}
