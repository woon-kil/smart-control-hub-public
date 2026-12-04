# Cursor 최초 작업: POC-01
목표: 합성 H.264 RTSP → MediaMTX → 외부 브라우저 WebRTC 실증.
1. Docker/FFmpeg/브라우저/서버 네트워크 가용성 조사; 버전 고정. 운영 설정 변경 없이 로컬 격리 환경부터.
2. 합성 시간 표시 영상 생성 및 RTSP 발행. MediaMTX 설정 작성; WHEP HTTPS 프록시 및 ICE 후보 확인.
3. 로컬 재생 확인 후 승인된 외부 테스트 서버에서 두 네트워크로 각 5회 재생. UDP 차단 시 TCP/TURN 비교. 실제 서버 접근 불가면 BLOCKED_EXTERNAL.
4. 무권한 WHEP 및 직접 접근 거부 검증. 자격증명은 환경 변수/비밀 저장소에만.
5. 첫 프레임 시간, 영상 지연(동기화된 시계 또는 동일 화면 촬영), ICE 후보 유형, 실패 횟수 기록. docs/ACCEPTANCE.md 기준 적용.
6. evidence/POC-01/에 명령, 환경, 원시 측정, 로그, SHA 기록. 독립 검수 요청. 제품 기능 구현으로 범위 확장 금지.
