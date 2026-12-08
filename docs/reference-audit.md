# 레퍼런스 분석 (2026-12-08)

## 1. Daum 실제 화면 (Computed Style 측정값, 공식 브랜드 가이드 아님)
확인한 화면: m.daum.net 메인, search.daum.net 검색 결과. **뉴스·스포츠는 확인하지 않았습니다.**

| 항목 | Daum 측정값 | 모아모아 제안값 | 판단 |
|---|---|---|---|
| 강조 파랑 | #1E84FF (메인) | brand #3478F6 | 유지. 흰 글자 버튼은 #2464DB로 대비 확보 |
| 검색 링크 | #004BCC | text/link #1C50B5 | 유사, 유지 |
| 옅은 배경 | #F2F4F7, #F3F4F7 | gray/100 #F2F4F6 | 사실상 동일 |
| 본문 글자 | 검정 불투명도 0.88 / 0.76 / 0.48 | gray/900·700·600 | 단색 토큰 유지 |
| 구분선 | 검정 불투명도 0.1 | gray/200 | 유사 |
| 서체 | 시스템 서체 | Pretendard | 제안 서체로 구분 표기 |

권장 수정: 필수 수정은 없습니다. 더 Daum에 가깝게 하려면 `--blue-500`만 #1E84FF 계열로 조정하면 됩니다.

## 2. 유아이볼 레이아웃 참고
| 참고 화면 | 가져온 것 | 적용 |
|---|---|---|
| [캐치테이블 예약내역](https://uibowl.io/name/%EC%BA%90%EC%B9%98%ED%85%8C%EC%9D%B4%EB%B8%94?patterns=%EB%82%B4%EC%97%AD&patternName=%EC%98%88%EC%95%BD%EB%82%B4%EC%97%AD) | 상태 배지 + 썸네일·핵심 정보 + 하단 액션 카드 | S03 식당 카드, S06 확정 정보 |
| [바나프레소 주문하기](https://uibowl.io/name/%EB%B0%94%EB%82%98%ED%94%84%EB%A0%88%EC%86%8C?patterns=%EC%98%88%EC%95%BD%C2%B7%EA%B2%B0%EC%A0%9C&imgId=cmvg2lmxr009gjq067u3unuub) | 섹션별 선택 칩 + 비활성 칩 + 하단 고정 CTA | S02 조건 입력, S07 대체 시간 |
| [빽다방 배달](https://uibowl.io/name/%EB%B9%BD%EB%8B%A4%EB%B0%A9?patterns=%EC%98%88%EC%95%BD%C2%B7%EA%B2%B0%EC%A0%9C&patternName=%EB%B0%B0%EB%8B%AC) | 바텀시트로 보조 정보 처리 | 식당 상세, 시연 패널 |
| [마이비 취향투표](https://uibowl.io/name/%EB%A7%88%EC%9D%B4%EB%B9%84?patterns=%EA%B2%8C%EC%9D%B4%EB%AF%B8%ED%94%BC%EC%BC%80%EC%9D%B4%EC%85%98&patternName=%EB%A7%88%EC%9D%B4%EB%A1%9C%EB%98%90%20%EC%B7%A8%ED%96%A5%ED%88%AC%ED%91%9C) | 진행률 막대 + 밑줄 탭 | S05 내 의견 / 모임 현황 |

캐치테이블 자료는 2023-11 수집본이라 현재 서비스 상태와 다를 수 있습니다.

## 3. 유아이볼 운영 서비스 재검토 · 3차 개선

| 참고 화면 | 직접 확인한 패턴 | 모아모아 반영 |
|---|---|---|
| [피들 투표](https://uibowl.io/name/%ED%94%BC%EB%93%A4?patterns=%EA%B2%8C%EC%9D%B4%EB%AF%BC%ED%94%BC%EC%BC%80%EC%9D%B4%EC%85%98&patternName=%ED%88%AC%ED%91%9C) | 카드 목록 위에 투표 행동을 강하게 배치 | 홈에서 의견 취합 이후 행동 문구를 결과 확인과 최종 선택으로 구체화 |
| [마이비 취향투표](https://uibowl.io/name/%EB%A7%88%EC%9D%B4%EB%B9%84?patterns=%EA%B2%8C%EC%9D%B4%EB%AF%BC%ED%94%BC%EC%BC%80%EC%9D%B4%EC%85%98&patternName=%EB%A7%88%EC%9D%B4%EB%A1%9C%EB%98%90%20%EC%B7%A8%ED%96%A5%ED%88%AC%ED%91%9C) | 탭·진행 상태·선택 규칙을 먼저 설명하고 선택지를 이어서 배치 | 의견 카드 앞에 분포 막대 범례, 추천 카드에 `우선 검토` 상태 추가 |
| [아파트너 주민투표](https://uibowl.io/name/%EC%95%84%ED%8C%8C%ED%8A%B8%EB%84%88?patterns=%EA%B8%B0%ED%83%80&patternName=%EC%84%9C%EB%B9%84%EC%8A%A4%EC%95%88%EB%82%B4%20-%20%EC%A3%BC%EB%AF%BC%ED%88%AC%ED%91%9C) | 한 화면에서 목적 설명과 단일 참여 행동을 분리 | 홈 주요 행동과 보조 비교 행동의 목적을 문구로 분리 |
| [BookMyShow 예약내역](https://uibowl.io/name/BookMyShow?patterns=%EB%82%B4%EC%97%AD&patternName=%EC%98%88%EC%95%BD%EB%82%B4%EC%97%AD) | 예약 카드 안에 상태 라벨·핵심 정보·후속 행동을 묶음 | 예약 전 단계에도 `완료/전체` 상태와 진행 막대를 먼저 노출 |
| [카모아 예약내역](https://uibowl.io/name/%EB%A0%8C%ED%8A%B8%EC%B9%B4%20%EC%B9%B4%EB%AA%A8%EC%95%84?patterns=%EB%82%B4%EC%97%AD&patternName=%EC%98%88%EC%95%BD%20%EB%82%B4%EC%97%AD), [투루카 예약내역](https://uibowl.io/name/%ED%88%AC%EB%A3%A8%EC%B9%B4?patterns=%EB%82%B4%EC%97%AD&patternName=%EC%98%88%EC%95%BD%EB%82%B4%EC%97%AD) | 빈 내역은 중앙의 짧은 설명과 하단 단일 CTA로 복구 경로를 제시 | 기존 식당 없음·후보 없음 상태가 같은 원칙을 따르는지 재확인, 구조 변경 없음 |

유아이볼은 출시 화면을 수집한 레퍼런스 DB이고, 위 패턴의 선택·재구성과 코드 반영은 모아모아 프로토타입 작업에서 수행했습니다.
