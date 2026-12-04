# Smart Control Hub — 포트폴리오 설명

독립 포트폴리오 프로젝트입니다. 실제 고객사 운영 서비스·레거시가 아닙니다.  
가상 장비·합성 영상·시뮬레이션 레거시 SSR로 관제 문제를 재현합니다.

## 해결하려는 관제 업무 문제

- 다수 현장 장비의 상태·알람을 한 화면에서 따라가기 어렵다.
- 영상(WebRTC)과 이벤트(SSE)가 분리되면 장애·복구 확인이 느리다.
- 레거시 콘솔을 한 번에 교체하기 어려워 점진적 현대화가 필요하다.

## 실제 구현 기능

| 영역 | 구현 |
|------|------|
| 인증 | HTTP Basic (operator/viewer) + 경로별 권한 |
| 장비 | 등록·목록·상세, streamPath 기반 WHEP |
| 지도 관제 | OpenLayers + OSM, 상태 마커, 선택 시 영상 |
| 실시간 | 제품 `sseClient` + Pinia, 중복 제거, Last-Event-ID 복구 |
| 알람 | 피드 표시·ACK → DB + audit_log |
| 감사 | `/api/v1/audit` + Vue 감사 화면 |
| 영상 | MediaMTX WHEP (Spring은 제어·인증만) |
| 레거시 | 시뮬레이션 SSR `/legacy/console` + Vue island |

## 사용자 시연

검수(로컬 HTTPS): https://127.0.0.1:18443/ · 런북 `docs/P-005-DEMO-RUNBOOK.md`  
녹화(수용 후 재녹화 예정): `evidence/P-005/raw/portfolio/demo-tour.webm`  
스크린샷: `evidence/P-005/raw/portfolio/*.png`  
로컬 포트폴리오 초안(미배포): `evidence/P-005-PORTFOLIO-CLOSE-01/portfolio-draft/index.html`

순서: 통합 관제 → 정상 영상 → 침입 시뮬 이벤트 → SSE → 지도 → 장비 영상 → ACK → 감사 → 다분할 → tech/legacy.  
영상은 자체 OpenCV/lavfi 시뮬레이션이며 실사 CCTV·AI 분석이 아닙니다.

## 시스템 아키텍처

```
Browser (Vue) --SSE/API--> Spring Boot --DB--> PostgreSQL (+ outbox)
                --WHEP--> Nginx/TLS --> MediaMTX <--RTSP-- Simulator(ffmpeg)
```

## 기술 선택 근거

- **MediaMTX**: 영상 전담. Spring에 미디어 파이프를 넣지 않음.
- **SSE + outbox**: DB 커밋과 발행 원자성, 재연결 재전송.
- **WHEP**: 브라우저 WebRTC 표준 경로.
- **OpenLayers/OSM**: 유료 지도 없이 관제 지도 검증 (타일 정책 준수).

## 핵심 문제 해결 사례

1. 외부망 WebRTC: 최종 배치 10/10 성공, 최초 실패 5회 분리 기록 (POC-01 EXTERNAL).
2. SSE 30s 단절 후 Last-Event-ID 복구 (D-020, P-001).
3. 50 장비 × 10 SSE × 10분 soak, displayLatency(SSE) p95≈202ms (P-003).
4. UI DOM 표시 지연(별도 정의) p95≈289ms (P-005 A1).

## 실제 성능 측정 (증거 연결)

| 주장 | 증거 |
|------|------|
| SSE receive p95≤1s (50×10×10m) | `evidence/P-003/raw/load-soak.json` |
| UI DOM 표시 p95≈289ms (n=40) | `evidence/P-005/raw/ui-display-latency.json` |
| 1/4/9ch 저해상도 | `evidence/POC-03/` |
| HD 1ch 브라우저 디코딩 720p/1080p | `evidence/P-005/raw/hd-browser-decode.json` |
| SHA git 객체 실패주입 | `evidence/P-005/raw/sha-object-check.json` |
| DB/MTX 격리 복구·백업 | `evidence/P-005/raw/isolated-recovery.json` |

## 보안·장애 복구

- Reader/Publisher 분리, 비밀키 미커밋.
- authz 매트릭스 + audit.
- SSE/백엔드 복구(P-003), DB pause·MTX restart·pg_dump 드릴(P-005, 격리).

## 레거시 현대화

고객사 코드가 아닌 **시뮬레이션**. baseline(`enhance=0`) vs Vue island(`enhance=1`).

## GitHub·재현

- Repo: https://github.com/woon-kil/smart-control-hub  
- 로컬: `docs/P-005-DEPLOY-PREP.md`  
- Release: **BLOCKED** (외부 배포는 승인 후).

## 알려진 제약

- 외부 HTTPS/DNS/방화벽/비용 미실행.
- OSM 타일은 정책상 대량 prefetch 금지·attribution 필수.
- 공개 데모는 읽기 위주 정책 제안만 (미배포).
- P-005는 배포 승인 대기 — 외부 배포 AC가 있으면 DONE 불가.
