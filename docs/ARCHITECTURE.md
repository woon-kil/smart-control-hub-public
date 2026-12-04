# 아키텍처
Java 17 / Spring Boot 3.x / JPA / PostgreSQL 16, Vue 3 + TypeScript + Vite + Pinia, OpenLayers 우선, MediaMTX, Nginx, Docker Compose. 버전은 POC에서 지원 상태 확인 후 고정.
```mermaid
flowchart LR
 Camera -->|RTSP| MediaMTX -->|WebRTC ICE| Browser
 Simulator -->|HTTPS ingest| Nginx --> SpringBoot --> PostgreSQL
 Browser -->|REST SSE WHEP| Nginx
 Nginx -->|WHEP signaling| MediaMTX
```
단일 Spring Boot 모듈형 모놀리스. SSE 단방향, 명령 REST. WebSocket은 양방향 요구가 생길 때만. 영상 시그널링 HTTPS와 ICE 미디어 연결 별도 검증. MediaMTX 경로별 읽기/발행 권한; 직접 포트 우회 접근도 차단. TURN 필요 여부 POC 판단.
DB: users, devices, events, event_outbox, device_health_logs. 이벤트 외부 ID unique(device_id, source_event_id), occurred_at와 received_at 분리, ACK 사용자 FK 및 시각. 장비 삭제는 soft delete. 이벤트 이력 보존. Flyway 마이그레이션. 위치 범위 검증; 공간 검색 필요 시 PostGIS 비교.
이벤트와 outbox 동일 트랜잭션. 단일 발행자가 커밋된 outbox에 재생용 순번을 부여하고 영속화한 뒤 발행; 재시작 재전송 가능. 순번은 ingest BIGSERIAL과 별개. 구독 시 replay/live 경계 경쟁 조건 검증. 보존 기간 초과 시 snapshot 재동기화. 클라이언트 ID 중복 제거. SSE heartbeat, Nginx buffering off, OSIV false, 느린 구독자 제한.
API: GET /api/v1/devices, GET /api/v1/devices/{id}/stream, POST /api/v1/ingest/events, GET /api/v1/events, PATCH /api/v1/events/{id}/ack, GET /api/v1/events/stream. 추가 장비 CRUD 및 heartbeat 계약은 P-001에서 확정. 동일 출처 세션 쿠키 + CSRF 보호 우선; 미디어 토큰/인증 연동 POC 검증.
