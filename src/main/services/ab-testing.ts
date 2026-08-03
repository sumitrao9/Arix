import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface ABTestVariant {
  id: string
  name: string
  subject: string
  body: string
  weight: number
  sentCount: number
  openCount: number
  clickCount: number
  replyCount: number
  conversionCount: number
}

export interface ABTest {
  id: string
  name: string
  description: string
  status: 'draft' | 'running' | 'completed' | 'paused'
  variants: ABTestVariant[]
  sampleSize: number
  confidenceLevel: number
  winnerId?: string
  winningMetric: 'open_rate' | 'click_rate' | 'reply_rate' | 'conversion_rate'
  autoSelectWinner: boolean
  startedAt?: number
  completedAt?: number
  createdAt: number
  updatedAt: number
}

export interface ABTestResult {
  testId: string
  variantId: string
  variantName: string
  sentCount: number
  openCount: number
  clickCount: number
  replyCount: number
  conversionCount: number
  openRate: number
  clickRate: number
  replyRate: number
  conversionRate: number
  confidence: number
  isWinner: boolean
  improvement?: number
}

export interface ABTestStats {
  totalTests: number
  runningTests: number
  completedTests: number
  totalSent: number
  totalOpened: number
  totalClicked: number
  totalReplied: number
  avgImprovement: number
  topPerformingVariants: ABTestResult[]
}

export function createABTest(options: {
  name: string
  description?: string
  variants: Array<{ name: string; subject: string; body: string; weight?: number }>
  sampleSize?: number
  confidenceLevel?: number
  winningMetric?: ABTest['winningMetric']
  autoSelectWinner?: boolean
}): ABTest {
  const now = Date.now()
  const variants: ABTestVariant[] = options.variants.map((v, idx) => ({
    id: `variant-${now}-${idx}`,
    name: v.name,
    subject: v.subject,
    body: v.body,
    weight: v.weight || 1,
    sentCount: 0,
    openCount: 0,
    clickCount: 0,
    replyCount: 0,
    conversionCount: 0
  }))

  return {
    id: `abtest-${now}`,
    name: options.name,
    description: options.description || '',
    status: 'draft',
    variants,
    sampleSize: options.sampleSize || 100,
    confidenceLevel: options.confidenceLevel || 95,
    winningMetric: options.winningMetric || 'open_rate',
    autoSelectWinner: options.autoSelectWinner ?? true,
    createdAt: now,
    updatedAt: now
  }
}

export async function saveABTest(test: ABTest): Promise<boolean> {
  try {
    const tests = getABTests()
    const existingIndex = tests.findIndex((t) => t.id === test.id)
    if (existingIndex >= 0) tests[existingIndex] = test
    else tests.push(test)
    store.set('abTests.tests', tests)
    return true
  } catch (err) {
    console.error('[A/B Testing] Save error:', err)
    return false
  }
}

export function getABTests(): ABTest[] {
  return (store.get('abTests.tests') as ABTest[]) || []
}

export function getABTest(testId: string): ABTest | undefined {
  return getABTests().find((t) => t.id === testId)
}

export async function deleteABTest(testId: string): Promise<boolean> {
  try {
    const tests = getABTests().filter((t) => t.id !== testId)
    store.set('abTests.tests', tests)
    return true
  } catch {
    return false
  }
}

export async function startABTest(testId: string): Promise<boolean> {
  const test = getABTest(testId)
  if (!test || test.status !== 'draft') return false

  test.status = 'running'
  test.startedAt = Date.now()
  test.updatedAt = Date.now()
  await saveABTest(test)
  return true
}

export async function pauseABTest(testId: string): Promise<boolean> {
  const test = getABTest(testId)
  if (!test || test.status !== 'running') return false

  test.status = 'paused'
  test.updatedAt = Date.now()
  await saveABTest(test)
  return true
}

export async function completeABTest(testId: string): Promise<boolean> {
  const test = getABTest(testId)
  if (!test || test.status !== 'running') return false

  test.status = 'completed'
  test.completedAt = Date.now()
  test.updatedAt = Date.now()

  if (test.autoSelectWinner) {
    const winner = selectWinner(test)
    if (winner) {
      test.winnerId = winner.id
    }
  }

  await saveABTest(test)
  return true
}

export function recordABTestEvent(
  testId: string,
  variantId: string,
  event: 'sent' | 'open' | 'click' | 'reply' | 'conversion'
): void {
  const test = getABTest(testId)
  if (!test || test.status !== 'running') return

  const variant = test.variants.find((v) => v.id === variantId)
  if (!variant) return

  switch (event) {
    case 'sent':
      variant.sentCount++
      break
    case 'open':
      variant.openCount++
      break
    case 'click':
      variant.clickCount++
      break
    case 'reply':
      variant.replyCount++
      break
    case 'conversion':
      variant.conversionCount++
      break
  }

  test.updatedAt = Date.now()
  saveABTest(test)

  if (test.autoSelectWinner && getTotalSent(test) >= test.sampleSize) {
    const winner = selectWinner(test)
    if (winner && winner.id !== test.winnerId) {
      test.winnerId = winner.id
      test.status = 'completed'
      test.completedAt = Date.now()
      saveABTest(test)
    }
  }
}

export function getABTestResults(testId: string): ABTestResult[] {
  const test = getABTest(testId)
  if (!test) return []

  const totalSent = getTotalSent(test)
  const results: ABTestResult[] = []

  for (const variant of test.variants) {
    const openRate = variant.sentCount > 0 ? (variant.openCount / variant.sentCount) * 100 : 0
    const clickRate = variant.openCount > 0 ? (variant.clickCount / variant.openCount) * 100 : 0
    const replyRate = variant.sentCount > 0 ? (variant.replyCount / variant.sentCount) * 100 : 0
    const conversionRate =
      variant.sentCount > 0 ? (variant.conversionCount / variant.sentCount) * 100 : 0

    let metricValue = 0
    switch (test.winningMetric) {
      case 'open_rate':
        metricValue = openRate
        break
      case 'click_rate':
        metricValue = clickRate
        break
      case 'reply_rate':
        metricValue = replyRate
        break
      case 'conversion_rate':
        metricValue = conversionRate
        break
    }

    results.push({
      testId,
      variantId: variant.id,
      variantName: variant.name,
      sentCount: variant.sentCount,
      openCount: variant.openCount,
      clickCount: variant.clickCount,
      replyCount: variant.replyCount,
      conversionCount: variant.conversionCount,
      openRate: Math.round(openRate * 100) / 100,
      clickRate: Math.round(clickRate * 100) / 100,
      replyRate: Math.round(replyRate * 100) / 100,
      conversionRate: Math.round(conversionRate * 100) / 100,
      confidence: calculateConfidence(variant, totalSent, test.confidenceLevel),
      isWinner: variant.id === test.winnerId
    })
  }

  if (test.winnerId && test.status === 'completed') {
    const winner = results.find((r) => r.variantId === test.winnerId)
    const otherVariants = results.filter((r) => r.variantId !== test.winnerId && r.sentCount > 0)
    if (winner && otherVariants.length > 0) {
      const avgOther =
        otherVariants.reduce((sum, v) => {
          switch (test.winningMetric) {
            case 'open_rate':
              return sum + v.openRate
            case 'click_rate':
              return sum + v.clickRate
            case 'reply_rate':
              return sum + v.replyRate
            case 'conversion_rate':
              return sum + v.conversionRate
            default:
              return sum + v.openRate
          }
        }, 0) / otherVariants.length

      let winnerMetric = 0
      switch (test.winningMetric) {
        case 'open_rate':
          winnerMetric = winner.openRate
          break
        case 'click_rate':
          winnerMetric = winner.clickRate
          break
        case 'reply_rate':
          winnerMetric = winner.replyRate
          break
        case 'conversion_rate':
          winnerMetric = winner.conversionRate
          break
      }

      winner.improvement =
        avgOther > 0 ? Math.round(((winnerMetric - avgOther) / avgOther) * 100) : 0
    }
  }

  return results.sort((a, b) => {
    const metricA = a[test.winningMetric] as number
    const metricB = b[test.winningMetric] as number
    return metricB - metricA
  })
}

export function selectWinner(test: ABTest): ABTestVariant | undefined {
  const totalSent = getTotalSent(test)
  if (totalSent < test.sampleSize) return undefined

  let bestVariant: ABTestVariant | undefined
  let bestMetric = 0

  for (const variant of test.variants) {
    if (variant.sentCount < 10) continue

    let metricValue = 0
    switch (test.winningMetric) {
      case 'open_rate':
        metricValue = variant.openCount / variant.sentCount
        break
      case 'click_rate':
        metricValue = variant.openCount > 0 ? variant.clickCount / variant.openCount : 0
        break
      case 'reply_rate':
        metricValue = variant.replyCount / variant.sentCount
        break
      case 'conversion_rate':
        metricValue = variant.conversionCount / variant.sentCount
        break
    }

    if (metricValue > bestMetric) {
      bestMetric = metricValue
      bestVariant = variant
    }
  }

  return bestVariant
}

export function calculateConfidence(
  variant: ABTestVariant,
  totalSent: number,
  confidenceLevel: number
): number {
  if (variant.sentCount < 10) return 0
  if (totalSent < 100) return 50

  const zScore = confidenceLevel === 95 ? 1.96 : confidenceLevel === 99 ? 2.576 : 1.645
  const p = variant.openCount / variant.sentCount
  const se = Math.sqrt((p * (1 - p)) / variant.sentCount)
  const ci = zScore * se

  return Math.min(99, Math.round((1 - ci) * 100))
}

export function getTotalSent(test: ABTest): number {
  return test.variants.reduce((sum, v) => sum + v.sentCount, 0)
}

export function getNextVariant(test: ABTest): ABTestVariant | undefined {
  const totalSent = getTotalSent(test)
  if (totalSent >= test.sampleSize) return undefined

  const totalWeight = test.variants.reduce((sum, v) => sum + v.weight, 0)
  const random = Math.random() * totalWeight
  let cumulative = 0

  for (const variant of test.variants) {
    cumulative += variant.weight
    if (random <= cumulative) return variant
  }

  return test.variants[0]
}

export async function getABTestStats(): Promise<ABTestStats> {
  const tests = getABTests()
  const running = tests.filter((t) => t.status === 'running').length
  const completed = tests.filter((t) => t.status === 'completed').length

  let totalSent = 0
  let totalOpened = 0
  let totalClicked = 0
  let totalReplied = 0
  const allResults: ABTestResult[] = []

  for (const test of tests) {
    const results = getABTestResults(test.id)
    allResults.push(...results)
    totalSent += getTotalSent(test)
    totalOpened += test.variants.reduce((sum, v) => sum + v.openCount, 0)
    totalClicked += test.variants.reduce((sum, v) => sum + v.clickCount, 0)
    totalReplied += test.variants.reduce((sum, v) => sum + v.replyCount, 0)
  }

  const topPerforming = allResults
    .filter((r) => r.isWinner && r.improvement !== undefined)
    .sort((a, b) => (b.improvement || 0) - (a.improvement || 0))
    .slice(0, 10)

  const avgImprovement =
    topPerforming.length > 0
      ? Math.round(
          topPerforming.reduce((sum, r) => sum + (r.improvement || 0), 0) / topPerforming.length
        )
      : 0

  return {
    totalTests: tests.length,
    runningTests: running,
    completedTests: completed,
    totalSent,
    totalOpened,
    totalClicked,
    totalReplied,
    avgImprovement,
    topPerformingVariants: topPerforming
  }
}

export async function getABTestHistory(limit: number = 50): Promise<ABTest[]> {
  const tests = getABTests()
  return tests.sort((a, b) => b.createdAt - a.createdAt).slice(0, limit)
}
