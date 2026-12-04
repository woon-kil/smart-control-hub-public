# 공개용 저장소 가이드

## 원칙 (D-SEC-05 ~ D-SEC-08)

| 역할 | 경로 | 규칙 |
|------|------|------|
| 개발 원본 | `~/projects/smart-control-hub/` (feature worktree 포함) | 모든 제품 기능 개발·수정은 여기서만 |
| 공개용 스냅샷 | `~/projects/smart-control-hub-public/` | 검증된 SHA의 배포용 추출물. 직접 기능 개발 금지 |

- 공개용에서 발견한 결함 → 원본에서 수정 → `export-public.sh`로 재추출.
- 원본 Git 이력과 공개용 Git 이력은 분리한다. 원본 `.git`을 복사하지 않는다.
- GitHub Public 전환·push·포트폴리오 Source Code 링크: **D-PUB-01..03 승인** (P-005-PUBLIC-REPOSITORY-PUBLISH-01).

## 추출

```bash
# 반드시 검증된 커밋 SHA (작업 트리 미커밋 변경은 포함되지 않음)
bash scripts/export-public.sh --sha <VERIFIED_SHA> --init-git

# 미리보기
bash scripts/export-public.sh --sha <VERIFIED_SHA> --dry-run
```

- 허용 목록: `config/public-export-allowlist.txt`
- 거부: `.env`, DB dump, `infra/nginx/runtime/`, `*.generated.conf`, `evidence/`, `node_modules`, 외부 심링크 등
- 산출: `smart-control-hub-public/public-export/manifest.json` (+ `manifest.stable.json`)
- **자동 remote push 없음**

## 검증

```bash
bash scripts/verify-public.sh --dest ~/projects/smart-control-hub-public
```

Publication Gate 상태:

1. `NOT_READY`
2. `READY_FOR_REVIEW`
3. `APPROVED_FOR_PUBLICATION` (D-PUB-01..03)
4. `PUBLISHED` (원격 Public push + 포트폴리오 Source Code 링크)

필수 검사 실패·스킵 시 `READY_FOR_REVIEW`가 될 수 없다.

## 반복성

동일 원본 SHA + 동일 allowlist이면 `manifest.stable.json`의 `contentMerkleSha256`과 소스 파일 해시가 일치해야 한다. `exportedAt` 등 가변 메타는 `manifest.json`에만 둔다.

## 운영 주의

- 공개 스냅샷의 Basic/MediaMTX 기본값은 **데모 플레이스홀더**다. 외부 노출 전 반드시 교체.
- lab `:18081`/`:18443` smoke는 기존 lab 도어 읽기 전용 확인이며 운영 HTTPS 검증을 대체하지 않는다.
- Release BLOCKED · P-005 DONE 금지 유지.
