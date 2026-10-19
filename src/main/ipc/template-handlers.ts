import { ipcMain } from 'electron'
import {
  getTemplates,
  getTemplateById,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  cloneTemplate,
  getKickoff,
  createKickoff,
  updateKickoff
} from '../services/project-templates'

export function setupTemplateHandlers() {
  const CHANNELS = [
    'templates:list',
    'templates:get',
    'templates:create',
    'templates:update',
    'templates:delete',
    'templates:clone',
    'kickoff:get',
    'kickoff:create',
    'kickoff:update'
  ]
  for (const ch of CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('templates:list', async (_, filters) => {
    try {
      return { success: true, templates: getTemplates(filters) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('templates:get', async (_, { id }) => {
    try {
      return { success: true, template: getTemplateById(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('templates:create', async (_, tpl) => {
    try {
      return { success: true, template: createTemplate(tpl) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('templates:update', async (_, { id, updates }) => {
    try {
      return { success: true, template: updateTemplate(id, updates) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('templates:delete', async (_, { id }) => {
    try {
      return { success: deleteTemplate(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('templates:clone', async (_, { id }) => {
    try {
      return { success: true, template: cloneTemplate(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('kickoff:get', async (_, { projectId }) => {
    try {
      return { success: true, kickoff: getKickoff(projectId) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('kickoff:create', async (_, data) => {
    try {
      return { success: true, kickoff: createKickoff(data) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('kickoff:update', async (_, { id, updates }) => {
    try {
      return { success: true, kickoff: updateKickoff(id, updates) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
