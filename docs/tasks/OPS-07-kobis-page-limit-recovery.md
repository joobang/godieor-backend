# OPS-07 · GitHub Actions KOBIS 페이지 한도 복구

- requirement ID: PROD-005/006/007/009, GD-005/006/007/009. 승인 기준은 verifier `acceptance.yaml` 원본을 참조하며 변경하지 않음.
- 상태: 진행 중 — 첫 수정은 배포됐지만 운영 재수집에서 공식 API 날짜 필터 계약 위반을 확인. 수정판 구현 중이며 새 배포/운영 재수집 확인 대기.
- 담당 세션: Codex. 종료 시 담당 해제.
- 시작 기준: backend remote `dev` SHA `5602f051bc195ffc77a650918ab8f0e4e503e189`; branch `codex/kobis-date-window-20261207`. 사용자 체크아웃 `main`은 ahead/behind 및 `data/curated/ott-reviewed-mappings.json` dirty 상태였으므로 별도 임시 checkout을 사용하고 원본 변경은 보존.
- 사용자에게 달라지는 동작: KOBIS 공식 연도 필터와 응답 `totCnt`를 사용해 모든 결과 페이지를 읽는다. 500페이지 초과나 응답 총건수 불일치는 성공으로 게시하지 않는다. 포스터 보강에서 조회 ID가 현재 KOBIS 응답과 다른 낡은 ID는 명시 집계하고 해당 후보만 건너뛴다.
- 예상 실패: KOBIS 오류 envelope/잘못된 페이지 응답, 총건수 변경, 500페이지 초과, 포스터 TMDB 조회 실패. 제품 시작일은 완전한 연도 목록을 수신한 뒤 필터링한다.
- 변경 범위: KOBIS adapter와 회귀 검사, 제공처 범위·운영 기록. API 계약/Prisma migration/verifier 승인 상태/게시 정책 변경 없음.

## 구현·자체 검사

| 실제 명령 | 결과 | 관찰 |
|---|---:|---|
| `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/godieor_test npm run build` | 0 | TypeScript/Prisma client 빌드 성공 |
| `node --test --test-name-pattern='KOBIS|stale KOBIS|dry run' tests/provider-sources.test.cjs tests/theatrical-posters.test.mjs` | 0 | 6/6 통과. 21페이지 연도 조회, 500페이지 상한, stale ID 안전 건너뛰기 |
| `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/godieor_test npm test` | 1 | 392개 중 391개 통과. 유일한 실패는 sandbox loopback listen `EPERM`; GitHub CI의 실제 HTTP 검사에서 재확인 필요 |
| `git diff --check` | 0 | 공백 오류 없음 |

테스트 KOBIS 응답은 합성 fixture다. API secret이나 운영 DB는 로컬 검사에 사용하지 않았다. GitHub main `b1375c6` 운영 수동 실행 `47729126255`는 KOBIS `INVALID_PROVIDER_RESPONSE` 및 poster `KOBIS_MOVIE_ID_MISMATCH` 1건으로 실패했다. 이 기록을 근거로 수정판을 재검증하고 다시 배포한다.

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
