import { ipcMain } from 'electron'
import Store from 'electron-store'
import { EncryptionService } from '../services/encryption'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupSettingsHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'settings:saveKeys',
    'settings:getKeys',
    'settings:testConnection',
    'settings:import',
    'settings:reset',
    'openai:generateTemplate'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle(
    'settings:saveKeys',
    async (
      _,
      {
        openRouterKey,
        openAiKey,
        openRouterModel,
        temperature,
        maxTokens,
        systemPrompt,
        googleOAuthClientId,
        googleOAuthClientSecret,
        outlookOAuthClientId,
        outlookOAuthClientSecret,
        outlookOAuthTenantId
      }
    ) => {
      if (openRouterKey !== undefined) {
        try {
          const encrypted = openRouterKey ? EncryptionService.encrypt(openRouterKey) : ''
          store.set('arix-openrouter-api-key', encrypted)
        } catch {
          store.set('arix-openrouter-api-key', '')
        }
      }
      if (openAiKey !== undefined) {
        try {
          const encrypted = openAiKey ? EncryptionService.encrypt(openAiKey) : ''
          store.set('arix-openai-api-key', encrypted)
        } catch {
          store.set('arix-openai-api-key', '')
        }
      }
      if (openRouterModel !== undefined) store.set('arix-openrouter-model', openRouterModel)
      if (temperature !== undefined) store.set('arix-temperature', temperature)
      if (maxTokens !== undefined) store.set('arix-max-tokens', maxTokens)
      if (systemPrompt !== undefined) store.set('arix-system-prompt', systemPrompt)
      if (googleOAuthClientId !== undefined)
        store.set('arix-google-oauth-client-id', googleOAuthClientId)
      if (googleOAuthClientSecret !== undefined) {
        try {
          const encrypted = googleOAuthClientSecret
            ? EncryptionService.encrypt(googleOAuthClientSecret)
            : ''
          store.set('arix-google-oauth-client-secret', encrypted)
        } catch {
          store.set('arix-google-oauth-client-secret', '')
        }
      }
      if (outlookOAuthClientId !== undefined)
        store.set('arix-outlook-oauth-client-id', outlookOAuthClientId)
      if (outlookOAuthClientSecret !== undefined) {
        try {
          const encrypted = outlookOAuthClientSecret
            ? EncryptionService.encrypt(outlookOAuthClientSecret)
            : ''
          store.set('arix-outlook-oauth-client-secret', encrypted)
        } catch {
          store.set('arix-outlook-oauth-client-secret', '')
        }
      }
      if (outlookOAuthTenantId !== undefined)
        store.set('arix-outlook-oauth-tenant-id', outlookOAuthTenantId)

      return { success: true }
    }
  )

  ipcMain.handle('settings:getKeys', async () => {
    const rawOrKey = (store.get('arix-openrouter-api-key') as string) || ''
    const rawOaiKey = (store.get('arix-openai-api-key') as string) || ''

    const rawGoogleSecret = (store.get('arix-google-oauth-client-secret') as string) || ''
    const rawOutlookSecret = (store.get('arix-outlook-oauth-client-secret') as string) || ''

    const maskKey = (encrypted: string) => {
      if (!encrypted) return ''
      try {
        const decrypted = EncryptionService.decrypt(encrypted)
        if (!decrypted) return ''
        return '*'.repeat(Math.max(0, decrypted.length - 4)) + decrypted.slice(-4)
      } catch {
        return ''
      }
    }

    return {
      openRouterKey: maskKey(rawOrKey),
      openAiKey: maskKey(rawOaiKey),
      openRouterModel: store.get('arix-openrouter-model') || 'meta-llama/llama-3-8b-instruct:free',
      temperature: store.get('arix-temperature') ?? 0.7,
      maxTokens: store.get('arix-max-tokens') ?? 1000,
      systemPrompt:
        store.get('arix-system-prompt') ||
        'You are an advanced cold outreach sales engineer. Write clear, personalized emails.',
      googleOAuthClientId: (store.get('arix-google-oauth-client-id') as string) || '',
      googleOAuthClientSecret: maskKey(rawGoogleSecret),
      outlookOAuthClientId: (store.get('arix-outlook-oauth-client-id') as string) || '',
      outlookOAuthClientSecret: maskKey(rawOutlookSecret),
      outlookOAuthTenantId: (store.get('arix-outlook-oauth-tenant-id') as string) || 'common'
    }
  })

  ipcMain.handle('settings:testConnection', async (_, { provider, key }) => {
    try {
      let url = ''
      let headers: Record<string, string> = { 'Content-Type': 'application/json' }
      let body: any = {}

      if (provider === 'openrouter') {
        url = 'https://openrouter.ai/api/v1/auth/key'
        headers['Authorization'] = `Bearer ${key}`
      } else {
        url = 'https://api.openai.com/v1/models'
        headers['Authorization'] = `Bearer ${key}`
      }

      const response = await fetch(url, { method: 'GET', headers })
      if (response.ok) {
        return { success: true }
      } else {
        const errText = await response.text()
        return {
          success: false,
          error: `API status: ${response.status} - ${errText || 'Unauthorized'}`
        }
      }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('settings:import', async (_, { config }) => {
    try {
      const data = typeof config === 'string' ? JSON.parse(config) : config

      if (data.openRouterModel) store.set('arix-openrouter-model', data.openRouterModel)
      if (data.temperature !== undefined) store.set('arix-temperature', data.temperature)
      if (data.maxTokens !== undefined) store.set('arix-max-tokens', data.maxTokens)
      if (data.systemPrompt) store.set('arix-system-prompt', data.systemPrompt)

      if (data.openRouterKey) {
        store.set('arix-openrouter-api-key', EncryptionService.encrypt(data.openRouterKey))
      }
      if (data.openAiKey) {
        store.set('arix-openai-api-key', EncryptionService.encrypt(data.openAiKey))
      }

      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('settings:reset', async () => {
    store.delete('arix-openrouter-api-key')
    store.delete('arix-openai-api-key')
    store.delete('arix-openrouter-model')
    store.delete('arix-temperature')
    store.delete('arix-max-tokens')
    store.delete('arix-system-prompt')
    return { success: true }
  })

  ipcMain.handle('openai:generateTemplate', async (_, { niche, targetAudience }) => {
    const encryptedRouterKey = store.get('arix-openrouter-api-key') as string | undefined
    const encryptedOpenAiKey = store.get('arix-openai-api-key') as string | undefined

    let openRouterKey = process.env.OPENROUTER_API_KEY || undefined
    let openAiKey = process.env.OPENAI_API_KEY || undefined

    if (encryptedRouterKey) {
      try {
        openRouterKey = EncryptionService.decrypt(encryptedRouterKey) ?? undefined
      } catch {}
    }
    if (encryptedOpenAiKey) {
      try {
        openAiKey = EncryptionService.decrypt(encryptedOpenAiKey) ?? undefined
      } catch {}
    }

    if (!openRouterKey && !openAiKey) {
      return {
        subject: `Quick question regarding website optimization for {{businessName}}`,
        body: `Hi there,\n\nI was looking at some local businesses in the ${niche || 'services'} space and noticed that {{businessName}} could double its conversions by improving mobile loading speed and adding an SSL certificate.\n\nWe specialize in setting this up in under 48 hours for ${targetAudience || 'local service providers'}.\n\nWould you be open to a quick 5-minute call this Thursday to review this?\n\nBest regards,\n[Your Name]`
      }
    }

    try {
      const prompt = `Write a high-converting cold email template for a B2B sales sequence targeting: "${targetAudience || 'prospects'}". The service niche is: "${niche || 'web development'}". Make sure to use the personalization tag "{{businessName}}" exactly as written. Return a JSON object containing exactly two keys: "subject" and "body". Do not wrap it in markdown formatting, return raw JSON string only.`

      let url = 'https://api.openai.com/v1/chat/completions'
      let headers: Record<string, string> = {
        'Content-Type': 'application/json'
      }
      let requestBody: any = {
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7
      }

      if (openRouterKey) {
        url = 'https://openrouter.ai/api/v1/chat/completions'
        headers['Authorization'] = `Bearer ${openRouterKey}`
        headers['HTTP-Referer'] = 'https://arix.local'
        headers['X-Title'] = 'Arix Personal OS'
        requestBody.model = 'meta-llama/llama-3-8b-instruct:free'
      } else {
        headers['Authorization'] = `Bearer ${openAiKey}`
        requestBody.model = 'gpt-4o-mini'
        requestBody.response_format = { type: 'json_object' }
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody)
      })

      const data: any = await response.json()
      const contentText = data.choices?.[0]?.message?.content || '{}'

      const cleanJsonStr = contentText
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/, '')
        .trim()
      const content = JSON.parse(cleanJsonStr)

      return {
        subject: content.subject || `Collaboration query for {{businessName}}`,
        body:
          content.body ||
          `Hi,\n\nI noticed some digital optimization opportunities for {{businessName}}.\n\nBest regards.`
      }
    } catch (e: any) {
      console.error('LLM template generation failed, falling back:', e)
      return {
        subject: `Quick question regarding website optimization for {{businessName}}`,
        body: `Hi there,\n\nI was looking at some local businesses in the ${niche || 'services'} space and noticed that {{businessName}} could double its conversions.\n\nBest regards.`
      }
    }
  })
}
