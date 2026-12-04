# Git 정책 (HARNESS-01 / D-010~D-017)

## 구조 Gate vs 제품 Gate

- **구조 Gate** (`scripts/gate.sh`): 문서·DAG·필수 파일만. 앱 테스트를 대체하지 않는다.
- **제품 Gate**: 기능별 AC 실측·증거·동일 SHA CI·독립 검수. 구조 Gate PASS ≠ 제품 PASS.

## D-010 기능 단위 자동 Commit

의미 있는 기능 단위 완료 시 Conventional Commits로 자동 commit한다. 비밀키·`.env`·자격증명은 제외한다.

## D-011 기능 브랜치 자동 Push

승인된 원격(`origin`)의 `feat/<ID>`에 push한다. **기본 브랜치(현재 `master`)에 직접 push는 금지**(PR 병합 경로만). 브랜치 이름을 임의로 `main`으로 바꾸지 않는다.

## D-012 Draft PR + CI

기능 브랜치 push 후 Draft PR을 생성(또는 재사용)하고 CI를 실행한다. PR base는 저장소 기본 브랜치(`master`)다.

## D-013 BLOCKED여도 안전 Push

외부망 AC BLOCKED 등이어도 **안전한 구현·증거**는 feature 브랜치에 push할 수 있다. BLOCKED를 DONE으로 위장하지 않는다.

## D-014 기본 브랜치 자동 병합 조건

동일 SHA에 대해 **제품 Gate + CI + 독립 검수 PASS**가 모두 충족되면 기본 브랜치(`master`)로 자동 병합한다.  
미충족(외부망 BLOCKED, 독립 검수 미완 등)이면 병합하지 않는다. 문서의 구 `main` 표현은 이 저장소에서 `master`를 가리킨다.

## D-015 Force / 파괴적 Git 금지

`--force` / `--force-with-lease`(명시 승인 없는 경우) / hard reset 등 파괴적 명령 기본 금지.

## D-016 Release·운영 배포

Release 및 운영 배포는 **사용자 승인** 유지. Release는 기본 BLOCKED.

## D-017 적용 순서

HARNESS-01 정책 반영 후 POC-01 push 및 POC-02 병렬 진행이 허용된다.

## D-018~D-020 (PRODUCT-RESUME-03)

- D-018: 승인된 Linux 호스트 읽기 전용 조사만. 배포·방화벽·DNS·비용 작업은 별도 승인.
- D-019: `master` classic branch protection + Ruleset(`master-d014-protection`). 필수 CI=`Bootstrap structure gate`, strict, force/delete 금지, PR 필수·승인 수 0. 구조 CI ≠ 제품 Gate.
- D-020: P-001에 제품 SSE 클라이언트 장애 복구 AC 추가(POC-02 재개발 아님).

## 병합 직전 검사 (F-013)

queued/in_progress/pending/failure/누락 check 또는 HEAD≠검수 SHA이면 병합하지 않는다.

## 독립 검수 격리 (F-014)

검수별 frozen SHA·worktree·증거 경로. 검수 중 SHA 변경 시 tip PASS 승격 금지. SUPERSEDED는 보존.
