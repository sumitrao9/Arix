import type { Session, WebContents } from 'electron'

export interface FingerprintConfig {
  userAgent: string
  platform: string
  vendor: string
  languages: string[]
  canvas: { spoof: boolean }
  webgl: { spoof: boolean }
  audio: { spoof: boolean }
  webRTC: { spoof: boolean }
  fonts: { spoof: boolean }
  screen: { width: number; height: number; colorDepth: number }
}

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36 Edg/120.0.0.0',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
]

const PLATFORMS = ['Win32', 'MacIntel', 'Linux x86_64']

const VENDORS = ['Google Inc.', 'Mozilla Foundation.', '']

const LANGUAGE_SETS = [
  ['en-US', 'en'],
  ['en-US', 'en', 'es'],
  ['en-US', 'en', 'fr'],
  ['en-GB', 'en']
]

export class FingerprintRandomizer {
  private enabled = false

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
  }

  isEnabled(): boolean {
    return this.enabled
  }

  generateFingerprint(): FingerprintConfig {
    return {
      userAgent: USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)],
      platform: PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)],
      vendor: VENDORS[Math.floor(Math.random() * VENDORS.length)],
      languages: LANGUAGE_SETS[Math.floor(Math.random() * LANGUAGE_SETS.length)],
      canvas: { spoof: this.enabled },
      webgl: { spoof: this.enabled },
      audio: { spoof: this.enabled },
      webRTC: { spoof: this.enabled },
      fonts: { spoof: this.enabled },
      screen: {
        width: [1920, 1366, 1536, 2560][Math.floor(Math.random() * 4)],
        height: [1080, 768, 864, 1440][Math.floor(Math.random() * 4)],
        colorDepth: [24, 30, 32][Math.floor(Math.random() * 3)]
      }
    }
  }

  getHeaders(profileId?: string): Record<string, string> {
    const fp = this.generateFingerprint()
    const headers: Record<string, string> = {
      'User-Agent': fp.userAgent
    }

    const brandMap: Record<string, { brand: string; version: string }[]> = {
      Chrome: [
        { brand: 'Not_A', version: '800' },
        { brand: 'Chromium', version: '120' },
        { brand: 'Google Chrome', version: '120' }
      ],
      Edge: [
        { brand: 'Not_A', version: '800' },
        { brand: 'Chromium', version: '120' },
        { brand: 'Microsoft Edge', version: '120' }
      ],
      Firefox: [
        { brand: 'Not A;Brand', version: '8' },
        { brand: 'Firefox', version: '121' }
      ]
    }

    let brands = brandMap.Chrome
    if (fp.userAgent.includes('Edg')) brands = brandMap.Edge
    if (fp.userAgent.includes('Firefox')) brands = brandMap.Firefox

    const brandStr = brands.map((b) => `"${b.brand}";v="${b.version}"`).join(', ')
    headers['sec-ch-ua'] = brandStr
    headers['sec-ch-ua-mobile'] = '?0'
    headers['sec-ch-ua-platform'] =
      `"${fp.platform.includes('Win') ? 'Windows' : fp.platform.includes('Mac') ? 'macOS' : 'Linux'}"`

    return headers
  }

  async applyToSession(session: Session): Promise<void> {
    const fp = this.generateFingerprint()
    session.setUserAgent(fp.userAgent)

    session.webRequest.onBeforeSendHeaders((details, callback) => {
      const headers = { ...details.requestHeaders }
      Object.entries(fp.canvas ? this.getHeaders() : {}).forEach(([key, val]) => {
        headers[key] = val
      })
      callback({ requestHeaders: headers })
    })
  }

  private readonly INJECTION_SCRIPTS = {
    canvas: `
      HTMLCanvasElement.prototype.toDataURL = function() {
        var ctx = this.getContext('2d');
        if (ctx) {
          var imageData = ctx.getImageData(0, 0, this.width, this.height);
          for (var i = 0; i < imageData.data.length; i += 4) {
            imageData.data[i] = imageData.data[i] ^ 0xFF;
          }
          ctx.putImageData(imageData, 0, 0);
        }
        return HTMLCanvasElement.prototype.toDataURL.call(this);
      };
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type) {
        var ctx = origGetContext.call(this, type);
        if (ctx && type === '2d') {
          var origGetImageData = ctx.getImageData.bind(ctx);
          ctx.getImageData = function() {
            var data = origGetImageData.apply(this, arguments);
            for (var i = 0; i < data.data.length; i += 4) {
              data.data[i] = data.data[i] ^ 0xFF;
            }
            return data;
          };
        }
        return ctx;
      };
    `,
    audio: `
      window.OfflineAudioContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (window.OfflineAudioContext) {
        const orig = window.OfflineAudioContext.prototype.constructor;
        window.OfflineAudioContext.prototype.constructor = function() {
          const ctx = new orig();
          const origCreate = ctx.createOscillator;
          ctx.createOscillator = function() {
            const osc = origCreate.call(this);
            const origFreq = osc.frequency;
            Object.defineProperty(osc, 'frequency', {
              value: { value: origFreq.value + (Math.random() * 0.001), defaultValue: origFreq.defaultValue, minValue: origFreq.minValue, maxValue: origFreq.maxValue, _isContextSequence: origFreq._isContextSequence }
            });
            return osc;
          };
          return ctx;
        };
      }
      const AudioParam = window.AudioParam;
      if (AudioParam) {
        const origValue = AudioParam.prototype.value;
      }
    `,
    webgl: `
      const getParameter = WebGLRenderingContext.prototype.getParameter;
      WebGLRenderingContext.prototype.getParameter = function(parameter) {
        if (parameter === 37445) return 'Google Inc.';
        if (parameter === 37446) return 'ANGLE (Intel, OpenGL Engine)';
        if (parameter === 374672) return 16;
        return getParameter.apply(this, [parameter]);
      };
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type) {
        var gl = getContext.call(this, type);
        if (gl && (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl')) {
          var origGetParam = gl.getParameter.bind(gl);
          gl.getParameter = function(param) {
            if (param === 37445) return 'Intel Inc.';
            if (param === 37446) return 'Intel Iris OpenGL Engine';
            if (param === 7962) return new Float32Array([12.0, 12.0, 12.0, 12.0]);
            if (param === 7963) return new Float32Array([0.0, 0.0, 0.0, 1.0]);
            if (param === 374672) return 16;
            return origGetParam(param);
          };
        }
        return gl;
      };
    `
  }

  async injectScripts(webContents: WebContents): Promise<void> {
    if (!this.enabled) return

    const scripts = [
      { name: 'canvas', code: this.INJECTION_SCRIPTS.canvas },
      { name: 'audio', code: this.INJECTION_SCRIPTS.audio },
      { name: 'webgl', code: this.INJECTION_SCRIPTS.webgl }
    ]

    for (const { name, code } of scripts) {
      try {
        await webContents.executeJavaScript(`(${code})()`, true)
      } catch (e: any) {
        console.error(`FingerprintRandomizer: failed to inject ${name} script:`, e)
      }
    }
  }
}
