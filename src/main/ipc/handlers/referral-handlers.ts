import { ipcMain } from 'electron'

export function setupReferralHandlers(container: any, db: any) {
  ipcMain.handle('referral:list', async (_, { programId, referrerId } = {}) => {
    try {
      const { getReferrals } = await import('../../services/referral-tracker')
      const referrals = getReferrals(programId, referrerId)
      return { success: true, referrals }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:create', async (_, body) => {
    try {
      const { createReferral, saveReferral } = await import('../../services/referral-tracker')
      const referral = createReferral(body)
      await saveReferral(referral)
      return { success: true, referral }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:delete', async (_, { id }) => {
    try {
      const { deleteReferral } = await import('../../services/referral-tracker')
      const success = await deleteReferral(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:get', async (_, { id }) => {
    try {
      const { getReferral } = await import('../../services/referral-tracker')
      const referral = getReferral(id)
      return { success: true, referral }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:getForLead', async (_, { leadId }) => {
    try {
      const { getReferralsForLead } = await import('../../services/referral-tracker')
      const data = await getReferralsForLead(leadId)
      return { success: true, ...data }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:issueReward', async (_, { referralId }) => {
    try {
      const { issueReferralReward } = await import('../../services/referral-tracker')
      const success = await issueReferralReward(referralId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:updateStatus', async (_, { referralId, status }) => {
    try {
      const { updateReferralStatus } = await import('../../services/referral-tracker')
      const success = await updateReferralStatus(referralId, status)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:checkExpired', async () => {
    try {
      const { checkExpiredReferrals } = await import('../../services/referral-tracker')
      const result = await checkExpiredReferrals()
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:listPrograms', async () => {
    try {
      const { getReferralPrograms } = await import('../../services/referral-tracker')
      const programs = getReferralPrograms()
      return { success: true, programs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:createProgram', async (_, body) => {
    try {
      const { createReferralProgram, saveReferralProgram } =
        await import('../../services/referral-tracker')
      const program = createReferralProgram(body)
      await saveReferralProgram(program)
      return { success: true, program }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:deleteProgram', async (_, { id }) => {
    try {
      const { deleteReferralProgram } = await import('../../services/referral-tracker')
      const success = await deleteReferralProgram(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:getDefaults', async () => {
    try {
      const { getDefaultPrograms } = await import('../../services/referral-tracker')
      const programs = await getDefaultPrograms()
      return { success: true, programs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:stats', async () => {
    try {
      const { getReferralStats } = await import('../../services/referral-tracker')
      const stats = await getReferralStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
