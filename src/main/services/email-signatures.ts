import { db } from '../db/client'
import { emailSignatures, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export interface SignatureVariable {
  name: string
  label: string
  example: string
}

const DEFAULT_VARIABLES: SignatureVariable[] = [
  { name: 'businessName', label: 'Business Name', example: 'Acme Corp' },
  { name: 'leadName', label: 'Lead Name', example: 'John Doe' },
  { name: 'leadEmail', label: 'Lead Email', example: 'john@example.com' },
  { name: 'leadCompany', label: 'Lead Company', example: 'Example Inc' },
  { name: 'senderName', label: 'Sender Name', example: 'Jane Smith' },
  { name: 'senderTitle', label: 'Sender Title', example: 'Sales Director' },
  { name: 'senderPhone', label: 'Sender Phone', example: '+1-555-0123' },
  { name: 'senderEmail', label: 'Sender Email', example: 'jane@company.com' },
  { name: 'date', label: 'Current Date', example: 'August 2, 2026' },
  { name: 'year', label: 'Current Year', example: '2026' }
]

export async function getSignatures(accountId?: string): Promise<any[]> {
  if (accountId) {
    return db.select().from(emailSignatures).where(eq(emailSignatures.accountId, accountId)).all()
  }
  return db.select().from(emailSignatures).all()
}

export async function getSignature(id: string): Promise<any | null> {
  return db.select().from(emailSignatures).where(eq(emailSignatures.id, id)).get()
}

export async function createSignature(
  accountId: string,
  name: string,
  signatureHtml: string,
  signatureText: string,
  isDefault?: boolean
): Promise<any> {
  const vars = extractVariables(signatureHtml)
  await db.insert(emailSignatures).values({
    id: randomUUID(),
    accountId,
    name,
    signatureHtml,
    signatureText,
    isDefault: isDefault ? 1 : 0,
    variables: JSON.stringify(vars),
    createdAt: Date.now(),
    updatedAt: Date.now()
  })
  return {
    accountId,
    name,
    signatureHtml,
    signatureText,
    isDefault: isDefault ? 1 : 0,
    variables: vars
  }
}

export async function updateSignature(
  id: string,
  updates: Partial<{
    name: string
    signatureHtml: string
    signatureText: string
    isDefault: number
  }>
): Promise<any> {
  const existing = db.select().from(emailSignatures).where(eq(emailSignatures.id, id)).get()
  if (!existing) return null

  const vars = updates.signatureHtml
    ? extractVariables(updates.signatureHtml)
    : existing.variables
      ? JSON.parse(existing.variables)
      : []

  await db
    .update(emailSignatures)
    .set({
      ...updates,
      variables: JSON.stringify(vars),
      updatedAt: Date.now()
    })
    .where(eq(emailSignatures.id, id))
}

export async function deleteSignature(id: string): Promise<void> {
  await db.delete(emailSignatures).where(eq(emailSignatures.id, id))
}

export async function getDefaultSignature(accountId: string): Promise<any | null> {
  const sig = db
    .select()
    .from(emailSignatures)
    .where(eq(emailSignatures.accountId, accountId) && eq(emailSignatures.isDefault, 1))
    .get()
  if (sig) return sig

  const account = db.select().from(emailAccounts).where(eq(emailAccounts.id, accountId)).get()
  if (account?.signature) {
    return {
      id: `legacy-${accountId}`,
      accountId,
      name: 'Account Signature',
      signatureHtml: account.signature,
      signatureText: account.signature,
      isDefault: 1,
      variables: '[]',
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
  }
  return null
}

export function getSignatureVariables(): SignatureVariable[] {
  return DEFAULT_VARIABLES
}

function extractVariables(html: string): SignatureVariable[] {
  const varRegex = /\{\{(\w+)\}\}/g
  const matches: string[] = []
  let match
  while ((match = varRegex.exec(html)) !== null) {
    if (!matches.includes(match[1])) {
      matches.push(match[1])
    }
  }
  return matches.map((name) => {
    const def = DEFAULT_VARIABLES.find((v) => v.name === name)
    return def || { name, label: name, example: '' }
  })
}
