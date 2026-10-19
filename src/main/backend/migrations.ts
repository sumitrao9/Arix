import { db } from '../db/client'
import { roles } from '../db/schema'
import { sql } from 'drizzle-orm'
import log from 'electron-log'

export interface Migration {
  id: string
  name: string
  up: () => Promise<void>
  down?: () => Promise<void>
}

const MIGRATIONS: Migration[] = [
  {
    id: '001-initial-schema',
    name: 'Create initial schema with all tables',
    up: async () => {
      // Tables are auto-created by Drizzle ORM
      log.info('Migration 001: schema managed by Drizzle')
    }
  },
  {
    id: '002-seed-defaults',
    name: 'Seed default data',
    up: async () => {
      // Seed default roles and permissions if not present
      const existing = await db.select().from(roles).all()
      if (existing.length === 0) {
        await db.insert(roles).values({
          id: 'role-admin',
          name: 'Admin',
          description: 'Full system access',
          permissions: JSON.stringify(['*']),
          createdAt: Date.now(),
          updatedAt: Date.now()
        })
        await db.insert(roles).values({
          id: 'role-manager',
          name: 'Manager',
          description: 'Team and project management',
          permissions: JSON.stringify([
            'leads.read',
            'leads.write',
            'campaigns.read',
            'team.read',
            'billing.read'
          ]),
          createdAt: Date.now(),
          updatedAt: Date.now()
        })
        await db.insert(roles).values({
          id: 'role-rep',
          name: 'Rep',
          description: 'Standard user access',
          permissions: JSON.stringify(['leads.read', 'campaigns.read']),
          createdAt: Date.now(),
          updatedAt: Date.now()
        })
      }
    }
  }
]

let appliedMigrations: string[] = []

export async function runMigrations() {
  try {
    const applied = db.all(sql`SELECT name FROM sqlite_master WHERE type = 'table'`)
    log.info(`Database tables verified: ${applied?.length || 0} tables`)
  } catch (err) {
    log.warn('Migration check failed, continuing:', err)
  }

  for (const migration of MIGRATIONS) {
    try {
      await migration.up()
      appliedMigrations.push(migration.id)
      log.info(`Migration applied: ${migration.id} - ${migration.name}`)
    } catch (err) {
      log.error(`Migration failed: ${migration.id}`, err)
    }
  }
}

export function getAppliedMigrations() {
  return appliedMigrations
}
