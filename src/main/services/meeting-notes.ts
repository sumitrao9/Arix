import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface MeetingNote {
  id: string
  leadId?: string
  title: string
  content: string
  transcript?: string
  participants: string[]
  meetingType: 'call' | 'video' | 'in_person' | 'demo' | 'negotiation'
  duration: number
  sentiment: 'positive' | 'neutral' | 'negative'
  keyPoints: string[]
  tags: string[]
  recordingUrl?: string
  createdAt: number
  updatedAt: number
}

export interface ActionItem {
  id: string
  meetingId: string
  leadId?: string
  title: string
  description: string
  assignee: string
  dueDate: number
  priority: 'high' | 'medium' | 'low'
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  completedAt?: number
  createdAt: number
  updatedAt: number
}

export interface MeetingSummary {
  meetingId: string
  summary: string
  actionItems: ActionItem[]
  keyDecisions: string[]
  nextSteps: string[]
  sentiment: 'positive' | 'neutral' | 'negative'
  confidence: number
}

export function createMeetingNote(options: {
  title: string
  content: string
  leadId?: string
  transcript?: string
  participants?: string[]
  meetingType?: MeetingNote['meetingType']
  duration?: number
  tags?: string[]
  recordingUrl?: string
}): MeetingNote {
  const now = Date.now()
  return {
    id: `meeting-${now}-${Math.random().toString(36).slice(2, 9)}`,
    leadId: options.leadId,
    title: options.title,
    content: options.content,
    transcript: options.transcript,
    participants: options.participants || [],
    meetingType: options.meetingType || 'call',
    duration: options.duration || 0,
    sentiment: 'neutral',
    keyPoints: [],
    tags: options.tags || [],
    recordingUrl: options.recordingUrl,
    createdAt: now,
    updatedAt: now
  }
}

export async function saveMeetingNote(note: MeetingNote): Promise<boolean> {
  try {
    const notes = getMeetingNotes()
    const idx = notes.findIndex((n) => n.id === note.id)
    if (idx >= 0) notes[idx] = note
    else notes.push(note)
    store.set('meetings.notes', notes)
    return true
  } catch {
    return false
  }
}

export function getMeetingNotes(leadId?: string): MeetingNote[] {
  const notes = (store.get('meetings.notes') as MeetingNote[]) || []
  if (leadId) return notes.filter((n) => n.leadId === leadId)
  return notes.sort((a, b) => b.createdAt - a.createdAt)
}

export function getMeetingNote(noteId: string): MeetingNote | undefined {
  return getMeetingNotes().find((n) => n.id === noteId)
}

export async function deleteMeetingNote(noteId: string): Promise<boolean> {
  try {
    store.set(
      'meetings.notes',
      getMeetingNotes().filter((n) => n.id !== noteId)
    )
    return true
  } catch {
    return false
  }
}

export function createActionItem(options: {
  meetingId: string
  title: string
  description: string
  assignee: string
  dueDate: number
  priority?: ActionItem['priority']
  leadId?: string
}): ActionItem {
  const now = Date.now()
  return {
    id: `action-${now}-${Math.random().toString(36).slice(2, 9)}`,
    meetingId: options.meetingId,
    leadId: options.leadId,
    title: options.title,
    description: options.description,
    assignee: options.assignee,
    dueDate: options.dueDate,
    priority: options.priority || 'medium',
    status: 'pending',
    createdAt: now,
    updatedAt: now
  }
}

export async function saveActionItem(item: ActionItem): Promise<boolean> {
  try {
    const items = getActionItems()
    const idx = items.findIndex((i) => i.id === item.id)
    if (idx >= 0) items[idx] = item
    else items.push(item)
    store.set('meetings.actions', items)
    return true
  } catch {
    return false
  }
}

export function getActionItems(meetingId?: string, leadId?: string): ActionItem[] {
  const items = (store.get('meetings.actions') as ActionItem[]) || []
  let filtered = items
  if (meetingId) filtered = filtered.filter((i) => i.meetingId === meetingId)
  if (leadId) filtered = filtered.filter((i) => i.leadId === leadId)
  return filtered.sort((a, b) => b.createdAt - a.createdAt)
}

export function getActionItem(itemId: string): ActionItem | undefined {
  return getActionItems().find((i) => i.id === itemId)
}

export async function updateActionItemStatus(
  itemId: string,
  status: ActionItem['status']
): Promise<boolean> {
  const item = getActionItem(itemId)
  if (!item) return false
  item.status = status
  item.updatedAt = Date.now()
  if (status === 'completed') item.completedAt = Date.now()
  await saveActionItem(item)
  return true
}

export async function deleteActionItem(itemId: string): Promise<boolean> {
  try {
    store.set(
      'meetings.actions',
      getActionItems().filter((i) => i.id !== itemId)
    )
    return true
  } catch {
    return false
  }
}

export function generateMeetingSummary(meetingId: string): MeetingSummary | null {
  const note = getMeetingNote(meetingId)
  if (!note) return null

  const content = note.transcript || note.content
  const actionItems = extractActionItems(content, meetingId, note.leadId)
  const keyPoints = extractKeyPoints(content)
  const nextSteps = extractNextSteps(content)
  const summary = generateSummaryText(content)
  const sentiment = analyzeMeetingSentiment(content)
  const confidence = calculateSummaryConfidence(content)

  const existingActions = getActionItems(meetingId)
  for (const extracted of actionItems) {
    if (!existingActions.some((a) => a.title === extracted.title)) {
      saveActionItem(extracted)
    }
  }

  note.keyPoints = keyPoints
  note.sentiment = sentiment
  note.updatedAt = Date.now()
  saveMeetingNote(note)

  return {
    meetingId,
    summary,
    actionItems: [...existingActions, ...actionItems],
    keyDecisions: keyPoints,
    nextSteps,
    sentiment,
    confidence
  }
}

export async function getMeetingStats(): Promise<{
  totalMeetings: number
  totalActionItems: number
  completedActions: number
  pendingActions: number
  overdueActions: number
  avgDuration: number
  byType: Record<string, number>
  bySentiment: Record<string, number>
}> {
  const notes = getMeetingNotes()
  const actions = getActionItems()
  const pending = actions.filter((a) => a.status === 'pending' || a.status === 'in_progress')
  const overdue = pending.filter((a) => a.dueDate < Date.now())
  const byType: Record<string, number> = {}
  const bySentiment: Record<string, number> = {}

  notes.forEach((n) => {
    byType[n.meetingType] = (byType[n.meetingType] || 0) + 1
    bySentiment[n.sentiment] = (bySentiment[n.sentiment] || 0) + 1
  })

  const avgDuration =
    notes.length > 0 ? Math.round(notes.reduce((sum, n) => sum + n.duration, 0) / notes.length) : 0

  return {
    totalMeetings: notes.length,
    totalActionItems: actions.length,
    completedActions: actions.filter((a) => a.status === 'completed').length,
    pendingActions: pending.length,
    overdueActions: overdue.length,
    avgDuration,
    byType,
    bySentiment
  }
}

export async function getUpcomingActions(limit: number = 20): Promise<ActionItem[]> {
  const actions = getActionItems()
  return actions
    .filter(
      (a) => (a.status === 'pending' || a.status === 'in_progress') && a.dueDate >= Date.now()
    )
    .sort((a, b) => a.dueDate - b.dueDate)
    .slice(0, limit)
}

export async function getOverdueActions(): Promise<ActionItem[]> {
  const actions = getActionItems()
  return actions
    .filter((a) => (a.status === 'pending' || a.status === 'in_progress') && a.dueDate < Date.now())
    .sort((a, b) => a.dueDate - b.dueDate)
}

export async function getMeetingsForLead(leadId: string): Promise<MeetingNote[]> {
  return getMeetingNotes(leadId)
}

export async function getRecentMeetings(limit: number = 20): Promise<MeetingNote[]> {
  return getMeetingNotes().slice(0, limit)
}

function extractActionItems(content: string, meetingId: string, leadId?: string): ActionItem[] {
  const actionPatterns = [
    /(?:action item|todo|to-do|task|follow up|follow-up|next step)[\s:]+(.+?)(?:\n|$)/gi,
    /@(\w+)\s+(?:will|should|needs to|has to)\s+(.+?)(?:\n|$)/gi,
    /(\w+)\s+(?:will|should|needs to)\s+(?:do|handle|take care of)\s+(.+?)(?:\n|$)/gi
  ]

  const items: ActionItem[] = []
  const now = Date.now()

  for (const pattern of actionPatterns) {
    let match
    while ((match = pattern.exec(content)) !== null) {
      const text = match[0].trim()
      if (text.length < 10 || text.length > 200) continue

      let title = text
      let assignee = 'Unassigned'
      const dueDate = now + 7 * 24 * 60 * 60 * 1000

      items.push(
        createActionItem({
          meetingId,
          title,
          description: title,
          assignee,
          dueDate,
          leadId
        })
      )
    }
  }

  return items.slice(0, 10)
}

function extractKeyPoints(content: string): string[] {
  const points: string[] = []
  const sentences = content
    .split(/[.!?]+/)
    .filter((s) => s.trim().length > 20 && s.trim().length < 200)

  const importantKeywords = [
    'important',
    'key',
    'critical',
    'decision',
    'agreed',
    'decided',
    'confirmed',
    'highlight',
    'main'
  ]
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase()
    if (importantKeywords.some((k) => lower.includes(k))) {
      points.push(sentence.trim())
    }
  }

  return points.slice(0, 10)
}

function extractNextSteps(content: string): string[] {
  const steps: string[] = []
  const patterns = [
    /next step[s]?[\s:]+(.+?)(?:\n|$)/gi,
    /going forward[\s:]+(.+?)(?:\n|$)/gi,
    /moving forward[\s:]+(.+?)(?:\n|$)/gi,
    /plan[\s:]+(.+?)(?:\n|$)/gi
  ]

  for (const pattern of patterns) {
    let match
    while ((match = pattern.exec(content)) !== null) {
      const step = match[1].trim()
      if (step.length > 5 && step.length < 200) steps.push(step)
    }
  }

  return [...new Set(steps)].slice(0, 5)
}

function generateSummaryText(content: string): string {
  const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 15)
  const important = sentences.filter((s) => {
    const lower = s.toLowerCase()
    return (
      /important|key|main|discussed|agreed|decided|decision|highlight|summary/.test(lower) ||
      s.trim().length > 50
    )
  })

  if (important.length === 0) return content.slice(0, 200) + '...'
  return important.slice(0, 5).join('. ').trim() + '.'
}

function analyzeMeetingSentiment(content: string): 'positive' | 'neutral' | 'negative' {
  const positiveWords = [
    'great',
    'excellent',
    'amazing',
    'good',
    'happy',
    'pleased',
    'excited',
    'love',
    'perfect',
    'wonderful',
    'fantastic',
    'agree',
    'agreed',
    'yes',
    'absolutely'
  ]
  const negativeWords = [
    'bad',
    'terrible',
    'problem',
    'issue',
    'concern',
    'worried',
    'disappointed',
    'frustrated',
    'difficult',
    'hard',
    'no',
    'disagree',
    'wrong',
    'mistake',
    'fail'
  ]

  const lower = content.toLowerCase()
  let positiveScore = 0
  let negativeScore = 0

  positiveWords.forEach((w) => {
    if (lower.includes(w)) positiveScore++
  })
  negativeWords.forEach((w) => {
    if (lower.includes(w)) negativeScore++
  })

  if (positiveScore > negativeScore + 1) return 'positive'
  if (negativeScore > positiveScore + 1) return 'negative'
  return 'neutral'
}

function calculateSummaryConfidence(content: string): number {
  let confidence = 50
  if (content.length > 500) confidence += 20
  if (content.length > 1000) confidence += 15
  if (/action item|todo|follow up|next step/i.test(content)) confidence += 10
  if (/decision|agreed|confirmed/i.test(content)) confidence += 5
  return Math.min(95, confidence)
}
