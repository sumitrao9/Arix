import { db } from '../db/client'
import { imapFolders, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export interface ImapFolderInfo {
  id: string
  name: string
  path: string
  delimiter: string
  type: string
  messageCount: number
  unreadCount: number
}

export async function listFolders(accountId: string): Promise<ImapFolderInfo[]> {
  const existing = db.select().from(imapFolders).where(eq(imapFolders.accountId, accountId)).all()

  if (existing.length > 0) {
    return existing.map((f) => ({
      id: f.id,
      name: f.name,
      path: f.path,
      delimiter: f.delimiter || '',
      type: f.type || 'other',
      messageCount: f.messageCount || 0,
      unreadCount: f.unreadCount || 0
    }))
  }

  const defaultFolders: ImapFolderInfo[] = [
    {
      id: randomUUID(),
      name: 'Inbox',
      path: 'INBOX',
      delimiter: '/',
      type: 'inbox',
      messageCount: 0,
      unreadCount: 0
    },
    {
      id: randomUUID(),
      name: 'Sent',
      path: 'Sent',
      delimiter: '/',
      type: 'sent',
      messageCount: 0,
      unreadCount: 0
    },
    {
      id: randomUUID(),
      name: 'Drafts',
      path: 'Drafts',
      delimiter: '/',
      type: 'drafts',
      messageCount: 0,
      unreadCount: 0
    },
    {
      id: randomUUID(),
      name: 'Trash',
      path: 'Trash',
      delimiter: '/',
      type: 'trash',
      messageCount: 0,
      unreadCount: 0
    },
    {
      id: randomUUID(),
      name: 'Archive',
      path: 'Archive',
      delimiter: '/',
      type: 'archive',
      messageCount: 0,
      unreadCount: 0
    }
  ]

  for (const folder of defaultFolders) {
    db.insert(imapFolders)
      .values({
        id: folder.id,
        accountId,
        name: folder.name,
        path: folder.path,
        delimiter: folder.delimiter,
        type: folder.type,
        messageCount: folder.messageCount,
        unreadCount: folder.unreadCount,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
      .run()
  }

  return defaultFolders
}

export async function updateFolderStats(
  accountId: string,
  folderPath: string,
  messageCount: number,
  unreadCount: number
): Promise<void> {
  const existing = db
    .select()
    .from(imapFolders)
    .where(eq(imapFolders.accountId, accountId) && eq(imapFolders.path, folderPath))
    .get()

  if (existing) {
    db.update(imapFolders)
      .set({
        messageCount,
        unreadCount,
        updatedAt: Date.now()
      })
      .where(eq(imapFolders.id, existing.id))
      .run()
  } else {
    db.insert(imapFolders)
      .values({
        id: randomUUID(),
        accountId,
        name: folderPath.split('/').pop() || folderPath,
        path: folderPath,
        delimiter: '/',
        type: 'other',
        messageCount,
        unreadCount,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
      .run()
  }
}

export async function getFolderByPath(accountId: string, folderPath: string): Promise<any | null> {
  return db
    .select()
    .from(imapFolders)
    .where(eq(imapFolders.accountId, accountId) && eq(imapFolders.path, folderPath))
    .get()
}
