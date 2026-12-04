<script setup lang="ts">
/**
 * Unified operations console — reuses listDevices, events store, OpenLayers, WHEP.
 */
import DeviceVideoPlayer from '@/components/DeviceVideoPlayer.vue'
import { listDevices } from '@/lib/api'
import { alarmSummary, formatKstShort, registrationLabel, sseStateLabel } from '@/lib/format'
import {
  buildMarkerStyles,
  cameraIdFromDevice,
  markerVisual,
} from '@/lib/markerStyle'
import { useEventsStore } from '@/stores/events'
import type { Device } from '@/types/devices'
import Feature from 'ol/Feature'
import Map from 'ol/Map'
import View from 'ol/View'
import { Point } from 'ol/geom'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import 'ol/ol.css'
import { fromLonLat } from 'ol/proj'
import OSM from 'ol/source/OSM'
import VectorSource from 'ol/source/Vector'
import { storeToRefs } from 'pinia'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const events = useEventsStore()
const { feed, connectionState, unackedCount, errors } = storeToRefs(events)

const mapEl = ref<HTMLDivElement | null>(null)
const devices = ref<Device[]>([])
const loadState = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const loadError = ref<string | null>(null)
const mapError = ref<string | null>(null)
const selectedKey = ref<string | null>(null)
const selected = ref<Device | null>(null)
const ackBusy = ref<string | null>(null)
const focusEventKey = ref<string | null>(null)
const shellReady = ref(true)
const videoExpanded = ref(false)

let map: Map | null = null
let vectorSource: VectorSource | null = null

const plotted = computed(() =>
  devices.value.filter((d) => d.hasCoordinates && d.latitude != null && d.longitude != null),
)
const unplotted = computed(() => devices.value.filter((d) => !d.hasCoordinates))
const streamConfigured = computed(
  () => devices.value.filter((d) => (d.streamPath || '').trim()).length,
)
const recentUnacked = computed(() => feed.value.filter((e) => !e.acked).slice(0, 12))

function hasUnackedAlarm(d: Device): boolean {
  // ACK clears 미확인 only — does not mean risk cleared / device healthy.
  return feed.value.some((e) => e.deviceId === d.deviceKey && !e.acked)
}

function effectiveStatus(d: Device): string {
  return markerVisual(d.status, hasUnackedAlarm(d))
}

function rebuildMarkers(): void {
  if (!vectorSource) return
  vectorSource.clear()
  for (const d of plotted.value) {
    const active = selectedKey.value === d.deviceKey
    const visual = markerVisual(d.status, hasUnackedAlarm(d))
    const cam = cameraIdFromDevice(d)
    const f = new Feature({
      geometry: new Point(fromLonLat([d.longitude as number, d.latitude as number])),
      deviceKey: d.deviceKey,
      status: d.status,
      visual,
      selected: active,
      cameraId: cam,
    })
    f.setStyle(buildMarkerStyles({ visual, active, cameraId: cam }))
    vectorSource.addFeature(f)
  }
  exposeActiveProbe()
}

function exposeActiveProbe(): void {
  const w = window as Window & {
    __p005ConsoleActive?: {
      selectedKey: string | null
      focusEventKey: string | null
      activeFeatureCount: number
      activeCameraIds: string[]
    }
  }
  const active = (vectorSource?.getFeatures() || []).filter((f) => f.get('selected'))
  w.__p005ConsoleActive = {
    selectedKey: selectedKey.value,
    focusEventKey: focusEventKey.value,
    activeFeatureCount: active.length,
    activeCameraIds: active.map((f) => String(f.get('cameraId') || '')),
  }
}

async function refreshDevices(attempt = 1): Promise<void> {
  loadState.value = 'loading'
  loadError.value = null
  try {
    // listDevices() yields SSE for the Chrome HTTP/1.1 connection slot.
    const rows = await listDevices()
    devices.value = rows.map((d) => ({
      ...d,
      hasCoordinates: d.hasCoordinates ?? (d.latitude != null && d.longitude != null),
    }))
    loadState.value = 'ready'
    rebuildMarkers()
    if (plotted.value.length && map) {
      const first = plotted.value[0]
      map.getView().animate({
        center: fromLonLat([first.longitude as number, first.latitude as number]),
        zoom: 12,
        duration: 400,
      })
    }
  } catch (e) {
    const msg = String(e)
    if (attempt < 3 && /시간 초과|Failed to fetch|network/i.test(msg)) {
      await new Promise((r) => setTimeout(r, 250 * attempt))
      return refreshDevices(attempt + 1)
    }
    loadState.value = 'error'
    loadError.value = msg
  }
}

async function selectDevice(key: string, opts?: { fromAlarm?: boolean }): Promise<void> {
  if (!opts?.fromAlarm) {
    focusEventKey.value = null
  }
  selectedKey.value = key
  selected.value = devices.value.find((d) => d.deviceKey === key) ?? null
  rebuildMarkers()
  const d = selected.value
  if (d?.hasCoordinates && d.latitude != null && d.longitude != null && map) {
    map.getView().animate({
      center: fromLonLat([d.longitude, d.latitude]),
      zoom: 14,
      duration: 350,
    })
  }
  await nextTick()
  exposeActiveProbe()
}

async function selectAlarm(businessKey: string): Promise<void> {
  focusEventKey.value = businessKey
  const ev = feed.value.find((e) => e.businessKey === businessKey)
  if (!ev) return
  await selectDevice(ev.deviceId, { fromAlarm: true })
}

async function onAck(businessKey: string): Promise<void> {
  ackBusy.value = businessKey
  try {
    await events.acknowledge(businessKey)
  } finally {
    ackBusy.value = null
  }
}

onMounted(() => {
  shellReady.value = true
  // Start devices BEFORE OpenLayers so summary wins the connection slot vs SSE.
  const devicesPromise = refreshDevices()
  try {
    vectorSource = new VectorSource()
    map = new Map({
      target: mapEl.value!,
      layers: [
        new TileLayer({
          source: new OSM({
            url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            crossOrigin: 'anonymous',
          }),
        }),
        new VectorLayer({ source: vectorSource }),
      ],
      view: new View({
        center: fromLonLat([126.978, 37.5665]),
        zoom: 11,
      }),
    })
    map.on('singleclick', (evt) => {
      const hit = map!.forEachFeatureAtPixel(evt.pixel, (f) => f)
      const key = hit?.get('deviceKey') as string | undefined
      if (key) void selectDevice(key) // clears focusEventKey (map path)
    })
  } catch (e) {
    mapError.value = String(e)
  }
  void devicesPromise.then(() => {
    rebuildMarkers()
    const qDevice = typeof route.query.device === 'string' ? route.query.device : ''
    if (qDevice) void selectDevice(qDevice)
  })
})

watch(
  () => route.query.device,
  (key) => {
    if (typeof key === 'string' && key) void selectDevice(key)
  },
)

watch(
  () => feed.value.map((e) => `${e.deviceId}:${e.acked}`).join('|'),
  () => rebuildMarkers(), // preserves selectedKey Active through SSE / ACK
)

watch(
  () => [selectedKey.value, focusEventKey.value] as const,
  () => exposeActiveProbe(),
)

onBeforeUnmount(() => {
  map?.setTarget(undefined)
  map = null
  delete (window as Window & { __p005ConsoleActive?: unknown }).__p005ConsoleActive
})
</script>

<template>
  <section class="console">
    <header class="summary panel">
      <div>
        <h2>통합 관제</h2>
        <p class="muted">알람 선택 → 지도 → 영상 → 확인 처리 → 감사</p>
      </div>
      <div class="stats" role="group" aria-label="요약">
        <div class="stat">
          <span class="num">{{ loadState === 'ready' ? devices.length : '—' }}</span>
          <span class="lbl">등록 장비</span>
        </div>
        <div class="stat">
          <span class="num">{{ loadState === 'ready' ? plotted.length : '—' }}</span>
          <span class="lbl">지도 표시</span>
        </div>
        <div class="stat">
          <span class="num">{{ loadState === 'ready' ? unplotted.length : '—' }}</span>
          <span class="lbl">좌표 미등록</span>
        </div>
        <div class="stat">
          <span class="num">{{ loadState === 'ready' ? streamConfigured : '—' }}</span>
          <span class="lbl">영상 설정</span>
        </div>
        <div class="stat accent">
          <span class="num">{{ unackedCount }}</span>
          <span class="lbl">미확인 알람</span>
        </div>
        <div class="stat">
          <span class="num">{{ sseStateLabel(connectionState) }}</span>
          <span class="lbl">실시간 연결</span>
        </div>
      </div>
    </header>

    <p v-if="loadState === 'loading'" class="muted panel" role="status">장비 목록 불러오는 중… (최대 수 초)</p>
    <p v-else-if="loadState === 'error'" class="panel" style="color: var(--danger)" role="alert">
      장비 조회 실패: {{ loadError }}
      <button type="button" class="btn" @click="() => refreshDevices(1)">다시 시도</button>
    </p>
    <p
      v-else-if="loadState === 'ready' && !devices.length"
      class="muted panel"
      role="status"
    >
      등록된 장비가 없습니다. (연결은 {{ sseStateLabel(connectionState) }})
    </p>
    <p v-if="mapError" class="panel" style="color: var(--warn)" role="status">
      지도 초기화 실패 — 알람·요약은 계속 사용 가능. {{ mapError }}
    </p>

    <div v-if="shellReady" class="grid">
      <aside class="panel alarms">
        <h3>최근 미확인 알람</h3>
        <ul v-if="errors.length" class="mono warn-list">
          <li v-for="(e, i) in errors.slice(-3)" :key="i">{{ e }}</li>
        </ul>
        <ul class="alarm-list">
          <li
            v-for="ev in recentUnacked"
            :key="ev.businessKey"
            :class="{ active: focusEventKey === ev.businessKey }"
          >
            <button type="button" class="alarm-btn" @click="selectAlarm(ev.businessKey)">
              <strong>{{ alarmSummary(ev.payload, ev.eventType) }}</strong>
              <span class="muted">{{ ev.deviceId }} · {{ formatKstShort(ev.occurredAt) }}</span>
            </button>
            <button
              type="button"
              class="btn"
              :disabled="ackBusy === ev.businessKey"
              @click="onAck(ev.businessKey)"
            >
              확인 처리
            </button>
          </li>
          <li v-if="!recentUnacked.length" class="muted">미확인 알람이 없습니다.</li>
        </ul>
      </aside>

      <div class="map-pane panel">
        <div ref="mapEl" class="map" role="application" aria-label="장비 지도" />
        <ul class="legend muted" aria-label="지도 범례">
          <li><span class="swatch" style="background:#e11d48" />미확인 알람</li>
          <li><span class="swatch" style="background:#f97316" />장비 ALARM (ACK≠해소)</li>
          <li><span class="swatch" style="background:#16a34a" />온라인</li>
          <li><span class="swatch" style="background:#3b82f6" />등록됨(REGISTERED≠정상동작)</li>
          <li><span class="swatch" style="background:#a1a1aa" />오프라인/오류</li>
        </ul>
        <p class="muted osm">
          ©
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
            OpenStreetMap
          </a>
          · 표시 {{ plotted.length }} / 전체 {{ devices.length }}
          <span v-if="connectionState !== 'connected'">
            · SSE {{ sseStateLabel(connectionState) }} (화면 사용 가능)
          </span>
        </p>
      </div>

      <aside class="panel detail">
        <h3>선택 장비 영상</h3>
        <template v-if="selected">
          <p>
            <strong>{{ selected.name }}</strong>
          </p>
          <p class="muted mono">
            {{ selected.deviceKey }} · {{ registrationLabel(effectiveStatus(selected)) }}
          </p>
          <p
            v-if="(selected.streamPath || '').trim() === 'cam1' && selected.deviceKey !== 'ops-01'"
            class="muted"
          >
            공유 시연 소스(cam1) — 대표 9채널과 동일 lavfi가 아닐 수 있음
          </p>
          <div class="video-box" :class="{ expanded: videoExpanded }">
            <DeviceVideoPlayer
              :stream-path="selected.streamPath"
              :device-label="selected.name"
            />
          </div>
          <button type="button" class="btn" @click="videoExpanded = !videoExpanded">
            {{ videoExpanded ? '영상 축소' : '영상 확대' }}
          </button>
          <p class="muted ack-hint">「확인 처리」는 수신 인지이며 장애 해결이 아닙니다.</p>
          <RouterLink class="btn" :to="`/devices/${selected.deviceKey}`">장비 상세</RouterLink>
          <RouterLink class="btn" to="/audit">감사 로그</RouterLink>
        </template>
        <p v-else class="muted">알람 또는 지도에서 장비를 선택하세요.</p>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.console {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.summary {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
}
.summary h2 {
  margin: 0 0 0.25rem;
}
.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.stat {
  min-width: 5.5rem;
  padding: 0.35rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
}
.stat.accent {
  border-color: var(--danger);
}
.stat .num {
  display: block;
  font-weight: 700;
  font-size: 1.1rem;
}
.stat .lbl {
  font-size: 0.75rem;
  color: var(--muted);
}
.grid {
  display: grid;
  grid-template-columns: minmax(240px, 300px) minmax(0, 1.35fr) minmax(280px, 360px);
  gap: 0.75rem;
  min-height: calc(100vh - 220px);
}
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  list-style: none;
  padding: 0.35rem 0 0;
  margin: 0;
  font-size: 0.78rem;
}
.legend .swatch {
  display: inline-block;
  width: 0.7rem;
  height: 0.7rem;
  border-radius: 50%;
  margin-right: 0.25rem;
  vertical-align: -1px;
}
.video-box.expanded :deep(.player) {
  max-height: 420px;
}
.ack-hint {
  font-size: 0.8rem;
  margin: 0.4rem 0;
}
@media (max-width: 1100px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
.map {
  min-height: 420px;
  height: 100%;
  border-radius: 6px;
  background: #0b1220;
}
.map-pane {
  display: flex;
  flex-direction: column;
  min-height: 480px;
}
.osm {
  margin: 0.4rem 0 0;
  font-size: 0.8rem;
}
.alarm-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.alarm-list li {
  display: flex;
  gap: 0.4rem;
  align-items: flex-start;
  padding: 0.45rem 0;
  border-bottom: 1px solid var(--border);
}
.alarm-list li.active {
  background: rgba(61, 139, 253, 0.12);
}
.alarm-btn {
  flex: 1;
  text-align: left;
  background: transparent;
  border: 0;
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0;
}
.warn-list {
  color: var(--warn);
  padding-left: 1.1rem;
}
.detail .btn {
  margin: 0.35rem 0.35rem 0 0;
  display: inline-block;
}
</style>
