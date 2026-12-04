<script setup lang="ts">
import { alarmSummary, formatKst } from '@/lib/format'
import type { FeedEvent } from '@/types/events'
import { computed } from 'vue'

const props = defineProps<{
  event: FeedEvent
  acknowledging?: boolean
  deviceName?: string
}>()

const emit = defineEmits<{
  ack: []
  focus: []
}>()

const summary = computed(() =>
  alarmSummary(props.event.payload, props.event.eventType),
)
</script>

<template>
  <tr>
    <td>
      <button type="button" class="linkish" @click="emit('focus')">
        {{ deviceName || event.deviceId }}
      </button>
      <div class="muted mono tiny">{{ event.deviceId }}</div>
    </td>
    <td>
      {{ summary }}
      <div class="muted mono tiny">{{ event.sourceEventId }}</div>
    </td>
    <td class="muted" :title="event.occurredAt">{{ formatKst(event.occurredAt) }}</td>
    <td>
      <span v-if="event.acked" class="badge ok">확인 완료</span>
      <button
        v-else
        type="button"
        class="btn"
        :disabled="acknowledging"
        @click="emit('ack')"
      >
        확인 처리
      </button>
      <div class="muted tiny">장애 해결과 별개</div>
    </td>
  </tr>
</template>

<style scoped>
.linkish {
  background: none;
  border: 0;
  color: var(--accent);
  cursor: pointer;
  padding: 0;
  font: inherit;
  text-align: left;
}
.tiny {
  font-size: 0.75rem;
}
</style>
