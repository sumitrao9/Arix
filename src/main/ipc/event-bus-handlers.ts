import { ipcMain } from 'electron'
import { eventBus } from '../services/event-bus'
import { IPC_CHANNELS } from '../../shared/ipc-channels'

export function setupEventBusHandlers() {
  ipcMain.handle(IPC_CHANNELS.EVENT_BUS_PUBLISH, async (_event, { topic, data }) => {
    eventBus.publish(topic, data)
    return { success: true }
  })

  ipcMain.on(IPC_CHANNELS.EVENT_BUS_SUBSCRIBE, (event, { topic }) => {
    const handler = (data: any) => {
      try {
        event.sender.send(`event-bus:${topic}`, data)
      } catch {}
    }
    eventBus.subscribe(topic, handler)
    const senderId = event.sender.id
    const key = `__event_bus_sub_${senderId}_${topic}`
    ;(global as any)[key] = handler
  })

  ipcMain.on(IPC_CHANNELS.EVENT_BUS_UNSUBSCRIBE, (event, { topic }) => {
    const senderId = event.sender.id
    const key = `__event_bus_sub_${senderId}_${topic}`
    const handler = (global as any)[key]
    if (handler) {
      eventBus.unsubscribe(topic, handler)
      delete (global as any)[key]
    }
  })
}