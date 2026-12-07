# DATA-88 · Netflix 기프트 12월 5일 일정 복구

- 상태: 작성자 공식 원천 교차검토 완료, 운영 게시 대기.
- 공식 날짜/플랫폼: 인증 계정 Netflix Korea (@NetflixKR)가 2026-11-24 11:05 KST 게시한 “김우빈 주연 <기프트>, 12월 5일 넷플릭스에서.” [원문](https://x.com/NetflixKR/status/2125048005199897003).
- 작품 식별: Netflix 한국 작품 ID 83132023 [공식 작품 페이지](https://www.netflix.com/kr/title/83132023). TMDB tv/302987 시즌 1의 2026-12-05 날짜는 이름·작품 식별 보조로만 사용하고 Netflix 플랫폼/공개일 근거로 사용하지 않는다.
- 중복/기존값: 2026-12-07 운영 API에서 KR·OTT·2026-12-05 날짜 조회 결과 items=0, freshness의 ott_reviewed 최근 성공 기록을 확인했다. 기존 플랫폼 행을 덮어쓰지 않고 Netflix premiere로 등록한다.
- 정밀도: date_only 2026-12-05, 시즌 번호 null, 시각 null. 공지에 없는 값을 추정하지 않는다.
- 원인: Netflix 자동 검토는 공식 월간 일정과 Netflix 작품 상세 대조를 요구한다. 이 일정은 해당 목록에서 빠졌고, 이전 TVING Ads/Wavve 합동 목록은 Netflix 플랫폼 근거가 아니어서 hold 상태였다. NetflixKR 게시물이 정확한 플랫폼·날짜 근거를 보완한다.
- 반영 파일: curated candidate snapshot + matching opaque candidate revision/content/event keys. API contract, migration, acceptance/verdict unchanged.
- 운영 게시에는 daily-collection workflow를 mode=backfill, backfill_target=ott로 실행한다. 이후 운영 API에서 12월 5일 Netflix 항목 1건과 재실행 중복 0건을 확인한다.
- 작성자 근거 검토이며 독립 검증 승인은 아니다. 실제 운영 DB 게시 전.
