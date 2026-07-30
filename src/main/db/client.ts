import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { app } from 'electron'
import { join } from 'path'
import * as schema from './schema'
import * as os from 'os'
import * as fs from 'fs'

let dbPath: string
try {
  dbPath = join(app.getPath('userData'), 'arix.db')
} catch (e) {
  dbPath = join(os.homedir(), 'AppData', 'Roaming', 'arix', 'arix.db')
}

// Ensure dir exists
const dbDir = join(dbPath, '..')
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true })
}

const sqlite = new Database(dbPath)
export const db = drizzle(sqlite, { schema })

// Auto run migrations on startup
try {
  let migrationsFolder = join(__dirname, '../../../drizzle')
  if (!fs.existsSync(migrationsFolder)) {
    try {
      migrationsFolder = join(app.getAppPath(), 'drizzle')
    } catch {}
  }
  if (fs.existsSync(migrationsFolder)) {
    migrate(db, { migrationsFolder })
    console.log('Database migrations applied successfully on startup!')
  }
} catch (error) {
  console.error('Failed to run database migrations on startup:', error)
}
