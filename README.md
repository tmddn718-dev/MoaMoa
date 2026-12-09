# 모아모아 (MOAMOA) 프로토타입

웹 프로토타입: https://tmddn718-dev.github.io/MoaMoa/

[PRD](docs/PRD.md)와 [현행 디자인 시스템](docs/DESIGN_SYSTEM.md)을 기반으로 만든 모바일 웹 시연물입니다. 모든 식당·예약 데이터(주소·주차 안내 포함)는 가상이고 식당 사진은 AI 생성 이미지이며 Daum의 공식 서비스가 아닙니다.

## 실행
```bash
npm install
```
```bash
npm run dev
```
`npm test`(규칙·색 대비 검사), `npm run build`(`dist/` 정적 배포본). 주소에 `?demo=0`을 붙이면 시연 패널이 숨겨집니다.

## 시연 순서
첫 화면에서 시나리오 3개(정상 예약 · 19:00 마감 · 예산 조정) 중 하나를 고르면 상단 안내를 따라 체험할 수 있습니다. 제출 자료는 [docs/submission](docs/submission/06_MOAMOA_Submission_Readme.md)에 있습니다.

### 상단 "시연 패널"
시나리오 A~F의 단계는 [docs/PROTOTYPE_SCENARIOS.md](docs/PROTOTYPE_SCENARIOS.md)에 있습니다. 필수 시연은 A(정상 흐름)와 D(19:00 예약 마감)입니다.

## 구조
- `src/styles/tokens/` Primitive → Semantic (alias). HEX는 `primitive.css`에만
- `src/components/` ui(Core) · patterns(도메인) · DemoPanel
- `src/screens/` S01~S07 · `src/logic.ts` 조건·응답·예약 규칙

데이터는 브라우저 localStorage에만 저장되고 기기 간 동기화는 없습니다. 참여 링크는 복사만 되며 다른 기기에서는 모임이 보이지 않습니다.

## 문서
- [PRD](docs/PRD.md)
- [디자인 시스템](docs/DESIGN_SYSTEM.md)
- [사용자 조사](docs/USER_RESEARCH.md)
- [QA 결과](docs/QA_REPORT.md)
- [UX/UI 변경 기록](docs/UXUI_CHANGELOG.md)
