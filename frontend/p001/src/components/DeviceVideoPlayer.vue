<script setup lang="ts">
import { whepStatusLabel } from '@/lib/format'
import { WhepClient, type WhepStatus } from '@/lib/whepClient'
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps<{
  streamPath: string | null | undefined
  deviceLabel?: string
  /** Stagger WHEP connect to reduce 9-way decode black frames. */
  connectDelayMs?: number
}>()

const videoEl = ref<HTMLVideoElement | null>(null)
const playStatus = ref<WhepStatus>('idle')
const playError = ref<string | null>(null)
const decodedFrames = ref(0)
const client = new WhepClient()

const mtxBase = ((import.meta.env.VITE_MEDIAMTX_BASE as string) || '/mtx').replace(/\/$/, '')
const mtxUser = import.meta.env.VITE_MEDIAMTX_USER as string | undefined
const mtxPass = import.meta.env.VITE_MEDIAMTX_PASS as string | undefined

let frameHandle: number | null = null

async function bind(): Promise<void> {
  playError.value = null
  playStatus.value = 'idle'
  decodedFrames.value = 0
  stopFrameWatch()
  await client.close()
  if (videoEl.value) videoEl.value.srcObject = null

  const path = (props.streamPath || '').trim()
  if (!path) {
    playStatus.value = 'closed'
    return
  }
  await nextTick()
  if (!videoEl.value) return

  // Production: MTX reader auth is injected by Nginx /mtx/ (not in the SPA bundle).
  const useEmbeddedMtx = Boolean((mtxUser || '').trim())
  await client.connect({
    whepUrl: `${mtxBase}/${path}/whep`,
    video: videoEl.value,
    user: useEmbeddedMtx ? mtxUser : undefined,
    pass: useEmbeddedMtx ? mtxPass : undefined,
    onStatus: (s) => {
      playStatus.value = s
      if (s === 'playing') startFrameWatch()
    },
    onError: (m) => {
      playError.value = m
    },
  })
}

function startFrameWatch(): void {
  stopFrameWatch()
  const v = videoEl.value
  if (!v) return
  if (typeof v.requestVideoFrameCallback === 'function') {
    const tick = () => {
      decodedFrames.value += 1
      frameHandle = v.requestVideoFrameCallback(tick)
    }
    frameHandle = v.requestVideoFrameCallback(tick)
  }
}

function stopFrameWatch(): void {
  const v = videoEl.value
  if (frameHandle != null && v && typeof v.cancelVideoFrameCallback === 'function') {
    v.cancelVideoFrameCallback(frameHandle)
  }
  frameHandle = null
}

let bindTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => [props.streamPath, props.connectDelayMs] as const,
  () => {
    if (bindTimer != null) clearTimeout(bindTimer)
    const delay = Math.max(0, props.connectDelayMs ?? 0)
    bindTimer = setTimeout(() => {
      void bind()
    }, delay)
  },
  { immediate: true },
)

onBeforeUnmount(async () => {
  if (bindTimer != null) clearTimeout(bindTimer)
  stopFrameWatch()
  await client.close()
  if (videoEl.value) videoEl.value.srcObject = null
})

defineExpose({
  playStatus,
  playError,
  decodedFrames,
  close: () => client.close(),
})
</script>

<template>
  <div class="player-wrap">
    <p v-if="deviceLabel" class="muted label">{{ deviceLabel }}</p>
    <template v-if="!(streamPath || '').trim()">
      <div class="placeholder muted" role="status">스트림 미설정</div>
    </template>
    <template v-else>
      <video ref="videoEl" class="player" autoplay playsinline muted />
      <p class="muted status" role="status">
        {{ whepStatusLabel(playStatus, true) }}
        <span v-if="decodedFrames"> · 디코딩 {{ decodedFrames }}프레임</span>
        <span v-if="playError"> · {{ playError }}</span>
      </p>
      <p v-if="playStatus === 'failed'" class="retry-row">
        <button type="button" class="btn" @click="bind">재시도</button>
        <span class="muted">원인: {{ playError || 'WHEP/WebRTC 실패' }}</span>
      </p>
    </template>
  </div>
</template>

<style scoped>
.player-wrap {
  width: 100%;
}
.player {
  width: 100%;
  max-height: min(42vh, 360px);
  background: #111;
  display: block;
  object-fit: contain;
}
.placeholder {
  min-height: 120px;
  display: grid;
  place-items: center;
  background: #000;
  border: 1px dashed var(--border);
}
.label {
  margin: 0 0 0.35rem;
}
.status {
  margin: 0.35rem 0 0;
  font-size: 0.85rem;
}
.retry-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0.35rem 0 0;
}
.retry-row .btn {
  font-size: 0.85rem;
  padding: 0.2rem 0.55rem;
}
</style>
