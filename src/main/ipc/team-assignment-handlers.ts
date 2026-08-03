import { ipcMain } from 'electron'
import Store from 'electron-store'
import log from 'electron-log'
import {
  createTeamMember,
  saveTeamMember,
  getTeamMembers,
  getTeamMember,
  deleteTeamMember,
  createAssignmentRule,
  saveAssignmentRule,
  getAssignmentRules,
  getAssignmentRule,
  deleteAssignmentRule,
  assignLead,
  autoAssignLead,
  reassignLead,
  requestHandoff,
  respondToHandoff,
  addInternalNote,
  getInternalNotes,
  getPinnedNotes,
  pinNote,
  addActivityItem,
  getActivityFeed,
  getHandoffRequests,
  getPendingHandoffs,
  getAssignmentStats,
  updateMemberLoads,
  getLeadAssignmentHistory,
  getMemberWorkload,
  TeamMember,
  AssignmentRule,
  InternalNote,
  HandoffRequest,
  ActivityFeedItem
} from '../services/team-assignment'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupTeamAssignmentHandlers() {
  const ALL_CHANNELS = [
    'team:listMembers',
    'team:addMember',
    'team:updateMember',
    'team:deleteMember',
    'team:listRules',
    'team:saveRule',
    'team:deleteRule',
    'team:assignLead',
    'team:autoAssign',
    'team:reassignLead',
    'team:requestHandoff',
    'team:respondHandoff',
    'team:getHandoffs',
    'team:addNote',
    'team:getNotes',
    'team:pinNote',
    'team:getActivity',
    'team:getStats',
    'team:updateLoads',
    'team:getAssignmentHistory',
    'team:getMemberWorkload'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  // ─── Team Members ────────────────────────────────────────────────
  ipcMain.handle('team:listMembers', async () => {
    try {
      const members = getTeamMembers()
      return { success: true, members }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:addMember', async (_, member) => {
    try {
      const newMember = createTeamMember(member)
      await saveTeamMember(newMember)
      return { success: true, member: newMember }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:updateMember', async (_, member) => {
    try {
      const existing = getTeamMember(member.id)
      if (!existing) return { success: false, error: 'Member not found' }
      const updated = { ...existing, ...member }
      const success = await saveTeamMember(updated)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:deleteMember', async (_, { memberId }) => {
    try {
      const success = await deleteTeamMember(memberId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Assignment Rules ────────────────────────────────────────────
  ipcMain.handle('team:listRules', async () => {
    try {
      const rules = getAssignmentRules()
      return { success: true, rules }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:saveRule', async (_, rule) => {
    try {
      const newRule = createAssignmentRule(rule)
      await saveAssignmentRule(newRule)
      return { success: true, rule: newRule }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:deleteRule', async (_, { ruleId }) => {
    try {
      const success = await deleteAssignmentRule(ruleId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Lead Assignment ─────────────────────────────────────────────
  ipcMain.handle('team:assignLead', async (_, { leadId, assignee, assignedBy, ruleId }) => {
    try {
      const success = await assignLead(leadId, assignee, assignedBy, ruleId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:autoAssign', async (_, { leadId, strategy }) => {
    try {
      const assignee = await autoAssignLead(leadId, strategy)
      return { success: !!assignee, assignee }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:reassignLead', async (_, { leadId, newAssignee, reassignedBy, reason }) => {
    try {
      const success = await reassignLead(leadId, newAssignee, reassignedBy, reason)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Handoffs ────────────────────────────────────────────────────
  ipcMain.handle('team:requestHandoff', async (_, data) => {
    try {
      const request = await requestHandoff(data)
      return { success: true, request }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:respondHandoff', async (_, { handoffId, accepted, respondedBy }) => {
    try {
      const success = await respondToHandoff(handoffId, accepted, respondedBy)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:getHandoffs', async (_, { leadId }) => {
    try {
      const handoffs = getHandoffRequests(leadId)
      return { success: true, handoffs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Internal Notes ──────────────────────────────────────────────
  ipcMain.handle('team:addNote', async (_, note) => {
    try {
      const newNote = await addInternalNote(note)
      return { success: true, note: newNote }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:getNotes', async (_, { leadId }) => {
    try {
      const notes = getInternalNotes(leadId)
      return { success: true, notes }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:pinNote', async (_, { noteId }) => {
    try {
      const success = await pinNote(noteId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Activity Feed ───────────────────────────────────────────────
  ipcMain.handle('team:getActivity', async (_, { leadId, limit }) => {
    try {
      const activity = getActivityFeed(leadId, limit || 50)
      return { success: true, activity }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Stats & Workload ────────────────────────────────────────────
  ipcMain.handle('team:getStats', async () => {
    try {
      const stats = await getAssignmentStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:updateLoads', async () => {
    try {
      await updateMemberLoads()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:getAssignmentHistory', async (_, { leadId }) => {
    try {
      const history = await getLeadAssignmentHistory(leadId)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('team:getMemberWorkload', async (_, { memberId }) => {
    try {
      const workload = await getMemberWorkload(memberId)
      return { success: true, workload }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
