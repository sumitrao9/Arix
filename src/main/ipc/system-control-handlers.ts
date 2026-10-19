import { ipcMain, app, BrowserWindow } from 'electron'
import * as cp from 'node:child_process'
import * as os from 'node:os'
import * as path from 'node:path'
import * as fs from 'node:fs'

type ShellMode = 'cmd' | 'powershell' | 'bash'

interface ShellExecuteOptions {
  command: string
  mode?: ShellMode
  cwd?: string
  timeoutMs?: number
  env?: Record<string, string>
}

interface ProcessInfo {
  pid: number
  name: string
  cpu?: number
  memory?: number
  status?: string
}

function getShellCommand(mode: ShellMode): string {
  switch (mode) {
    case 'powershell':
      return 'powershell.exe'
    case 'bash':
      return 'bash'
    case 'cmd':
    default:
      return 'cmd.exe'
  }
}

function buildShellArgs(mode: ShellMode, command: string): string[] {
  switch (mode) {
    case 'powershell':
      return ['-NoProfile', '-Command', command]
    case 'bash':
      return ['-c', command]
    case 'cmd':
    default:
      return ['/c', command]
  }
}

function executeShellCommand(options: ShellExecuteOptions): Promise<{
  stdout: string
  stderr: string
  exitCode: number | null
  timedOut: boolean
}> {
  const { command, mode = 'cmd', cwd, timeoutMs = 30000, env } = options

  const shell = getShellCommand(mode)
  const args = buildShellArgs(mode, command)

  return new Promise((resolve) => {
    const mergedEnv = { ...process.env, ...env }
    const child = cp.spawn(shell, args, {
      cwd: cwd || os.homedir(),
      env: mergedEnv,
      shell: false,
      windowsHide: true
    })

    let stdout = ''
    let stderr = ''
    let timer: NodeJS.Timeout | null = null
    let timedOut = false

    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        timedOut = true
        try {
          child.kill('SIGTERM')
        } catch {}
        try {
          if (child.pid) process.kill(-child.pid, 'SIGTERM')
        } catch {}
        resolve({ stdout, stderr: stderr + '\n[Timeout]', exitCode: null, timedOut })
      }, timeoutMs)
    }

    child.stdout.on('data', (data) => {
      stdout += data.toString()
    })

    child.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    child.on('error', (err) => {
      if (timer) clearTimeout(timer)
      resolve({ stdout, stderr: err.message, exitCode: null, timedOut })
    })

    child.on('close', (code) => {
      if (timer) clearTimeout(timer)
      resolve({ stdout, stderr, exitCode: code ?? null, timedOut })
    })
  })
}

function listRunningProcesses(): ProcessInfo[] {
  const processes: ProcessInfo[] = []

  if (process.platform === 'win32') {
    try {
      const output = cp.execSync('tasklist /FO CSV /NH', { encoding: 'utf8' })
      const lines = output.split('\n').filter(Boolean)
      for (const line of lines) {
        const match = line.match(/^"([^"]+)","([^"]+)","(\d+)","[^"]+","([^"]+)"/)
        if (match) {
          processes.push({
            name: match[2],
            pid: parseInt(match[3], 10),
            status: match[4]
          })
        }
      }
    } catch {
      // tasklist not available
    }
  } else {
    try {
      const output = cp.execSync('ps aux', { encoding: 'utf8' })
      const lines = output.split('\n').slice(1)
      for (const line of lines) {
        const parts = line.trim().split(/\s+/)
        if (parts.length >= 11) {
          processes.push({
            pid: parseInt(parts[1], 10),
            name: parts[10],
            cpu: parseFloat(parts[2]),
            memory: parseFloat(parts[3]),
            status: parts[7]
          })
        }
      }
    } catch {
      // ps not available
    }
  }

  return processes.slice(0, 100)
}

function killProcess(
  pid: number,
  signal: string = 'SIGTERM'
): { success: boolean; error?: string } {
  try {
    if (process.platform === 'win32') {
      cp.execSync(`taskkill /F /PID ${pid} /T`, { encoding: 'utf8', windowsHide: true })
    } else {
      process.kill(pid, signal)
    }
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

async function captureScreen(): Promise<{ success: boolean; path?: string; error?: string }> {
  try {
    const { desktopCapturer, screen } = require('electron')
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: screen.getPrimaryDisplay().workAreaSize
    })

    if (sources.length === 0) {
      return { success: false, error: 'No screen sources found' }
    }

    const primary = sources[0]
    const imagePath = path.join(app.getPath('temp'), `screenshot-${Date.now()}.png`)

    if (primary.thumbnail && typeof primary.thumbnail.toPNG === 'function') {
      const buffer = primary.thumbnail.toPNG()
      fs.writeFileSync(imagePath, buffer)
      return { success: true, path: imagePath }
    }

    return { success: false, error: 'Could not capture screen thumbnail' }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

function launchApp(appPath: string): { success: boolean; pid?: number; error?: string } {
  try {
    let resolvedPath = appPath

    // If no extension, try to resolve via PATH
    if (!path.extname(appPath)) {
      const whichCmd = process.platform === 'win32' ? 'where' : 'which'
      try {
        resolvedPath = cp
          .execSync(`${whichCmd} ${appPath}`, { encoding: 'utf8' })
          .trim()
          .split('\n')[0]
      } catch {
        // Keep original path
      }
    }

    const child = cp.spawn(resolvedPath, [], {
      detached: true,
      windowsHide: true,
      stdio: 'ignore'
    })

    child.unref()
    return { success: true, pid: child.pid }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

function listInstalledApps(): { name: string; path: string }[] {
  const apps: { name: string; path: string }[] = []

  if (process.platform === 'win32') {
    try {
      const output = cp.execSync(
        'powershell -Command "Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* | Select-Object DisplayName, InstallLocation, DisplayIcon | Where-Object { $_.DisplayName } | ForEach-Object { $_.DisplayName + "|`t" + ($_.InstallLocation ? $_.InstallLocation : "") + "|`t" + ($_.DisplayIcon ? $_.DisplayIcon : "") }"',
        { encoding: 'utf8', windowsHide: true, timeout: 10000 }
      )
      const lines = output.split('\n').filter(Boolean)
      for (const line of lines) {
        const parts = line.split('\t')
        if (parts.length >= 2) {
          apps.push({
            name: parts[0].trim(),
            path: parts[1].trim()
          })
        }
      }
    } catch {
      // PowerShell not available
    }
  }

  return apps.slice(0, 50)
}

export function setupSystemControlHandlers() {
  const ALL_CHANNELS = [
    'shell:execute',
    'shell:executePowerShell',
    'shell:executeBash',
    'process:list',
    'process:kill',
    'app:launch',
    'app:list',
    'screen:capture',
    'screen:captureWindow'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      // already removed
    }
  }

  ipcMain.handle('shell:execute', async (_, options: ShellExecuteOptions) => {
    const result = await executeShellCommand({ ...options, mode: options.mode || 'cmd' })
    return result
  })

  ipcMain.handle('shell:executePowerShell', async (_, command: string, timeoutMs?: number) => {
    const result = await executeShellCommand({ command, mode: 'powershell', timeoutMs })
    return result
  })

  ipcMain.handle('shell:executeBash', async (_, command: string, timeoutMs?: number) => {
    const result = await executeShellCommand({ command, mode: 'bash', timeoutMs })
    return result
  })

  ipcMain.handle('process:list', async () => {
    return listRunningProcesses()
  })

  ipcMain.handle('process:kill', async (_, { pid, signal }: { pid: number; signal?: string }) => {
    return killProcess(pid, signal)
  })

  ipcMain.handle('app:launch', async (_, appPath: string) => {
    return launchApp(appPath)
  })

  ipcMain.handle('app:list', async () => {
    return listInstalledApps()
  })

  ipcMain.handle('screen:capture', async () => {
    return captureScreen()
  })

  ipcMain.handle('screen:captureWindow', async () => {
    try {
      const { desktopCapturer } = require('electron')
      const sources = await desktopCapturer.getSources({
        types: ['window'],
        thumbnailSize: { width: 1280, height: 720 }
      })

      if (sources.length === 0) {
        return { success: false, error: 'No window sources found' }
      }

      const primary = sources[0]
      const imagePath = path.join(app.getPath('temp'), `window-${Date.now()}.png`)

      if (primary.thumbnail && typeof primary.thumbnail.toPNG === 'function') {
        const buffer = primary.thumbnail.toPNG()
        fs.writeFileSync(imagePath, buffer)
        return { success: true, path: imagePath }
      }

      return { success: false, error: 'Could not capture window thumbnail' }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
