import { BrowserWindow, app, desktopCapturer } from 'electron'
import * as path from 'path'
import * as fs from 'fs'

export class ScreenshotService {
  static async captureLeadScreenshot(
    website: string,
    leadId: string
  ): Promise<{ success: boolean; filePath?: string; error?: string }> {
    if (!website) {
      return { success: false, error: 'No website URL provided' }
    }

    let targetUrl = website.startsWith('http') ? website : `https://${website}`
    let win: BrowserWindow | null = null

    try {
      win = new BrowserWindow({
        show: false,
        width: 1280,
        height: 800,
        webPreferences: {
          sandbox: true,
          nodeIntegration: false,
          contextIsolation: true
        }
      })

      // Load URL with a timeout of 15 seconds
      await Promise.race([
        win.loadURL(targetUrl),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Page load timed out')), 15000)
        )
      ])

      // Let the page settle/render (fonts, images)
      await new Promise((r) => setTimeout(r, 1500))

      const image = await win.webContents.capturePage()
      const screenshotsDir = path.join(app.getPath('userData'), 'screenshots')

      if (!fs.existsSync(screenshotsDir)) {
        fs.mkdirSync(screenshotsDir, { recursive: true })
      }

      const fileName = `screenshot-${leadId}-${Date.now()}.png`
      const filePath = path.join(screenshotsDir, fileName)

      fs.writeFileSync(filePath, image.toPNG())

      return {
        success: true,
        filePath: `file://${filePath}`
      }
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Failed to capture screenshot'
      }
    } finally {
      if (win) {
        win.destroy()
      }
    }
  }

  static async captureScreenshot(): Promise<{ success: boolean; path?: string; error?: string }> {
    try {
      const mainWindow = BrowserWindow.getAllWindows()[0]
      if (!mainWindow) {
        return { success: false, error: 'No active window' }
      }

      const image = await mainWindow.webContents.capturePage()
      const screenshotsDir = path.join(app.getPath('userData'), 'screenshots')
      if (!fs.existsSync(screenshotsDir)) {
        fs.mkdirSync(screenshotsDir, { recursive: true })
      }

      const fileName = `screenshot-${Date.now()}.png`
      const filePath = path.join(screenshotsDir, fileName)
      fs.writeFileSync(filePath, image.toPNG())

      return { success: true, path: `file://${filePath}` }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  }
}
