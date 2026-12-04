/**
 * Progressive Vue island for simulated legacy SSR page.
 * Reuses product sseClient — not a throwaway SSE implementation.
 * Uses render function (no runtime template compiler in prod lib build).
 */
import { createApp, h, ref, onMounted, onBeforeUnmount } from 'vue'
import { SseClient } from '@/lib/sseClient'

const Island = {
  setup() {
    const state = ref('idle')
    const lastId = ref<string | null>(null)
    const errors = ref(0)
    let client: SseClient | null = null
    onMounted(() => {
      client = new SseClient({
        url: '/api/v1/events/stream',
        onStateChange: (s) => {
          state.value = s
        },
        onError: () => {
          errors.value += 1
        },
        onMessage: (m) => {
          lastId.value = m.id
        },
      })
      client.connect()
    })
    onBeforeUnmount(() => client?.disconnect())
    return () =>
      h('div', [
        h('strong', 'Vue island'),
        ' · SSE ',
        h('code', state.value),
        ' · lastId ',
        h('code', lastId.value ?? '—'),
        ' · errors ',
        h('code', String(errors.value)),
      ])
  },
}

const el = document.getElementById('legacy-vue-island')
if (el) {
  createApp(Island).mount(el)
}
