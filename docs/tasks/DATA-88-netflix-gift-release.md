# DATA-88 · 「기프트」 TVING/Netflix 일정 복구

- 상태: 작성자 공식 원천 교차검토 완료, 운영 게시 대기.
- 운영 API 확인: 2026-12-07 KR·OTT·2026-12-05 조회는 items=0, freshness의 ott_reviewed 최근 성공 기록을 반환했다.
- TVING 식별 오류: 이전 검토 자료의 P ID P001793657은 「기프트」가 아니라 「보검매직컬 시즌2」로 연결된다. 올바른 공식 작품 페이지는 [TVING 기프트 P001793412](https://www.tving.com/contents/P001793412)이며 페이지에서 김우빈·서은수 출연과 1·2화 목록을 확인했다.
- TVING 날짜: 공식 [TVING Ads 공개예정 목록](https://www.tvingads.com/content)의 기프트 카드가 2026-12-05로 표시된다. Ads는 TVING/Wavve 합동 목록이므로 공식 TVING 프로그램 페이지와 작품·출연진·에피소드 정체성을 추가 대조했다. TVING 페이지는 방영과 TVING 시청 가능 시점이 다를 수 있다고 고지하므로 시각은 넣지 않았다.
- Netflix 날짜/플랫폼: Netflix Korea 인증 계정의 2026-11-24 11:05 KST 게시물 “김우빈 주연 <기프트>, 12월 5일 넷플릭스에서.” [원문](https://x.com/NetflixKR/status/2125048005199897003), Netflix KR title 83132023 [작품 페이지](https://www.netflix.com/kr/title/83132023).
- 작품 식별 보조: TMDB tv/302987, 시즌 1 날짜 2026-12-05. TMDB를 플랫폼/공개일 승인 근거로 쓰지 않는다.
- 반영 자료는 같은 작품 contentKey 아래 TVING과 Netflix의 별도 eventKey 두 개를 쓴다. 두 일정 모두 date_only 2026-12-05이며 시즌/시각 null이다.
- API contract, migration, acceptance/verdict unchanged. 이 기록은 작성자 근거 검토이며 독립 검증 승인이 아니다. 운영 DB 게시 전.
- PR 검사를 통과한 뒤 dev 반영, OTT 전용 운영 수집, 운영 API의 플랫폼 2건/동일 작품 연결/재실행 중복 0건을 확인한다.
