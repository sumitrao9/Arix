const fs = require('fs')
const gen = fs.readFileSync('drizzle/schema.ts', 'utf-8')

// Find where attachments table ends
const attachIdx = gen.indexOf('export const attachments = ')
const attachEnd = gen.indexOf(';', attachIdx) + 1
let afterAttachments = gen.slice(attachEnd).trim()

// Remove all non-ASCII characters (like the garbled text we saw)
afterAttachments = afterAttachments.replace(/[^\x00-\x7F]/g, '')

// Convert tabs to 2 spaces
afterAttachments = afterAttachments.replace(/\t/g, '  ')

fs.appendFileSync('src/main/db/schema.ts', '\n\n// Auto-generated tables from drizzle-kit\n')
fs.appendFileSync('src/main/db/schema.ts', '\n' + afterAttachments)

console.log('Done - appended clean table definitions')
