<script setup lang="ts">
import { getDeviceStream } from '@/lib/api'
import { WhepClient, type WhepStatus } from '@/lib/whepClient'
import { useDevicesStore } from '@/stores/devices'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{ deviceKey: string }>()

const store = useDevicesStore()
const device = ref<Awaited<ReturnType<typeof store.fetchOne>>>(null)
const videoEl = ref<HTMLVideoElement | null>(null)
const streamConfigured = ref(true)
const streamPath = ref('')
const whepUrl = ref('')
const playStatus = ref<WhepStatus>('idle')
const playError = ref<string | null>(null)

const client = new WhepClient()

const mtxUser = import.meta.env.VITE_MEDIAMTX_USER as string | undefined
const mtxPass = import.meta.env.VITE_MEDIAMTX_PASS as string | undefined
// Default same-origin Vite proxy (/mtx → MediaMTX HTTPS) to avoid mixed content.
const mtxBase = (
  (import.meta.env.VITE_MEDIAMTX_BASE as string | undefined) || '/mtx'
).replace(/\/$/, '')

async function bindStream(): Promise<void> {
  playError.value = null
  playStatus.value = 'idle'
  await client.close()
  if (videoEl.value) {
    videoEl.value.srcObject = null
  }

  try {
    const meta = await getDeviceStream(props.deviceKey)
    streamConfigured.value = meta.configured
    streamPath.value = meta.streamPath
    if (!meta.configured || !meta.streamPath) {
      whepUrl.value = ''
      playStatus.value = 'closed'
      return
    }
    const path = meta.whepPath.startsWith('/')
      ? meta.whepPath
      : `/${meta.whepPath}`
    whepUrl.value = `${mtxBase}${path}`
    if (!videoEl.value) {
      return
    }
    await client.connect({
      whepUrl: whepUrl.value,
      video: videoEl.value,
      user: mtxUser,
      pass: mtxPass,
      onStatus: (s) => {
        playStatus.value = s
      },
      onError: (m) => {
        playError.value = m
      },
    })
  } catch (e) {
    playError.value = String(e)
    playStatus.value = 'failed'
  }
}

onMounted(async () => {
  device.value = await store.fetchOne(props.deviceKey)
  await bindStream()
})

watch(
  () => props.deviceKey,
  async () => {
    device.value = await store.fetchOne(props.deviceKey)
    await bindStream()
  },
)

onBeforeUnmount(() => {
  void client.close()
  if (videoEl.value) {
    videoEl.value.srcObject = null
  }
})
</script>

<template>
  <section v-if="device" class="panel">
    <h2>{{ device.name }}</h2>
    <p class="muted">
      <span class="mono">{{ device.deviceKey }}</span> · {{ device.status }}
    </p>
    <p class="muted">
      위치
      {{ device.latitude == null ? '미설정' : device.latitude }},
      {{ device.longitude == null ? '미설정' : device.longitude }}
    </p>

    <h3>영상 (WebRTC / WHEP)</h3>
    <p class="muted">
      MediaMTX 경로:
      <span class="mono">{{ streamConfigured ? streamPath : '(미설정)' }}</span>
      <template v-if="whepUrl">
        · WHEP <span class="mono">{{ whepUrl }}</span>
      </template>
      · 상태 <span class="mono">{{ playStatus }}</span>
    </p>

    <div class="video-box">
      <template v-if="!streamConfigured">
        <div class="placeholder">
          <p>영상 경로 미설정</p>
          <p class="muted">
            이 장비에 <span class="mono">streamPath</span>가 없습니다. 기본 cam1으로
            연결하지 않습니다.
          </p>
        </div>
      </template>
      <template v-else>
        <video
          ref="videoEl"
          class="player"
          autoplay
          playsinline
          muted
          controls
        />
        <div v-if="playStatus === 'connecting'" class="overlay muted">연결 중…</div>
        <div v-if="playError" class="overlay warn">
          <p>연결 실패</p>
          <p class="mono">{{ playError }}</p>
        </div>
      </template>
    </div>
    <RouterLink to="/devices">← 장비 목록</RouterLink>
  </section>
  <section v-else class="panel muted">장비를 찾을 수 없습니다.</section>
</template>

<style scoped>
.video-box {
  position: relative;
  margin: 0.75rem 0 1rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  min-height: 240px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #0a0e14;
}

.player {
  width: 100%;
  max-height: 360px;
  background: #000;
}

.placeholder {
  padding: 1.5rem;
  text-align: center;
}

.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.55);
  padding: 1rem;
  text-align: center;
}

.warn {
  color: var(--warn, #f0a060);
}
</style>
