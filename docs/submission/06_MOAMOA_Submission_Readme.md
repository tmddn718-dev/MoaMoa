# 모아모아 — Daum UX Design 과제 제출 안내

서로 다른 조건과 취향을 가진 사람들이 함께 식당을 정하고 예약하는 모바일 경험입니다.

## 제출물 상태
| 항목 | 상태 |
|---|---|
| [설명 자료 PDF (10쪽)](01_MOAMOA_Case_Study.pdf) | 작성됨. 저장소본은 지원자명을 비움(공개 저장소). 작업 기간 비어 있음 |
| [페이지별 문구](02_MOAMOA_UX_Writing.md) | PDF를 만들 때 함께 갱신 |
| [Figma 디자인·프로토타입](https://www.figma.com/design/ExcZyJf8xf6qBCntUYoUAl) (과제 필수) | 만듦. **평가자 공유 권한 설정 전** |
| [웹 프로토타입](https://tmddn718-dev.github.io/MoaMoa/) | 공개됨 (GitHub Pages, `gh-pages` 브랜치) |
| 디자인 캔버스 (보조) | https://claude.ai/artifact/6UNG42AbG1GYumk29Q8SLM — 비공개 |
| 시연 영상 | 없음 |

## 권장 체험 순서
웹 프로토타입 첫 화면에서 ① 친구들과 식당 정하기 → ② 예약 시간이 마감됐어요 → ③ 조건에 맞는 식당이 없어요(동의·거절). 상단 안내의 "시연 ·" 버튼은 다른 구성원의 행동을 대신 불러옵니다.

접속: https://tmddn718-dev.github.io/MoaMoa/ · 로컬 실행: `npm install` 후 `npm run dev`

재배포: `npm run build` 후 `dist/` 내용을 `gh-pages` 브랜치에 커밋·푸시 (main을 푸시해도 자동 반영되지 않음)

## Figma 구성
00 Start Here · 01 Case Study(PDF를 이미지로 넣은 10프레임) · 02 Prototype(시작점 4개) · 03 All Screens(S01~S10 24개 + 추가 X) · 04 UX Flow & Logic · 05 Components & Styles · 06 Research & AI Log.
화면은 앱 마크업을 변환한 레이어입니다. 컴포넌트 인스턴스는 버튼·상태 표시줄·홈 인디케이터만 적용했습니다.

## 시연용 데이터
식당·구성원·예약 정보는 모두 가상입니다. 실제 예약·결제·메시지 전송은 없습니다.

## 구현 범위
- 구현: 조건 입력, 후보 비교, 참석·선호 응답, 음식 제한 확인, 예약 요청·완료, 시간 변경 재확인, 예산 조정 동의, 미응답·의견 충돌·요청 실패·결과 불명 상태(시연 패널)
- 미구현: 서버, 기기 간 동기화, 실제 예약 API, 로그인, 결제, 알림

## AI 활용
AI 웹 탐색(리서치), ChatGPT(개선안 탐색), Claude Code(구현·점검·문서·설명 자료 초안), Claude 디자인 캔버스, Figma 이미지 생성(식당 사진 3장, `gemini-3.1-flash-image`). 상세: [AI_USAGE.md](../AI_USAGE.md)

## 제출 전 직접 할 일
- [ ] PDF 문장이 본인 생각과 같은지 읽고 고치기 (`scripts/casestudy.mjs` 수정 후 `node scripts/casestudy.mjs`)
- [ ] 리서치 원문 링크 4개를 직접 열어 요약이 맞는지 확인
- [ ] PDF 10쪽 "직접 보고 고친 것"을 실제 작업대로 확인
- [ ] `AI_USAGE.md`의 "직접 검토·수정" 채우기, 리서치에 쓴 AI 도구 이름 적기
- [ ] 작업 기간을 넣어 제출용 PDF 만들기: `APPLICANT=이름 PERIOD=기간 OUT=../제출/01_MOAMOA_Case_Study.pdf node scripts/casestudy.mjs`
- [ ] Figma 공유를 "링크가 있는 모든 사용자 · 보기"로 바꾸고 시크릿 창에서 확인
- [ ] Figma에서 ▶ 재생해 시나리오 3개를 직접 눌러보기
- [ ] 휴대폰 카메라로 PDF의 QR코드 스캔해 보기

## 설명 자료 검수 결과 (2026-12-09)
확인함: 10쪽 · 핵심 화면 7개 · 페이지 이미지 눈 검수(잘림 없음) · PDF 링크 주소 7개 모두 HTTP 200 · 1쪽과 10쪽 QR코드를 macOS 인식기로 해독해 웹 주소와 일치.
확인 안 함: 실제 휴대폰 QR 스캔 · 로그인하지 않은 상태의 Figma 열람 · 리서치 원문 대조 · 제3자 읽기 검수.
배포는 Vercel이 아니라 GitHub Pages입니다. QR코드는 macOS CoreImage로 만든 `qr_live.png`이며 주소가 바뀌면 다시 만들어야 합니다.
