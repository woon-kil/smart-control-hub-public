import type { Device, DeviceCreateRequest } from '@/types/devices'
import type { EventMessage, FeedEvent } from '@/types/events'
import { readDemoBasicToken } from '@/lib/demoAuth'
import { holdSseForCriticalFetch } from '@/lib/sseGate'

/** Finite wait so Nginx/upstream flaps cannot spin the UI forever (R1). */
export const API_TIMEOUT_MS = 8000

/**
 * Optional explicit Basic headers for local Vite (.env.local).
 * Portfolio HTTPS door: sessionStorage token from /login.html (runtime-generated, F-029).
 * Lab doors may still use nginx auth_basic + browser credential cache.
 */
function authHeaders(): Record<string, string> {
  const user = (import.meta.env.VITE_API_USER as string | undefined)?.trim()
  const pass = import.meta.env.VITE_API_PASS as string | undefined
  if (user) {
    return {
      Authorization: 'Basic ' + btoa(`${user}:${pass ?? ''}`),
    }
  }
  const demo = readDemoBasicToken()
  if (demo) {
    return { Authorization: 'Basic ' + demo }
  }
  return {}
}

const sameOriginCreds: RequestCredentials = 'same-origin'

function jsonHeaders(): Record<string, string> {
  return { 'Content-Type': 'application/json', ...authHeaders() }
}

async function fetchWithTimeout(
  input: string,
  init: RequestInit = {},
  timeoutMs = API_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(input, {
      ...init,
      credentials: init.credentials ?? sameOriginCreds,
      signal: controller.signal,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new Error(`요청 시간 초과 (${timeoutMs}ms)`)
    }
    throw e
  } finally {
    clearTimeout(timer)
  }
}

async function handleJson<T>(resp: Response): Promise<T> {
  if (resp.status === 401 || resp.status === 403) {
    throw new Error(`인증 필요 또는 권한 없음 (HTTP ${resp.status})`)
  }
  if (!resp.ok) {
    const text = await resp.text().catch(() => '')
    throw new Error(`API ${resp.status}: ${text || resp.statusText}`)
  }
  return (await resp.json()) as T
}

export async function listDevices(q?: string): Promise<Device[]> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : ''
  // Yield long-lived SSE so Chrome HTTP/1.1 (~6 conn/host) can send /devices.
  const releaseSse = holdSseForCriticalFetch()
  try {
    const resp = await fetchWithTimeout(
      `/api/v1/devices${qs}`,
      {
        headers: authHeaders(),
        // Chromium fetch priority (ignored if unsupported)
        priority: 'high',
      } as RequestInit,
      12000,
    )
    return await handleJson<Device[]>(resp)
  } finally {
    releaseSse()
  }
}

export async function getDevice(deviceKey: string): Promise<Device> {
  const resp = await fetchWithTimeout(`/api/v1/devices/${encodeURIComponent(deviceKey)}`, {
    headers: authHeaders(),
  })
  return handleJson<Device>(resp)
}

export async function registerDevice(body: DeviceCreateRequest): Promise<Device> {
  const resp = await fetchWithTimeout('/api/v1/devices', {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  })
  return handleJson<Device>(resp)
}

export interface DeviceStreamMeta {
  deviceKey: string
  configured: boolean
  streamPath: string
  whepPath: string
  status: string
}

export async function getDeviceStream(deviceKey: string): Promise<DeviceStreamMeta> {
  const resp = await fetchWithTimeout(
    `/api/v1/devices/${encodeURIComponent(deviceKey)}/stream`,
    { headers: authHeaders() },
  )
  return handleJson<DeviceStreamMeta>(resp)
}

export async function listEvents(limit = 200): Promise<FeedEvent[]> {
  // Demo console uses scope=demo so harness/load probes stay out of the operator feed (F-039).
  const resp = await fetchWithTimeout(`/api/v1/events?limit=${limit}&scope=demo`, {
    headers: authHeaders(),
  })
  const rows = await handleJson<
    Array<{
      id: number
      deviceId: string
      sourceEventId: string
      eventType: string
      occurredAt: string
      receivedAt: string
      payload: string
      publishSeq?: number
      ackedAt?: string | null
    }>
  >(resp)
  return rows.map((row) => ({
    publishSeq: row.publishSeq ?? row.id,
    eventId: row.id,
    deviceId: row.deviceId,
    sourceEventId: row.sourceEventId,
    eventType: row.eventType,
    occurredAt: row.occurredAt,
    receivedAt: row.receivedAt,
    payload: row.payload,
    businessKey: `${row.deviceId}:${row.sourceEventId}`,
    publishSeqId: String(row.publishSeq ?? row.id),
    acked: Boolean(row.ackedAt),
  }))
}

export async function ackEvent(eventId: number): Promise<void> {
  const resp = await fetchWithTimeout(`/api/v1/events/${eventId}/ack`, {
    method: 'PATCH',
    headers: jsonHeaders(),
    body: JSON.stringify({}),
  })
  if (resp.status === 401 || resp.status === 403) {
    throw new Error(`인증 필요 또는 권한 없음 (HTTP ${resp.status})`)
  }
  if (!resp.ok) {
    const text = await resp.text().catch(() => '')
    throw new Error(`ACK ${resp.status}: ${text || resp.statusText}`)
  }
}

export async function ingestEvent(body: {
  deviceId: string
  sourceEventId: string
  eventType?: string
  occurredAt?: string
  payload?: string
}): Promise<void> {
  const resp = await fetchWithTimeout('/api/v1/ingest/events', {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({
      eventType: 'ALARM',
      occurredAt: new Date().toISOString(),
      payload: '{}',
      ...body,
    }),
  })
  if (!resp.ok) {
    const text = await resp.text().catch(() => '')
    throw new Error(`ingest ${resp.status}: ${text}`)
  }
}

/** Shared with sseClient for same-origin product auth. */
export { authHeaders }

export type { EventMessage }
