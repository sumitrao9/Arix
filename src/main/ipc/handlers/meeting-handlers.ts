import { ipcMain } from 'electron'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupMeetingHandlers(container: any, db: any) {
  ipcMain.handle('meeting:list', async () => {
    try {
      const { getMeetingNotes } = await import('../../services/meeting-notes')
      const meetings = getMeetingNotes()
      return { success: true, meetings }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:get', async (_, { id }) => {
    try {
      const { getMeetingNotes } = await import('../../services/meeting-notes')
      const meetings = getMeetingNotes()
      const meeting = meetings.find((m) => m.id === id)
      return { success: true, meeting }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:create', async (_, body) => {
    try {
      const { createMeetingNote, saveMeetingNote } = await import('../../services/meeting-notes')
      const meeting = createMeetingNote(body)
      await saveMeetingNote(meeting)
      return { success: true, meeting }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:update', async (_, body) => {
    try {
      const { getMeetingNotes, saveMeetingNote } = await import('../../services/meeting-notes')
      const meetings = getMeetingNotes()
      const meeting = meetings.find((m) => m.id === body.id)
      if (!meeting) return { success: false, error: 'Meeting not found' }
      const updated = { ...meeting, ...body, updatedAt: Date.now() }
      await saveMeetingNote(updated)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:delete', async (_, { id }) => {
    try {
      const { deleteMeetingNote } = await import('../../services/meeting-notes')
      const success = await deleteMeetingNote(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:generateSummary', async (_, { meetingId }) => {
    try {
      const { generateMeetingSummary } = await import('../../services/meeting-notes')
      const summary = generateMeetingSummary(meetingId)
      return { success: true, summary }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:createAction', async (_, body) => {
    try {
      const { createActionItem, saveActionItem } = await import('../../services/meeting-notes')
      const action = createActionItem(body)
      await saveActionItem(action)
      return { success: true, action }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:updateActionStatus', async (_, { actionId, status }) => {
    try {
      const { updateActionItemStatus } = await import('../../services/meeting-notes')
      const success = await updateActionItemStatus(actionId, status)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:deleteAction', async (_, { id }) => {
    try {
      const { deleteActionItem } = await import('../../services/meeting-notes')
      const success = await deleteActionItem(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:getActions', async (_, { meetingId }) => {
    try {
      const { getActionItems } = await import('../../services/meeting-notes')
      const actions = getActionItems(meetingId)
      return { success: true, actions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:upcomingActions', async () => {
    try {
      const { getUpcomingActions } = await import('../../services/meeting-notes')
      const actions = await getUpcomingActions()
      return { success: true, actions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:overdueActions', async () => {
    try {
      const { getOverdueActions } = await import('../../services/meeting-notes')
      const actions = await getOverdueActions()
      return { success: true, actions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:recent', async () => {
    try {
      const { getRecentMeetings } = await import('../../services/meeting-notes')
      const meetings = await getRecentMeetings()
      return { success: true, meetings }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:upcoming', async () => {
    try {
      const { getUpcomingActions } = await import('../../services/meeting-notes')
      const meetings = await getUpcomingActions()
      return { success: true, meetings }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:stats', async () => {
    try {
      const { getMeetingStats } = await import('../../services/meeting-notes')
      const stats = await getMeetingStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
