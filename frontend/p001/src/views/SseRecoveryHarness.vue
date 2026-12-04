<script setup lang="ts">
/**
 * D-020 measurement harness — uses product sseClient + events Pinia store only.
 * Playwright / 수동 검증: window.__p001D020
 */
import { useEventsStore } from '@/stores/events'
import { storeToRefs } from 'pinia'
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const events = useEventsStore()
const { d020Probe, connectionState, lastPublishSeqId, devicePrefixFilter } =
  storeToRefs(events)

const queryLastId = computed(() => {
  const raw = route.query.lastEventId
  return typeof raw === 'string' ? raw : ''
})

const queryPrefix = computed(() => {
  const raw = route.query.devicePrefix
  return typeof raw === 'string' ? raw : ''
})

function refreshProbeOnWindow(): void {
  events.exposeD020OnWindow()
}

watch(d020Probe, refreshProbeOnWindow, { deep: true })

onMounted(() => {
  events.resetMeasurement()
  events.startSse({
    initialLastEventId: queryLastId.value || undefined,
    devicePrefix: queryPrefix.value || undefined,
  })
  refreshProbeOnWindow()
})

function reconnect() {
  events.reconnectWithStoredLastId()
}

function disconnect() {
  events.stopSse()
}

function connectFresh() {
  events.startSse({
    initialLastEventId: lastPublishSeqId.value ?? queryLastId.value ?? undefined,
    devicePrefix: queryPrefix.value || devicePrefixFilter.value || undefined,
  })
}
</script>

<template>
  <section class="panel">
    <h2>D-020 SSE 복구 하네스</h2>
    <p class="muted">
      제품 경로: <code class="mono">src/lib/sseClient.ts</code> +
      <code class="mono">stores/events.ts</code>. 별도 테스트용 SSE 구현 없음.
    </p>
    <p class="muted">
      쿼리: <span class="mono">lastEventId</span>,
      <span class="mono">devicePrefix</span> (예: <span class="mono">e2e-123:</span>)
    </p>

    <div class="actions">
      <button type="button" class="btn" @click="disconnect">연결 끊기</button>
      <button type="button" class="btn primary" @click="reconnect">Last-Event-ID 재연결</button>
      <button type="button" class="btn" @click="connectFresh">SSE 다시 시작</button>
      <button type="button" class="btn danger" @click="events.resetMeasurement()">
        집계 초기화
      </button>
    </div>

    <dl class="stats">
      <div>
        <dt>연결 상태</dt>
        <dd class="mono">{{ connectionState }}</dd>
      </div>
      <div>
        <dt>Last-Event-ID</dt>
        <dd class="mono">{{ lastPublishSeqId ?? '—' }}</dd>
      </div>
      <div>
        <dt>고유 이벤트</dt>
        <dd class="mono">{{ d020Probe.uniqueCount }}</dd>
      </div>
      <div>
        <dt>UI 중복 처리</dt>
        <dd class="mono">{{ d020Probe.uiDuplicateBusinessCount }}</dd>
      </div>
      <div>
        <dt>wire 재전송</dt>
        <dd class="mono">{{ d020Probe.wireRedeliveries.length }}</dd>
      </div>
      <div>
        <dt>businessHandled</dt>
        <dd class="mono">{{ d020Probe.businessHandled.length }}</dd>
      </div>
    </dl>

    <h3>window.__p001D020 (측정용)</h3>
    <pre class="log mono">{{ JSON.stringify(d020Probe, null, 2) }}</pre>

    <p class="muted">
      시나리오: ① 하네스에서 SSE 수집 → ② 30초 단절(연결 끊기 + ingest) → ③
      <span class="mono">lastEventId</span>로 재연결 또는 자동 재연결 → 누락 0 / UI dup 0 확인.
    </p>
  </section>
</template>

<style scoped>
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1rem 0;
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 0.75rem;
  margin: 0 0 1rem;
}

.stats div {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.5rem 0.65rem;
}

.stats dt {
  font-size: 0.75rem;
  color: var(--muted);
  margin: 0;
}

.stats dd {
  margin: 0.25rem 0 0;
  font-size: 1rem;
}

.log {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.75rem;
  max-height: 280px;
  overflow: auto;
  font-size: 0.8rem;
}
</style>