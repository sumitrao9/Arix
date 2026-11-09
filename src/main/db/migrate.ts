import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { join } from 'path'
import * as os from 'os'

// Determine the db path outside of Electron runtime if needed
const dbDir = join(os.homedir(), 'AppData', 'Roaming', 'arix')
const dbPath = join(dbDir, 'arix.db')

console.log(`Running migrations against DB at: ${dbPath}`)

const sqlite = new Database(dbPath)
const db = drizzle(sqlite)

try {
  migrate(db, { migrationsFolder: join(__dirname, '../../../drizzle') })
  console.log('Database migrations applied successfully!')
  process.exit(0)
} catch (error) {
  console.error('Migration failed:', error)
  process.exit(1)
}
