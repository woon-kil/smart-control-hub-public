/** Display helpers — KST for operators; keep ISO in detail/tooltips. */

const KST = 'Asia/Seoul'

export function formatKst(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  try {
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: KST,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(d)
  } catch {
    return iso
  }
}

export function formatKstShort(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  try {
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: KST,
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d)
  } catch {
    return iso
  }
}

/** Operator-facing labels for audit actions (raw action kept in detail). */
export function auditActionLabel(action: string): string {
  const map: Record<string, string> = {
    EVENT_ACK: '알람 확인 처리',
    EVENT_INGEST: '알람 수신',
    ACCESS_DENIED: '권한 차단',
    AUTH_REQUIRED: '인증 요청',
    LOGIN_FAILURE: '인증 실패',
    DEVICE_CREATE: '장비 등록',
    DEVICE_STATUS: '장비 상태 변경',
  }
  return map[action] ?? action
}

export function registrationLabel(status: string): string {
  const s = status.toUpperCase()
  if (s === 'REGISTERED') return '등록됨'
  if (s === 'ONLINE') return '온라인'
  if (s === 'OFFLINE') return '오프라인'
  if (s === 'ALARM' || s === 'ALERT') return '알람'
  if (s === 'ERROR') return '오류'
  return status
}

export function whepStatusLabel(
  status: string,
  configured: boolean,
): string {
  if (!configured) return '스트림 미설정'
  switch (status) {
    case 'playing':
      return '재생 중'
    case 'connecting':
      return '연결 중'
    case 'failed':
      return '연결 실패'
    case 'closed':
      return '종료'
    case 'idle':
      return '대기'
    default:
      return status
  }
}

export function sseStateLabel(state: string): string {
  switch (state) {
    case 'connecting':
      return '연결 중'
    case 'open':
      return '연결됨'
    case 'closed':
      return '끊김'
    case 'error':
      return '오류'
    case 'idle':
      return '대기'
    default:
      return state
  }
}

/** Parse alarm payload summary when present (API payload string). */
export function alarmSummary(payload: string | undefined, fallback: string): string {
  if (!payload) return fallback
  try {
    const o = JSON.parse(payload) as { summary?: string }
    if (o.summary && typeof o.summary === 'string') return o.summary
  } catch {
    /* keep fallback */
  }
  return fallback
}
