import { db } from '../db/client'
import { messages } from '../db/schema'
import { eq } from 'drizzle-orm'

export interface ToneAnalysis {
  tone: string
  formality: 'very-formal' | 'formal' | 'neutral' | 'casual' | 'very-casual'
  sentiment: 'positive' | 'neutral' | 'negative'
  confidence: number
  suggestions: string[]
  keywords: string[]
}

const FORMALITY_KEYWORDS = {
  'very-formal': [
    'dear',
    'respectfully',
    'sincerely',
    'kindly',
    'furthermore',
    'moreover',
    'pursuant',
    'hereby'
  ],
  formal: [
    'regards',
    'sincerely',
    'appreciate',
    'grateful',
    'professional',
    'business',
    'opportunity'
  ],
  neutral: ['hello', 'hi', 'thanks', 'best', 'regards', 'looking', 'hope', 'please'],
  casual: ['hey', 'hi there', 'thanks for', 'cool', 'awesome', 'great', 'love', 'yay'],
  'very-casual': ['yo', 'sup', 'dude', 'hey there', 'wassup', 'chill', 'no worries']
}

const POSITIVE_KEYWORDS = [
  'great',
  'awesome',
  'excellent',
  'amazing',
  'wonderful',
  'fantastic',
  'happy',
  'excited',
  'love',
  'perfect',
  'ideal',
  'impressive',
  'brilliant',
  'outstanding'
]
const NEGATIVE_KEYWORDS = [
  'bad',
  'terrible',
  'horrible',
  'awful',
  'poor',
  'worst',
  'hate',
  'disappointed',
  'frustrated',
  'annoying',
  'useless',
  'waste'
]

export function analyzeTone(text: string): ToneAnalysis {
  const lower = text.toLowerCase()
  const words = lower.split(/\s+/)

  let formalityScore = 0
  let formalityLevel: ToneAnalysis['formality'] = 'neutral'

  const formalityEntries = Object.entries(FORMALITY_KEYWORDS)
  for (const [level, keywords] of formalityEntries) {
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        formalityScore +=
          level === 'very-formal'
            ? 5
            : level === 'formal'
              ? 4
              : level === 'neutral'
                ? 3
                : level === 'casual'
                  ? 2
                  : 1
      }
    }
  }

  if (formalityScore >= 15) formalityLevel = 'very-formal'
  else if (formalityScore >= 10) formalityLevel = 'formal'
  else if (formalityScore >= 5) formalityLevel = 'neutral'
  else if (formalityScore >= 2) formalityLevel = 'casual'
  else formalityLevel = 'very-casual'

  let sentimentScore = 0
  for (const kw of POSITIVE_KEYWORDS) {
    if (lower.includes(kw)) sentimentScore += 1
  }
  for (const kw of NEGATIVE_KEYWORDS) {
    if (lower.includes(kw)) sentimentScore -= 1
  }

  const sentiment: ToneAnalysis['sentiment'] =
    sentimentScore > 0 ? 'positive' : sentimentScore < 0 ? 'negative' : 'neutral'

  const suggestions: string[] = []
  if (formalityLevel === 'very-casual' || formalityLevel === 'casual') {
    suggestions.push('Consider using more formal language for professional outreach')
  }
  if (sentiment === 'negative') {
    suggestions.push('The tone may come across as negative — consider softening the language')
  }
  if (words.length < 10) {
    suggestions.push('The email is very short — consider adding more context or value proposition')
  }
  if (!lower.includes('thank') && !lower.includes('thanks') && !lower.includes('appreciate')) {
    suggestions.push('Adding a thank-you or appreciation phrase can improve response rates')
  }
  if (lower.includes('!') && lower.split('!').length > 3) {
    suggestions.push('Multiple exclamation marks may reduce professionalism')
  }
  if (!lower.includes('call') && !lower.includes('meeting') && !lower.includes('schedule')) {
    suggestions.push('Consider including a clear call-to-action (CTA) to drive engagement')
  }

  const uniqueKeywords = [
    ...new Set(
      words.filter(
        (w) =>
          w.length > 4 &&
          ![
            'that',
            'this',
            'with',
            'from',
            'have',
            'been',
            'their',
            'which',
            'about',
            'would',
            'could',
            'should',
            'there',
            'these',
            'those'
          ].includes(w)
      )
    )
  ].slice(0, 10)

  return {
    tone: formalityLevel.replace('-', ' '),
    formality: formalityLevel,
    sentiment,
    confidence: Math.min(1, Math.max(0.3, 1 - Math.abs(sentimentScore) / 10)),
    suggestions,
    keywords: uniqueKeywords
  }
}

export async function analyzeMessageTone(messageId: string): Promise<ToneAnalysis | null> {
  const msg = db.select().from(messages).where(eq(messages.id, messageId)).get()
  if (!msg) return null
  return analyzeTone(msg.bodyText || '')
}
