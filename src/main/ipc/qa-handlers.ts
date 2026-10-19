import { ipcMain } from 'electron'
import {
  getTestCases,
  getTestCaseById,
  createTestCase,
  updateTestCase,
  deleteTestCase,
  runTestCase,
  getQualityGate
} from '../services/qa'

export function setupQAHandlers() {
  const CHANNELS = [
    'testcase:list',
    'testcase:get',
    'testcase:create',
    'testcase:update',
    'testcase:delete',
    'testcase:run',
    'qualitygate:get'
  ]
  for (const ch of CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('testcase:list', async (_, filters) => {
    try {
      return { success: true, testCases: getTestCases(filters) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('testcase:get', async (_, { id }) => {
    try {
      return { success: true, testCase: getTestCaseById(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('testcase:create', async (_, tc) => {
    try {
      return { success: true, testCase: createTestCase(tc) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('testcase:update', async (_, { id, updates }) => {
    try {
      return { success: true, testCase: updateTestCase(id, updates) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('testcase:delete', async (_, { id }) => {
    try {
      return { success: deleteTestCase(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('testcase:run', async (_, { id, status }) => {
    try {
      return { success: true, testCase: runTestCase(id, status) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('qualitygate:get', async (_, { moduleName }) => {
    try {
      return { success: true, gate: getQualityGate(moduleName) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
