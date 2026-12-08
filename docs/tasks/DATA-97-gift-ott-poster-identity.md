# DATA-97 · 기프트 OTT 포스터 식별 매핑 (2026-12-08)

- 요구: 기존 PROD-009/GD-009 포스터 보강 범위. 승인 기준과 API 계약은 변경하지 않는다.
- 시작 기준: backend `dev` HEAD `b80ac958fe25e2c78ce21c8638774b1a06f49f79`; 작업 브랜치 `codex/gift-poster-identity-20261208`. 앱 checkout의 사용자 dirty 상태에는 접근하지 않았다.
- 증상: 운영의 Netflix·TVING 2026-12-05 이벤트는 콘텐츠 ID `c4626640-6b5b-4aae-85cd-e5c94a9d5481`를 공유하지만 포스터 URL이 비어 있다. 이전 OTT 포스터 실행은 ID 매핑 저장·포스터 업데이트 0건이었다.
- 원인: 포스터 보강기는 검증 별칭에서 제목·날짜·플랫폼·이벤트 종류와 TMDB 종류·ID·상세 제목을 모두 요구한다. 후보 설명에 TMDB ID만 언급되어 있고 curated identity 파일에 두 플랫폼 별칭이 없어, 공개 이벤트가 poster enrichment의 검증된 ID 경로를 통과하지 못했다.
- 변경: TMDB TV `302987`의 상세 제목 `기프트`와 포스터를 확인한 뒤, 기존 검토된 한국 출시 날짜/플랫폼에 묶인 Netflix·TVING 별칭을 각각 추가했다. TMDB를 공개일 또는 서비스의 근거로 사용하지 않는다.
- 예상 실패 사례: 잘못된 TMDB ID/유사 제목, 한 플랫폼 별칭 누락, 이벤트의 제목·날짜/종류 불일치, TMDB의 poster_path 부재, 콘텐츠는 갱신됐으나 운영 API 캐시/게시 경로에서 URL이 보이지 않는 경우.

## 구현·자체 검사

| 실제 명령/작업 | 결과 | 관찰 |
|---|---|---|
| GitHub API에서 기존 curated JSON fetch 후 JSON.parse 및 별칭 추가 | 성공 | `identityVerified=true`, `tv/302987`, Netflix·TVING 각각 등록 |
| 후속 PR 검증과 운영 OTT backfill | 진행 중 | 완료 뒤 run ID, 실제 poster report, production API 결과를 이 카드에 기록 |

## 다음 개발 세션 인계

- 변경 파일: `data/curated/ott-poster-tmdb-identities-2026-11-19.json`, 본 카드.
- 완료 조건: 변경이 보호된 `dev`에 merge되고 Actions OTT backfill이 poster enrichment를 성공 완료한 뒤 live content API의 `posterUrl` 및 이미지 주소 HTTP 응답 확인.
- 실행 상태·검사 미실행 사유·최종 커밋 SHA는 작업 종료 시 업데이트한다.
- 계약·migration·acceptance/verdict 불변. 별도 통합 verifier PASS를 주장하지 않는다.

## 결정·학습 기록

- ADR: 해당 없음. 기존 검증 별칭 보강 동작을 사용한다.
- LEARN-ID: 해당 없음. 새 일반 기술 학습이 아니라 검증된 데이터 식별 매핑 한 건의 보완이다.
