// src/main/changeDetection.js
//
// Detect changes in website content or lead data using diff.

const { diffLines, diffWords, diffChars } = require('diff')

/**
 * Detect if website content has changed.
 * @param {string} previousHtml - Previous HTML content
 * @param {string} currentHtml - Current HTML content
 * @returns {Object} Change analysis
 */
function detectWebsiteChanges(previousHtml, currentHtml) {
  if (!previousHtml || !currentHtml) {
    return {
      hasChanged: previousHtml !== currentHtml,
      changePercentage: 100,
      changes: []
    }
  }

  const diffs = diffLines(previousHtml, currentHtml)
  const changes = []
  let addedLines = 0
  let removedLines = 0
  let totalLines = 0

  diffs.forEach((diff) => {
    if (diff.added) {
      addedLines += diff.value.split('\n').length - 1
      changes.push({
        type: 'added',
        content: diff.value.slice(0, 100)
      })
    } else if (diff.removed) {
      removedLines += diff.value.split('\n').length - 1
      changes.push({
        type: 'removed',
        content: diff.value.slice(0, 100)
      })
    }
    totalLines += diff.value.split('\n').length
  })

  const changePercentage = totalLines > 0 ? ((addedLines + removedLines) / totalLines) * 100 : 0

  return {
    hasChanged: changePercentage > 0.5,
    changePercentage: Math.round(changePercentage * 10) / 10,
    addedLines,
    removedLines,
    changes: changes.slice(0, 10) // First 10 changes
  }
}

/**
 * Detect changes in lead data.
 * @param {Object} previousLead - Previous lead data
 * @param {Object} currentLead - Current lead data
 * @returns {Object} Field-level changes
 */
function detectLeadChanges(previousLead, currentLead) {
  const changes = {}
  const allKeys = new Set([...Object.keys(previousLead || {}), ...Object.keys(currentLead || {})])

  for (const key of allKeys) {
    const prev = previousLead?.[key]
    const current = currentLead?.[key]

    if (JSON.stringify(prev) !== JSON.stringify(current)) {
      changes[key] = {
        previous: prev,
        current,
        changed: true
      }
    }
  }

  return {
    hasChanged: Object.keys(changes).length > 0,
    changedFields: Object.keys(changes),
    changes
  }
}

/**
 * Generate a human-readable change summary.
 * @param {Object} leadChange - Output from detectLeadChanges
 * @returns {string} Change summary
 */
function summarizeLeadChanges(leadChange) {
  if (!leadChange.hasChanged) return 'No changes detected'

  const lines = []
  for (const [field, change] of Object.entries(leadChange.changes)) {
    const prev = JSON.stringify(change.previous).slice(0, 50)
    const current = JSON.stringify(change.current).slice(0, 50)
    lines.push(`${field}: ${prev} → ${current}`)
  }

  return lines.slice(0, 5).join('\n')
}

/**
 * Compare HTML structure (ignoring text content).
 * Useful for detecting layout/DOM changes.
 */
function compareHtmlStructure(previousHtml, currentHtml) {
  const stripContent = (html) => html.replace(/>([^<]+)</g, '><')

  const prevStructure = stripContent(previousHtml || '')
  const currStructure = stripContent(currentHtml || '')

  const changes = diffWords(prevStructure, currStructure)
  const changeCount = changes.filter((c) => c.added || c.removed).length

  return {
    structureChanged: changeCount > 0,
    changeCount,
    changePercentage: (changeCount / Math.max(prevStructure.length, currStructure.length)) * 100
  }
}

module.exports = {
  detectWebsiteChanges,
  detectLeadChanges,
  summarizeLeadChanges,
  compareHtmlStructure
}
