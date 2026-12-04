import { authHeaders } from '@/lib/api'
import type { SseConnectionState } from '@/types/events'

export interface ParsedSseMessage {
  id: string
  event: string
  data: string
}

export interface SseClientOptions {
  url: string
  /** Persisted Last-Event-ID for server restart / first connect */
  storageKey?: string
  initialLastEventId?: string
  reconnectDelayMs?: number
  onMessage?: (msg: ParsedSseMessage) => void
  onStateChange?: (state: SseConnectionState) => void
  onError?: (err: unknown) => void
}

/** Demo-isolated key — do not share Last-Event-ID with evidence DB sessions (R1). */
const DEFAULT_STORAGE_KEY = 'p001_last_event_id_demo_v1'

/**
 * Fetch-based SSE client: supports Last-Event-ID on first connect and auto-reconnect.
 * Product path for D-020 (not a throwaway test implementation).
 */
export class SseClient {
  private readonly url: string
  private readonly storageKey: string
  private readonly reconnectDelayMs: number
  private readonly onMessage?: (msg: ParsedSseMessage) => void
  private readonly onStateChange?: (state: SseConnectionState) => void
  private readonly onError?: (err: unknown) => void

  private lastEventId = ''
  private abort: AbortController | null = null
  private closed = false
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private state: SseConnectionState = 'idle'
  private reconnectAttempt = 0

  constructor(options: SseClientOptions) {
    this.url = options.url
    this.storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY
    this.reconnectDelayMs = options.reconnectDelayMs ?? 1500
    this.onMessage = options.onMessage
    this.onStateChange = options.onStateChange
    this.onError = options.onError

    // Drop legacy shared key from pre-R1 (sch_poc02 seq pollution).
    try {
      localStorage.removeItem('p001_last_event_id')
    } catch {
      /* ignore */
    }
    const fromStorage = localStorage.getItem(this.storageKey) ?? ''
    this.lastEventId = options.initialLastEventId?.trim() || fromStorage
  }

  getLastEventId(): string {
    return this.lastEventId
  }

  getState(): SseConnectionState {
    return this.state
  }

  connect(): void {
    if (this.closed) {
      this.closed = false
    }
    this.scheduleConnect(0)
  }

  disconnect(): void {
    this.closed = true
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.abort?.abort()
    this.abort = null
    this.setState('closed')
  }

  /** Force reconnect with explicit Last-Event-ID (server restart recovery). */
  reconnectWithLastId(lastEventId: string): void {
    this.lastEventId = lastEventId
    localStorage.setItem(this.storageKey, lastEventId)
    this.abort?.abort()
    this.scheduleConnect(0)
  }

  private setState(next: SseConnectionState): void {
    if (this.state === next) {
      return
    }
    this.state = next
    this.onStateChange?.(next)
  }

  private scheduleConnect(delayMs: number): void {
    if (this.closed) {
      return
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
    }
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      void this.runStream()
    }, delayMs)
  }

  private backoffMs(): number {
    const base = this.reconnectDelayMs
    const capped = Math.min(15000, base * 2 ** Math.min(this.reconnectAttempt, 4))
    return capped
  }

  private isAbortLike(err: unknown): boolean {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return true
    }
    if (err instanceof Error) {
      const msg = `${err.name} ${err.message}`
      return /abort/i.test(msg)
    }
    return false
  }

  private async runStream(): Promise<void> {
    if (this.closed) {
      return
    }

    // Abort prior attempt without treating it as a user-visible failure.
    // Give the browser a tick to free the HTTP/1.1 slot before opening another stream.
    const prev = this.abort
    this.abort = null
    prev?.abort()
    await new Promise((r) => setTimeout(r, 50))
    if (this.closed || this.abort) {
      return
    }

    const controller = new AbortController()
    this.abort = controller

    const isReconnect = this.state === 'connected' || this.state === 'reconnecting'
    this.setState(isReconnect ? 'reconnecting' : 'connecting')

    const headers: Record<string, string> = {
      Accept: 'text/event-stream',
      ...authHeaders(),
    }
    if (this.lastEventId) {
      headers['Last-Event-ID'] = this.lastEventId
    }

    try {
      const resp = await fetch(this.url, {
        headers,
        credentials: 'same-origin',
        signal: controller.signal,
      })
      if (!resp.ok) {
        throw new Error(`SSE HTTP ${resp.status}`)
      }
      if (!resp.body) {
        throw new Error('SSE body missing')
      }

      this.reconnectAttempt = 0
      this.setState('connected')
      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      let eventName: string | null = null
      let eventId: string | null = null
      const dataLines: string[] = []

      const flushEvent = (): void => {
        if (eventId) {
          const data = dataLines.join('\n')
          this.lastEventId = eventId
          localStorage.setItem(this.storageKey, eventId)
          this.onMessage?.({
            id: eventId,
            event: eventName ?? 'message',
            data,
          })
        }
        eventName = null
        eventId = null
        dataLines.length = 0
      }

      while (!this.closed) {
        const { value, done } = await reader.read()
        if (done) {
          break
        }
        buf += decoder.decode(value, { stream: true })
        let idx: number
        while ((idx = buf.indexOf('\n')) >= 0) {
          let line = buf.slice(0, idx)
          buf = buf.slice(idx + 1)
          if (line.endsWith('\r')) {
            line = line.slice(0, -1)
          }
          if (line.startsWith(':')) {
            continue
          }
          if (line.startsWith('id:')) {
            eventId = line.slice(3).trim()
          } else if (line.startsWith('event:')) {
            eventName = line.slice(6).trim()
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim())
          } else if (line === '') {
            flushEvent()
          }
        }
      }
      flushEvent()

      if (!this.closed && !controller.signal.aborted) {
        this.reconnectAttempt += 1
        this.setState('reconnecting')
        this.scheduleConnect(this.backoffMs())
      }
    } catch (err) {
      if (controller.signal.aborted || this.closed || this.isAbortLike(err)) {
        return
      }
      // Cap identical spam (Chrome often reports reset as TypeError: Failed to fetch).
      this.onError?.(err)
      this.reconnectAttempt += 1
      this.setState('reconnecting')
      this.scheduleConnect(this.backoffMs())
    }
  }
}