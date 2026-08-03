import { EventEmitter } from 'events'
import log from 'electron-log'

export interface EventMap {
  [event: string]: any
}

type EventHandler = (data: any) => void

class EventBus extends EventEmitter {
  private static instance: EventBus | null = null

  private constructor() {
    super()
    this.setMaxListeners(50)
  }

  static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus()
    }
    return EventBus.instance
  }

  publish(event: string, data?: any): void {
    try {
      this.emit(event, data)
    } catch (e: any) {
      log.error(`EventBus publish error on "${event}":`, e.message)
    }
  }

  subscribe(event: string, handler: EventHandler): void {
    this.on(event, handler)
  }

  unsubscribe(event: string, handler: EventHandler): void {
    this.off(event, handler)
  }

  subscribeOnce(event: string, handler: EventHandler): void {
    this.once(event, handler)
  }

  getListeners(event: string): EventHandler[] {
    return this.listeners(event) as EventHandler[]
  }
}

export const eventBus = EventBus.getInstance()
