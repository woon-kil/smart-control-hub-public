export interface EventMessage {
  publishSeq: number
  eventId: number
  deviceId: string
  sourceEventId: string
  eventType: string
  occurredAt: string
  receivedAt: string
  payload: string
}

export interface FeedEvent extends EventMessage {
  businessKey: string
  publishSeqId: string
  acked?: boolean
}

export type SseConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'closed'