// src/main/geoLocation.js
//
// IP address geolocation lookup using geoip-lite.
// Provides country, region, city, timezone, and coordinates.

const geoip = require('geoip-lite')

/**
 * Look up geolocation information for an IP address.
 * @param {string} ip - IP address to look up
 * @returns {Object|null} { country, region, city, timezone, ll: [lat, lon] }
 */
function lookupIP(ip) {
  if (!ip || typeof ip !== 'string') return null

  try {
    const geo = geoip.lookup(ip.trim())
    if (!geo) return null

    return {
      ip: ip.trim(),
      country: geo.country || null,
      region: geo.region || null,
      city: geo.city || null,
      timezone: geo.timezone || null,
      coordinates: geo.ll || null // [latitude, longitude]
    }
  } catch (err) {
    console.error('[geoLocation] Lookup failed:', err.message)
    return null
  }
}

/**
 * Get country code for an IP address.
 * @param {string} ip - IP address
 * @returns {string|null} ISO 3166-1 alpha-2 country code
 */
function getCountryCode(ip) {
  const geo = lookupIP(ip)
  return geo ? geo.country : null
}

/**
 * Get country code for a domain by resolving its IP first.
 * Useful for enrichment - determines where a website is hosted.
 * @param {string} domain - Domain name
 * @returns {Promise<string|null>} Country code or null
 */
async function getCountryForDomain(domain) {
  try {
    if (!domain) return null
    const { resolve } = require('dns').promises
    const ip = await resolve(domain)
    if (!ip || !ip[0]) return null
    return getCountryCode(ip[0])
  } catch (err) {
    console.error('[geoLocation] Domain lookup failed:', err.message)
    return null
  }
}

/**
 * Parse multiple IPs and return geolocation info for each.
 * @param {Array<string>} ips - Array of IP addresses
 * @returns {Array<Object>} Array of geolocation objects
 */
function lookupMultiple(ips = []) {
  return ips.map((ip) => lookupIP(ip)).filter((result) => result !== null)
}

module.exports = {
  lookupIP,
  getCountryCode,
  getCountryForDomain,
  lookupMultiple
}
