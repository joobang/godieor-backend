# OPS-07 · GitHub Actions KOBIS 페이지 한도 복구

- requirement ID: PROD-005/006/007/009, GD-005/006/007/009. 승인 기준은 verifier `acceptance.yaml` 원본을 참조하며 변경하지 않음.
- 상태: 완료 — 연도 필터와 `totCnt` 기반 페이지 수집으로 수정했고 PR #41을 main에 병합·배포했다. 운영 backfill #51과 API freshness에서 KOBIS 성공을 확인했다.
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

테스트 KOBIS 응답은 합성 fixture다. API secret이나 운영 DB는 로컬 검사에 사용하지 않았다. GitHub main `b1375c6` 운영 수동 실행 `47729126255`는 KOBIS `INVALID_PROVIDER_RESPONSE` 및 poster `KOBIS_MOVIE_ID_MISMATCH` 1건으로 실패했다. 첫 구현의 일자 단위 조회가 KOBIS 연도 필터 계약과 맞지 않아 발생했다.

수정판은 PR [#41](https://github.com/joobang/godieor-backend/pull/41)로 2026-12-07에 main에 병합됐다. 최종 SHA `4948e45732cb3cfa2f5ad3d70ebfe4e7e7fbd371`; CI run `47731024978` 성공. KOBIS 운영 backfill [run #51](https://github.com/joobang/godieor-backend/actions/runs/47731359409)은 2026-12-07 10:48 KST에 성공했다: provider `succeeded`, `published=0`, poster enrichment `success`, `staleKobisIds=0`, `lookupFailures=0`. 같은 시각 Render API calendar freshness에서 KOBIS `lastAttemptStatus=succeeded`, `lastSuccessfulAt=2026-12-07T01:48:59.488Z` 확인. 게시 0건은 그 실행에서 새 후보가 없었다는 뜻이며 수집 성공 여부와 구분한다. Render `/v1/health`도 `status=ok`, DB connected, provider mode를 반환했다.

동일 workflow의 수동 실행 #50은 기본 대상 `all` 상태에서 요청된 것을 확인해 58초 후 취소했다. 이후 run #51은 `main / backfill / kobis` 선택을 실행 로그에서 확인했다.

## 독립 검증 handoff

- app/backend base/head SHA: app 변경 없음. backend base `5602f051bc195ffc77a650918ab8f0e4e503e189`; 최종 head는 Git history 참조.
- API 계약·migration digest: 변경 없음.
- 범위: backend-only 자체 검사. 독립 verifier를 실행하거나 승인하지 않음.
- verifier 기준: 버전/digest 및 승인 상태 불변.
- 독립 verifier 판정은 요청하거나 변경하지 않았다. 운영 상태는 backend API freshness로 확인했다.

## 다음 개발 세션 인계

- 다음 수집 오류가 재발하면 해당 Actions run의 provider/phase/errorCode와 API freshness를 함께 대조한다.
- ADR: `docs/decisions/025-kobis-bounded-date-pagination.md`.
- LEARN-ID: 해당 없음. 이 작업의 제공처별 pagination 선택 및 비용은 ADR-025에 원본 설명으로 기록했다.
- 공통 status/handoff 사본은 OPS-07 완료 결과를 반영할 때 갱신한다.
