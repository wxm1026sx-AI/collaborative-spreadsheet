import type { InboundRealtimeMessage, OutboundRealtimeMessage } from '../types'

interface RealtimeClientCallbacks {
  onOpen?: () => void
  onClose?: () => void
  onError?: () => void
  onMessage?: (message: InboundRealtimeMessage) => void
}

export class RealtimeClient {
  private websocket: WebSocket | null = null
  private callbacks: RealtimeClientCallbacks = {}

  connect(url: string, callbacks: RealtimeClientCallbacks = {}) {
    this.disconnect()
    this.callbacks = callbacks
    this.websocket = new WebSocket(url)
    this.websocket.onopen = () => this.callbacks.onOpen?.()
    this.websocket.onclose = () => this.callbacks.onClose?.()
    this.websocket.onerror = () => this.callbacks.onError?.()
    this.websocket.onmessage = (event) => {
      if (typeof event.data !== 'string') {
        return
      }

      try {
        const parsed = JSON.parse(event.data) as InboundRealtimeMessage
        this.callbacks.onMessage?.(parsed)
      } catch {
        // Ignore malformed messages to keep the connection alive.
      }
    }
  }

  send(message: OutboundRealtimeMessage) {
    if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
      return
    }

    this.websocket.send(JSON.stringify(message))
  }

  isConnected() {
    return this.websocket?.readyState === WebSocket.OPEN
  }

  disconnect() {
    if (this.websocket) {
      this.websocket.onopen = null
      this.websocket.onclose = null
      this.websocket.onerror = null
      this.websocket.onmessage = null
      this.websocket.close()
    }
    this.websocket = null
    this.callbacks = {}
  }
}
