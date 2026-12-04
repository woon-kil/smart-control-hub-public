<script setup lang="ts">
import { useEventsStore } from '@/stores/events'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'

const { connectionState, lastPublishSeqId, unackedCount } = storeToRefs(useEventsStore())

const label = computed(() => {
  switch (connectionState.value) {
    case 'connected':
      return 'SSE 연결됨'
    case 'connecting':
      return 'SSE 연결 중…'
    case 'reconnecting':
      return 'SSE 재연결…'
    case 'closed':
      return 'SSE 종료'
    default:
      return 'SSE 대기'
  }
})

const tone = computed(() => {
  if (connectionState.value === 'connected') return 'ok'
  if (connectionState.value === 'reconnecting' || connectionState.value === 'connecting') {
    return 'warn'
  }
  return 'off'
})
</script>

<template>
  <div class="conn">
    <span class="badge" :class="tone">{{ label }}</span>
    <span v-if="lastPublishSeqId" class="muted mono">seq {{ lastPublishSeqId }}</span>
    <span v-if="unackedCount" class="muted">미확인 {{ unackedCount }}</span>
  </div>
</template>

<style scoped>
.conn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}
</style>