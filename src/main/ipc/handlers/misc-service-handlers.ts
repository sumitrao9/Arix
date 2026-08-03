import { ipcMain } from 'electron'
import { db } from '../../db/client'
import { leads } from '../../db/schema'
import { eq } from 'drizzle-orm'

export function setupMiscServiceHandlers(_container: any, _db: any) {
  // ─── Deep website analysis pipeline (deep-scan → business/tech/site analyzers) ───
  ipcMain.handle('analysis:deepScanLead', async (_, { leadId }) => {
    try {
      const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
      if (!lead) return { success: false, error: 'Lead not found' }
      if (!lead.website) return { success: false, error: 'Lead has no website on file' }

      const { runDeepScan } = await import('../../services/deep-scan')
      const scan = await runDeepScan(lead.website)

      const { normalizeBusiness } = await import('../../services/normalize-business')
      const business = normalizeBusiness({
        ...lead,
        customFields: {
          ...(lead.customFields ? JSON.parse(lead.customFields as any) : {}),
          deepScan: scan
        }
      })

      const { analyzeBusiness } = await import('../../services/business-analyzer')
      const businessAnswers = analyzeBusiness(lead, business, scan)

      const { analyzeTechnology } = await import('../../services/technology-analyzer')
      const techStack = analyzeTechnology(scan)

      const { analyzeWebsite } = await import('../../services/website-analyzer')
      const websiteAnalysis = await analyzeWebsite(lead.website, scan as any)

      return { success: true, scan, business, businessAnswers, techStack, websiteAnalysis }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Blacklist (email / domain / phone suppression checks) ───
  ipcMain.handle('blacklist:check', async (_, { type, value }) => {
    try {
      const { isBlacklisted } = await import('../../services/blacklist')
      const blocked = await isBlacklisted(type, value)
      return { success: true, blocked }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // Note: 'blacklist:add' is handled by system-handlers.ts (duplicate removed)

  // ─── Send-time scheduling (timezone detection + optimal send window) ───
  ipcMain.handle('scheduler:detectTimezone', async (_, { leadId }) => {
    try {
      const { detectLeadTimezone } = await import('../../services/scheduler')
      const result = await detectLeadTimezone(leadId)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('scheduler:optimalTimes', async (_, { leadIds }) => {
    try {
      const { getOptimalSendTimes } = await import('../../services/scheduler')
      const result = await getOptimalSendTimes(leadIds || [])
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Scheduled sends (persisted future email sends) ───
  ipcMain.handle('scheduledSend:create', async (_, params) => {
    try {
      const { scheduleSend } = await import('../../services/scheduled-send')
      const result = await scheduleSend(params)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('scheduledSend:cancel', async (_, { id }) => {
    try {
      const { cancelScheduledSend } = await import('../../services/scheduled-send')
      const success = await cancelScheduledSend(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('scheduledSend:list', async (_, { status } = {}) => {
    try {
      const { getScheduledSends } = await import('../../services/scheduled-send')
      const sends = await getScheduledSends(status)
      return { success: true, sends }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── LLM-based sentiment analysis (uses configured OpenAI/OpenRouter key) ───
  ipcMain.handle('sentiment:analyzeLead', async (_, { leadId }) => {
    try {
      const { SentimentAnalyzer } = await import('../../services/sentiment-analyzer')
      const analyzer = new SentimentAnalyzer()
      const results = await analyzer.analyzeLead(leadId)
      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('sentiment:history', async (_, { leadId, limit } = {}) => {
    try {
      const { SentimentAnalyzer } = await import('../../services/sentiment-analyzer')
      const analyzer = new SentimentAnalyzer()
      const history = await analyzer.getHistory(leadId, limit)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Spam scoring ─────────────────────────────────────────────────────────────
  ipcMain.handle('spam:check', async (_, { email, subject, body }) => {
    try {
      const { checkSpamScore } = await import('../../services/spam-scorer')
      const result = checkSpamScore(email, subject, body)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('spam:summary', async () => {
    try {
      const { getSpamScoreSummary } = await import('../../services/spam-scorer')
      const summary = await getSpamScoreSummary()
      return { success: true, summary }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Suppression list ────────────────────────────────────────────────────────
  ipcMain.handle('suppression:check', async (_, { email, phone, domain }) => {
    try {
      const { checkSuppression } = await import('../../services/suppression')
      const entries = await checkSuppression(email, phone, domain)
      return { success: true, suppressed: entries.length > 0, entries }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('suppression:add', async (_, { email, phone, domain, reason, notes }) => {
    try {
      const { addToSuppressionList } = await import('../../services/suppression')
      const result = await addToSuppressionList({
        email,
        phone,
        domain,
        reason: reason || 'user_request',
        createdAt: Date.now(),
        notes
      })
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('suppression:stats', async () => {
    try {
      const { getSuppressionStats } = await import('../../services/suppression')
      const stats = await getSuppressionStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Template analytics ──────────────────────────────────────────────────────
  ipcMain.handle('templates:analytics', async (_, { templateId, all } = {}) => {
    try {
      const mod = await import('../../services/template-analytics')
      const result = templateId
        ? await mod.getTemplateAnalytics(templateId)
        : await mod.getAllTemplateAnalytics()
      return { success: true, analytics: result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Read receipts ───────────────────────────────────────────────────────────
  ipcMain.handle('read-receipts:get', async (_, { messageId }) => {
    try {
      const { getReadReceipts, getReadStatus } = await import('../../services/read-receipts')
      const receipts = await getReadReceipts(messageId)
      const status = await getReadStatus(messageId)
      return { success: true, receipts, status }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
