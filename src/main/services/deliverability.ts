import * as dns from 'dns'
import { promisify } from 'util'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

const resolveMx = promisify(dns.resolveMx)
const resolveTxt = promisify(dns.resolveTxt)
const resolve4 = promisify(dns.resolve4)

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  'tempmail.com',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'temp-mail.org',
  'maildrop.cc',
  'dispostable.com',
  'emailondeck.com',
  'meltmail.com',
  'getnada.com',
  'tempail.com',
  'mailnesia.com',
  'tempmail.net',
  'throwawaymail.com',
  'fakeinbox.com',
  'tempmailbox.com',
  'inboxclean.com',
  'mailcatch.com',
  'spamgourmet.com',
  'anonmails.de',
  'trashymail.com',
  'emailias.com',
  'mailinator.net',
  'bobmail.info',
  'getairmail.com',
  'discard.email',
  'discard.cfd',
  'discard.ooo',
  'discard.lol',
  'discard.ws',
  'discard.re',
  'discard.cx',
  'discard.ga',
  'discard.ml',
  'discard.tk',
  'discard.cf',
  'discard.gq',
  'discard.cd',
  'discard.pw',
  'discard.io',
  'discard.cc',
  'discard.biz',
  'discard.info',
  'discard.name',
  'discard.me',
  'discard.us',
  'discard.co',
  'discard.uk',
  'discard.de',
  'discard.fr',
  'discard.es',
  'discard.it',
  'discard.pt',
  'discard.nl',
  'discard.be',
  'discard.ch',
  'discard.at',
  'discard.se',
  'discard.no',
  'discard.dk',
  'discard.fi',
  'discard.ie',
  'discard.pl',
  'discard.cz',
  'discard.ro',
  'discard.hu',
  'discard.bg',
  'discard.gr',
  'discard.sk',
  'discard.si',
  'discard.hr',
  'discard.lt',
  'discard.lv',
  'discard.ee',
  'discard.mk',
  'discard.rs',
  'discard.al',
  'discard.me',
  'discard.ba',
  'discard.md',
  'discard.kz',
  'discard.uz',
  'discard.ge',
  'discard.am',
  'discard.az',
  'discard.lv',
  'discard.lt',
  'discard.ee',
  'discard.is',
  'discard.gl',
  'discard.fo',
  'discard.ax',
  'discard.sj',
  'discard.bv',
  'discard.hm',
  'discard.tf',
  'discard.pf',
  'discard.nc',
  'discard.re',
  'disclaimertemporaryemail.com',
  'disclaimertemporaryemail.net',
  'disclaimertemporaryemail.org',
  'disclaimertemporaryemail.biz',
  'disclaimertemporaryemail.info',
  'disclaimertemporaryemail.us',
  'disclaimertemporaryemail.co',
  'disclaimertemporaryemail.uk',
  'disclaimertemporaryemail.de',
  'disclaimertemporaryemail.fr',
  'disclaimertemporaryemail.es',
  'disclaimertemporaryemail.it',
  'disclaimertemporaryemail.pt',
  'disclaimertemporaryemail.nl',
  'disclaimertemporaryemail.be',
  'disclaimertemporaryemail.ch',
  'disclaimertemporaryemail.at',
  'disclaimertemporaryemail.se',
  'disclaimertemporaryemail.no',
  'disclaimertemporaryemail.dk',
  'disclaimertemporaryemail.fi',
  'disclaimertemporaryemail.ie',
  'disclaimertemporaryemail.pl',
  'disclaimertemporaryemail.cz',
  'disclaimertemporaryemail.ro',
  'disclaimertemporaryemail.hu',
  'disclaimertemporaryemail.bg',
  'disclaimertemporaryemail.gr',
  'disclaimertemporaryemail.sk',
  'disclaimertemporaryemail.si',
  'disclaimertemporaryemail.hr',
  'disclaimertemporaryemail.lt',
  'disclaimertemporaryemail.lv',
  'disclaimertemporaryemail.ee',
  'disclaimertemporaryemail.mk',
  'disclaimertemporaryemail.rs',
  'disclaimertemporaryemail.al',
  'disclaimertemporaryemail.me',
  'disclaimertemporaryemail.ba',
  'disclaimertemporaryemail.md',
  'disclaimertemporaryemail.kz',
  'disclaimertemporaryemail.uz',
  'disclaimertemporaryemail.ge',
  'disclaimertemporaryemail.am',
  'disclaimertemporaryemail.az'
])

const FREE_PROVIDERS = new Set([
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'aol.com',
  'icloud.com',
  'protonmail.com',
  'mail.com',
  'zoho.com',
  'yandex.com',
  'tutanota.com',
  'disroot.org',
  'cock.li',
  'riseup.net',
  'autistici.org',
  'posteo.de',
  'mailfence.com',
  'tuta.com',
  'startmail.com',
  'hushmail.com',
  'fastmail.com',
  'mailinator.com',
  'guerrillamail.com',
  'tempmail.com'
])

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

export interface DeliverabilityResult {
  email: string
  valid: boolean
  syntaxValid: boolean
  mxRecords: boolean
  domain: string
  isDisposable: boolean
  isFreeProvider: boolean
  spamScore: number
  deliverabilityScore: number
  details: {
    syntaxCheck: boolean
    mxCheck: boolean
    disposableCheck: boolean
    freeProviderCheck: boolean
    domainHasWebsite: boolean
    domainHasSPF: boolean
    domainHasDKIM: boolean
    domainHasDMARC: boolean
  }
  recommendation: 'send' | 'caution' | 'block'
}

function extractDomain(email: string): string | null {
  const match = email.match(/@(.+)$/)
  return match ? match[1].toLowerCase() : null
}

async function checkMxRecords(domain: string): Promise<boolean> {
  try {
    const mxRecords = await resolveMx(domain)
    return mxRecords && mxRecords.length > 0
  } catch {
    return false
  }
}

async function checkTxtRecords(domain: string): Promise<string[]> {
  try {
    const records = await resolveTxt(domain)
    return records.flat()
  } catch {
    return []
  }
}

async function checkDomainHasWebsite(domain: string): Promise<boolean> {
  try {
    const aRecords = await resolve4(domain)
    return aRecords && aRecords.length > 0
  } catch {
    return false
  }
}

export async function checkEmailDeliverability(email: string): Promise<DeliverabilityResult> {
  const domain = extractDomain(email)
  const syntaxValid = EMAIL_REGEX.test(email)

  if (!syntaxValid || !domain) {
    return {
      email,
      valid: false,
      syntaxValid,
      mxRecords: false,
      domain: domain || '',
      isDisposable: false,
      isFreeProvider: false,
      spamScore: 100,
      deliverabilityScore: 0,
      details: {
        syntaxCheck: syntaxValid,
        mxCheck: false,
        disposableCheck: false,
        freeProviderCheck: false,
        domainHasWebsite: false,
        domainHasSPF: false,
        domainHasDKIM: false,
        domainHasDMARC: false
      },
      recommendation: 'block'
    }
  }

  const isDisposable = DISPOSABLE_DOMAINS.has(domain)
  const isFreeProvider = FREE_PROVIDERS.has(domain)
  const mxRecords = await checkMxRecords(domain)
  const txtRecords = await checkTxtRecords(domain)
  const domainHasWebsite = await checkDomainHasWebsite(domain)

  const spfRecord = txtRecords.find((r) => r.includes('v=spf1'))
  const dkimRecord = txtRecords.find(
    (r) => r.includes('google._domainkey') || r.includes(' selectors:')
  )
  const dmarcRecord = txtRecords.find((r) => r.includes('v=DMARC1'))

  const domainHasSPF = !!spfRecord
  const domainHasDKIM = !!dkimRecord
  const domainHasDMARC = !!dmarcRecord

  let spamScore = 0
  let deliverabilityScore = 100

  if (isDisposable) {
    spamScore += 40
    deliverabilityScore -= 40
  }

  if (isFreeProvider) {
    spamScore += 10
    deliverabilityScore -= 10
  }

  if (!mxRecords) {
    spamScore += 30
    deliverabilityScore -= 30
  }

  if (!domainHasSPF) {
    spamScore += 15
    deliverabilityScore -= 15
  }

  if (!domainHasDKIM) {
    spamScore += 20
    deliverabilityScore -= 20
  }

  if (!domainHasDMARC) {
    spamScore += 15
    deliverabilityScore -= 15
  }

  if (!domainHasWebsite) {
    spamScore += 10
    deliverabilityScore -= 10
  }

  spamScore = Math.min(100, Math.max(0, spamScore))
  deliverabilityScore = Math.min(100, Math.max(0, deliverabilityScore))

  let recommendation: 'send' | 'caution' | 'block'
  if (deliverabilityScore >= 70) {
    recommendation = 'send'
  } else if (deliverabilityScore >= 40) {
    recommendation = 'caution'
  } else {
    recommendation = 'block'
  }

  return {
    email,
    valid: deliverabilityScore >= 40,
    syntaxValid,
    mxRecords,
    domain,
    isDisposable,
    isFreeProvider,
    spamScore,
    deliverabilityScore,
    details: {
      syntaxCheck: syntaxValid,
      mxCheck: mxRecords,
      disposableCheck: isDisposable,
      freeProviderCheck: isFreeProvider,
      domainHasWebsite,
      domainHasSPF,
      domainHasDKIM,
      domainHasDMARC
    },
    recommendation
  }
}

export async function bulkCheckDeliverability(emails: string[]): Promise<DeliverabilityResult[]> {
  const results: DeliverabilityResult[] = []
  for (const email of emails) {
    const result = await checkEmailDeliverability(email)
    results.push(result)
  }
  return results
}

export function getDeliverabilityConfig(): {
  maxSpamScore: number
  minDeliverabilityScore: number
} {
  return {
    maxSpamScore: (store.get('deliverability.maxSpamScore') as number) || 50,
    minDeliverabilityScore: (store.get('deliverability.minDeliverabilityScore') as number) || 50
  }
}

export function setDeliverabilityConfig(config: {
  maxSpamScore?: number
  minDeliverabilityScore?: number
}): void {
  if (config.maxSpamScore !== undefined)
    store.set('deliverability.maxSpamScore', config.maxSpamScore)
  if (config.minDeliverabilityScore !== undefined)
    store.set('deliverability.minDeliverabilityScore', config.minDeliverabilityScore)
}
