// src/main/duplicateDetection.js
//
// Detect duplicate leads by comparing business names, websites, and emails
// using string similarity (Levenshtein distance).

const { findBestMatch } = require('string-similarity')

const SIMILARITY_THRESHOLD = 0.7 // 70% match = likely duplicate

/**
 * Compare two strings for similarity.
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} Similarity score 0-1
 */
function computeSimilarity(str1, str2) {
  if (!str1 || !str2) return 0
  const s1 = (str1 || '').toLowerCase().trim()
  const s2 = (str2 || '').toLowerCase().trim()
  if (s1 === s2) return 1
  if (!s1 || !s2) return 0
  const result = findBestMatch(s1, [s2])
  return result.bestMatch.rating
}

/**
 * Find potential duplicates for a lead in a list.
 * Compares business name, website domain, and email domain.
 * @param {Object} lead - Lead to check (businessName, website, email)
 * @param {Array} otherLeads - List of leads to compare against
 * @param {number} threshold - Similarity threshold (0-1)
 * @returns {Array} Array of { leadId, similarity, matchType }
 */
function findDuplicates(lead, otherLeads = [], threshold = SIMILARITY_THRESHOLD) {
  if (!lead || !otherLeads.length) return []

  const duplicates = []

  otherLeads.forEach((other) => {
    // Skip self-comparison
    if (lead.id === other.id) return

    let similarity = 0
    let matchType = null

    // Compare business names
    if (lead.businessName && other.businessName) {
      const nameSim = computeSimilarity(lead.businessName, other.businessName)
      if (nameSim > similarity) {
        similarity = nameSim
        matchType = 'businessName'
      }
    }

    // Compare website domains
    if (lead.website && other.website) {
      const domain1 = extractDomain(lead.website)
      const domain2 = extractDomain(other.website)
      if (domain1 && domain2) {
        const domainSim = computeSimilarity(domain1, domain2)
        if (domainSim > similarity) {
          similarity = domainSim
          matchType = 'website'
        }
      }
    }

    // Compare email domains
    if (lead.email && other.email) {
      const emailDomain1 = extractEmailDomain(lead.email)
      const emailDomain2 = extractEmailDomain(other.email)
      if (emailDomain1 && emailDomain2 && emailDomain1 === emailDomain2) {
        similarity = Math.max(similarity, 0.95) // Same email domain = very likely duplicate
        matchType = 'emailDomain'
      }
    }

    if (similarity >= threshold) {
      duplicates.push({
        leadId: other.id,
        similarity: parseFloat(similarity.toFixed(2)),
        matchType
      })
    }
  })

  return duplicates.sort((a, b) => b.similarity - a.similarity)
}

/**
 * Extract domain from a URL.
 * @param {string} url - URL to parse
 * @returns {string|null} Domain name (e.g., 'acme' from 'https://acme.com')
 */
function extractDomain(url) {
  try {
    if (!url) return null
    const u = new URL(url.startsWith('http') ? url : `https://${url}`)
    const parts = u.hostname.split('.')
    // Return main domain (excluding TLD)
    return parts.length > 1 ? parts[parts.length - 2] : parts[0]
  } catch (err) {
    return null
  }
}

/**
 * Extract domain from an email address.
 * @param {string} email - Email to parse
 * @returns {string|null} Email domain (e.g., 'acme.com' from 'user@acme.com')
 */
function extractEmailDomain(email) {
  if (!email) return null
  const match = email.match(/@(.+)$/)
  return match ? match[1].toLowerCase() : null
}

module.exports = {
  computeSimilarity,
  findDuplicates,
  extractDomain,
  extractEmailDomain,
  SIMILARITY_THRESHOLD
}
