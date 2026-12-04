<script setup lang="ts">
import { registrationLabel } from '@/lib/format'
import { useDevicesStore } from '@/stores/devices'
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref } from 'vue'

const store = useDevicesStore()
const { devices, loading, error } = storeToRefs(store)

const deviceKey = ref('')
const name = ref('')
const streamPath = ref('')
const latitude = ref('')
const longitude = ref('')
const search = ref('')
const statusFilter = ref('ALL')
const coordFilter = ref('ALL')

onMounted(() => {
  void store.fetchList()
})

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return devices.value.filter((d) => {
    if (q) {
      const hit =
        d.deviceKey.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        (d.streamPath || '').toLowerCase().includes(q)
      if (!hit) return false
    }
    if (statusFilter.value !== 'ALL' && d.status.toUpperCase() !== statusFilter.value) {
      return false
    }
    const hasCoord =
      d.hasCoordinates ?? (d.latitude != null && d.longitude != null)
    if (coordFilter.value === 'PLOTTABLE' && !hasCoord) return false
    if (coordFilter.value === 'MISSING' && hasCoord) return false
    return true
  })
})

async function submit() {
  if (!deviceKey.value.trim() || !name.value.trim()) {
    return
  }
  const lat = latitude.value.trim() ? Number(latitude.value) : undefined
  const lon = longitude.value.trim() ? Number(longitude.value) : undefined
  const created = await store.create({
    deviceKey: deviceKey.value.trim(),
    name: name.value.trim(),
    streamPath: streamPath.value.trim() || undefined,
    latitude: lat,
    longitude: lon,
  })
  if (created) {
    deviceKey.value = ''
    name.value = ''
    streamPath.value = ''
    latitude.value = ''
    longitude.value = ''
  }
}

function hasCoords(d: { hasCoordinates?: boolean; latitude: number | null; longitude: number | null }) {
  return d.hasCoordinates ?? (d.latitude != null && d.longitude != null)
}
</script>

<template>
  <section class="panel">
    <h2>장비 관리</h2>
    <p class="muted">
      등록 상태(DB 등록)와 운영 상태(알람·연결)를 구분합니다. 통계는 API 실측입니다.
    </p>
    <p v-if="error" class="mono" style="color: var(--danger)">{{ error }}</p>

    <div class="form-row filters">
      <input v-model="search" placeholder="장비명·키 검색" aria-label="장비 검색" />
      <select v-model="statusFilter" aria-label="등록 상태 필터">
        <option value="ALL">등록 상태 전체</option>
        <option value="REGISTERED">REGISTERED</option>
        <option value="ALARM">ALARM</option>
        <option value="ONLINE">ONLINE</option>
        <option value="OFFLINE">OFFLINE</option>
      </select>
      <select v-model="coordFilter" aria-label="좌표 필터">
        <option value="ALL">좌표 전체</option>
        <option value="PLOTTABLE">지도 표시 가능</option>
        <option value="MISSING">좌표 미등록</option>
      </select>
      <button type="button" class="btn" @click="store.fetchList()">새로고침</button>
    </div>

    <p class="muted">
      표시 {{ filtered.length }} / 등록 {{ devices.length }}
      · 좌표
      {{ devices.filter((d) => hasCoords(d)).length }}
      · 스트림
      {{ devices.filter((d) => (d.streamPath || '').trim()).length }}
    </p>

    <p v-if="loading" class="muted" role="status">불러오는 중…</p>
    <table v-else class="table">
      <thead>
        <tr>
          <th>장비명</th>
          <th>키</th>
          <th>등록 상태</th>
          <th>좌표</th>
          <th>영상</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="d in filtered" :key="d.deviceKey">
          <td>
            <RouterLink :to="`/devices/${d.deviceKey}`">{{ d.name }}</RouterLink>
          </td>
          <td class="mono">{{ d.deviceKey }}</td>
          <td>{{ registrationLabel(d.status) }}</td>
          <td>
            <span v-if="hasCoords(d)" class="badge ok">등록</span>
            <span v-else class="badge warn">미등록</span>
          </td>
          <td class="mono muted">
            {{ (d.streamPath || '').trim() ? d.streamPath : '미설정' }}
          </td>
        </tr>
        <tr v-if="!filtered.length">
          <td colspan="5" class="muted">조건에 맞는 장비가 없습니다.</td>
        </tr>
      </tbody>
    </table>

    <h3 style="margin-top: 1.25rem">장비 등록</h3>
    <form class="form-grid" @submit.prevent="submit">
      <label>
        장비 키
        <input v-model="deviceKey" required placeholder="ops-51" />
      </label>
      <label>
        표시 이름
        <input v-model="name" required placeholder="1공장 정문 · CAM-51" />
      </label>
      <label>
        스트림 경로
        <input v-model="streamPath" placeholder="cam1 (선택)" />
      </label>
      <label>
        위도
        <input v-model="latitude" inputmode="decimal" placeholder="37.5665" />
      </label>
      <label>
        경도
        <input v-model="longitude" inputmode="decimal" placeholder="126.9780" />
      </label>
      <div class="actions">
        <button type="submit" class="btn primary">등록</button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 0.65rem;
}
.form-grid label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: var(--muted);
}
.form-grid input {
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: 6px;
  padding: 0.45rem 0.6rem;
}
.actions {
  display: flex;
  align-items: flex-end;
}
.filters select {
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: 6px;
  padding: 0.45rem 0.6rem;
}
</style>
