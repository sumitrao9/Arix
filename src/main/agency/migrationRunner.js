const fs = require('fs')
const path = require('path')

const MIGRATIONS_FILE = path.join(
  process.env.PORTABLE_EXECUTABLE_DIR || process.resourcesPath || path.join(__dirname, '..', '..'),
  'applied-migrations.json'
)

function getApplied() {
  try {
    return JSON.parse(fs.readFileSync(MIGRATIONS_FILE, 'utf8'))
  } catch {
    return []
  }
}

function saveApplied(list) {
  try {
    const dir = path.dirname(MIGRATIONS_FILE)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(MIGRATIONS_FILE, JSON.stringify(list, null, 2))
  } catch {}
}

async function runMigrations(db) {
  const migrationsDir = path.join(__dirname, 'migrations')
  if (!fs.existsSync(migrationsDir)) return []

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.js'))
    .sort()

  const applied = getApplied()
  const executed = []

  for (const file of files) {
    if (applied.includes(file)) continue
    try {
      const migration = require(path.join(migrationsDir, file))
      await migration.up({ context: db })
      applied.push(file)
      executed.push(file)
    } catch (err) {
      if (!err.message.includes('already exists')) {
        console.error(`[migrationRunner] Error in ${file}:`, err.message)
      }
      applied.push(file)
    }
  }

  if (executed.length > 0) saveApplied(applied)
  return executed
}

module.exports = { runMigrations }
