/**
 * Display-only audit classification. Does not mutate success or source rows.
 */
export type AuditCategory =
  | 'BUSINESS'
  | 'AUTH_CHALLENGE'
  | 'AUTH_FAILURE'
  | 'ACCESS_BLOCK'
  | 'SYSTEM'
  | 'UNCLASSIFIED'

export interface AuditLike {
  action: string
  resource: string
  success: boolean
  detail: string
  actor?: string | null
}

export function classifyAudit(row: AuditLike): AuditCategory {
  const action = (row.action || '').toUpperCase()
  const detail = row.detail || ''
  const resource = row.resource || ''
  const detailLower = detail.toLowerCase()

  if (
    action === 'EVENT_ACK' ||
    action === 'EVENT_INGEST' ||
    action === 'DEVICE_CREATE' ||
    action === 'DEVICE_STATUS'
  ) {
    return 'BUSINESS'
  }

  if (action === 'LOGIN_FAILURE') return 'AUTH_FAILURE'

  if (action === 'ACCESS_DENIED') return 'ACCESS_BLOCK'

  if (action === 'AUTH_REQUIRED') {
    if (
      detail.includes('BadCredentials') ||
      detail.includes('UsernameNotFound') ||
      detailLower.includes('bad credentials')
    ) {
      return 'AUTH_FAILURE'
    }
    if (
      detail.includes('InsufficientAuthentication') ||
      detailLower.includes('basic_challenge') ||
      detailLower.includes('unauthorized')
    ) {
      return 'AUTH_CHALLENGE'
    }
    return 'AUTH_CHALLENGE'
  }

  if (!row.success) {
    if (resource.includes('/error') || detailLower.includes('exception')) {
      return 'SYSTEM'
    }
    return 'UNCLASSIFIED'
  }

  return 'UNCLASSIFIED'
}

export function auditCategoryLabel(cat: AuditCategory): string {
  switch (cat) {
    case 'BUSINESS':
      return '업무 처리'
    case 'AUTH_CHALLENGE':
      return '인증 요청'
    case 'AUTH_FAILURE':
      return '인증 실패'
    case 'ACCESS_BLOCK':
      return '권한 차단'
    case 'SYSTEM':
      return '시스템 오류'
    case 'UNCLASSIFIED':
      return '미분류'
    default: {
      const _exhaustive: never = cat
      return _exhaustive
    }
  }
}

/** Operator-facing result; raw success remains in data/tooltip. */
export function auditResultLabel(row: AuditLike): string {
  const cat = classifyAudit(row)
  if (row.success && cat === 'BUSINESS') return '성공'
  if (row.success) return '성공'
  switch (cat) {
    case 'AUTH_CHALLENGE':
      return '인증 요청'
    case 'AUTH_FAILURE':
      return '인증 실패'
    case 'ACCESS_BLOCK':
      return '권한 차단'
    case 'SYSTEM':
      return '시스템 오류'
    case 'BUSINESS':
      return '실패'
    case 'UNCLASSIFIED':
      return '미분류'
    default: {
      const _exhaustive: never = cat
      return _exhaustive
    }
  }
}

export function auditResultTone(row: AuditLike): 'ok' | 'info' | 'warn' | 'danger' {
  const cat = classifyAudit(row)
  if (row.success) return 'ok'
  if (cat === 'AUTH_CHALLENGE') return 'info'
  if (cat === 'ACCESS_BLOCK') return 'warn'
  if (cat === 'AUTH_FAILURE' || cat === 'SYSTEM') return 'danger'
  return 'warn'
}

export function auditActorLabel(actor: string | null | undefined): string {
  if (actor == null || String(actor).trim() === '') return '미인증'
  return String(actor)
}

export function auditActionLabelExtended(action: string): string {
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

export function isErrorCascade(row: AuditLike): boolean {
  return (row.resource || '').includes('/error') && classifyAudit(row) === 'AUTH_CHALLENGE'
}
