import { ipcMain } from 'electron'

export function setupReportingHandlers(container: any, db: any) {
  ipcMain.handle('reporting:dashboard', async (_, { dateRange } = {}) => {
    try {
      const { generateDashboardReport, parseDateRange } = await import('../../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const report = await generateDashboardReport(range)
      return { success: true, report }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:kpis', async (_, { dateRange } = {}) => {
    try {
      const { getKPIcards, parseDateRange } = await import('../../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const kpis = await getKPIcards(range)
      return { success: true, kpis }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:revenue', async (_, { dateRange } = {}) => {
    try {
      const { getRevenueAttribution, parseDateRange } = await import('../../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const revenue = await getRevenueAttribution(range)
      return { success: true, revenue }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:cohort', async (_, { cohortSize } = {}) => {
    try {
      const { generateCohortAnalysis } = await import('../../services/reporting')
      const cohorts = await generateCohortAnalysis(cohortSize || 'week')
      return { success: true, cohorts }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:exportCSV', async (_, { dateRange } = {}) => {
    try {
      const { generateDashboardReport, parseDateRange, exportReportCSV } =
        await import('../../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const report = await generateDashboardReport(range)
      const csv = await exportReportCSV(report)
      return { success: true, csv }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:exportPDF', async (_, { dateRange } = {}) => {
    try {
      const { generateDashboardReport, parseDateRange, exportReportPDF } =
        await import('../../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const report = await generateDashboardReport(range)
      const pdf = await exportReportPDF(report)
      return { success: true, pdf: pdf.toString('base64') }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:trendStats', async (_, { dateRange } = {}) => {
    try {
      const { generateDashboardReport, parseDateRange } = await import('../../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const report = await generateDashboardReport(range)
      return { success: true, trendData: report.trendData }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:weeklyEmailStats', async (_, { dateRange } = {}) => {
    try {
      const { generateDashboardReport, parseDateRange } = await import('../../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const report = await generateDashboardReport(range)
      return { success: true, weeklyEmailStats: report.dailyEmailStats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
