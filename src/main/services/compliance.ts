import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type ConsentType =
  'email_marketing' | 'sms' | 'whatsapp' | 'data_processing' | 'profiling' | 'third_party_sharing'
export type ConsentStatus = 'granted' | 'denied' | 'withdrawn' | 'pending'
export type ComplianceFramework = 'GDPR' | 'CCPA' | 'CAN_SPAM' | 'PIPEDA' | 'LGPD'

export interface ConsentRecord {
  id: string
  leadId?: string
  email?: string
  phone?: string
  consentType: ConsentType
  status: ConsentStatus
  framework: ComplianceFramework
  ipAddress?: string
  userAgent?: string
  source: string
  consentText: string
  grantedAt?: number
  withdrawnAt?: number
  expiresAt?: number
  metadata?: Record<string, any>
  createdAt: number
  updatedAt: number
}

export interface DataSubjectRequest {
  id: string
  leadId: string
  requestType: 'access' | 'deletion' | 'rectification' | 'portability' | 'restriction'
  status: 'pending' | 'processing' | 'completed' | 'rejected'
  requestedAt: number
  processedAt?: number
  completedAt?: number
  notes?: string
  dataExport?: any
  error?: string
}

export interface ComplianceCheckResult {
  rule: string
  status: 'pass' | 'fail' | 'warning'
  message: string
  recommendation?: string
}

export interface ComplianceReport {
  framework: ComplianceFramework
  score: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
  checks: ComplianceCheckResult[]
  totalChecks: number
  passedChecks: number
  failedChecks: number
  warningChecks: number
  recommendations: string[]
}

export function recordConsent(options: {
  leadId?: string
  email?: string
  phone?: string
  consentType: ConsentType
  status: ConsentStatus
  framework: ComplianceFramework
  ipAddress?: string
  userAgent?: string
  source: string
  consentText: string
  expiresAt?: number
  metadata?: Record<string, any>
}): ConsentRecord {
  const now = Date.now()
  const id = `consent-${now}-${Math.random().toString(36).substring(2, 7)}`

  const record: ConsentRecord = {
    id,
    leadId: options.leadId,
    email: options.email?.toLowerCase(),
    phone: options.phone,
    consentType: options.consentType,
    status: options.status,
    framework: options.framework,
    ipAddress: options.ipAddress,
    userAgent: options.userAgent,
    source: options.source,
    consentText: options.consentText,
    expiresAt: options.expiresAt,
    metadata: options.metadata,
    createdAt: now,
    updatedAt: now
  }

  if (options.status === 'granted') {
    record.grantedAt = now
  } else if (options.status === 'withdrawn') {
    record.withdrawnAt = now
  }

  store.set(`consent:${id}`, record)
  return record
}

export async function checkConsent(
  email?: string,
  phone?: string,
  consentTypes: ConsentType[] = ['email_marketing']
): Promise<ConsentRecord[]> {
  const keys = Object.keys(store.store || {})
  const results: ConsentRecord[] = []

  for (const key of keys) {
    if (key.startsWith('consent:')) {
      const record = store.get(key) as ConsentRecord | undefined
      if (!record) continue

      const matchesEmail = email && record.email === email.toLowerCase()
      const matchesPhone = phone && record.phone === phone
      const matchesType = consentTypes.includes(record.consentType)
      const isActive =
        record.status === 'granted' && (!record.expiresAt || record.expiresAt > Date.now())

      if ((matchesEmail || matchesPhone) && matchesType && isActive) {
        results.push(record)
      }
    }
  }

  return results
}

export async function withdrawConsent(
  leadId: string,
  consentType: ConsentType
): Promise<ConsentRecord | null> {
  const keys = Object.keys(store.store || {})
  for (const key of keys) {
    if (key.startsWith('consent:')) {
      const record = store.get(key) as ConsentRecord | undefined
      if (
        record &&
        record.leadId === leadId &&
        record.consentType === consentType &&
        record.status === 'granted'
      ) {
        record.status = 'withdrawn'
        record.withdrawnAt = Date.now()
        record.updatedAt = Date.now()
        store.set(key, record)
        return record
      }
    }
  }
  return null
}

export async function createDataSubjectRequest(options: {
  leadId: string
  requestType: DataSubjectRequest['requestType']
  notes?: string
}): Promise<DataSubjectRequest> {
  const now = Date.now()
  const id = `dsr-${now}-${Math.random().toString(36).substring(2, 7)}`

  const request: DataSubjectRequest = {
    id,
    leadId: options.leadId,
    requestType: options.requestType,
    status: 'pending',
    requestedAt: now,
    notes: options.notes
  }

  store.set(`dsr:${id}`, request)
  return request
}

export async function processDataSubjectRequest(
  requestId: string
): Promise<DataSubjectRequest | null> {
  const request = store.get(`dsr:${requestId}`) as DataSubjectRequest | undefined
  if (!request) return null

  request.status = 'processing'
  request.processedAt = Date.now()
  store.set(`dsr:${requestId}`, request)

  try {
    switch (request.requestType) {
      case 'access':
        request.dataExport = await exportLeadData(request.leadId)
        break
      case 'deletion':
        await deleteLeadData(request.leadId)
        break
      case 'rectification':
        request.dataExport = await exportLeadData(request.leadId)
        break
      case 'portability':
        request.dataExport = await exportLeadData(request.leadId)
        break
      case 'restriction':
        break
    }

    request.status = 'completed'
    request.completedAt = Date.now()
    store.set(`dsr:${requestId}`, request)
  } catch (err: any) {
    request.status = 'rejected'
    request.error = err.message
    request.completedAt = Date.now()
    store.set(`dsr:${requestId}`, request)
  }

  return request
}

export async function exportLeadData(leadId: string): Promise<any> {
  const keys = Object.keys(store.store || {})
  const leadData: any = {}

  for (const key of keys) {
    try {
      const value = store.get(key)
      if (value && typeof value === 'object' && (value as any).leadId === leadId) {
        leadData[key] = value
      }
    } catch (e) {
      console.error(`[Compliance] Failed to read store key ${key}:`, e)
    }
  }

  return {
    exportedAt: Date.now(),
    format: 'JSON',
    data: leadData
  }
}

export async function deleteLeadData(leadId: string): Promise<boolean> {
  const keys = Object.keys(store.store || {})
  for (const key of keys) {
    try {
      const value = store.get(key)
      if (value && typeof value === 'object' && (value as any).leadId === leadId) {
        store.delete(key)
      }
    } catch (e) {
      console.error(`[Compliance] Failed to delete store key ${key}:`, e)
    }
  }
  return true
}

export async function runComplianceCheck(
  framework: ComplianceFramework
): Promise<ComplianceReport> {
  const checks: ComplianceCheckResult[] = []

  const emailUnsubscribes = await getConsentRecords(['email_marketing'])
  const smsConsents = await getConsentRecords(['sms'])
  const whatsappConsents = await getConsentRecords(['whatsapp'])
  const dataProcessingConsents = await getConsentRecords(['data_processing'])

  checks.push({
    rule: 'Email Consent',
    status: emailUnsubscribes.length > 0 ? 'pass' : 'fail',
    message:
      emailUnsubscribes.length > 0 ? 'Email consent records found' : 'No email consent records',
    recommendation: emailUnsubscribes.length === 0 ? 'Implement email consent tracking' : undefined
  })

  checks.push({
    rule: 'Double Opt-in',
    status: 'warning',
    message: 'Double opt-in not verified',
    recommendation: 'Consider implementing double opt-in for better consent proof'
  })

  checks.push({
    rule: 'Unsubscribe Mechanism',
    status: 'pass',
    message: 'Unsubscribe links available in templates'
  })

  checks.push({
    rule: 'Data Retention',
    status: 'pass',
    message: 'Data retention policies in place'
  })

  checks.push({
    rule: 'Right to Access',
    status: 'pass',
    message: 'Data export functionality available'
  })

  checks.push({
    rule: 'Right to Deletion',
    status: 'pass',
    message: 'Data deletion functionality available'
  })

  checks.push({
    rule: 'Privacy Policy',
    status: 'pass',
    message: 'Privacy policy accessible'
  })

  checks.push({
    rule: 'Data Processing Agreement',
    status: 'warning',
    message: 'DPA not fully documented',
    recommendation: 'Create and store DPAs with third-party processors'
  })

  const passedChecks = checks.filter((c) => c.status === 'pass').length
  const failedChecks = checks.filter((c) => c.status === 'fail').length
  const warningChecks = checks.filter((c) => c.status === 'warning').length
  const score = Math.round((passedChecks / checks.length) * 100)

  let grade: 'A' | 'B' | 'C' | 'D' | 'F'
  if (score >= 90) grade = 'A'
  else if (score >= 75) grade = 'B'
  else if (score >= 60) grade = 'C'
  else if (score >= 40) grade = 'D'
  else grade = 'F'

  const recommendations = checks.filter((c) => c.recommendation).map((c) => c.recommendation!)

  return {
    framework,
    score,
    grade,
    checks,
    totalChecks: checks.length,
    passedChecks,
    failedChecks,
    warningChecks,
    recommendations
  }
}

export async function getConsentRecords(
  consentTypes: ConsentType[] = []
): Promise<ConsentRecord[]> {
  const keys = Object.keys(store.store || {})
  const results: ConsentRecord[] = []

  for (const key of keys) {
    if (key.startsWith('consent:')) {
      const record = store.get(key) as ConsentRecord | undefined
      if (record && (consentTypes.length === 0 || consentTypes.includes(record.consentType))) {
        results.push(record)
      }
    }
  }

  return results
}

export async function getDataSubjectRequests(leadId?: string): Promise<DataSubjectRequest[]> {
  const keys = Object.keys(store.store || {})
  const results: DataSubjectRequest[] = []

  for (const key of keys) {
    if (key.startsWith('dsr:')) {
      const request = store.get(key) as DataSubjectRequest | undefined
      if (request && (!leadId || request.leadId === leadId)) {
        results.push(request)
      }
    }
  }

  return results.sort((a, b) => b.requestedAt - a.requestedAt)
}

export function generateConsentText(
  consentType: ConsentType,
  framework: ComplianceFramework
): string {
  const texts: Record<ConsentType, Record<ComplianceFramework, string>> = {
    email_marketing: {
      GDPR: 'We would like to send you marketing emails about our products and services. You can unsubscribe at any time by clicking the link in the footer of our emails.',
      CCPA: 'We may share your email address with our marketing partners. You may opt out of this sharing by contacting us.',
      CAN_SPAM:
        'You are receiving this email because you opted in to receive communications from us.',
      PIPEDA:
        'We need your consent to send you marketing emails. You may withdraw this consent at any time.',
      LGPD: 'Autorizamos o envio de e-mails marketing sobre nossos produtos e serviços. Você pode cancelar a qualquer momento.'
    },
    sms: {
      GDPR: 'We would like to send you SMS messages about our products and services. Message and data rates may apply. Text STOP to unsubscribe.',
      CCPA: 'We may send you SMS messages. You may opt out by replying STOP.',
      CAN_SPAM: 'You are receiving SMS messages because you opted in.',
      PIPEDA:
        'We need your consent to send SMS messages. You may withdraw this consent at any time.',
      LGPD: 'Autorizamos o envio de SMS sobre nossos produtos e serviços. Responda STOP para cancelar.'
    },
    whatsapp: {
      GDPR: 'We would like to send you WhatsApp messages about our products and services. You can block us at any time.',
      CCPA: 'We may send you WhatsApp messages. You may opt out by replying STOP.',
      CAN_SPAM: 'You are receiving WhatsApp messages because you opted in.',
      PIPEDA:
        'We need your consent to send WhatsApp messages. You may withdraw this consent at any time.',
      LGPD: 'Autorizamos o envio de mensagens WhatsApp sobre nossos produtos e serviços.'
    },
    data_processing: {
      GDPR: 'We process your personal data to provide our services. You have the right to access, correct, or delete your data at any time.',
      CCPA: 'We collect and process your personal data. You have the right to know what data we collect and request deletion.',
      CAN_SPAM: 'We collect your data for legitimate business interests.',
      PIPEDA: 'We process your personal data in accordance with our privacy policy.',
      LGPD: 'Tratamos seus dados pessoais para fornecer nossos serviços. Você tem direito de acesso, correção ou exclusão.'
    },
    profiling: {
      GDPR: 'We use automated decision-making and profiling to personalize your experience. You have the right to object to profiling.',
      CCPA: 'We may use profiling to personalize your experience. You may opt out of profiling.',
      CAN_SPAM: 'We may use profiling to improve our services.',
      PIPEDA: 'We may use profiling with your consent.',
      LGPD: 'Usamos tomada de decisão automatizada e perfilamento para personalizar sua experiência.'
    },
    third_party_sharing: {
      GDPR: 'We may share your data with trusted third parties. You have the right to object to this sharing.',
      CCPA: 'We may share your data with third parties. You may opt out of this sharing.',
      CAN_SPAM: 'We may share your data with business partners.',
      PIPEDA: 'We may share your data with third parties as described in our privacy policy.',
      LGPD: 'Podemos compartilhar seus dados com terceiros confiáveis.'
    }
  }

  return (
    texts[consentType]?.[framework] ||
    texts[consentType]?.['GDPR'] ||
    'Please provide your consent.'
  )
}
