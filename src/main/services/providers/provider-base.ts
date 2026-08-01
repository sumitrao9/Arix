export interface Message {
  fromAddr: string
  toAddr: string
  subject: string
  bodyText: string
  bodyHtml: string
  snippet: string
  messageId: string
  inReplyTo: string
  references: string
  uid: number
  at: string
}

export interface SendMailParams {
  to: string
  subject: string
  body: string
  inReplyTo?: string
  references?: string
  fromName?: string
}

export interface SendResult {
  ok: boolean
  messageId?: string
  error?: string
}

export interface VerifyResult {
  ok: boolean
  error?: string
}

export interface FetchResult {
  messages: Message[]
  highestUid: number
}

export abstract class ProviderBase {
  constructor(protected account: any) {}

  abstract verify(): Promise<VerifyResult>
  abstract sendMail(mail: SendMailParams): Promise<SendResult>
  abstract fetchNew(sinceUid: number): Promise<FetchResult>
}

export const DEFAULT_IMAP_PORT = 993
export const DEFAULT_SMTP_PORT = 465
export const CONNECT_TIMEOUT_MS = 15000
export const BACKFILL_MESSAGE_COUNT = 200

export function extractAddress(fromHeader: any): string {
  if (!fromHeader) return ''
  const addr = fromHeader.value && fromHeader.value[0] && fromHeader.value[0].address
  return (addr || '').toLowerCase().trim()
}

export function snippetFrom(text: string, max = 240): string {
  if (!text) return ''
  const cleaned = text.replace(/\s+/g, ' ').trim()
  return cleaned.length > max ? `${cleaned.slice(0, max)}…` : cleaned
}

export function stripHtml(text: string): string {
  if (!text) return ''
  if (!/<[a-z][\s\S]*>/i.test(text)) return text
  return text
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim()
}

export function streamToString(stream: any, maxBytes: number): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!stream) {
      resolve('')
      return
    }
    const chunks: Buffer[] = []
    let size = 0
    stream.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size <= maxBytes) chunks.push(chunk)
    })
    stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    stream.on('error', reject)
  })
}

export const REPLY_UPGRADE_FROM = new Set(['New', 'Sent', 'Qualified'])
export const SEND_WARN_AT = 400
export const SEND_HARD_STOP_AT = 500
export const RAMP_START_LIMIT = 20
export const RAMP_DAYS = 14

export function rampLimitFor(account: { createdAt: number }): number {
  if (!account.createdAt) return SEND_HARD_STOP_AT
  const daysSinceCreated = Math.floor((Date.now() - account.createdAt) / (24 * 60 * 60 * 1000))
  const dayIndex = Math.max(0, Math.min(daysSinceCreated, RAMP_DAYS))
  const ramped = Math.round(
    RAMP_START_LIMIT + (SEND_HARD_STOP_AT - RAMP_START_LIMIT) * (dayIndex / RAMP_DAYS)
  )
  return Math.min(SEND_HARD_STOP_AT, ramped)
}

export function todayString(): string {
  return new Date().toISOString().slice(0, 10)
}
