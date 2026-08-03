import { app, ipcMain, BrowserWindow } from 'electron'
import { eventBus } from '../services/event-bus'
import { IPC_CHANNELS } from '../../shared/ipc-channels'

function cleanupEventBusSubscriptions(senderId: number): void {
  const prefix = `__event_bus_sub_${senderId}_`
  for (const key of Object.keys(global as any)) {
    if (typeof key === 'string' && key.startsWith(prefix)) {
      const topic = key.slice(prefix.length)
      const handler = (global as any)[key]
      if (handler) {
        eventBus.unsubscribe(topic, handler)
      }
      delete (global as any)[key]
    }
  }
}

export function setupEventBusHandlers() {
  const publishHandler = async (_event: any, { topic, data }: any) => {
    eventBus.publish(topic, data)
    return { success: true }
  }

  const subscribeHandler = (event: any, { topic }: any) => {
    const handler = (data: any) => {
      try {
        event.sender.send(`event-bus:${topic}`, data)
      } catch {}
    }
    eventBus.subscribe(topic, handler)
    const senderId = event.sender.id
    const key = `__event_bus_sub_${senderId}_${topic}`
    ;(global as any)[key] = handler
  }

  const unsubscribeHandler = (event: any, { topic }: any) => {
    const senderId = event.sender.id
    const key = `__event_bus_sub_${senderId}_${topic}`
    const handler = (global as any)[key]
    if (handler) {
      eventBus.unsubscribe(topic, handler)
      delete (global as any)[key]
    }
  }

  ipcMain.handle(IPC_CHANNELS.EVENT_BUS_PUBLISH, publishHandler)
  ipcMain.on(IPC_CHANNELS.EVENT_BUS_SUBSCRIBE, subscribeHandler)
  ipcMain.on(IPC_CHANNELS.EVENT_BUS_UNSUBSCRIBE, unsubscribeHandler)

  const attachCleanup = (win: BrowserWindow) => {
    const webContentsId = win.webContents.id
    win.webContents.on('destroyed', () => {
      cleanupEventBusSubscriptions(webContentsId)
    })
  }

  BrowserWindow.getAllWindows().forEach(attachCleanup)
  app.on('browser-window-created', (_, win) => attachCleanup(win))

  app.on('will-quit', () => {
    ipcMain.removeHandler(IPC_CHANNELS.EVENT_BUS_PUBLISH)
    ipcMain.removeListener(IPC_CHANNELS.EVENT_BUS_SUBSCRIBE, subscribeHandler)
    ipcMain.removeListener(IPC_CHANNELS.EVENT_BUS_UNSUBSCRIBE, unsubscribeHandler)
  })
}
