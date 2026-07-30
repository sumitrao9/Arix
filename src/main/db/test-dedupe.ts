import { isBlacklisted, addBlacklistEntry } from '../services/blacklist'
import { computeSimilarity, findDuplicates, mergeLeads } from '../services/dedupe'
import { db } from './client'
import { blacklist } from './schema'

async function runDedupeAndBlacklistTest() {
  console.log('--- Starting Dedupe & Blacklist Verification Test ---')

  // 1. Clear database blacklist entries
  await db.delete(blacklist)

  // 2. Blacklist Test
  console.log('[Test] Adding spammy.com to Blacklist...')
  await addBlacklistEntry('domain', 'spammy.com', 'High bounce rate domain')

  const directMatch = await isBlacklisted('domain', 'spammy.com')
  const wildcardMatch = await isBlacklisted('email', 'info@spammy.com')
  const safeDomain = await isBlacklisted('domain', 'google.com')

  console.log(`- Exact domain match: ${directMatch}`)
  console.log(`- Wildcard email domain match: ${wildcardMatch}`)
  console.log(`- Safe domain check: ${safeDomain}`)

  if (!directMatch || !wildcardMatch || safeDomain) {
    throw new Error('Assertion failed: Blacklist validation logic incorrect')
  }

  // 3. String Similarity Test (Levenshtein)
  const name1 = 'Acme Corp'
  const name2 = 'Acme Corporation'
  const similarityScore = computeSimilarity(name1, name2)
  console.log(`[Test] Similarity between "${name1}" and "${name2}": ${similarityScore.toFixed(2)}`)

  if (similarityScore < 0.5) {
    throw new Error('Assertion failed: Levenshtein similarity score too low for matching names')
  }

  // 4. Lead Deduplication Test
  const leadA = {
    id: 'lead-old-123',
    businessName: 'Acme Software',
    website: 'https://acmesoft.com',
    email: 'contact@acmesoft.com',
    tags: JSON.stringify(['google-maps']),
    history: JSON.stringify([{ at: 1000, event: 'Imported' }]),
    createdAt: 1000,
    notes: 'Primary note'
  }

  const leadB = {
    id: 'lead-new-456',
    businessName: 'Acme Software Inc',
    website: 'https://acmesoft.com',
    email: 'billing@acmesoft.com',
    tags: JSON.stringify(['outreach']),
    history: JSON.stringify([{ at: 2000, event: 'Enriched' }]),
    createdAt: 2000,
    notes: 'Secondary note'
  }

  console.log('[Test] Finding duplicates for Acme Software...')
  const duplicates = findDuplicates(leadA, [leadB], 0.7)
  console.log(`- Found duplicates count: ${duplicates.length}`)
  if (duplicates.length === 0) {
    throw new Error(
      'Assertion failed: No duplicate matches found for identical domains/businessName'
    )
  }

  // 5. Merging Test
  console.log('[Test] Merging lead group...')
  const merged = mergeLeads([leadA, leadB])
  console.log(`- Primary ID retained: ${merged.id}`)
  console.log(`- Merged Tags:`, merged.tags)
  console.log(`- Merged History log length:`, merged.history.length)
  console.log(`- Merged Notes:\n${merged.notes}`)

  if (merged.id !== 'lead-old-123') {
    throw new Error('Assertion failed: Oldest lead ID was not preserved during merge')
  }
  if (
    merged.tags.length !== 2 ||
    !merged.tags.includes('google-maps') ||
    !merged.tags.includes('outreach')
  ) {
    throw new Error('Assertion failed: Tags were not merged correctly')
  }
  if (merged.history.length !== 2) {
    throw new Error('Assertion failed: History timelines were not joined correctly')
  }
  if (!merged.notes.includes('Merged duplicates: lead-new-456')) {
    throw new Error('Assertion failed: Merge audit trace is missing in notes')
  }

  console.log('--- Dedupe & Blacklist Verification Test Passed ---')
  process.exit(0)
}

runDedupeAndBlacklistTest().catch((err) => {
  console.error('Test script crashed:', err)
  process.exit(1)
})
