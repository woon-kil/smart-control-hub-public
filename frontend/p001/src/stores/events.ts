import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { ackEvent, ingestEvent, listEvents, type EventMessage } from '@/lib/api'
import {
  configureSseGate,
  holdSseForCriticalFetch as gateHoldSse,
  isSseHeld,
} from '@/lib/sseGate'
import { SseClient } from '@/lib/sseClient'
import type { FeedEvent, SseConnectionState } from '@/types/events'

export const businessKey = (msg: EventMessage): string =>
  `${msg.deviceId}:${msg.sourceEventId}`

export interface D020Probe {
  seen: string[]
  wireRedeliveries: string[]
  businessHandled: string[]
  lastId: string | null
  connectionState: SseConnectionState
  uniqueCount: number
  uiDuplicateBusinessCount: number
  errors: string[]
}

export const useEventsStore = defineStore('events', () => {
  const connectionState = ref<SseConnectionState>('idle')
  const lastPublishSeqId = ref<string | null>(null)
  const errors = ref<string[]>([])

  const uniqueKeys = shallowRef(new Set<string>())
  const wireRedeliveries = ref<string[]>([])
  const businessHandled = ref<string[]>([])
  const feedByKey = ref(new Map<string, FeedEvent>())
  const feedOrder = ref<string[]>([])

  /** Optional filter for harness / scoped measurement */
  const devicePrefixFilter = ref<string | null>(null)

  let client: SseClient | null = null
  /** Chrome HTTP/1.1 ≈6 conn/host — pause SSE while critical REST claims a slot. */
  let sseDesired = false
  let sseStartOptions: { initialLastEventId?: string; devicePrefix?: string } | undefined
  let gateConfigured = false

  function ensureSseGate(): void {
    if (gateConfigured) {
      return
    }
    gateConfigured = true
    configureSseGate({
      onHold: () => {
        // Snapshot Last-Event-ID before abort so resume replay covers the hold gap.
        if (client) {
          const id = client.getLastEventId() || lastPublishSeqId.value || ''
          if (id) {
            try {
              localStorage.setItem('p001_last_event_id_demo_v1', id)
            } catch {
              /* ignore */
            }
            sseStartOptions = {
              ...(sseStartOptions ?? {}),
              initialLastEventId: id,
            }
          }
          client.disconnect()
          client = null
        }
        if (connectionState.value === 'connected' || connectionState.value === 'connecting') {
          connectionState.value = 'idle'
        }
      },
      onReleaseEmpty: () => {
        if (sseDesired) {
          startSse(sseStartOptions)
        }
      },
    })
  }

  /** Configure pause/resume handlers without opening a stream yet. */
  function prepareSseGate(): void {
    ensureSseGate()
  }

  const feed = computed(() =>
    feedOrder.value
      .map((k) => feedByKey.value.get(k))
      .filter((e): e is FeedEvent => Boolean(e)),
  )

  const unackedCount = computed(
    () => feed.value.filter((e) => !e.acked).length,
  )

  const d020Probe = computed<D020Probe>(() => {
    const handled = businessHandled.value
    const uniqueHandled = new Set(handled)
    return {
      seen: Array.from(uniqueKeys.value),
      wireRedeliveries: [...wireRedeliveries.value],
      businessHandled: [...handled],
      lastId: lastPublishSeqId.value,
      connectionState: connectionState.value,
      uniqueCount: uniqueKeys.value.size,
      uiDuplicateBusinessCount: handled.length - uniqueHandled.size,
      errors: [...errors.value],
    }
  })

  function matchesFilter(msg: EventMessage): boolean {
    const prefix = devicePrefixFilter.value
    if (!prefix) {
      return true
    }
    return businessKey(msg).startsWith(prefix)
  }

  /** Hide harness/load probes from demo console (DB rows preserved). */
  function isHarnessSource(
    sourceEventId: string | undefined,
    deviceId?: string | undefined,
  ): boolean {
    // SSE recovery / D020 harness scopes via devicePrefixFilter — must still see those events.
    const prefix = devicePrefixFilter.value
    if (prefix && deviceId && `${deviceId}:${sourceEventId || ''}`.startsWith(prefix)) {
      return false
    }
    const s = (sourceEventId || '').toLowerCase()
    const d = (deviceId || '').toLowerCase()
    // D020 uses deviceId=d020-* with sourceEventId=e-NNNN — filter by device too on demo console.
    return (
      d.startsWith('d020') ||
      d.startsWith('r2-') ||
      d.startsWith('harness-') ||
      d.startsWith('soak-') ||
      d.startsWith('uidisp') ||
      s.startsWith('r2-') ||
      s.startsWith('harness-') ||
      s.startsWith('soak-') ||
      s.startsWith('d020') ||
      s.startsWith('uidisp') ||
      s.startsWith('close-demo-') ||
      s.startsWith('final-') ||
      s.startsWith('fl-') ||
      s.startsWith('demo-alarm-r1-') ||
      s.startsWith('demo-alarm-runtime-')
    )
  }

  function applyWireEvent(msg: EventMessage, publishSeqId: string): void {
    const key = businessKey(msg)
    if (isHarnessSource(msg.sourceEventId, msg.deviceId)) {
      lastPublishSeqId.value = publishSeqId
      return
    }
    if (!matchesFilter(msg)) {
      lastPublishSeqId.value = publishSeqId
      return
    }

    lastPublishSeqId.value = publishSeqId

    if (uniqueKeys.value.has(key)) {
      wireRedeliveries.value.push(key)
      return
    }

    uniqueKeys.value = new Set(uniqueKeys.value).add(key)
    businessHandled.value = [...businessHandled.value, key]

    const item: FeedEvent = {
      ...msg,
      businessKey: key,
      publishSeqId,
      acked: false,
    }
    const nextMap = new Map(feedByKey.value)
    nextMap.set(key, item)
    feedByKey.value = nextMap
    feedOrder.value = [key, ...feedOrder.value]
  }

  function parseEventPayload(data: string): EventMessage | null {
    try {
      return JSON.parse(data) as EventMessage
    } catch (e) {
      errors.value = [...errors.value, `JSON parse: ${String(e)}`]
      return null
    }
  }

  function handleSseMessage(id: string, event: string, data: string): void {
    if (event === 'event') {
      const msg = parseEventPayload(data)
      if (msg) {
        applyWireEvent(msg, id)
      }
      return
    }
    if (event === 'ready') {
      return
    }
  }

  function startSse(options?: { initialLastEventId?: string; devicePrefix?: string }) {
    ensureSseGate()
    sseDesired = true
    if (options) {
      sseStartOptions = options
    }
    devicePrefixFilter.value =
      options?.devicePrefix ?? sseStartOptions?.devicePrefix ?? devicePrefixFilter.value
    if (isSseHeld()) {
      // Defer until holdSseForCriticalFetch() releases — avoids /devices cancel.
      connectionState.value = 'idle'
      return
    }
    client?.disconnect()

    client = new SseClient({
      url: '/api/v1/events/stream',
      initialLastEventId: options?.initialLastEventId ?? sseStartOptions?.initialLastEventId,
      onStateChange: (s) => {
        connectionState.value = s
      },
      onError: (err) => {
        const msg = String(err)
        // Dedupe reconnect spam in console UI.
        if (errors.value[errors.value.length - 1] === msg) {
          return
        }
        errors.value = [...errors.value.slice(-4), msg]
      },
      onMessage: (m) => handleSseMessage(m.id, m.event, m.data),
    })
    client.connect()
  }

  function stopSse(): void {
    sseDesired = false
    client?.disconnect()
    client = null
    connectionState.value = 'closed'
  }

  /** Pause/defer SSE so same-origin REST can use a browser connection slot. */
  function holdSseForCriticalFetch(): () => void {
    ensureSseGate()
    return gateHoldSse()
  }

  function reconnectWithStoredLastId(): void {
    const id = client?.getLastEventId() ?? lastPublishSeqId.value ?? ''
    if (client && id) {
      client.reconnectWithLastId(id)
    } else {
      startSse({ initialLastEventId: id || undefined })
    }
  }

  async function loadHistorical(): Promise<void> {
    try {
      const rows = await listEvents()
      // Guard: if stored Last-Event-ID is far ahead of this DB, reset demo SSE cursor.
      const maxSeq = rows.reduce((m, r) => Math.max(m, Number(r.publishSeqId) || 0), 0)
      try {
        const stored = localStorage.getItem('p001_last_event_id_demo_v1')
        const storedNum = stored ? Number(stored) : 0
        if (storedNum > 0 && maxSeq > 0 && storedNum > maxSeq + 50) {
          localStorage.removeItem('p001_last_event_id_demo_v1')
          errors.value = [
            ...errors.value,
            `SSE 커서 초기화 (저장 seq ${storedNum} > DB max ${maxSeq})`,
          ]
        }
      } catch {
        /* ignore */
      }
      for (const row of rows.reverse()) {
        // Demo console: only ops-* (and other current-DB keys). Drop evidence soak/map/d020 mix if any.
        if (devicePrefixFilter.value && !row.deviceId.startsWith(devicePrefixFilter.value)) {
          continue
        }
        if (!uniqueKeys.value.has(row.businessKey)) {
          applyWireEvent(row, row.publishSeqId)
          if (row.acked) {
            const existing = feedByKey.value.get(row.businessKey)
            if (existing) {
              const nextMap = new Map(feedByKey.value)
              nextMap.set(row.businessKey, { ...existing, acked: true })
              feedByKey.value = nextMap
            }
          }
        }
      }
    } catch (e) {
      errors.value = [...errors.value, `listEvents: ${String(e)}`]
    }
  }

  async function acknowledge(key: string): Promise<void> {
    const item = feedByKey.value.get(key)
    if (!item || item.acked) {
      return
    }
    try {
      await ackEvent(item.eventId)
      const nextMap = new Map(feedByKey.value)
      nextMap.set(key, { ...item, acked: true })
      feedByKey.value = nextMap
    } catch (e) {
      errors.value = [...errors.value, `ack: ${String(e)}`]
      throw e
    }
  }

  async function ingestDemo(body: {
    deviceId: string
    sourceEventId: string
    payload?: string
  }): Promise<void> {
    await ingestEvent(body)
  }

  function resetMeasurement(): void {
    uniqueKeys.value = new Set()
    wireRedeliveries.value = []
    businessHandled.value = []
    feedByKey.value = new Map()
    feedOrder.value = []
    errors.value = []
    lastPublishSeqId.value = null
  }

  function exposeD020OnWindow(): void {
    if (typeof window === 'undefined') {
      return
    }
    const w = window as Window & {
      __p001D020?: D020Probe
      __p001Events?: {
        resetMeasurement: () => void
        startSse: typeof startSse
        holdSseForCriticalFetch: typeof holdSseForCriticalFetch
      }
    }
    w.__p001D020 = d020Probe.value
    // Measurement/demo hooks — real product store, not a fake UI.
    w.__p001Events = { resetMeasurement, startSse, holdSseForCriticalFetch }
  }

  return {
    connectionState,
    lastPublishSeqId,
    errors,
    feed,
    unackedCount,
    d020Probe,
    devicePrefixFilter,
    startSse,
    stopSse,
    prepareSseGate,
    holdSseForCriticalFetch,
    reconnectWithStoredLastId,
    loadHistorical,
    acknowledge,
    ingestDemo,
    resetMeasurement,
    exposeD020OnWindow,
  }
})