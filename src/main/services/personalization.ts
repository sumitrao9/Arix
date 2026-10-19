import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface CustomField {
  key: string
  value: string
  type: 'text' | 'number' | 'date' | 'boolean' | 'url' | 'array'
  category?: string
  description?: string
}

export interface MergeTag {
  tag: string
  description: string
  category: 'lead' | 'company' | 'custom' | 'system' | 'date' | 'social'
  example: string
}

export interface ConditionalBlock {
  condition: string
  operator:
    | 'equals'
    | 'not_equals'
    | 'contains'
    | 'greater_than'
    | 'less_than'
    | 'exists'
    | 'not_exists'
    | 'is_empty'
    | 'is_not_empty'
  value: any
  content: string
  elseContent?: string
}

export interface PersonalizationProfile {
  leadId: string
  customFields: Record<string, any>
  preferences: {
    firstName: string
    lastName: string
    fullName: string
    company: string
    industry: string
    category: string
    city: string
    state: string
    country: string
    website: string
    phone: string
    email: string
    title: string
    linkedinUrl: string
    twitterUsername: string
    crunchbaseUrl: string
    enrichmentScore: number
    leadSource: string
    status: string
    priority: string
    tags: string[]
    notes: string
    decisionMaker: any
    companySize: string
    address: string
    rating: string
    reviewCount: number
  }
  socialData?: {
    linkedin?: any
    twitter?: any
    crunchbase?: any
  }
  updatedAt: number
}

const DEFAULT_MERGE_TAGS: MergeTag[] = [
  { tag: '{{first_name}}', description: 'Lead first name', category: 'lead', example: 'John' },
  { tag: '{{last_name}}', description: 'Lead last name', category: 'lead', example: 'Doe' },
  { tag: '{{full_name}}', description: 'Lead full name', category: 'lead', example: 'John Doe' },
  {
    tag: '{{email}}',
    description: 'Lead email address',
    category: 'lead',
    example: 'john@example.com'
  },
  { tag: '{{phone}}', description: 'Lead phone number', category: 'lead', example: '+1234567890' },
  { tag: '{{company}}', description: 'Company name', category: 'company', example: 'Acme Corp' },
  {
    tag: '{{company_industry}}',
    description: 'Company industry',
    category: 'company',
    example: 'Technology'
  },
  { tag: '{{company_size}}', description: 'Company size', category: 'company', example: '50-200' },
  {
    tag: '{{company_website}}',
    description: 'Company website',
    category: 'company',
    example: 'https://acme.com'
  },
  {
    tag: '{{company_city}}',
    description: 'Company city',
    category: 'company',
    example: 'San Francisco'
  },
  {
    tag: '{{company_country}}',
    description: 'Company country',
    category: 'company',
    example: 'USA'
  },
  {
    tag: '{{category}}',
    description: 'Lead category/industry',
    category: 'lead',
    example: 'Technology'
  },
  { tag: '{{lead_source}}', description: 'Lead source', category: 'lead', example: 'Website' },
  { tag: '{{lead_status}}', description: 'Lead status', category: 'lead', example: 'New' },
  { tag: '{{lead_priority}}', description: 'Lead priority', category: 'lead', example: 'A' },
  { tag: '{{lead_score}}', description: 'Lead enrichment score', category: 'lead', example: '85' },
  {
    tag: '{{tags}}',
    description: 'Lead tags (comma-separated)',
    category: 'lead',
    example: 'tech, enterprise'
  },
  {
    tag: '{{linkedin_url}}',
    description: 'LinkedIn profile URL',
    category: 'social',
    example: 'https://linkedin.com/company/acme'
  },
  {
    tag: '{{twitter_username}}',
    description: 'Twitter/X username',
    category: 'social',
    example: 'acmecorp'
  },
  {
    tag: '{{crunchbase_url}}',
    description: 'Crunchbase URL',
    category: 'social',
    example: 'https://crunchbase.com/organization/acme'
  },
  {
    tag: '{{sender_name}}',
    description: 'Sender name',
    category: 'system',
    example: 'Automation Architect'
  },
  {
    tag: '{{sender_email}}',
    description: 'Sender email',
    category: 'system',
    example: 'sender@example.com'
  },
  { tag: '{{sender_company}}', description: 'Sender company', category: 'system', example: 'Arix' },
  {
    tag: '{{unsubscribe_link}}',
    description: 'Unsubscribe link',
    category: 'system',
    example: 'https://app.com/unsubscribe/...'
  },
  {
    tag: '{{current_date}}',
    description: 'Current date',
    category: 'date',
    example: 'August 3, 2026'
  },
  { tag: '{{current_year}}', description: 'Current year', category: 'date', example: '2026' },
  {
    tag: '{{custom:field_name}}',
    description: 'Custom field value',
    category: 'custom',
    example: '{{custom:budget}}'
  }
]

export function getMergeTags(): MergeTag[] {
  return DEFAULT_MERGE_TAGS
}

export function getMergeTagCategories(): string[] {
  return [...new Set(DEFAULT_MERGE_TAGS.map((t) => t.category))]
}

export function extractVariables(template: string): string[] {
  const matches = template.match(/\{\{(\w+(?::\w+)?)\}\}/g) || []
  return [...new Set(matches.map((m) => m.replace(/[{}]/g, '')))]
}

export function validateTemplate(template: string): {
  valid: boolean
  missingVariables: string[]
  unknownVariables: string[]
} {
  const usedVariables = extractVariables(template)
  const validVariables = DEFAULT_MERGE_TAGS.map((t) => t.tag.replace('{{', '').replace('}}', ''))
  const customVariables = getCustomFields().map((f) => `custom:${f.key}`)

  const allValidVariables = [...validVariables, ...customVariables]

  const missingVariables: string[] = []
  const unknownVariables: string[] = []

  for (const variable of usedVariables) {
    if (!allValidVariables.includes(variable)) {
      unknownVariables.push(variable)
    }
  }

  return {
    valid: unknownVariables.length === 0,
    missingVariables,
    unknownVariables
  }
}

export function personalizeContent(
  template: string,
  data: Record<string, any>,
  customFields: Record<string, any> = {}
): string {
  let result = template

  const allData = { ...data, custom: customFields }

  for (const [key, value] of Object.entries(allData)) {
    if (value === null || value === undefined) continue
    const tag = `{{${key}}}`
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), String(value))
  }

  for (const customField of Object.entries(customFields)) {
    const tag = `{{custom:${customField[0]}}}`
    result = result.replace(
      new RegExp(`\\{\\{custom:${customField[0]}\\}\\}`, 'g'),
      String(customField[1])
    )
  }

  result = result.replace(/\{\{(\w+(?::\w+)?)\}\}/g, '')

  return result
}

export function processConditionalBlocks(html: string, data: Record<string, any>): string {
  const blockRegex =
    /\{\{#if\s+(\w+)\s+(==|!=|contains|>|<|exists|not_exists|is_empty|is_not_empty)\s+"?([^"]*)"?\}\}([\s\S]*?)\{\{\/if\}\}/g

  return html.replace(blockRegex, (_, field, operator, value, content) => {
    const fieldValue = data[field]
    let show = false

    switch (operator) {
      case '==':
        show = String(fieldValue) === value
        break
      case '!=':
        show = String(fieldValue) !== value
        break
      case 'contains':
        show = String(fieldValue || '').includes(value)
        break
      case '>':
        show = Number(fieldValue) > Number(value)
        break
      case '<':
        show = Number(fieldValue) < Number(value)
        break
      case 'exists':
        show = fieldValue !== null && fieldValue !== undefined && fieldValue !== ''
        break
      case 'not_exists':
        show = fieldValue === null || fieldValue === undefined || fieldValue === ''
        break
      case 'is_empty':
        show = !fieldValue || fieldValue === ''
        break
      case 'is_not_empty':
        show = !!fieldValue && fieldValue !== ''
        break
    }

    return show ? content : ''
  })
}

export function getPersonalizationProfile(
  leadData: Record<string, any>,
  customFields: Record<string, any> = {}
): PersonalizationProfile {
  const lead = leadData as any

  return {
    leadId: lead.id || '',
    customFields,
    preferences: {
      firstName: lead.firstName || lead.first_name || '',
      lastName: lead.lastName || lead.last_name || '',
      fullName: `${lead.firstName || ''} ${lead.lastName || ''}`.trim() || lead.businessName || '',
      company: lead.businessName || '',
      industry: lead.category || '',
      category: lead.category || '',
      city: extractCityFromAddress(lead.address) || '',
      state: extractStateFromAddress(lead.address) || '',
      country: extractCountryFromAddress(lead.address) || '',
      website: lead.website || '',
      phone: lead.phone || '',
      email: lead.email || '',
      title: extractTitleFromDecisionMaker(lead.decisionMaker) || '',
      linkedinUrl: lead.linkedinUrl || '',
      twitterUsername: '',
      crunchbaseUrl: '',
      enrichmentScore: lead.enrichmentScore || 0,
      leadSource: lead.leadSource || '',
      status: lead.status || 'New',
      priority: lead.priority || 'B',
      tags: lead.tags ? JSON.parse(lead.tags) : [],
      notes: lead.notes || '',
      decisionMaker: lead.decisionMaker || null,
      companySize: lead.companySize || '',
      address: lead.address || '',
      rating: lead.rating || '',
      reviewCount: lead.reviewCount || 0
    },
    updatedAt: Date.now()
  }
}

export function buildPersonalizationData(
  profile: PersonalizationProfile,
  senderData: Record<string, any> = {}
): Record<string, any> {
  const prefs = profile.preferences
  const social = profile.socialData || {}

  return {
    first_name: prefs.firstName,
    last_name: prefs.lastName,
    full_name: prefs.fullName,
    email: prefs.email,
    phone: prefs.phone,
    company: prefs.company,
    company_industry: prefs.industry,
    company_size: prefs.companySize,
    company_website: prefs.website,
    company_city: prefs.city,
    company_country: prefs.country,
    category: prefs.category,
    lead_source: prefs.leadSource,
    lead_status: prefs.status,
    lead_priority: prefs.priority,
    lead_score: prefs.enrichmentScore,
    tags: prefs.tags.join(', '),
    linkedin_url: prefs.linkedinUrl,
    twitter_username: prefs.twitterUsername,
    crunchbase_url: prefs.crunchbaseUrl,
    sender_name: senderData.name || senderData.sender_name || 'Sales Team',
    sender_email: senderData.email || senderData.sender_email || '',
    sender_company: senderData.company || senderData.sender_company || '',
    current_date: new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }),
    current_year: new Date().getFullYear().toString(),
    unsubscribe_link: senderData.unsubscribe_link || `{{unsubscribe_link}}`,
    ...profile.customFields
  }
}

export function personalizeEmail(
  subject: string,
  body: string,
  leadData: Record<string, any>,
  senderData: Record<string, any> = {},
  customFields: Record<string, any> = {}
): { subject: string; body: string } {
  const profile = getPersonalizationProfile(leadData, customFields)
  const personalizationData = buildPersonalizationData(profile, senderData)

  let personalizedSubject = personalizeContent(subject, personalizationData, customFields)
  let personalizedBody = processConditionalBlocks(body, personalizationData)
  personalizedBody = personalizeContent(personalizedBody, personalizationData, customFields)

  return {
    subject: personalizedSubject,
    body: personalizedBody
  }
}

export function saveCustomField(field: CustomField): void {
  const fields = getCustomFields()
  const existingIndex = fields.findIndex((f) => f.key === field.key)
  if (existingIndex >= 0) fields[existingIndex] = field
  else fields.push(field)
  store.set('personalization.customFields', fields)
}

export function getCustomFields(): CustomField[] {
  return (store.get('personalization.customFields') as CustomField[]) || []
}

export function getCustomField(key: string): CustomField | undefined {
  return getCustomFields().find((f) => f.key === key)
}

export function deleteCustomField(key: string): void {
  const fields = getCustomFields().filter((f) => f.key !== key)
  store.set('personalization.customFields', fields)
}

export function bulkSaveCustomFields(fields: CustomField[]): void {
  const existing = getCustomFields()
  const merged = [...existing]
  for (const field of fields) {
    const existingIndex = merged.findIndex((f) => f.key === field.key)
    if (existingIndex >= 0) merged[existingIndex] = field
    else merged.push(field)
  }
  store.set('personalization.customFields', merged)
}

export function generatePersonalizationPreview(
  template: string,
  sampleData: Record<string, any> = {}
): string {
  const defaultSampleData: Record<string, any> = {
    first_name: 'John',
    last_name: 'Doe',
    full_name: 'John Doe',
    email: 'john@example.com',
    phone: '+1234567890',
    company: 'Acme Corp',
    company_industry: 'Technology',
    company_size: '50-200',
    company_website: 'https://acme.com',
    company_city: 'San Francisco',
    company_country: 'USA',
    category: 'Technology',
    lead_source: 'Website',
    lead_status: 'New',
    lead_priority: 'A',
    lead_score: 85,
    tags: 'tech, enterprise',
    linkedin_url: 'https://linkedin.com/company/acme',
    twitter_username: 'acmecorp',
    crunchbase_url: 'https://crunchbase.com/acme',
    sender_name: 'Sales Team',
    sender_email: 'sales@example.com',
    sender_company: 'Arix',
    current_date: new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }),
    current_year: new Date().getFullYear().toString(),
    ...sampleData
  }

  return personalizeContent(template, defaultSampleData)
}

function extractCityFromAddress(address?: string): string {
  if (!address) return ''
  const parts = address.split(',')
  return parts[0]?.trim() || ''
}

function extractStateFromAddress(address?: string): string {
  if (!address) return ''
  const parts = address.split(',')
  return parts[1]?.trim() || ''
}

function extractCountryFromAddress(address?: string): string {
  if (!address) return ''
  const parts = address.split(',')
  return parts[2]?.trim() || parts[parts.length - 1]?.trim() || ''
}

function extractTitleFromDecisionMaker(decisionMaker?: any): string {
  if (!decisionMaker) return ''
  if (typeof decisionMaker === 'string') {
    try {
      decisionMaker = JSON.parse(decisionMaker)
    } catch {
      return ''
    }
  }
  return decisionMaker.title || decisionMaker.position || ''
}

// ─── AI Personalization Engine ────────────────────────────────────────────────

export interface AIPersonalizationOptions {
  tone?: 'friendly' | 'professional' | 'direct' | 'storytelling'
  length?: 'short' | 'medium' | 'long'
  focus?: 'problem' | 'opportunity' | 'relationship' | 'value'
  leadContext?: string
}

export interface AIPersonalizationResult {
  openers: string[]
  subjectLines: string[]
  aiUsed: boolean
  fallback: boolean
  model?: string
}

const AI_OPENER_TEMPLATES: Record<string, string[]> = {
  friendly: [
    'I noticed {company} {verb} {topic} — we helped {similar_company} with a similar challenge and saved them {result}.',
    "Quick question about {company}: {specific_observation}. I've been thinking about this since {recent_event}.",
    "Hi {first_name}, I came across {company} and was impressed by {achievement}. We've been helping similar companies like {similar_company} with {problem}."
  ],
  professional: [
    "Based on {company}'s recent expansion into {topic}, I wanted to share how {similar_company} achieved {result} by addressing the same challenge.",
    "After reviewing {company}'s {category} profile, I identified 3 areas where our approach could add immediate value — particularly around {problem}.",
    'I noticed {company} is in {category} space. We recently helped {similar_company} in the same vertical reduce their {metric} by {result} through {solution}.'
  ],
  direct: [
    'Quick intro: {company} is in {category}. We help companies like yours {result} without {common_pain_point}. Worth 5 minutes?',
    '{company} {verb} {topic}. If this is costing you {cost}, we have a proven fix. 30-second read.',
    "{first_name}, three questions about {company}'s {process}: (1) Does it take {time} hours/week? (2) Could it be 60% faster? (3) Want the blueprint?"
  ],
  storytelling: [
    "Last month, {similar_company} faced the same {problem} as {company}. Here's how we solved it — {result} in {timeline}.",
    "I was reviewing {company}'s {category} presence when I thought of {similar_company}. They had the exact same {challenge} — here's what we did.",
    'When {similar_company} was struggling with {problem}, they implemented a {solution}. Six weeks later, {result}. {company} might benefit from the same approach.'
  ]
}

const AI_SUBJECT_LINE_TEMPLATES: Record<string, string[]> = {
  friendly: [
    '{first_name}, quick thought about {company}',
    'Quick thought on {category} automation',
    'Two ideas for {company}'
  ],
  professional: [
    '{value_proposition} for {company}',
    'How {similar_company} achieved {result} — applicable to {company}',
    '3 opportunities to reduce {metric} at {company}'
  ],
  direct: [
    '{metric} optimization for {company}',
    'Quick fix for {problem} at {company}',
    '{company} + {solution} = {result}'
  ],
  storytelling: [
    'How {similar_company} solved {problem} — {result} for {company}?',
    "The {problem} playbook: {similar_company}'s story applied to {company}",
    'From {problem} to {result}: what {company} can learn from {similar_company}'
  ]
}

export class AIPersonalizationService {
  private openRouterKey: string | null
  private openAiKey: string | null
  private baseUrl: string
  private model: string

  constructor() {
    this.openRouterKey = process.env.OPENROUTER_API_KEY || null
    this.openAiKey = process.env.OPENAI_API_KEY || null
    this.baseUrl = process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1'
    this.model = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3-8b-instruct:free'
  }

  private getApiKey(): string | null {
    if (this.openRouterKey) return this.openRouterKey
    if (this.openAiKey) return this.openAiKey
    return null
  }

  isAIEnabled(): boolean {
    return !!this.getApiKey()
  }

  async personalizeOpeners(
    lead: Record<string, any>,
    options: AIPersonalizationOptions = {}
  ): Promise<AIPersonalizationResult> {
    const tone = options.tone || 'professional'
    const length = options.length || 'medium'
    const focus = options.focus || 'opportunity'

    if (this.isAIEnabled()) {
      return this.generateAIBasedOpeners(lead, {
        tone,
        length,
        focus,
        leadContext: options.leadContext
      })
    }

    return this.generateTemplateOpeners(lead, { tone, focus })
  }

  private async generateAIBasedOpeners(
    lead: Record<string, any>,
    options: { tone: string; length: string; focus: string; leadContext?: string }
  ): Promise<AIPersonalizationResult> {
    const prompt = `Generate 3 highly personalized, non-cliché cold email openers for a sales outreach.

Lead context:
- Business: ${lead.businessName || 'Unknown'}
- Industry/Category: ${lead.category || 'Unknown'}
- Website: ${lead.website || 'N/A'}
- Decision Maker: ${lead.firstName || ''} ${lead.lastName || ''}
- Role: ${lead.decisionMaker ? JSON.parse(lead.decisionMaker as string).title || '' : ''}
- Enrichment Score: ${lead.enrichmentScore || 'N/A'}
- Lead Source: ${lead.leadSource || 'N/A'}
- Notes: ${lead.notes || 'None'}
- Custom context: ${options.leadContext || 'None'}

Style: ${options.tone}, ${options.length} length, focused on ${options.focus}.

For each opener:
- Start with the decision maker's first name (or the business name)
- Reference something specific about their company
- Create genuine curiosity
- Avoid generic phrases like "I noticed" or "loved your work"

Return ONLY a JSON array of objects with fields: opener (string), subject (string).
Example: [{"opener": "...", "subject": "..."}, {"opener": "...", "subject": "..."}, {"opener": "...", "subject": "..."}]`

    const result = await this.callAI(prompt, 1000)
    if (result) {
      try {
        const parsed = JSON.parse(result)
        if (Array.isArray(parsed) && parsed.length > 0) {
          return {
            openers: parsed.slice(0, 3).map((p) => p.opener),
            subjectLines: parsed.slice(0, 3).map((p) => p.subject),
            aiUsed: true,
            fallback: false,
            model: this.model
          }
        }
      } catch (e) {
        console.error('[AIPersonalization] Failed to parse AI response:', e)
      }
    }

    return {
      ...this.generateTemplateOpeners(lead, { tone: options.tone, focus: options.focus }),
      aiUsed: false,
      fallback: true
    }
  }

  private generateTemplateOpeners(
    lead: Record<string, any>,
    options: { tone: string; focus: string }
  ): AIPersonalizationResult {
    const openers = AI_OPENER_TEMPLATES[options.tone] || AI_OPENER_TEMPLATES.professional
    const subjects =
      AI_SUBJECT_LINE_TEMPLATES[options.tone] || AI_SUBJECT_LINE_TEMPLATES.professional

    const company = lead.businessName || 'your company'
    const firstName = lead.firstName || ''
    const category = lead.category || 'your industry'

    const fillTemplate = (template: string): string =>
      template
        .replace(/{company}/g, company)
        .replace(/{first_name}/g, firstName)
        .replace(/{category}/g, category)
        .replace(/{similar_company}/g, 'similar businesses')
        .replace(/{verb}/g, 'in')
        .replace(/{topic}/g, 'the market')
        .replace(/{achievement}/g, 'your presence')
        .replace(/{problem}/g, 'operational bottlenecks')
        .replace(/{result}/g, 'significant time savings')
        .replace(/{process}/g, 'operations')
        .replace(/{metric}/g, 'costs')
        .replace(/{solution}/g, 'automation')
        .replace(/{time}/g, '10')
        .replace(/{cost}/g, 'hours of manual work')
        .replace(/{timeline}/g, '6 weeks')

    return {
      openers: openers.map(fillTemplate),
      subjectLines: subjects.map(fillTemplate),
      aiUsed: false,
      fallback: true
    }
  }

  private async callAI(prompt: string, maxTokens: number = 500): Promise<string | null> {
    const apiKey = this.getApiKey()
    if (!apiKey) return null

    const isOpenRouter = this.openRouterKey && apiKey === this.openRouterKey

    try {
      const res = await fetch(
        isOpenRouter
          ? `${this.baseUrl}/chat/completions`
          : 'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            ...(isOpenRouter
              ? { 'HTTP-Referer': 'https://arix.local', 'X-Title': 'Arix AI Personalization' }
              : {})
          },
          body: JSON.stringify({
            model: isOpenRouter ? this.model : 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: maxTokens
          })
        }
      )

      const data = await res.json()
      return data.choices?.[0]?.message?.content || null
    } catch (e) {
      console.error('[AIPersonalization] LLM call failed:', e)
      return null
    }
  }
}

// ─── Singleton ─────────────────────────────────────────────────────────────────

export const aiPersonalization = new AIPersonalizationService()
