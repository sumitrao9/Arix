import { db } from '../db/client'
import { sentimentAnalyses, messages, leads } from '../db/schema'
import { eq, desc, and } from 'drizzle-orm'
import Store from 'electron-store'
import { EncryptionService } from './encryption'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type SentimentLabel = 'positive' | 'neutral' | 'negative'

interface SentimentResult {
  sentiment: SentimentLabel
  confidence: number
  rawText?: string
}

export class SentimentAnalyzer {
  private openAiKey: string | null
  private openRouterKey: string | null
  private baseUrl: string
  private model: string

  constructor() {
    let encryptedRouterKey = store.get('arix-openrouter-api-key') as string | undefined
    let encryptedOpenAiKey = store.get('arix-openai-api-key') as string | undefined

    this.openRouterKey = process.env.OPENROUTER_API_KEY || null
    this.openAiKey = process.env.OPENAI_API_KEY || null

    if (encryptedRouterKey) {
      try {
        this.openRouterKey = EncryptionService.decrypt(encryptedRouterKey)
      } catch (e) {
        console.error('[SentimentAnalyzer] Failed to decrypt OpenRouter key:', e)
      }
    }
    if (encryptedOpenAiKey) {
      try {
        this.openAiKey = EncryptionService.decrypt(encryptedOpenAiKey)
      } catch (e) {
        console.error('[SentimentAnalyzer] Failed to decrypt OpenAI key:', e)
      }
    }
    this.baseUrl = process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1'
    this.model =
      (store.get('arix-openrouter-model') as string) || 'meta-llama/llama-3-8b-instruct:free'
  }

  async analyze(text: string): Promise<SentimentResult> {
    const cleanText = (text || '').trim()
    if (!cleanText) return { sentiment: 'neutral', confidence: 0, rawText: text }

    const prompt = `Classify the sentiment of this text as POSITIVE, NEUTRAL, or NEGATIVE. Return only JSON: {"sentiment":"positive|neutral|negative","confidence":0.0-1.0}
Text: ${cleanText.slice(0, 2000)}`

    try {
      const result = await this.callLLM(prompt)
      const parsed = this.parseResult(result)
      return parsed
    } catch (err: any) {
      return this.fallbackAnalysis(cleanText)
    }
  }

  private async callLLM(prompt: string): Promise<string> {
    if (this.openRouterKey) {
      const res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.openRouterKey}`,
          'HTTP-Referer': 'https://arix.local',
          'X-Title': 'Arix Sentiment Analysis'
        },
        body: JSON.stringify({
          model: this.model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.1,
          max_tokens: 200
        })
      })
      const data = await res.json()
      return data.choices?.[0]?.message?.content || ''
    }

    if (this.openAiKey) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.openAiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.1,
          max_tokens: 200
        })
      })
      const data = await res.json()
      return data.choices?.[0]?.message?.content || ''
    }

    throw new Error('No AI provider configured')
  }

  private parseResult(content: string): SentimentResult {
    try {
      const clean = content
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/, '')
        .trim()
      const parsed = JSON.parse(clean)
      return {
        sentiment: parsed.sentiment as SentimentLabel,
        confidence: Number(parsed.confidence) || 0.5,
        rawText: undefined
      }
    } catch {
      const lower = content.toLowerCase()
      if (lower.includes('positive')) return { sentiment: 'positive', confidence: 0.8 }
      if (lower.includes('negative')) return { sentiment: 'negative', confidence: 0.8 }
      return { sentiment: 'neutral', confidence: 0.7 }
    }
  }

  private fallbackAnalysis(text: string): SentimentResult {
    const positive = [
      'great',
      'love',
      'interested',
      'yes',
      'perfect',
      'excellent',
      'amazing',
      'wonderful',
      'happy',
      'excited',
      'impressed',
      'thanks',
      'thank you'
    ]
    const negative = [
      'no',
      'not interested',
      'stop',
      'unsubscribe',
      'bad',
      'terrible',
      'awful',
      'waste',
      'wrong',
      'disappointed',
      'frustrated',
      'angry',
      'hate',
      'cancel'
    ]

    const lower = text.toLowerCase()
    let posCount = 0
    let negCount = 0

    for (const word of positive) {
      if (lower.includes(word)) posCount++
    }
    for (const word of negative) {
      if (lower.includes(word)) negCount++
    }

    if (posCount > negCount) return { sentiment: 'positive', confidence: 0.7, rawText: text }
    if (negCount > posCount) return { sentiment: 'negative', confidence: 0.7, rawText: text }
    return { sentiment: 'neutral', confidence: 0.5, rawText: text }
  }

  async analyzeMessage(
    messageId: string,
    leadId?: string,
    executionId?: string
  ): Promise<SentimentResult | null> {
    if (!db) return null

    const msg = (await db.select().from(messages).where(eq(messages.id, messageId)))[0]
    if (!msg) return null

    const existing = (
      await db
        .select()
        .from(sentimentAnalyses)
        .where(eq(sentimentAnalyses.messageId, messageId))
        .limit(1)
    )[0]
    if (existing)
      return {
        sentiment: existing.sentiment as SentimentLabel,
        confidence: existing.confidence || 0,
        rawText: existing.rawText || undefined
      }

    const text = msg.bodyText || msg.snippet || ''
    const result = await this.analyze(text)

    await db.insert(sentimentAnalyses).values({
      id: `sa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      messageId,
      leadId: leadId || msg.leadId || null,
      sentiment: result.sentiment,
      confidence: result.confidence,
      rawText: result.rawText || text.slice(0, 500),
      analyzedAt: Date.now(),
      modelUsed: this.openRouterKey ? this.model : this.openAiKey ? 'gpt-4o-mini' : 'fallback'
    })

    if (executionId) {
      const { workflowEngine } = await import('./workflow-engine')
      workflowEngine.emit('execution:log', {
        executionId,
        nodeId: undefined,
        level: 'info',
        message: `Sentiment analyzed for message ${messageId}: ${result.sentiment} (${Math.round(result.confidence * 100)}%)`,
        at: Date.now()
      })
    }

    if (leadId && result.sentiment === 'negative') {
      const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
      if (lead && ['Replied', 'Sent', 'Qualified'].includes(lead.status || '')) {
        await db
          .update(leads)
          .set({
            status: 'Replied',
            updatedAt: Date.now(),
            priority: 'A',
            customFields: JSON.stringify({
              ...(lead.customFields ? JSON.parse(lead.customFields) : {}),
              sentiment: {
                label: result.sentiment,
                confidence: result.confidence,
                analyzedAt: Date.now()
              }
            })
          })
          .where(eq(leads.id, leadId))
      }
    }

    return result
  }

  async analyzeLead(leadId: string): Promise<SentimentResult[]> {
    if (!db) return []
    const leadMessages = await db.select().from(messages).where(eq(messages.leadId, leadId))

    const results: SentimentResult[] = []
    for (const msg of leadMessages) {
      if (msg.direction === 'inbound' && msg.bodyText) {
        const r = await this.analyzeMessage(msg.id, leadId)
        if (r) results.push(r)
      }
    }
    return results
  }

  async getHistory(leadId?: string, limit = 100): Promise<any[]> {
    if (!db) return []
    let query = db
      .select()
      .from(sentimentAnalyses)
      .orderBy(desc(sentimentAnalyses.analyzedAt))
      .limit(limit)
    if (leadId) {
      query = db
        .select()
        .from(sentimentAnalyses)
        .where(eq(sentimentAnalyses.leadId, leadId))
        .orderBy(desc(sentimentAnalyses.analyzedAt))
        .limit(limit) as typeof query
    }
    return await query
  }
}
