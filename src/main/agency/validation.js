// src/main/validation.js
//
// Lead data validation using battle-tested libraries:
// - libphonenumber-js for phone numbers
// - mailchecker for email validation (disposable, typos)
// - parse-address for addresses (installed in later step)

const { parsePhoneNumber, isValidPhoneNumber } = require('libphonenumber-js')
const mailchecker = require('mailchecker')
const parseAddress = require('parse-address')

/**
 * Validate and normalize a phone number.
 * Returns normalized number or null if invalid.
 * @param {string} phone - Phone number to validate
 * @param {string} region - ISO 3166-1 alpha-2 country code (e.g., 'US', 'GB')
 * @returns {Object|null} { isValid: boolean, number: string, formatted: string }
 */
function validatePhone(phone, region = 'US') {
  try {
    if (!phone || typeof phone !== 'string') return null

    const phoneNumber = parsePhoneNumber(phone.trim(), region)
    if (!phoneNumber || !phoneNumber.isValid()) return null

    return {
      isValid: true,
      number: phoneNumber.number,
      formatted: phoneNumber.formatInternational(),
      region: phoneNumber.country
    }
  } catch (err) {
    return null
  }
}

/**
 * Quick check if a phone number looks valid (without full parsing).
 * @param {string} phone - Phone number to check
 * @param {string} region - ISO 3166-1 alpha-2 country code
 * @returns {boolean}
 */
function isPhoneValid(phone, region = 'US') {
  if (!phone || typeof phone !== 'string') return false
  return isValidPhoneNumber(phone.trim(), region)
}

/**
 * Validate email format and detect disposable/typo domains.
 * Uses mailchecker for comprehensive validation.
 * @param {string} email - Email to validate
 * @returns {boolean}
 */
function isEmailValid(email) {
  if (!email || typeof email !== 'string') return false
  try {
    return mailchecker.isValid(email.trim())
  } catch (err) {
    return false
  }
}

/**
 * Parse and normalize an address string.
 * @param {string} address - Address string to parse
 * @returns {Object|null} { street, city, state, zip, country }
 */
function parseAddressString(address) {
  try {
    if (!address || typeof address !== 'string') return null
    const parsed = parseAddress.parseLocation(address)
    if (!parsed) return null
    return {
      street: parsed.street || null,
      city: parsed.city || null,
      state: parsed.state || null,
      zip: parsed.zip || null,
      country: parsed.country || null
    }
  } catch (err) {
    return null
  }
}

/**
 * Validate a lead object and return validation result.
 * @param {Object} lead - Lead object with phone, email, etc.
 * @returns {Object} { valid: boolean, errors: string[], warnings: string[] }
 */
function validateLead(lead = {}) {
  const errors = []
  const warnings = []

  if (lead.phone && !isPhoneValid(lead.phone)) {
    warnings.push(`Phone "${lead.phone}" could not be validated`)
  }

  if (lead.email && !isEmailValid(lead.email)) {
    errors.push(`Email "${lead.email}" is invalid`)
  }

  if (lead.address && !parseAddressString(lead.address)) {
    warnings.push(`Address "${lead.address}" could not be parsed`)
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  }
}

module.exports = {
  validatePhone,
  isPhoneValid,
  isEmailValid,
  parseAddressString,
  validateLead
}
