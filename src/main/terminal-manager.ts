import { spawn, ChildProcessWithoutNullStreams } from 'child_process'
import { ipcMain } from 'electron'
import * as os from 'os'
import { randomUUID } from 'crypto'
import log from 'electron-log'

export class TerminalManager {
  private terminals = new Map<string, ChildProcessWithoutNullStreams>()

  constructor() {
    this.registerIpcHandlers()
  }

  private registerIpcHandlers() {
    ipcMain.handle('terminal:create', () => {
      const id = randomUUID()
      const shell = os.platform() === 'win32' ? 'powershell.exe' : process.env.SHELL || 'bash'

      try {
        const ptyProcess = spawn(shell, [], {
          cwd: process.env.USERPROFILE || process.env.HOME || process.cwd(),
          env: process.env as any
        })

        ptyProcess.stdout.on('data', (data) => {
          this.broadcast(`terminal:data-${id}`, data.toString())
        })

        ptyProcess.stderr.on('data', (data) => {
          this.broadcast(`terminal:data-${id}`, data.toString())
        })

        this.terminals.set(id, ptyProcess)
        log.info(`Created fallback terminal process ${id} with shell ${shell}`)
        return id
      } catch (err) {
        log.error(`Failed to create terminal:`, err)
        throw err
      }
    })

    ipcMain.on('terminal:write', (_, id: string, data: string) => {
      const ptyProcess = this.terminals.get(id)
      if (ptyProcess) {
        ptyProcess.stdin.write(data)
      }
    })

    ipcMain.on('terminal:resize', (_, _id: string, _cols: number, _rows: number) => {
      // Basic child_process does not support PTY resize. Ignore it.
    })

    ipcMain.on('terminal:kill', (_, id: string) => {
      const ptyProcess = this.terminals.get(id)
      if (ptyProcess) {
        ptyProcess.kill()
        this.terminals.delete(id)
        log.info(`Killed terminal process ${id}`)
      }
    })
  }

  private broadcast(channel: string, data: any) {
    import('electron').then(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows().forEach((win) => {
        win.webContents.send(channel, data)
      })
    })
  }
}
