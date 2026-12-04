<script setup lang="ts">
import ConnectionBadge from '@/components/ConnectionBadge.vue'
import { DEMO_LOGIN_PATH, hasDemoAuth, logoutDemo } from '@/lib/demoAuth'
import { useEventsStore } from '@/stores/events'
import { sseStateLabel } from '@/lib/format'
import { storeToRefs } from 'pinia'
import { watch } from 'vue'
import { useRoute } from 'vue-router'

const events = useEventsStore()
const { connectionState } = storeToRefs(events)
const route = useRoute()
const isProd = import.meta.env.PROD

// Portfolio HTTPS door: require /login.html session before console (Vite dev skips).
if (isProd && !hasDemoAuth()) {
  window.location.replace(DEMO_LOGIN_PATH)
}

function onLogout(): void {
  events.stopSse()
  logoutDemo()
}

/** Prevent double SSE (watch immediate + onMounted) → cancel/Failed to fetch loop. */
let booted = false

function bootRealtime(): void {
  if (route.name === 'sse-harness') {
    return
  }
  if (booted) {
    return
  }
  booted = true
  // Wire SSE gate before parallel /devices hold (Chrome HTTP/1.1 ~6 conn/host).
  events.prepareSseGate()
  // Historical first; startSse defers while listDevices holds the gate.
  void events.loadHistorical().finally(() => {
    events.startSse()
  })
}

watch(
  () => route.name,
  (name, prev) => {
    if (name === 'sse-harness') {
      return
    }
    // First navigation / immediate: boot once. Leaving harness back to app: re-arm.
    if (prev === 'sse-harness') {
      booted = false
    }
    bootRealtime()
  },
  { immediate: true },
)
</script>

<template>
  <div
    class="shell"
    :class="{ wide: route.name === 'console' || route.name === 'video-wall' || route.name === 'map' }"
  >
    <div class="demo-banner" role="status">
      포트폴리오 시연 · 가상 장비 · 합성 영상 · 실제 고객사 운영 서비스 아님
    </div>
    <header class="topbar">
      <div class="brand">Smart Control Hub · 관제 콘솔</div>
      <nav class="nav" aria-label="운영 관제">
        <RouterLink to="/">통합 관제</RouterLink>
        <RouterLink to="/devices">장비</RouterLink>
        <RouterLink to="/video">영상</RouterLink>
        <RouterLink to="/alarms">알람</RouterLink>
        <RouterLink to="/audit">감사</RouterLink>
      </nav>
      <nav class="nav tech" aria-label="기술 검증">
        <RouterLink to="/tech">기술 검증</RouterLink>
      </nav>
      <div class="conn" :title="connectionState">
        <ConnectionBadge />
        <span class="muted sse-label">{{ sseStateLabel(connectionState) }}</span>
        <button v-if="isProd" type="button" class="btn logout" @click="onLogout">
          로그아웃
        </button>
      </div>
    </header>
    <RouterView />
  </div>
</template>
