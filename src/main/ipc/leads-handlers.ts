import { ipcMain } from 'electron'
import Store from 'electron-store'
import { db } from '../db/client'
import { leads, savedViews, leadReminders, blacklist, jobQueue } from '../db/schema'
import { eq as eqDrizzle, count, sql, and, desc } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import { enrichLeadData } from '../services/enricher'
import { AutomationService } from '../services/automation'
import { JobQueue } from '../job-queue'
import { z } from 'zod'
import {
  mergeLeads,
  findDuplicateGroups,
  buildDuplicateCandidates,
  computeSimilarity,
  extractDomain,
  extractEmailDomain
} from '../services/dedupe'
import { DedupeWorkerPool } from '../services/dedupe-pool'
import { leadSchema } from '../../shared/validation'
import { ScreenshotService } from '../services/screenshot'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default

export function setupLeadsHandlers(container: any, db: any, store: any) {
  const leadCreateSchema = z.object({
    businessName: z.string().min(1),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    website: z.string().url().optional(),
    category: z.string().optional(),
    leadSource: z.string().optional(),
    priority: z.string().optional(),
    tags: z.array(z.string()).optional(),
    notes: z.string().optional(),
    owner: z.string().optional()
  })

  const leadUpdateSchema = z.object({
    businessName: z.string().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    status: z.string().optional(),
    priority: z.string().optional(),
    tags: z.array(z.string()).optional(),
    notes: z.string().optional(),
    owner: z.string().optional()
  })

  const leadIdSchema = z.object({
    id: z.string().min(1)
  })
  const ALL_CHANNELS = [
    'leads:list',
    'leads:add',
    'leads:update',
    'leads:delete',
    'leads:clear',
    'leads:importCSV',
    'leads:enrich',
    'leads:deep-enrich',
    'leads:generate-proposal',
    'leads:auto-note',
    'leads:listDuplicates',
    'leads:merge',
    'leads:validateEmails',
    'leads:dedupe',
    'leads:listSavedViews',
    'leads:saveView',
    'leads:deleteView',
    'leads:setOwner',
    'leads:setFollowUp',
    'leads:addReminder',
    'leads:listReminders',
    'leads:completeReminder',
    'leads:setWinLoss',
    'leads:setDoNotContact',
    'leads:setTerritory',
    'leads:setReferralSource',
    'leads:exportGoogleSheets',
    'leads:captureScreenshot'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('leads:list', async () => {
    return await db.select().from(leads)
  })

  ipcMain.handle('leads:add', async (_, leadData) => {
    const now = Date.now()

    // Check if duplicate exists by email or website
    let existingLead: any = null
    if (leadData.email) {
      const match = await db
        .select()
        .from(leads)
        .where(eqDrizzle(leads.email, leadData.email))
        .limit(1)
      if (match.length > 0) existingLead = match[0]
    }
    if (!existingLead && leadData.website) {
      const match = await db
        .select()
        .from(leads)
        .where(eqDrizzle(leads.website, leadData.website))
        .limit(1)
      if (match.length > 0) existingLead = match[0]
    }
    if (!existingLead && leadData.businessName) {
      const match = await db
        .select()
        .from(leads)
        .where(eqDrizzle(leads.businessName, leadData.businessName))
        .limit(1)
      if (match.length > 0) existingLead = match[0]
    }

    if (existingLead) {
      // Merge values into the existing lead record
      const updateData: any = {
        updatedAt: now
      }
      if (leadData.phone && !existingLead.phone) updateData.phone = leadData.phone
      if (leadData.email && !existingLead.email) updateData.email = leadData.email
      if (leadData.address && !existingLead.address) updateData.address = leadData.address
      if (leadData.category && !existingLead.category) updateData.category = leadData.category
      if (leadData.notes)
        updateData.notes = (existingLead.notes ? existingLead.notes + '\n' : '') + leadData.notes

      await db.update(leads).set(updateData).where(eqDrizzle(leads.id, existingLead.id))
      return { success: true, id: existingLead.id, merged: true }
    }

    const id = randomUUID()
    const dedupeKey =
      leadData.dedupeKey || leadData.website || leadData.email || `${leadData.businessName}-${now}`

    await db.insert(leads).values({
      id,
      businessName: leadData.businessName,
      category: leadData.category || null,
      website: leadData.website || null,
      phone: leadData.phone || null,
      email: leadData.email || null,
      address: leadData.address || null,
      googleMapsUrl: leadData.googleMapsUrl || null,
      rating: leadData.rating || null,
      reviewCount: leadData.reviewCount || 0,
      leadSource: leadData.leadSource || 'manual',
      dedupeKey,
      createdAt: now,
      updatedAt: now
    })

    const queue = (global as any).jobQueue || new JobQueue()
    await AutomationService.handleNewLead(id, queue)

    return { success: true, id }
  })

  ipcMain.handle('leads:enrich', async (_, { leadId }) => {
    await enrichLeadData(leadId)
    return { success: true }
  })

  ipcMain.handle('leads:deep-enrich', async (_, { leadId }) => {
    const result = await enrichLeadData(leadId)
    return result
  })

  ipcMain.handle('leads:generate-proposal', async (_, { leadId }) => {
    try {
      const leadArr = await db.select().from(leads).where(eqDrizzle(leads.id, leadId))
      const lead = leadArr[0]
      if (!lead) return { ok: false, error: 'Lead not found' }

      const customFields = lead.customFields ? JSON.parse(lead.customFields) : {}

      const { findOpportunities } = await import('../services/opportunity-analyzer')
      const { buildProposal } = await import('../services/recommendation-engine')

      const opportunities = findOpportunities(
        lead,
        customFields.techStack
          ? {
              detectedAt: customFields.techStack.detectedAt || '',
              categories: customFields.techStack.categories,
              flat: customFields.techStack.flat
            }
          : null,
        customFields.websiteAnalysis ? customFields.websiteAnalysis : null,
        customFields.businessProfile ? customFields.businessProfile : null
      )
      const proposal = buildProposal(opportunities)
      return { ok: true, proposal, opportunities }
    } catch (e: any) {
      console.error('leads:generate-proposal error:', e)
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('leads:auto-note', async (_, { leadId }) => {
    try {
      const leadArr = await db.select().from(leads).where(eqDrizzle(leads.id, leadId))
      const lead = leadArr[0]
      if (!lead) return { ok: false, error: 'Lead not found' }

      const customFields = lead.customFields ? JSON.parse(lead.customFields) : {}
      const { generateAutoNote } = await import('../services/auto-notes')

      const note = generateAutoNote(
        lead,
        customFields.scoreResult || { categories: {}, total: 0, hits: [] },
        customFields.opportunities || []
      )
      return { ok: true, note }
    } catch (e: any) {
      console.error('leads:auto-note error:', e)
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('leads:importCSV', async (_, { content }) => {
    const lines = content.split(/\r?\n/)
    if (lines.length <= 1) return { success: false, error: 'Empty or invalid CSV file' }

    // Parse header row
    const headers = lines[0].split(',').map((h: string) =>
      h
        .replace(/^["']|["']$/g, '')
        .trim()
        .toLowerCase()
    )

    // Find column indexes
    const businessNameIdx = headers.findIndex(
      (h: string) => h.includes('name') || h.includes('business')
    )
    const websiteIdx = headers.findIndex((h: string) => h.includes('site') || h.includes('web'))
    const emailIdx = headers.findIndex((h: string) => h.includes('mail'))
    const phoneIdx = headers.findIndex((h: string) => h.includes('phone') || h.includes('tel'))
    const addressIdx = headers.findIndex(
      (h: string) => h.includes('address') || h.includes('location') || h.includes('addr')
    )
    const categoryIdx = headers.findIndex(
      (h: string) => h.includes('category') || h.includes('niche')
    )

    if (businessNameIdx === -1) {
      return { success: false, error: 'Could not find Business Name column' }
    }

    let imported = 0
    let skipped = 0

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue

      // Handle simple comma separation (ignoring quoted commas for lightweight helper)
      const cells = line
        .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
        .map((c) => c.replace(/^["']|["']$/g, '').trim())
      if (cells.length <= businessNameIdx) continue

      const businessName = cells[businessNameIdx]
      if (!businessName) continue

      const website = websiteIdx !== -1 ? cells[websiteIdx] : null
      const email = emailIdx !== -1 ? cells[emailIdx] : null
      const phone = phoneIdx !== -1 ? cells[phoneIdx] : null
      const address = addressIdx !== -1 ? cells[addressIdx] : null
      const category = categoryIdx !== -1 ? cells[categoryIdx] : null

      const now = Date.now()
      const dedupeKey = email || website || `${businessName}-${now}`

      try {
        const id = randomUUID()
        await db.insert(leads).values({
          id,
          businessName,
          category,
          website,
          phone,
          email,
          address,
          leadSource: 'csv-import',
          dedupeKey,
          createdAt: now,
          updatedAt: now
        })
        imported++
      } catch (err) {
        skipped++
      }
    }

    return { success: true, imported, skipped }
  })

  ipcMain.handle('leads:update', async (_, { leadId, updateData }) => {
    const now = Date.now()
    const lead = await db.select().from(leads).where(eqDrizzle(leads.id, leadId)).limit(1)
    if (!lead.length) return { success: false, error: 'Lead not found' }

    const history = lead[0].history ? JSON.parse(lead[0].history) : []
    if (updateData.status && updateData.status !== lead[0].status) {
      history.push({
        event: `Status changed from ${lead[0].status || 'New'} to ${updateData.status}`,
        timestamp: now
      })
    }
    if (updateData.notes && updateData.notes !== lead[0].notes) {
      history.push({ event: 'Lead notes updated', timestamp: now })
    }
    if (updateData.priority && updateData.priority !== lead[0].priority) {
      history.push({
        event: `Priority changed from ${lead[0].priority || 'B'} to ${updateData.priority}`,
        timestamp: now
      })
    }

    await db
      .update(leads)
      .set({ ...updateData, history: JSON.stringify(history), updatedAt: now })
      .where(eqDrizzle(leads.id, leadId))
    return { success: true }
  })

  ipcMain.handle('leads:delete', async (_, { leadId }) => {
    await db.delete(leads).where(eqDrizzle(leads.id, leadId))
    return { success: true }
  })

  ipcMain.handle('leads:clear', async () => {
    await db.delete(leads)
    return { success: true }
  })

  // --- Saved Views ---
  ipcMain.handle('leads:listSavedViews', async () => {
    return await db.select().from(savedViews)
  })

  ipcMain.handle('leads:saveView', async (_, { name, filtersJson, columnsJson, sortJson }) => {
    const id = `sv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(savedViews).values({
      id,
      name,
      filtersJson: JSON.stringify(filtersJson),
      columnsJson: JSON.stringify(columnsJson),
      sortJson: sortJson ? JSON.stringify(sortJson) : null,
      createdAt: Date.now()
    })
    return { success: true, id }
  })

  ipcMain.handle('leads:deleteView', async (_, { viewId }) => {
    await db.delete(savedViews).where(eqDrizzle(savedViews.id, viewId))
    return { success: true }
  })

  // --- Lead Owner ---
  ipcMain.handle('leads:setOwner', async (_, { leadId, owner }) => {
    await db.update(leads).set({ owner, updatedAt: Date.now() }).where(eqDrizzle(leads.id, leadId))
    return { success: true }
  })

  // --- Follow-up & Reminders ---
  ipcMain.handle('leads:setFollowUp', async (_, { leadId, dueAt }) => {
    await db
      .update(leads)
      .set({ nextFollowUpAt: dueAt, updatedAt: Date.now() })
      .where(eqDrizzle(leads.id, leadId))
    return { success: true }
  })

  ipcMain.handle('leads:addReminder', async (_, { leadId, title, dueAt }) => {
    const id = `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(leadReminders).values({
      id,
      leadId,
      title,
      dueAt,
      status: 'pending',
      createdAt: Date.now()
    })
    return { success: true, id }
  })

  ipcMain.handle('leads:listReminders', async (_, { leadId }) => {
    return await db.select().from(leadReminders).where(eqDrizzle(leadReminders.leadId, leadId))
  })

  ipcMain.handle('leads:completeReminder', async (_, { reminderId }) => {
    await db
      .update(leadReminders)
      .set({ status: 'completed' })
      .where(eqDrizzle(leadReminders.id, reminderId))
    return { success: true }
  })

  // --- Win/Loss ---
  ipcMain.handle('leads:setWinLoss', async (_, { leadId, reason }) => {
    await db
      .update(leads)
      .set({ winLossReason: reason, updatedAt: Date.now() })
      .where(eqDrizzle(leads.id, leadId))
    return { success: true }
  })

  // --- Do Not Contact ---
  ipcMain.handle('leads:setDoNotContact', async (_, { leadId, enabled }) => {
    await db
      .update(leads)
      .set({ doNotContact: enabled, updatedAt: Date.now() })
      .where(eqDrizzle(leads.id, leadId))
    return { success: true }
  })

  // --- Territory ---
  ipcMain.handle('leads:setTerritory', async (_, { leadId, territory }) => {
    await db
      .update(leads)
      .set({ territory, updatedAt: Date.now() })
      .where(eqDrizzle(leads.id, leadId))
    return { success: true }
  })

  // --- Referral Source ---
  ipcMain.handle('leads:setReferralSource', async (_, { leadId, referralSource }) => {
    await db
      .update(leads)
      .set({ referralSource, updatedAt: Date.now() })
      .where(eqDrizzle(leads.id, leadId))
    return { success: true }
  })

  // --- Google Sheets Export ---
  ipcMain.handle('leads:exportGoogleSheets', async (_, { leadIds, spreadsheetId }) => {
    const selectedLeads = leadIds?.length
      ? await db.select().from(leads).where(eqDrizzle(leads.id, leadIds[0]))
      : await db.select().from(leads)

    const exportData = selectedLeads.map((l) => ({
      businessName: l.businessName,
      email: l.email,
      phone: l.phone,
      website: l.website,
      status: l.status,
      priority: l.priority,
      owner: l.owner,
      territory: l.territory,
      lastContacted: l.updatedAt ? new Date(l.updatedAt).toISOString() : ''
    }))

    return {
      success: true,
      exported: exportData.length,
      data: exportData,
      spreadsheetId: spreadsheetId || `export-${Date.now()}`
    }
  })

  // --- Screenshot ---
  ipcMain.handle('leads:captureScreenshot', async (_, { leadId, website }) => {
    const res = await ScreenshotService.captureLeadScreenshot(website, leadId)
    if (res.success && res.filePath) {
      await db
        .update(leads)
        .set({ screenshotPath: res.filePath, updatedAt: Date.now() })
        .where(eqDrizzle(leads.id, leadId))
    }
    return res
  })

  // --- Deduplication ---
  ipcMain.handle('leads:listDuplicates', async () => {
    const allLeads = await db.select().from(leads)
    const groups = findDuplicateGroups(allLeads)
    const candidates = buildDuplicateCandidates(groups)
    return { success: true, groups, candidates }
  })

  ipcMain.handle('leads:dedupe', async (_, { threshold = 0.8 }) => {
    const allLeads = await db.select().from(leads)
    const groups = findDuplicateGroups(allLeads, threshold)
    const merged = groups.map(mergeLeads).filter(Boolean)
    return { success: true, groups, merged: merged.length }
  })

  // --- Lead Merge ---
  ipcMain.handle('leads:merge', async (_, { lead1Id, lead2Id }) => {
    try {
      const lead1 = (await db.select().from(leads).where(eqDrizzle(leads.id, lead1Id)).limit(1))[0]
      const lead2 = (await db.select().from(leads).where(eqDrizzle(leads.id, lead2Id)).limit(1))[0]

      if (!lead1 || !lead2) return { success: false, error: 'One or both leads not found' }

      const merged = mergeLeads([lead1, lead2])

      await db.update(leads).set(merged).where(eqDrizzle(leads.id, lead1.id))

      await db.delete(leads).where(eqDrizzle(leads.id, lead2.id))

      const queue = (global as any).jobQueue || new JobQueue()
      await AutomationService.handleNewLead(lead1.id, queue)

      return { success: true, mergedId: lead1.id, deletedId: lead2.id }
    } catch (e: any) {
      console.error('leads:merge error:', e)
      return { success: false, error: String(e.message || e) }
    }
  })

  // --- Email Validation ---
  ipcMain.handle('leads:validateEmails', async (_, { leadIds }) => {
    try {
      const { verifyEmail } = await import('../services/email-verification')
      const allLeads = await db.select().from(leads)
      const targetLeads = leadIds?.length
        ? allLeads.filter((l) => leadIds.includes(l.id))
        : allLeads.filter((l) => l.email)

      const results: Array<{ leadId: string; email: string; valid: boolean; reason: string }> = []
      let updated = 0
      for (const lead of targetLeads) {
        if (!lead.email) continue
        const res = await verifyEmail(lead.email)
        results.push({ leadId: lead.id, email: lead.email, valid: res.valid, reason: res.reason })

        if (!res.valid) {
          let tags: string[] = []
          try {
            const parsed = lead.tags ? JSON.parse(lead.tags) : []
            if (Array.isArray(parsed)) tags = parsed
          } catch {
            tags = []
          }
          if (!tags.includes('Bad Email')) {
            tags.push('Bad Email')
            await db
              .update(leads)
              .set({ tags: JSON.stringify(tags), updatedAt: Date.now() })
              .where(eqDrizzle(leads.id, lead.id))
            updated++
          }
        }
      }

      return { success: true, results, updated }
    } catch (e: any) {
      console.error('leads:validateEmails error:', e)
      return { success: false, error: String(e.message || e) }
    }
  })
}
