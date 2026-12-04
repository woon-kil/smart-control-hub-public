<script setup lang="ts">
/**
 * P-002 / P-005-MAP-UX-01 map console — OpenLayers + OSM tiles.
 * Sources: https://openlayers.org/doc/quickstart.html
 * OSM tile policy: https://operations.osmfoundation.org/policies/tiles/
 */
import DeviceVideoPlayer from '@/components/DeviceVideoPlayer.vue'
import { getDevice, listDevices } from '@/lib/api'
import { alarmSummary, registrationLabel } from '@/lib/format'
import {
  buildMarkerStyles,
  cameraIdFromDevice,
  markerVisual as markerVisualOf,
  type MarkerVisual,
  visualColor,
} from '@/lib/markerStyle'
import { useEventsStore } from '@/stores/events'
import type { Device } from '@/types/devices'
import type { FeedEvent } from '@/types/events'
import Feature from 'ol/Feature'
import Map from 'ol/Map'
import View from 'ol/View'
import { boundingExtent } from 'ol/extent'
import { Point } from 'ol/geom'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import 'ol/ol.css'
import { fromLonLat } from 'ol/proj'
import OSM from 'ol/source/OSM'
import VectorSource from 'ol/source/Vector'
import type { Style } from 'ol/style'
import { containsCoordinate } from 'ol/extent'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const events = useEventsStore()

const mapEl = ref<HTMLDivElement | null>(null)
const search = ref('')
const tileError = ref<string | null>(null)
const devices = ref<Device[]>([])
const loadState = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const loadError = ref<string | null>(null)
const selectedKey = ref<string | null>(null)
const selected = ref<Device | null>(null)
const panelOpen = ref(false)
const panelExpanded = ref(false)
const playerRef = ref<{ close: () => Promise<void>; decodedFrames?: number } | null>(
  null,
)

let map: Map | null = null
let vectorSource: VectorSource | null = null
let didFit = false

const plotted = computed(() =>
  devices.value.filter((d) => d.hasCoordinates && d.latitude != null && d.longitude != null),
)
const unplotted = computed(() => devices.value.filter((d) => !d.hasCoordinates))

/**
 * Marker/list visual — ACK = 담당자 확인, 위험 해소 아님.
 * Active(청록 링)는 selectedKey로 독립 관리. Styles: shared markerStyle.ts
 */
function hasUnackedAlarm(d: Device): boolean {
  return events.feed.some((e) => e.deviceId === d.deviceKey && !e.acked)
}

function latestUnacked(d: Device): FeedEvent | undefined {
  return events.feed.find((e) => e.deviceId === d.deviceKey && !e.acked)
}

function markerVisual(d: Device): MarkerVisual {
  return markerVisualOf(d.status, hasUnackedAlarm(d))
}

function visualLabel(d: Device): string {
  const v = markerVisual(d)
  if (v === 'UNACKED') return '미확인 알람'
  if (v === 'STATUS_ALARM') return '장비상태 ALARM'
  if (!d.hasCoordinates) return '좌표 미등록'
  return registrationLabel(d.status)
}

function alarmTypeLabel(d: Device): string {
  const ev = latestUnacked(d)
  if (!ev) {
    if ((d.status || '').toUpperCase() === 'ALARM') {
      return '장비상태 ALARM (미확인 아님 · ACK≠해소)'
    }
    return '—'
  }
  return alarmSummary(ev.payload, ev.eventType || 'ALARM')
}

function cameraId(d: Device): string {
  return cameraIdFromDevice(d)
}

function markerStyles(d: Device): Style[] {
  return buildMarkerStyles({
    visual: markerVisual(d),
    active: selectedKey.value === d.deviceKey,
    cameraId: cameraId(d),
  })
}

function rebuildMarkers(): void {
  if (!vectorSource) return
  vectorSource.clear()
  for (const d of plotted.value) {
    const active = selectedKey.value === d.deviceKey
    const f = new Feature({
      geometry: new Point(fromLonLat([d.longitude as number, d.latitude as number])),
      deviceKey: d.deviceKey,
      visual: markerVisual(d),
      selected: active,
      cameraId: cameraId(d),
    })
    f.setStyle(markerStyles(d))
    vectorSource.addFeature(f)
  }
  if (!didFit && plotted.value.length) {
    fitToDevices()
    didFit = true
  }
}

function ensureSelectedInView(): void {
  if (!map || !selected.value?.hasCoordinates) return
  if (selected.value.latitude == null || selected.value.longitude == null) return
  const coord = fromLonLat([
    selected.value.longitude as number,
    selected.value.latitude as number,
  ])
  const size = map.getSize()
  if (!size) return
  const extent = map.getView().calculateExtent(size)
  if (!containsCoordinate(extent, coord)) {
    map.getView().animate({ center: coord, duration: 280 })
  }
}

function fitToDevices(): void {
  if (!map || !plotted.value.length) return
  const coords = plotted.value.map((d) =>
    fromLonLat([d.longitude as number, d.latitude as number]),
  )
  const extent = boundingExtent(coords)
  map.getView().fit(extent, {
    padding: [48, 48, 48, 48],
    maxZoom: 15,
    duration: 250,
  })
}

async function refreshDevices(): Promise<void> {
  loadState.value = 'loading'
  loadError.value = null
  try {
    devices.value = await listDevices(search.value.trim() || undefined)
    devices.value = devices.value.map((d) => ({
      ...d,
      hasCoordinates:
        d.hasCoordinates ?? (d.latitude != null && d.longitude != null),
    }))
    loadState.value = 'ready'
    rebuildMarkers()
  } catch (e) {
    loadState.value = 'error'
    loadError.value = String(e)
  }
}

async function selectDevice(key: string): Promise<void> {
  selectedKey.value = key
  panelOpen.value = true
  panelExpanded.value = false
  rebuildMarkers()
  // Close previous WHEP before binding a new selection (DeviceVideoPlayer watch also closes).
  if (playerRef.value) {
    try {
      await playerRef.value.close()
    } catch {
      /* ignore */
    }
  }
  selected.value = await getDevice(key)
  await nextTick()
  rebuildMarkers()
  ensureSelectedInView()
}

async function closePanel(): Promise<void> {
  panelOpen.value = false
  panelExpanded.value = false
  selectedKey.value = null
  selected.value = null
  rebuildMarkers()
  if (playerRef.value) {
    await playerRef.value.close()
  }
}

const unackedDeviceCount = computed(() => {
  const keys = new Set(
    events.feed.filter((e) => !e.acked).map((e) => e.deviceId),
  )
  return devices.value.filter((d) => keys.has(d.deviceKey)).length
})

onMounted(async () => {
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
      zoom: 12,
    }),
  })
  const base = map.getLayers().item(0) as TileLayer<OSM>
  base.getSource()?.on('tileloaderror', () => {
    tileError.value =
      '지도 타일 로딩 실패 (OSM). 네트워크·Referer 정책을 확인하세요.'
  })
  map.on('singleclick', (evt) => {
    const hit = map!.forEachFeatureAtPixel(evt.pixel, (f) => f)
    const key = hit?.get('deviceKey') as string | undefined
    if (key) void selectDevice(key)
  })
  await refreshDevices()
})

watch(
  () => events.feed.map((e) => `${e.deviceId}:${e.acked}`).join('|'),
  () => rebuildMarkers(), // preserves selectedKey Active through SSE refresh
)

watch(selectedKey, () => {
  rebuildMarkers()
  exposeActiveProbe()
})

function exposeActiveProbe(): void {
  const w = window as Window & {
    __p005MapActive?: {
      selectedKey: string | null
      activeFeatureCount: number
      activeCameraIds: string[]
      panelOpen: boolean
    }
  }
  const active = (vectorSource?.getFeatures() || []).filter((f) => f.get('selected'))
  w.__p005MapActive = {
    selectedKey: selectedKey.value,
    activeFeatureCount: active.length,
    activeCameraIds: active.map((f) => String(f.get('cameraId') || '')),
    panelOpen: panelOpen.value,
  }
}

watch(
  () => [selectedKey.value, panelOpen.value, plotted.value.length] as const,
  () => exposeActiveProbe(),
)

onBeforeUnmount(async () => {
  if (playerRef.value) {
    await playerRef.value.close()
  }
  map?.setTarget(undefined)
  map = null
  delete (window as Window & { __p005MapActive?: unknown }).__p005MapActive
})
</script>

<template>
  <section class="map-layout">
    <aside class="side panel">
      <div class="side-head">
        <h2>지도 관제</h2>
        <p class="muted">
          OpenLayers + OSM ·
          <template v-if="loadState === 'loading'">장비 불러오는 중…</template>
          <template v-else-if="loadState === 'error'">조회 실패 (SSE와 무관)</template>
          <template v-else>
            표시 <span class="mono">{{ plotted.length }}</span> /
            전체 <span class="mono">{{ devices.length }}</span>
            · 좌표 미등록 <span class="mono">{{ unplotted.length }}</span>
            · 미확인 장비 <span class="mono">{{ unackedDeviceCount }}</span>
          </template>
        </p>
        <p v-if="loadState === 'error'" class="warn" role="alert">
          {{ loadError }}
          <button type="button" class="btn" @click="refreshDevices">다시 시도</button>
        </p>
        <ul class="legend muted" aria-label="지도 범례">
          <li><span class="dot" style="background:#e11d48" />미확인 알람</li>
          <li><span class="dot" style="background:#f97316" />장비 ALARM (ACK≠해소)</li>
          <li><span class="dot" style="background:#16a34a" />온라인</li>
          <li><span class="dot" style="background:#3b82f6" />등록됨</li>
          <li><span class="dot" style="background:#a1a1aa" />오프라인</li>
          <li><span class="dot ring" style="background:transparent;border-color:#22d3ee" />선택(Active)</li>
        </ul>
        <p class="muted osm">
          ©
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
            OpenStreetMap
          </a>
        </p>
        <div class="row">
          <input
            v-model="search"
            placeholder="장비명 · 카메라 ID · 장비키"
            aria-label="장비 검색"
            @keyup.enter="refreshDevices"
          />
          <button type="button" class="btn" @click="refreshDevices">검색</button>
          <button type="button" class="btn ghost" @click="fitToDevices">범위</button>
        </div>
        <p v-if="tileError" class="warn">{{ tileError }}</p>
      </div>
      <ul class="list" role="listbox" aria-label="장비 목록">
        <li
          v-for="d in devices"
          :key="d.deviceKey"
          :class="{ active: d.deviceKey === selectedKey, dim: !d.hasCoordinates }"
          role="option"
          :aria-selected="d.deviceKey === selectedKey"
          @click="selectDevice(d.deviceKey)"
        >
          <span class="dot" :style="{ background: visualColor(markerVisual(d)) }" />
          <span class="meta">
            <span class="name">{{ d.name || d.deviceKey }}</span>
            <span class="muted mono ids">{{ d.deviceKey }} · {{ cameraId(d) }}</span>
          </span>
          <span class="badge">{{ visualLabel(d) }}</span>
        </li>
      </ul>
    </aside>

    <div class="map-stage">
      <div ref="mapEl" class="map" role="application" aria-label="장비 지도" />

      <aside
        v-if="panelOpen && selected"
        class="float-panel"
        :class="{ expanded: panelExpanded }"
        aria-label="선택 장비 영상"
      >
        <header class="float-head">
          <div>
            <h3>{{ selected.name || selected.deviceKey }}</h3>
            <p class="muted mono">
              {{ selected.deviceKey }} · {{ cameraId(selected) }}
            </p>
            <p class="muted">
              알람: {{ alarmTypeLabel(selected) }}
              · 상태: {{ visualLabel(selected) }}
            </p>
          </div>
          <div class="float-actions">
            <button type="button" class="btn ghost" @click="panelExpanded = !panelExpanded">
              {{ panelExpanded ? '축소' : '영상 확대' }}
            </button>
            <button
              type="button"
              class="btn ghost"
              @click="router.push(`/devices/${selected.deviceKey}`)"
            >
              상세
            </button>
            <button type="button" class="btn" @click="closePanel">닫기</button>
          </div>
        </header>
        <p v-if="!selected.hasCoordinates" class="warn" role="status">
          좌표 미등록 — 지도 마커 없음. 영상만 확인합니다.
        </p>
        <DeviceVideoPlayer
          ref="playerRef"
          :stream-path="selected.streamPath"
          :device-label="`${cameraId(selected)}`"
        />
      </aside>
    </div>
  </section>
</template>

<style scoped>
.map-layout {
  display: grid;
  grid-template-columns: minmax(260px, 300px) minmax(0, 1fr);
  gap: 0.75rem;
  min-height: calc(100vh - 72px);
  align-items: stretch;
}
.side {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 72px);
  overflow: hidden;
  padding: 0.75rem;
}
.side-head {
  flex: 0 0 auto;
}
.map-stage {
  position: relative;
  min-height: 520px;
}
.map {
  position: absolute;
  inset: 0;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: #0b1220;
}
.row {
  display: flex;
  gap: 0.35rem;
  margin: 0.5rem 0;
}
.row input {
  flex: 1;
  min-width: 0;
}
.list {
  list-style: none;
  padding: 0;
  margin: 0.5rem 0 0;
  overflow: auto;
  flex: 1 1 auto;
}
.list li {
  display: grid;
  grid-template-columns: 12px 1fr auto;
  gap: 0.45rem;
  align-items: start;
  padding: 0.45rem 0.25rem;
  cursor: pointer;
  border-bottom: 1px solid var(--border);
}
.list li.dim {
  opacity: 0.7;
}
.list li.active {
  background: rgba(34, 211, 238, 0.12);
  outline: 1px solid rgba(34, 211, 238, 0.55);
}
.meta {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}
.name {
  font-size: 0.92rem;
  line-height: 1.25;
  word-break: keep-all;
}
.ids {
  font-size: 0.75rem;
}
.badge {
  font-size: 0.72rem;
  color: var(--muted, #94a3b8);
  white-space: nowrap;
}
.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-top: 0.35rem;
  border: 2px solid transparent;
  box-sizing: border-box;
}
.dot.ring {
  width: 12px;
  height: 12px;
}
.warn {
  color: var(--warn, #f0a060);
}
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  list-style: none;
  padding: 0;
  margin: 0.35rem 0;
  font-size: 0.75rem;
}
.legend li {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}
.osm {
  font-size: 0.75rem;
}
.btn.ghost {
  background: transparent;
  border: 1px solid var(--border);
}
.float-panel {
  position: absolute;
  right: 0.85rem;
  bottom: 0.85rem;
  z-index: 5;
  width: min(380px, calc(100% - 1.5rem));
  max-height: min(52vh, 440px);
  overflow: auto;
  background: rgba(15, 23, 42, 0.94);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0.65rem 0.75rem 0.75rem;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
}
.float-panel.expanded {
  width: min(560px, calc(100% - 1.5rem));
  max-height: min(72vh, 640px);
}
.float-head {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  align-items: flex-start;
  margin-bottom: 0.4rem;
}
.float-head h3 {
  margin: 0;
  font-size: 1rem;
}
.float-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  justify-content: flex-end;
}
.float-panel :deep(.player) {
  max-height: min(28vh, 240px);
}
.float-panel.expanded :deep(.player) {
  max-height: min(48vh, 420px);
}

@media (max-width: 900px) {
  .map-layout {
    grid-template-columns: 1fr;
  }
  .side {
    max-height: 42vh;
  }
  .map-stage {
    min-height: 55vh;
  }
}
</style>
