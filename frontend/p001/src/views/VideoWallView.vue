<script setup lang="ts">
/**
 * 1/4/9 multi-view — reuses WhepClient pattern from POC-03 + DeviceVideoPlayer.
 * Cleans up PeerConnections on layout change and leave.
 */
import DeviceVideoPlayer from '@/components/DeviceVideoPlayer.vue'
import { listDevices } from '@/lib/api'
import type { Device } from '@/types/devices'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const layout = ref<1 | 4 | 9>(4)
const devices = ref<Device[]>([])
const loadState = ref<'loading' | 'ready' | 'error'>('loading')
const loadError = ref<string | null>(null)
const playerKeys = ref(0)

/** Prefer distinct hero cams (cam1–cam9 mapping) before shared cam1 fillers. */
const HERO_ORDER = [
  'ops-01',
  'ops-05',
  'ops-15',
  'ops-25',
  'ops-02',
  'ops-03',
  'ops-04',
  'ops-06',
  'ops-08',
]

const slots = computed(() => {
  const withStream = devices.value.filter((d) => (d.streamPath || '').trim())
  const rank = (d: Device) => {
    const i = HERO_ORDER.indexOf(d.deviceKey)
    return i >= 0 ? i : 100 + withStream.indexOf(d)
  }
  return [...withStream].sort((a, b) => rank(a) - rank(b)).slice(0, layout.value)
})

const gridClass = computed(() => `grid-${layout.value}`)

async function refresh(): Promise<void> {
  loadState.value = 'loading'
  loadError.value = null
  try {
    devices.value = await listDevices()
    loadState.value = 'ready'
  } catch (e) {
    loadState.value = 'error'
    loadError.value = String(e)
  }
}

function setLayout(n: 1 | 4 | 9): void {
  // Force remount so each DeviceVideoPlayer closes PC before new layout binds.
  layout.value = n
  playerKeys.value += 1
}

watch(layout, () => {
  playerKeys.value += 1
})

onMounted(() => {
  void refresh()
})

onBeforeUnmount(() => {
  playerKeys.value += 1
})
</script>

<template>
  <section class="panel wall">
    <header class="head">
      <div>
        <h2>영상 관제</h2>
        <p class="muted">
          POC-03 분할 패턴 재사용 · 실제 장비 streamPath · 레이아웃 변경 시 WebRTC 정리
        </p>
        <p class="muted">
          실측 한계: 기존 480×270@15fps 9채널 결과를 고해상도 운영 성능으로 확대 해석하지 않음.
        </p>
      </div>
      <div class="controls" role="group" aria-label="분할">
        <button type="button" class="btn" :class="{ primary: layout === 1 }" @click="setLayout(1)">
          1분할
        </button>
        <button type="button" class="btn" :class="{ primary: layout === 4 }" @click="setLayout(4)">
          4분할
        </button>
        <button type="button" class="btn" :class="{ primary: layout === 9 }" @click="setLayout(9)">
          9분할
        </button>
        <button type="button" class="btn" @click="refresh">새로고침</button>
      </div>
    </header>

    <p v-if="loadState === 'loading'" class="muted" role="status">장비 불러오는 중…</p>
    <p v-else-if="loadState === 'error'" style="color: var(--danger)" role="alert">
      {{ loadError }}
    </p>
    <p v-else-if="!slots.length" class="muted" role="status">
      스트림이 설정된 장비가 없습니다. (등록 {{ devices.length }}건)
    </p>

    <div v-else :key="playerKeys" class="grid" :class="gridClass">
      <div v-for="(d, idx) in slots" :key="`${playerKeys}-${d.deviceKey}`" class="cell">
        <DeviceVideoPlayer
          :stream-path="d.streamPath"
          :device-label="d.name"
          :connect-delay-ms="layout >= 9 ? idx * 180 : idx * 60"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}
.head h2 {
  margin: 0 0 0.25rem;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.grid {
  display: grid;
  gap: 0.5rem;
}
.grid-1 {
  grid-template-columns: 1fr;
}
.grid-4 {
  grid-template-columns: 1fr 1fr;
}
.grid-9 {
  grid-template-columns: 1fr 1fr 1fr;
}
.cell {
  background: #0a0e14;
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.25rem;
  min-height: 120px;
}
.grid-9 {
  /* Keep all 9 tiles in first viewport so browsers keep decoding (off-screen → black). */
  gap: 0.35rem;
}
.grid-9 .cell {
  min-height: 0;
}
.wall :deep(.player) {
  max-height: min(28vh, 220px);
}
.grid-9 :deep(.player) {
  max-height: min(22vh, 180px);
}
.grid-9 :deep(.label),
.grid-9 :deep(.status) {
  font-size: 0.75rem;
  margin: 0.15rem 0;
}
</style>
