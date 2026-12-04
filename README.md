# Smart Control Hub

실시간 장비 관제·알람·WebRTC 영상·감사 로그를 한 화면에서 다루는 **포트폴리오용 관제 허브**입니다.  
가상 장비·시뮬레이션 영상으로 동작하며, 실제 CCTV나 AI 영상 분석 제품이 아닙니다.

## 바로 보기

| 항목 | URL |
|------|-----|
| 포트폴리오 | https://pf.koraiagent.com/smart-control-hub/ |
| Live Demo | https://sch-demo.koraiagent.com/ |
| Source Code (이 저장소) | https://github.com/woon-kil/smart-control-hub-public |

사용자 수용 검수: **18/18 PASS** (제품 8 · 포트폴리오 4 · Live Demo 6).  
개발 원본 저장소는 Private입니다. 이 트리는 검증된 SHA의 **공개용 스냅샷**입니다.

## 주요 기능

- 통합 관제 콘솔 (장비 목록 · 지도 · 알람 · 영상)
- 가상 장비 50대 시드 및 상태 표시
- SSE 실시간 이벤트 스트림 및 단절 후 재전송(제품 경로)
- MediaMTX WHEP / WebRTC 다중 분할 재생
- 알람 ACK 및 감사 로그
- 레거시 SSR 화면에 Vue 모듈 연동
- 포트폴리오 로그인 프리필 · 로그아웃 (런타임 `login.html`, 번들에 자격 미포함)

## 기술 스택

- Backend: Spring Boot 3 · Java 17 · PostgreSQL · Flyway · SSE/Outbox
- Frontend: Vue 3 · TypeScript · Vite · Pinia · OpenLayers
- Media: MediaMTX (WHEP/WebRTC) · FFmpeg lavfi 시뮬레이션 송출
- Edge: Nginx (SPA · API/MTX 프록시 · 서버 측 MTX Authorization 주입)

## 아키텍처 (요약)

```
Browser (Vue SPA)
  ├── HTTPS/HTTP → Nginx → Spring Boot API (REST/SSE/ACK/Audit)
  └── WHEP signaling → Nginx /mtx → MediaMTX
        └── WebRTC media: UDP ICE (비트스트림은 Tunnel 경유 없음)
PostgreSQL: devices / events / outbox / audit / users
```

영상 바이트는 Cloudflare Tunnel로 보내지 않습니다. Live Demo는 Tunnel(HTTPS)+UDP ICE 구조입니다.

## 로컬 실행 (독립 Compose)

기존 lab/demo/Live Demo 포트와 겹치지 않는 전용 스택입니다.

### 요구 사항

- Docker / Docker Compose
- JDK 17 + Maven, Node.js 20+, Python 3.10+ (`bcrypt`), `psql`, `ffmpeg`, `curl`, `openssl`
- 이미지: `postgres:16-alpine`, `nginx:1.27-alpine`, `bluenviron/mediamtx:1.15.3`, `eclipse-temurin:17-jre`, `httpd:2.4-alpine`

### 절차

```bash
bash scripts/public-standalone-up.sh
# 런타임 계정은 .runtime/public-repro/env.sh 에만 생성 (Git 무시)

python3 scripts/public-standalone-smoke.py
# 선택: 실제 Chromium
# SCH_PUBLIC_BROWSER_OUT=/tmp/sch-public-browser \
#   python3 scripts/public-reproduction-browser-verify.py

bash scripts/public-standalone-down.sh
```

기본 포트 (`127.0.0.1`): SPA `28080` · API `18086` · PG `15433` · RTSP `18554` · WHEP `18889` · ICE UDP/TCP `18189`/`18188`.

로그인: `http://127.0.0.1:28080/login.html` (operator 프리필 → 관제 입장).  
운영 Live Demo·운영 DB·운영 인증정보는 **필요 없습니다**.

## 가상 데이터 · 시뮬레이션 영상

- 장비/알람은 시드·시뮬레이터로 생성한 **가상 데이터**입니다.
- 영상은 lavfi/테스트 패턴 등 **합성 송출**이며 실제 현장 CCTV가 아닙니다.
- AI 감지·객체 인식은 구현되어 있지 않습니다.

## 테스트

```bash
bash scripts/gate.sh          # 문서/DAG 구조 Gate (앱 수용 대체 아님)
# 백엔드 단위/통합은 backend + tests/ 참고
# 브라우저 검증: scripts/public-reproduction-browser-verify.py
```

## 주요 기술 검증 (실측 요약)

측정은 격리 lab/demo/public-repro 또는 승인된 Live Demo에서 수행했습니다. 상용 SLA가 아닙니다.

| 항목 | 결과 (조건) |
|------|-------------|
| 사용자 수용 | 18/18 PASS |
| SSE 제품 경로 | 단절·재전송 누락 0 (D-020 제품 클라이언트; DOM 표시 지연과 별개) |
| UI DOM 표시 지연 | p95≈289ms (n=40, 로컬 시연 조건) |
| WebRTC | 브라우저 `framesDecoded` 증가로 재생 확인 (FFmpeg JPG ≠ 브라우저 PASS) |
| Live Demo 외부 | HTTPS · 1/4/9 분할 실재생 · 금지 API 403 · ACK/감사 |
| 공개 스냅샷 | 원본 Git 이력·DB dump 미포함 (verify-public) |

## 제한 사항

- Release **BLOCKED** — 운영 고객 배포 승인과 무관한 포트폴리오 공개입니다.
- Live Demo는 제한된 operator · 가상 ACK · 요청 빈도 제한.
- TURN/유료 중계·추가 TCP 개방은 범위 밖.
- 원본 Private 저장소 이력·운영 시크릿·내부 증거는 공개하지 않습니다.

## 라이선스

**All Rights Reserved** — 저작권자 woon-kil.  
포트폴리오 열람·clone은 허용. 재배포·상용 전용 사용은 사전 서면 동의 필요.  
제3자 라이브러리·OSM 타일 등 기존 라이선스는 유지됩니다. 자세한 내용: `LICENSE`.

## 공개 스냅샷 정책

기능 수정은 개발 원본에서만 하고 `scripts/export-public.sh`로 재추출합니다.  
가이드: `docs/PUBLIC-REPOSITORY-GUIDE.md`.
