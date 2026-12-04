<script setup lang="ts">
import { authHeaders } from '@/lib/api'
import {
  auditActorLabel,
  auditCategoryLabel,
  auditResultLabel,
  auditResultTone,
  classifyAudit,
  isErrorCascade,
  type AuditCategory,
} from '@/lib/auditClassify'
import { auditActionLabel, formatKst } from '@/lib/format'
import { computed, onMounted, ref, watch } from 'vue'

interface AuditRow {
  id: number
  occurredAt: string
  actor: string
  action: string
  resource: string
  success: boolean
  detail: string
  clientIp: string
}

const rows = ref<AuditRow[]>([])
const error = ref<string | null>(null)
const loading = ref(true)
const expanded = ref<Record<number, boolean>>({})

/** Demo console default: hide soak/uidisp/d020 harness noise (DB rows preserved). */
const scope = ref<'demo' | 'all'>('demo')
const actor = ref('')
const action = ref('')
const category = ref<'ALL' | AuditCategory>('ALL')
const result = ref('ALL')
const q = ref('')
const page = ref(1)
const pageSize = 25

async function loadAudit(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    const qs =
      scope.value === 'demo'
        ? '/api/v1/audit?limit=200&scope=demo'
        : '/api/v1/audit?limit=200'
    const resp = await fetch(qs, { headers: authHeaders(), credentials: 'same-origin' })
    if (!resp.ok) {
      throw new Error(`API ${resp.status}`)
    }
    rows.value = (await resp.json()) as AuditRow[]
  } catch (e) {
    error.value = String(e)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadAudit()
})

const filtered = computed(() => {
  const a = actor.value.trim().toLowerCase()
  const act = action.value.trim().toLowerCase()
  const query = q.value.trim().toLowerCase()
  const list = rows.value.filter((r) => {
    const cat = classifyAudit(r)
    if (category.value !== 'ALL' && cat !== category.value) return false
    const actorLabel = auditActorLabel(r.actor).toLowerCase()
    if (a && !String(r.actor || '').toLowerCase().includes(a) && !actorLabel.includes(a)) {
      return false
    }
    if (
      act &&
      !r.action.toLowerCase().includes(act) &&
      !auditActionLabel(r.action).toLowerCase().includes(act)
    ) {
      return false
    }
    if (result.value === 'OK' && !r.success) return false
    if (result.value === 'FAIL' && r.success) return false
    if (query) {
      const blob = `${r.resource} ${r.detail} ${r.action} ${auditCategoryLabel(cat)}`.toLowerCase()
      if (!blob.includes(query)) return false
    }
    return true
  })
  return [...list].sort((x, y) => String(y.occurredAt).localeCompare(String(x.occurredAt)))
})

const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)))
const paged = computed(() => {
  const start = (page.value - 1) * pageSize
  return filtered.value.slice(start, start + pageSize)
})

const cascadeHint = computed(
  () => rows.value.filter((r) => isErrorCascade(r)).length,
)

watch([actor, action, result, q, category], () => {
  page.value = 1
})

watch(scope, () => {
  page.value = 1
  void loadAudit()
})

function toggleDetail(id: number): void {
  expanded.value = { ...expanded.value, [id]: !expanded.value[id] }
}

function detailSummary(detail: string): string {
  const d = (detail || '').trim()
  if (d.length <= 72) return d || '—'
  return `${d.slice(0, 72)}…`
}
</script>

<template>
  <section class="panel">
    <h2>감사 로그</h2>
    <p class="muted">
      시연 범위 기본 표시 · 부하·검증용 감사 기록은 DB에 보존되며 「전체」에서만 조회. success 원본 값은
      유지되며, 결과 배지는 유형에 따른 표시입니다.
    </p>
    <p v-if="cascadeHint" class="muted">
      `/error` 인증 요청 {{ cascadeHint }}건 — 오류 페이지 재요청으로 원 요청과 중복될 수 있습니다. 원본은
      유지·상세에서 확인.
    </p>
    <div class="form-row">
      <select v-model="scope" aria-label="시연 범위">
        <option value="demo">시연 범위</option>
        <option value="all">전체 (검증 포함)</option>
      </select>
      <select v-model="category" aria-label="유형 필터">
        <option value="ALL">유형 전체</option>
        <option value="BUSINESS">업무 처리</option>
        <option value="AUTH_CHALLENGE">인증 요청</option>
        <option value="AUTH_FAILURE">인증 실패</option>
        <option value="ACCESS_BLOCK">권한 차단</option>
        <option value="SYSTEM">시스템 오류</option>
        <option value="UNCLASSIFIED">미분류</option>
      </select>
      <input v-model="actor" placeholder="사용자" aria-label="사용자 필터" />
      <input v-model="action" placeholder="동작 (예: 확인, EVENT_ACK)" aria-label="동작 필터" />
      <select v-model="result" aria-label="결과 필터">
        <option value="ALL">결과 전체</option>
        <option value="OK">success=true</option>
        <option value="FAIL">success=false</option>
      </select>
      <input v-model="q" placeholder="이벤트 ID·리소스 검색" aria-label="상세 검색" />
    </div>
    <p v-if="loading" class="muted" role="status">불러오는 중…</p>
    <p v-else-if="error" class="mono" style="color: var(--danger)" role="alert">{{ error }}</p>
    <p v-else-if="!filtered.length" class="muted">표시할 감사 기록이 없습니다.</p>
    <div v-else class="table-scroll">
      <table class="table">
        <thead>
          <tr>
            <th>시각 (KST)</th>
            <th>사용자</th>
            <th>유형</th>
            <th>동작</th>
            <th class="col-result">결과</th>
            <th>대상</th>
            <th>상세</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in paged" :key="r.id">
            <td class="mono" :title="r.occurredAt">{{ formatKst(r.occurredAt) }}</td>
            <td>{{ auditActorLabel(r.actor) }}</td>
            <td>
              <span class="muted">{{ auditCategoryLabel(classifyAudit(r)) }}</span>
            </td>
            <td>
              {{ auditActionLabel(r.action) }}
              <div class="muted mono tiny">{{ r.action }}</div>
            </td>
            <td class="col-result">
              <span
                class="badge result-badge"
                :class="auditResultTone(r)"
                :title="`success=${r.success}`"
              >
                {{ auditResultLabel(r) }}
              </span>
            </td>
            <td class="mono">{{ r.resource }}</td>
            <td class="detail-cell">
              <button
                type="button"
                class="detail-toggle mono"
                :aria-expanded="!!expanded[r.id]"
                @click="toggleDetail(r.id)"
              >
                {{ expanded[r.id] ? '접기' : detailSummary(r.detail) }}
              </button>
              <pre v-if="expanded[r.id]" class="detail-full mono">{{ r.detail || '—' }}</pre>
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
.tiny {
  font-size: 0.75rem;
}
.table-scroll {
  max-height: 520px;
  overflow: auto;
}
.col-result,
.result-badge {
  white-space: nowrap;
}
.badge.info {
  background: color-mix(in srgb, #38bdf8 22%, transparent);
  color: #e0f2fe;
  border: 1px solid #38bdf8;
}
.badge.danger {
  background: color-mix(in srgb, var(--danger) 22%, transparent);
  color: #fecaca;
  border: 1px solid var(--danger);
}
.detail-cell {
  max-width: 22rem;
}
.detail-toggle {
  background: transparent;
  border: none;
  color: var(--text);
  padding: 0;
  text-align: left;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  display: inline-block;
}
.detail-full {
  margin: 0.35rem 0 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 0.75rem;
  color: var(--muted);
}
.pager {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.65rem;
}
</style>
