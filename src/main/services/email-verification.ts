import dns from 'dns'

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

export interface EmailVerificationResult {
  email: string
  valid: boolean
  reason: string
  domain: string
  hasMx: boolean
  mxRecords: string[]
}

function isDisposableEmail(domain: string): boolean {
  const disposableDomains = new Set([
    'mailinator.com',
    '10minutemail.com',
    'guerrillamail.com',
    'yopmail.com',
    'throwaway.email',
    'tempmailaddress.com'
  ])
  return disposableDomains.has(domain.toLowerCase())
}

export async function verifyEmail(email: string): Promise<EmailVerificationResult> {
  if (!email || !EMAIL_RE.test(email)) {
    return {
      email,
      valid: false,
      reason: 'Invalid email address format',
      domain: '',
      hasMx: false,
      mxRecords: []
    }
  }

  const domain = email.split('@')[1]

  if (isDisposableEmail(domain)) {
    return {
      email,
      valid: false,
      reason: 'Disposable email address',
      domain,
      hasMx: false,
      mxRecords: []
    }
  }

  try {
    const mxRecords = await dns.promises.resolveMx(domain)
    const records = (mxRecords || []).map((r) => r.exchange)

    if (records.length === 0) {
      return {
        email,
        valid: false,
        reason: 'No MX records found for domain',
        domain,
        hasMx: false,
        mxRecords: []
      }
    }

    return {
      email,
      valid: true,
      reason: 'Valid email with MX records',
      domain,
      hasMx: true,
      mxRecords: records
    }
  } catch (err: any) {
    return {
      email,
      valid: false,
      reason: `MX lookup failed: ${err.message || 'DNS error'}`,
      domain,
      hasMx: false,
      mxRecords: []
    }
  }
}

export async function verifyBulkEmails(emails: string[]): Promise<EmailVerificationResult[]> {
  return Promise.all(emails.map((e) => verifyEmail(e)))
}
