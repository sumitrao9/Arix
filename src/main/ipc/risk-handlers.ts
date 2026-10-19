import { ipcMain } from 'electron'
import {
  getRisks,
  getRiskById,
  createRisk,
  updateRisk,
  deleteRisk,
  getDependencies,
  addDependency,
  removeDependency
} from '../services/risk'

export function setupRiskHandlers() {
  const CHANNELS = [
    'risk:list',
    'risk:get',
    'risk:create',
    'risk:update',
    'risk:delete',
    'dependency:list',
    'dependency:add',
    'dependency:remove'
  ]
  for (const ch of CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('risk:list', async (_, filters) => {
    try {
      return { success: true, risks: getRisks(filters) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('risk:get', async (_, { id }) => {
    try {
      return { success: true, risk: getRiskById(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('risk:create', async (_, risk) => {
    try {
      return { success: true, risk: createRisk(risk) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('risk:update', async (_, { id, updates }) => {
    try {
      return { success: true, risk: updateRisk(id, updates) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('risk:delete', async (_, { id }) => {
    try {
      return { success: deleteRisk(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('dependency:list', async () => {
    try {
      return { success: true, dependencies: getDependencies() }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('dependency:add', async (_, dep) => {
    try {
      return { success: true, dependency: addDependency(dep) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('dependency:remove', async (_, { id }) => {
    try {
      return { success: removeDependency(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
