/**
 * Minimal WHEP (WebRTC-HTTP Egress Protocol) receiver — reuses POC-01 player pattern.
 */

export type WhepStatus = 'idle' | 'connecting' | 'playing' | 'failed' | 'closed'

export interface WhepConnectOptions {
  whepUrl: string
  video: HTMLVideoElement
  user?: string
  pass?: string
  onStatus?: (status: WhepStatus) => void
  onError?: (message: string) => void
}

/** Test/harness hook: live PeerConnections created by WhepClient (Track C). */
export type SchPcRegistry = {
  active: Set<RTCPeerConnection>
  opened: number
  closed: number
}

function pcRegistry(): SchPcRegistry {
  const w = window as Window & { __schPcRegistry?: SchPcRegistry }
  if (!w.__schPcRegistry) {
    w.__schPcRegistry = { active: new Set(), opened: 0, closed: 0 }
  }
  return w.__schPcRegistry
}

export class WhepClient {
  private pc: RTCPeerConnection | null = null
  private closed = false
  private status: WhepStatus = 'idle'

  async connect(options: WhepConnectOptions): Promise<void> {
    await this.close()
    this.closed = false
    this.setStatus('connecting', options.onStatus)

    const pc = new RTCPeerConnection({ iceServers: [] })
    this.pc = pc
    const reg = pcRegistry()
    reg.active.add(pc)
    reg.opened += 1
    pc.addTransceiver('video', { direction: 'recvonly' })
    pc.addTransceiver('audio', { direction: 'recvonly' })

    pc.ontrack = (ev) => {
      if (ev.streams[0]) {
        options.video.srcObject = ev.streams[0]
      }
    }

    pc.onconnectionstatechange = () => {
      if (this.closed) {
        return
      }
      if (pc.connectionState === 'connected') {
        this.setStatus('playing', options.onStatus)
      } else if (
        pc.connectionState === 'failed' ||
        pc.connectionState === 'disconnected'
      ) {
        const msg = `WebRTC ${pc.connectionState}`
        options.onError?.(msg)
        this.setStatus('failed', options.onStatus)
      }
    }

    try {
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      await waitIceGathering(pc, 2000)

      const headers: Record<string, string> = {
        'Content-Type': 'application/sdp',
      }
      if (options.user) {
        headers.Authorization =
          'Basic ' + btoa(`${options.user}:${options.pass ?? ''}`)
      }

      const res = await fetch(options.whepUrl, {
        method: 'POST',
        headers,
        body: pc.localDescription?.sdp ?? '',
      })
      if (!res.ok) {
        const msg = `WHEP HTTP ${res.status}`
        options.onError?.(msg)
        this.setStatus('failed', options.onStatus)
        await this.close()
        return
      }
      const answer = await res.text()
      await pc.setRemoteDescription({ type: 'answer', sdp: answer })
    } catch (e) {
      const msg = String(e)
      options.onError?.(msg)
      this.setStatus('failed', options.onStatus)
      await this.close()
    }
  }

  async close(): Promise<void> {
    this.closed = true
    const pc = this.pc
    this.pc = null
    if (pc) {
      const reg = pcRegistry()
      if (reg.active.delete(pc)) {
        reg.closed += 1
      }
      pc.getReceivers().forEach((r) => r.track?.stop())
      pc.close()
    }
    this.status = 'closed'
  }

  getStatus(): WhepStatus {
    return this.status
  }

  private setStatus(
    next: WhepStatus,
    onStatus?: (status: WhepStatus) => void,
  ): void {
    this.status = next
    onStatus?.(next)
  }
}

function waitIceGathering(pc: RTCPeerConnection, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') {
      resolve()
      return
    }
    const done = () => {
      pc.removeEventListener('icegatheringstatechange', onChange)
      resolve()
    }
    const onChange = () => {
      if (pc.iceGatheringState === 'complete') {
        done()
      }
    }
    pc.addEventListener('icegatheringstatechange', onChange)
    setTimeout(done, timeoutMs)
  })
}
