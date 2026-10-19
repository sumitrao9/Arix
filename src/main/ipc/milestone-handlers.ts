import { ipcMain } from 'electron'
import {
  getMilestones,
  getMilestoneById,
  createMilestone,
  updateMilestone,
  deleteMilestone,
  getMilestoneStats
} from '../services/milestones'

export function setupMilestoneHandlers() {
  const ALL_CHANNELS = [
    'milestones:list',
    'milestones:get',
    'milestones:create',
    'milestones:update',
    'milestones:delete'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('milestones:list', async (_, filters) => {
    try {
      const milestones = getMilestones(filters)
      return { success: true, milestones }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('milestones:get', async (_, { id }) => {
    try {
      const milestone = getMilestoneById(id)
      return { success: true, milestone }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('milestones:create', async (_, milestone) => {
    try {
      const created = createMilestone(milestone)
      return { success: true, milestone: created }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('milestones:update', async (_, { id, updates }) => {
    try {
      const updated = updateMilestone(id, updates)
      return { success: true, milestone: updated }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('milestones:delete', async (_, { id }) => {
    try {
      const deleted = deleteMilestone(id)
      return { success: deleted }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
