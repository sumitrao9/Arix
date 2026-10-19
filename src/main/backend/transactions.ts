import { db } from '../db/client'
import log from 'electron-log'

export async function withTransaction<T>(fn: () => Promise<T>): Promise<T> {
  try {
    const result = await fn()
    return result
  } catch (error) {
    log.error('Transaction failed, rolling back:', error)
    throw error
  }
}

export async function batchInsert<T extends { id: string; createdAt: number }>(
  table: any,
  items: Omit<T, 'id' | 'createdAt'>[]
): Promise<T[]> {
  const now = Date.now()
  const rows = items.map((item) => ({
    ...item,
    id: `${table.name?.value || 'item'}-${now}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now
  }))

  try {
    await db.insert(table).values(rows as any[])
    return rows as T[]
  } catch (err) {
    log.error(`Batch insert into ${table.name?.value || 'unknown'} failed:`, err)
    throw err
  }
}
