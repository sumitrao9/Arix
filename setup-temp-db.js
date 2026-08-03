const Database = require('better-sqlite3')
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

const dbPath = path.join(__dirname, 'temp-introspect.db')
const db = new Database(dbPath)

const migrationDir = path.join(__dirname, 'drizzle')
const migrationFiles = fs.readdirSync(migrationDir)
  .filter(f => f.endsWith('.sql') && !f.includes('meta'))
  .sort()

for (const file of migrationFiles) {
  const sql = fs.readFileSync(path.join(migrationDir, file), 'utf-8')
  const statements = sql.split('--> statement-breakpoint').map(s => s.trim()).filter(Boolean)
  for (const stmt of statements) {
    if (stmt.startsWith('CREATE TABLE') || stmt.startsWith('CREATE INDEX') || stmt.startsWith('CREATE UNIQUE INDEX')) {
      try {
        db.exec(stmt)
      } catch (e) {
        console.error(`Error executing statement in ${file}:`, e.message)
        console.error('Statement:', stmt.slice(0, 100))
      }
    }
  }
}

console.log('Database created with all migrations')
console.log('Tables:', db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name).join(', '))

db.close()
