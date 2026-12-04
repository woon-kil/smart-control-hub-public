<script setup lang="ts">
import EventRow from '@/components/EventRow.vue'
import { listDevices } from '@/lib/api'
import { sseStateLabel } from '@/lib/format'
import { useEventsStore } from '@/stores/events'
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

const events = useEventsStore()
const { feed, connectionState, errors, d020Probe } = storeToRefs(events)
const router = useRouter()

const ackBusy = ref<string | null>(null)
const ackFilter = ref<'UNACKED' | 'ACKED' | 'ALL'>('UNACKED')
const nameByKey = ref<Record<string, string>>({})
const page = ref(1)
const pageSize = 20

watch(d020Probe, () => events.exposeD020OnWindow(), { deep: true })
onMounted(async () => {
  events.exposeD020OnWindow()
  try {
    const devices = await listDevices()
    const map: Record<string, string> = {}
    for (const d of devices) map[d.deviceKey] = d.name
    nameByKey.value = map
  } catch {
    /* names optional */
  }
})

const filtered = computed(() => {
  // Newest first (feed is typically newest-first; enforce by occurredAt).
  const base =
    ackFilter.value === 'UNACKED'
      ? feed.value.filter((e) => !e.acked)
      : ackFilter.value === 'ACKED'
        ? feed.value.filter((e) => e.acked)
        : feed.value
  return [...base].sort((a, b) => String(b.occurredAt).localeCompare(String(a.occurredAt)))
})

const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)))
const paged = computed(() => {
  const start = (page.value - 1) * pageSize
  return filtered.value.slice(start, start + pageSize)
})

watch(ackFilter, () => {
  page.value = 1
})

async function onAck(key: string) {
  ackBusy.value = key
  try {
    await events.acknowledge(key)
  } finally {
    ackBusy.value = null
  }
}

function onFocus(deviceId: string) {
  void router.push({ name: 'console', query: { device: deviceId } })
}
</script>

<template>
  <section class="panel">
    <h2>알람 관리</h2>
    <p class="muted">
      한국 시간 표시 · 장비명·내용 중심 · 확인 처리(ACK)는 장애 해결과 다름.
      실시간: <span class="mono">{{ sseStateLabel(connectionState) }}</span>
    </p>
    <div class="form-row">
      <select v-model="ackFilter" aria-label="확인 상태 필터">
        <option value="UNACKED">미확인</option>
        <option value="ACKED">확인 완료</option>
        <option value="ALL">전체</option>
      </select>
      <RouterLink class="btn" to="/">지도·영상 연계 (통합 관제)</RouterLink>
    </div>
    <ul v-if="errors.length" class="mono" style="color: var(--warn); padding-left: 1.2rem">
      <li v-for="(e, i) in errors.slice(-5)" :key="i">{{ e }}</li>
    </ul>
    <div class="table-scroll">
      <table class="table">
        <thead>
          <tr>
            <th>장비</th>
            <th>알람 내용</th>
            <th>발생 (KST)</th>
            <th>처리</th>
          </tr>
        </thead>
        <tbody>
          <EventRow
            v-for="ev in paged"
            :key="ev.businessKey"
            :event="ev"
            :device-name="nameByKey[ev.deviceId]"
            :acknowledging="ackBusy === ev.businessKey"
            @ack="onAck(ev.businessKey)"
            @focus="onFocus(ev.deviceId)"
          />
          <tr v-if="!filtered.length">
            <td colspan="4" class="muted">
              <template v-if="connectionState === 'connecting'">연결 중 — 수신 대기…</template>
              <template v-else>조건에 맞는 알람이 없습니다.</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-if="filtered.length" class="pager muted">
      <button type="button" class="btn" :disabled="page <= 1" @click="page -= 1">이전</button>
      <span>{{ page }} / {{ pageCount }} · {{ filtered.length }}건</span>
      <button type="button" class="btn" :disabled="page >= pageCount" @click="page += 1">다음</button>
    </div>
  </section>
</template>

<style scoped>
select {
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: 6px;
  padding: 0.45rem 0.6rem;
}
.table-scroll {
  max-height: 520px;
  overflow: auto;
}
.pager {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.65rem;
}
</style>
