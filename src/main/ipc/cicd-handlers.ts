import { ipcMain } from 'electron'
import {
  getPipelines,
  getPipelineById,
  createPipeline,
  updatePipeline,
  deletePipeline,
  runPipeline
} from '../services/cicd'

export function setupCICDHandlers() {
  const CHANNELS = [
    'cicd:list',
    'cicd:get',
    'cicd:create',
    'cicd:update',
    'cicd:delete',
    'cicd:run'
  ]
  for (const ch of CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('cicd:list', async (_, filters) => {
    try {
      return { success: true, pipelines: getPipelines(filters) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('cicd:get', async (_, { id }) => {
    try {
      return { success: true, pipeline: getPipelineById(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('cicd:create', async (_, pipe) => {
    try {
      return { success: true, pipeline: createPipeline(pipe) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('cicd:update', async (_, { id, updates }) => {
    try {
      return { success: true, pipeline: updatePipeline(id, updates) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('cicd:delete', async (_, { id }) => {
    try {
      return { success: deletePipeline(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('cicd:run', async (_, { id }) => {
    try {
      return { success: true, pipeline: runPipeline(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
