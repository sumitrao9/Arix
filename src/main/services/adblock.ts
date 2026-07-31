import { Session } from 'electron'

const BLOCK_PATTERNS = [
  // Ads
  'doubleclick.net',
  'googleadservices.com',
  'googlesyndication.com',
  'moatads.com',
  'adsystem.com',
  'adroll.com',
  'adnxs.com',
  // Analytics & Trackers
  'google-analytics.com',
  'googletagmanager.com',
  'analytics.google.com',
  'hotjar.com',
  'mixpanel.com',
  'amplitude.com',
  'segment.io',
  'connect.facebook.net',
  'facebook.net/en_US/fbevents.js',
  'crazyegg.com',
  'optimizely.com'
]

export class AdblockService {
  static enableBlocking(session: Session) {
    try {
      session.webRequest.onBeforeRequest(
        { urls: ['http://*/*', 'https://*/*'] },
        (details, callback) => {
          const url = details.url.toLowerCase()
          const shouldBlock = BLOCK_PATTERNS.some((pattern) => url.includes(pattern))
          if (shouldBlock) {
            console.log(`[Adblock] Blocked tracker/ad: ${details.url}`)
            callback({ cancel: true })
          } else {
            callback({ cancel: false })
          }
        }
      )
      console.log(
        `[Adblock] Enabled ad/tracker blocking for session: ${session.getStoragePath() || 'default'}`
      )
    } catch (err) {
      console.error('[Adblock] Failed to configure webRequest interceptor:', err)
    }
  }
}
