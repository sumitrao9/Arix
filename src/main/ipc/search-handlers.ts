import { ipcMain } from 'electron'
import {
  advancedSearch,
  fullTextSearch,
  saveFilter,
  getSavedFilters,
  getSavedFilter,
  deleteFilter,
  useFilter,
  buildQuery,
  saveView,
  getViews,
  getDefaultFilters,
  getSearchStats,
  recordSearch
} from '../services/search-engine'

export function setupSearchHandlers() {
  const ALL_CHANNELS = [
    'search:advanced',
    'search:fullText',
    'search:savedFilters',
    'search:saveFilter',
    'search:deleteFilter',
    'search:buildQuery'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('search:advanced', async (_, { query, filters, options }) => {
    try {
      const results = advancedSearch({ query, ...options, filters })
      recordSearch(query)
      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('search:fullText', async (_, { query, options }) => {
    try {
      const results = fullTextSearch(query, options)
      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('search:savedFilters', async (_, { entityType }) => {
    try {
      const filters = entityType ? getSavedFilters(entityType) : getSavedFilters()
      return { success: true, filters }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('search:saveFilter', async (_, filter) => {
    try {
      const saved = saveFilter(filter)
      return { success: true, filter: saved }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('search:deleteFilter', async (_, { filterId }) => {
    try {
      const success = await deleteFilter(filterId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('search:buildQuery', async (_, { filters }) => {
    try {
      const query = buildQuery(filters)
      return { success: true, query }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
