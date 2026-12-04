/**
 * Chrome HTTP/1.1 allows ~6 connections per host. A long-lived SSE fetch
 * can starve same-origin REST (/devices) until the stream releases a slot.
 * Critical REST calls hold the gate: pause SSE, then resume when holds hit 0.
 */

type GateHandlers = {
  onHold: () => void
  onReleaseEmpty: () => void
}

let handlers: GateHandlers | null = null
let holdCount = 0

export function configureSseGate(next: GateHandlers): void {
  handlers = next
}

export function holdSseForCriticalFetch(): () => void {
  holdCount += 1
  handlers?.onHold()
  let released = false
  return () => {
    if (released) {
      return
    }
    released = true
    holdCount = Math.max(0, holdCount - 1)
    if (holdCount === 0) {
      handlers?.onReleaseEmpty()
    }
  }
}

export function isSseHeld(): boolean {
  return holdCount > 0
}
