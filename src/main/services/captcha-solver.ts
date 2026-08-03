export interface CaptchaTask {
  type: 'recaptcha2' | 'recaptcha3' | 'image_captcha' | 'hcaptcha' | 'hcaptcha_enterprise'
  siteKey: string
  pageUrl: string
  instruction?: string
}

export interface CaptchaResult {
  success: boolean
  solution?: string
  taskId?: string
  error?: string
  balance?: number
}

export type CaptchaProvider = '2captcha' | 'anti-captcha'

export class CaptchaSolver {
  private apiKey = ''
  private provider: CaptchaProvider = '2captcha'
  private readonly endpoints = {
    '2captcha': {
      in: 'https://2captcha.com/in.php',
      res: 'https://2captcha.com/res.php'
    },
    'anti-captcha': {
      in: 'https://api.anti-captcha.com/createTask',
      res: 'https://api.anti-captcha.com/getTaskResult'
    }
  }

  setApiKey(provider: CaptchaProvider, apiKey: string): void {
    this.provider = provider
    this.apiKey = apiKey
  }

  isConfigured(): boolean {
    return !!this.apiKey
  }

  async getBalance(): Promise<number> {
    if (!this.apiKey) throw new Error('No API key configured')

    if (this.provider === '2captcha') {
      const res = await fetch(
        `${this.endpoints['2captcha'].res}?action=getbalance&key=${this.apiKey}`
      )
      const text = await res.text()
      const match = text.match(/balance:([0-9.]+)/)
      return match ? parseFloat(match[1]) : 0
    } else {
      const res = await fetch(this.endpoints['anti-captcha'].res, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientKey: this.apiKey })
      })
      const data = await res.json()
      return data.balance || 0
    }
  }

  async solveRecaptcha2(siteKey: string, pageUrl: string): Promise<string> {
    if (!this.apiKey) throw new Error('No CAPTCHA provider API key configured')

    if (this.provider === '2captcha') {
      return this.solve2captcha('userrecaptcha', { googlekey: siteKey, pageurl: pageUrl })
    } else {
      return this.solveAntiCaptcha({
        type: 'RecaptchaV2TaskProxyless',
        websiteURL: pageUrl,
        websiteKey: siteKey
      })
    }
  }

  async solveRecaptcha3(action: string, pageUrl: string): Promise<string> {
    if (!this.apiKey) throw new Error('No CAPTCHA provider API key configured')

    if (this.provider === '2captcha') {
      return this.solve2captcha('userrecaptcha', {
        googlekey: action,
        pageurl: pageUrl,
        data: JSON.stringify({ action, min_score: 0.3 })
      })
    } else {
      return this.solveAntiCaptcha({
        type: 'RecaptchaV3TaskProxyless',
        websiteURL: pageUrl,
        websiteKey: action,
        pageAction: action
      })
    }
  }

  async solveImageCaptcha(imageBase64: string, instruction?: string): Promise<string> {
    if (!this.apiKey) throw new Error('No CAPTCHA provider API key configured')

    if (this.provider === '2captcha') {
      return this.solve2captcha('base64', {
        body: imageBase64,
        pageurl: 'https://example.com',
        ...(instruction ? { textinstruction: instruction } : {})
      })
    } else {
      return this.solveAntiCaptcha({
        type: 'ImageToTextTask',
        body: imageBase64,
        ...(instruction ? { question: instruction } : {})
      })
    }
  }

  async solveHCaptcha(siteKey: string, pageUrl: string): Promise<string> {
    if (!this.apiKey) throw new Error('No CAPTCHA provider API key configured')

    if (this.provider === '2captcha') {
      return this.solve2captcha('hcaptcha', {
        sitekey: siteKey,
        pageurl: pageUrl
      })
    } else {
      return this.solveAntiCaptcha({
        type: 'HCaptchaTaskProxyless',
        websiteURL: pageUrl,
        websiteKey: siteKey
      })
    }
  }

  private async solve2captcha(method: string, params: Record<string, string>): Promise<string> {
    const formData = new URLSearchParams({
      key: this.apiKey,
      method,
      ...params,
      json: '1'
    })

    const submitRes = await fetch(this.endpoints['2captcha'].in, {
      method: 'POST',
      body: formData
    })
    const submitData = await submitRes.json()
    if (submitData.status !== 1) {
      throw new Error(`2captcha submit failed: ${submitData.request}`)
    }
    const taskId = submitData.request

    return this.poll2captcha(taskId)
  }

  private async poll2captcha(taskId: string): Promise<string> {
    const formData = new URLSearchParams({
      key: this.apiKey,
      action: 'get',
      id: taskId,
      json: '1'
    })

    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 5000))
      const res = await fetch(this.endpoints['2captcha'].res, { method: 'POST', body: formData })
      const data = await res.json()
      if (data.status === 1) return data.solution || data.text || ''
      if (data.request !== 'CAPCHA_NOT_READY') {
        throw new Error(`2captcha error: ${data.request}`)
      }
    }
    throw new Error('2captcha: timeout waiting for solution')
  }

  private async solveAntiCaptcha(taskDefinition: Record<string, any>): Promise<string> {
    const submitRes = await fetch(this.endpoints['anti-captcha'].in, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientKey: this.apiKey,
        task: taskDefinition
      })
    })
    const submitData = await submitRes.json()
    if (submitData.errorId) {
      throw new Error(`Anti-Captcha error: ${submitData.errorDescription}`)
    }
    const taskId = submitData.taskId

    return this.pollAntiCaptcha(taskId)
  }

  private async pollAntiCaptcha(taskId: number): Promise<string> {
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 5000))
      const res = await fetch(this.endpoints['anti-captcha'].res, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientKey: this.apiKey, taskId })
      })
      const data = await res.json()
      if (data.status === 'ready')
        return data.solution?.gRecaptchaResponse || data.solution?.text || ''
    }
    throw new Error('Anti-Captcha: timeout waiting for solution')
  }

  async solve(task: CaptchaTask): Promise<CaptchaResult> {
    try {
      let solution: string
      switch (task.type) {
        case 'recaptcha2':
          solution = await this.solveRecaptcha2(task.siteKey, task.pageUrl)
          break
        case 'recaptcha3':
          solution = await this.solveRecaptcha3(task.siteKey, task.pageUrl)
          break
        case 'image_captcha':
          solution = await this.solveImageCaptcha(task.siteKey, task.instruction)
          break
        case 'hcaptcha':
          solution = await this.solveHCaptcha(task.siteKey, task.pageUrl)
          break
        default:
          throw new Error(`Unsupported captcha type: ${task.type}`)
      }

      const balance = await this.getBalance().catch(() => undefined)
      return { success: true, solution, balance }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  }
}
