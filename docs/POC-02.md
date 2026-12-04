# POC-02: SSE 장애 복구 (동결 계약)

기준선: bootstrap `5e8169c` (POC-01 미검수 코드 비의존).
Branch: `feat/POC-02`

## 동결 AC (docs/ACCEPTANCE.md / tasks.yaml — 완화 금지)

100개 이벤트 중 연결 단절 30초; 재접속 후 누락 0, UI 중복 0; 서버 재시작 포함.
증거: 명령, 로그, 원시 측정, SHA, 독립 검수 결과.

## 추가 검증 (AC와 구분 기록)

- DB 롤백 이벤트는 클라이언트에 전달되지 않음
- replay/live 경계 경합
- Last-Event-ID 기반 재전송
- 이벤트 고유 ID `(device_id, source_event_id)`
- 이벤트+outbox 동일 트랜잭션 후 발행

## 기술 선택

- Spring Boot 3.x + JPA + Flyway + PostgreSQL 16
- Outbox + 단일 발행자 순번 (`ARCHITECTURE.md`)
- Kafka/Redis 등 신규 인프라 추가 금지
- MOCK만으로 PASS 금지; REAL PostgreSQL 통합 테스트 필수
