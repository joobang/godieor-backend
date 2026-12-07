# OPS-07 · GitHub Actions KOBIS 페이지 한도 복구

- requirement ID: PROD-005/006/007/009, GD-005/006/007/009. 승인 기준은 verifier `acceptance.yaml` 원본을 참조하며 변경하지 않음.
- 상태: 진행 중 — 로컬 수정·검증 완료, GitHub PR/운영 배포 및 실제 KOBIS 재수집 확인 대기.
- 담당 세션: Codex. 종료 시 담당 해제.
- 시작 기준: backend remote `dev` SHA `5602f051bc195ffc77a650918ab8f0e4e503e189`; branch `codex/kobis-date-window-20261207`. 사용자 체크아웃 `main`은 ahead/behind 및 `data/curated/ott-reviewed-mappings.json` dirty 상태였으므로 별도 임시 checkout을 사용하고 원본 변경은 보존.
- 사용자에게 달라지는 동작: KOBIS 결과를 월별로 조회하고 20페이지 한도에 닿은 날짜 범위를 반으로 나눠 계속 읽는다. 하루 구간도 한도 초과면 실패를 유지한다.
- 예상 실패: 날짜 경계 누락/중복, KOBIS가 날짜 파라미터를 무시하는 응답, 하루 단위 초과, 페이지/응답 형식 오류, 조밀한 원천에서 과도한 요청.
- 변경 범위: KOBIS adapter와 회귀 검사, 제공처 범위·운영 기록. API 계약/Prisma migration/verifier 승인 상태/게시 정책 변경 없음.

## 구현·자체 검사

| 실제 명령 | 결과 | 관찰 |
|---|---:|---|
| `npm run build` (Node 24.22.3, 합성 `DATABASE_URL`) | 0 | Prisma client 생성 및 TypeScript 빌드 성공 |
| `node --test tests/provider-sources.test.cjs tests/tving-upcoming.test.mjs` | 0 | 19/19 통과. KOBIS 조밀한 달 재분할 및 하루 상한 실패 포함 |
| `npm test` (Node 24.22.3, 합성 `DATABASE_URL`) | 0 | 397/397 통과, HTTP 경계 검사 포함 |
| `git diff --check` | 0 | 공백 오류 없음 |

테스트 KOBIS 응답은 합성 fixture다. API secret이나 운영 DB는 로컬 검사에 사용하지 않았다. 날짜 기반 TVING/Netflix/TMDB 테스트 fixture는 2026년 11~12월 범위로 고정해 실행 날짜가 바뀌어도 같은 사례를 검사한다.

## 독립 검증 handoff

- app/backend base/head SHA: app 변경 없음. backend base `5602f051bc195ffc77a650918ab8f0e4e503e189`; 최종 head는 Git history 참조.
- API 계약·migration digest: 변경 없음.
- 범위: backend-only 자체 검사. 독립 verifier를 실행하거나 승인하지 않음.
- verifier 기준: 버전/digest 및 승인 상태 불변.
- 남은 확인: 보호된 `dev`/`main` PR의 `test` CI, GitHub 운영 KOBIS 실행, 최신 KOBIS success timestamp 및 API data readback.

## 다음 개발 세션 인계

- 운영 재실행이 성공하면 해당 run ID/시각/범위와 최신 KOBIS 운영 freshness를 기록한다. 실패하면 새 로그의 provider/phase/errorCode부터 재조사한다.
- ADR: `docs/decisions/025-kobis-bounded-date-pagination.md`.
- LEARN-ID: 해당 없음. 이 작업의 제공처별 pagination 선택 및 비용은 ADR-025에 원본 설명으로 기록했다.
- 공통 status/handoff 사본은 OPS-07 완료 결과를 반영할 때 갱신한다.
