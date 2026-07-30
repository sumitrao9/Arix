// src/main/mergeDuplicates.js
//
// Merge duplicate leads by domain/company similarity.
// Extends string-similarity module.

const { findDuplicates, extractDomain } = require('./duplicateDetection')

/**
 * Find all duplicate groups in a list of leads.
 * @param {Array<Object>} leads - Array of lead objects
 * @param {number} threshold - Similarity threshold (0-1)
 * @returns {Array<Array<Object>>} Array of duplicate groups
 */
function findDuplicateGroups(leads, threshold = 0.7) {
  const groups = []
  const processed = new Set()

  for (let i = 0; i < leads.length; i++) {
    if (processed.has(leads[i].id)) continue

    const group = [leads[i]]
    processed.add(leads[i].id)

    for (let j = i + 1; j < leads.length; j++) {
      if (processed.has(leads[j].id)) continue

      const duplicates = findDuplicates(leads[i], [leads[j]], threshold)
      if (duplicates.length > 0) {
        group.push(leads[j])
        processed.add(leads[j].id)
      }
    }

    if (group.length > 1) {
      groups.push(group)
    }
  }

  return groups
}

/**
 * Merge multiple leads into a single lead, keeping best data from each.
 * @param {Array<Object>} leadGroup - Leads to merge
 * @returns {Object} Merged lead
 */
function mergeLeads(leadGroup) {
  if (leadGroup.length === 0) return null
  if (leadGroup.length === 1) return leadGroup[0]

  const merged = {
    ...leadGroup[0],
    id: leadGroup[0].id, // Keep oldest ID
    tags: [],
    history: []
  }

  // Merge all tags
  const tagSet = new Set()
  for (const lead of leadGroup) {
    if (lead.tags?.length > 0) {
      lead.tags.forEach((tag) => tagSet.add(tag))
    }
  }
  merged.tags = Array.from(tagSet)

  // Merge history
  const historyMap = {}
  for (const lead of leadGroup) {
    if (lead.history?.length > 0) {
      lead.history.forEach((entry) => {
        historyMap[entry.at] = entry
      })
    }
  }
  merged.history = Object.values(historyMap).sort((a, b) => new Date(a.at) - new Date(b.at))

  // Add merge note
  const mergedIds = leadGroup
    .slice(1)
    .map((l) => l.id)
    .join(', ')
  merged.notes = `${merged.notes || ''}\n[Merged from: ${mergedIds}]`.trim()

  return merged
}

/**
 * Suggest merges for leads (returns read-only suggestions).
 * @param {Array<Object>} leads - Array of leads
 * @returns {Array<Object>} Merge suggestions
 */
function suggestMerges(leads, threshold = 0.7) {
  const groups = findDuplicateGroups(leads, threshold)

  return groups.map((group, idx) => ({
    id: `merge-suggestion-${idx}`,
    type: 'domain_company_duplicate',
    primaryLead: group[0],
    duplicateLeads: group.slice(1),
    mergedLead: mergeLeads(group),
    similarity: calculateGroupSimilarity(group),
    reason: `${group.length} leads share domain: ${extractDomain(group[0].website) || group[0].businessName}`
  }))
}

/**
 * Calculate average similarity for a group of leads.
 */
function calculateGroupSimilarity(group) {
  if (group.length < 2) return 1.0

  const { computeSimilarity } = require('./duplicateDetection')
  let totalSimilarity = 0
  let pairCount = 0

  for (let i = 0; i < group.length; i++) {
    for (let j = i + 1; j < group.length; j++) {
      totalSimilarity += computeSimilarity(group[i].businessName, group[j].businessName)
      pairCount++
    }
  }

  return pairCount > 0 ? totalSimilarity / pairCount : 1.0
}

module.exports = {
  findDuplicateGroups,
  mergeLeads,
  suggestMerges,
  calculateGroupSimilarity
}
