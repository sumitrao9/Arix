import { planDomainCrawl } from '../services/crawler'

async function runCrawlTest() {
  console.log('--- Starting Crawler & Sitemap Test ---')

  // Test planDomainCrawl planning limits and delay extraction
  const domain = 'example.com'
  console.log(`[Test] Planning crawl for: ${domain}...`)
  const plan = await planDomainCrawl(domain)

  console.log(`- Domain: ${plan.domain}`)
  console.log(`- Total URLs: ${plan.totalUrls}`)
  console.log(`- Delay (ms): ${plan.crawlDelay}`)
  console.log(`- Status: ${plan.status}`)
  console.log(`- Sample URLs:`, plan.urls.slice(0, 3))

  if (plan.status !== 'planned' || plan.urls.length === 0) {
    throw new Error('Assertion failed: Crawler planning failed')
  }

  console.log('--- Crawler & Sitemap Test Passed ---')
  process.exit(0)
}

runCrawlTest().catch((err) => {
  console.error('Crawler test failed:', err)
  process.exit(1)
})
