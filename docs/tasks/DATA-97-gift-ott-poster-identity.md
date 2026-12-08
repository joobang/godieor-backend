# DATA-97 · 기프트 OTT 포스터 식별 매핑 (2026-12-08)

- 요구: 기존 PROD-009/GD-009 포스터 보강 범위. 승인 기준과 API 계약은 변경하지 않는다.
- 증상: 운영의 Netflix·TVING 2026-12-05 이벤트는 콘텐츠 ID `c4626640-6b5b-4aae-85cd-e5c94a9d5481`를 공유하지만 포스터 URL이 비어 있었다.
- 원인: 포스터 보강기는 검증 별칭에서 제목·날짜·플랫폼·이벤트 종류와 TMDB 종류·ID·상세 제목을 모두 요구한다. 후보 설명에 TMDB ID만 언급되어 있고 curated identity 파일에 두 플랫폼 별칭이 없어, 이벤트가 검증된 ID 경로를 통과하지 못했다.
- 변경: TMDB TV `302987`의 상세 제목 `기프트`와 포스터를 확인하고, 기존 검토된 한국 출시 날짜/플랫폼에 묶인 Netflix·TVING 별칭을 각각 등록했다. TMDB를 공개일 또는 서비스의 근거로 사용하지 않는다.

## 구현·자체 검사

| 실제 명령/작업 | 결과 | 관찰 |
|---|---|---|
| curated JSON fetch + JSON.parse | 성공 | Netflix·TVING 두 별칭을 각각 추가했고 검증 필드를 확인 |
| dev PR #44 CI / disposable PostgreSQL·HTTP 검증 | 성공 | run 47988460042, 모든 단계 성공 |
| 운영 Actions OTT backfill | 성공 | run #56, ID 47988770982. OTT 게시와 verified OTT poster enrichment 모두 성공 |
| poster enrichment 보고서 | 성공 | 94 이벤트 중 포스터 88→90, identity 88→90, `postersUpdated=1`, `identitiesSaved=1`, 조회 실패 0 |
| 운영 Content API | 성공 | `/v1/contents/c4626640-6b5b-4aae-85cd-e5c94a9d5481`가 `https://image.tmdb.org/t/p/w500/w3NxDgY72aQ8AphxUPGGH5rd2RV.jpg` 반환 |
| TMDB 이미지 URL HEAD | HTTP 200 | image/jpeg 확인 |
| 별도 검증 | 미실행 | 독립 verifier PASS를 주장하지 않는다 |

- 같은 실행의 일반 OTT 신규 발견에는 TVING `TVING_UPCOMING_SCOPE_CHANGED`, Coupang `COUPANG_INDEX_HTTP_403` 경고가 있었다. Reviewed OTT publish 및 poster 작업은 성공했고, 이 원천 경고는 본 작품의 검증 포스터 반영 결과와 분리한다.
- main 릴리스에서도 매핑이 유지되도록 검증 별칭 변경을 main에 별도 PR로 승격한다. DB 스키마·API 계약·migration·acceptance 변경 없음.

## 다음 개발 세션 인계

- dev 반영: PR #44, merge `82e09416a2f29eeaba2cd29794b2e99eeb148d3c`.
- 운영 데이터 반영: Actions run #56. 앱 API에서 포스터를 확인했고 이미지 원본은 HTTP 200.
- 다음 행동: main 승격 PR의 CI/merge를 마치고, 필요하면 Render main deploy 상태만 확인한다. 운영 데이터는 이미 반영되어 있다.
- 변경 파일: `data/curated/ott-poster-tmdb-identities-2026-11-19.json`, 본 카드.

## 결정·학습 기록

- ADR: 해당 없음. 기존 검증 별칭 보강 경로 사용.
- LEARN-ID: 해당 없음. 한 작품의 검증된 데이터 식별 매핑 보완이며 별도 일반 학습 문서는 만들지 않는다.
