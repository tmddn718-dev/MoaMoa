# 모아모아 디자인 시스템 (2026-12 Surface 개선)

`MOAMOA_DESIGN_SYSTEM_v2.0.md`의 색·면·글자 규칙을 이 문서가 대체해요. 값의 원본은 코드예요: `moamoa/src/styles/`.

## 토큰 구조
Primitive(`tokens/primitive.css`, HEX는 여기만) → Semantic(`tokens/semantic.css`) → Component(같은 파일, 4개만).

### Surface
| 요청 이름 | 코드 변수 | HEX | 용도 |
|---|---|---|---|
| surface.canvas | `--color-bg-page` | #F5F6F8 | 탐색·판단 화면 배경 |
| surface.primary | `--color-bg-surface` | #FFFFFF | 카드 |
| surface.secondary | `--color-bg-subtle` | #F4F5F7 | 카드 안 정보 그룹 |
| surface.selected | `--color-bg-selected` | #EDF3FF | 선택한 칩·응답·변경 시간 |
| surface.information | `--color-bg-information` | #EDF3FF | 다음 행동 카드 |
| surface.success | `--color-status-success-bg` | #E5F5EF | 완료·확인 |
| surface.warning | `--color-status-warning-bg` | #FFF4E3 | 추가 확인 |
| surface.error | `--color-status-error-bg` | #FCEBEC | 실패·미충족 |
| surface.disabled | `--color-action-disabled` | #ECEFF3 | 비활성 |

`--color-bg-canvas`(흰색)는 입력·비교·완료 화면 배경이에요.

### Brand · Text · Border
- brand.primary #2563D9 · pressed #1C4FB5 · brand.strong #1D4FB8 · brand.soft #EDF3FF
- text: primary #191F28 · secondary #475467 · tertiary #667085 · brand #1D4FB8 · success #007A69 · warning #986000 · error #C73535 · disabled #98A2B3
- border: default #E5E7EB · subtle #E9ECF0 · interactive #8993A1 · selected #2563D9 · error #C73535

### Component
`--card-padding` 16 · `--card-radius` 16 · `--input-height` 52 · `--button-primary-height` 56

## 글자 (Pretendard, tabular-nums)
| 클래스 | 크기/행간 | 굵기 |
|---|---|---|
| `.num` | 28/36 | 700 |
| h1 | 24/32 | 700 |
| h2 | 18/26 | 600 |
| h3 | 18/26 | 600 |
| `.price` | 16/24 | 600 |
| body, `.title-lg` | 16/24 | 400 / 600 |
| `.sub` `.meta` | 14/21 | 400 |
| `.cap` | 13/19 | 400 |
| 상태 글자 | 13/19 | 500 |

## 간격 · Radius
- 4px 기반 `--spacing-1…20` (= 4…80px). 페이지 여백 20(359px 이하 16), 헤더 56, 섹션 32, 카드 사이 12.
- 요청 radius ↔ 코드: xs 4=`xs` · sm 8=`md` · md 12=`lg` · lg 16=`xl` · xl 20=`2xl` · full=`full`
- 그림자는 하단 고정 영역·시트·다이얼로그·토스트에만.

## 화면별 배경
모든 화면은 흰색이에요. 묶음이 필요할 때만 `.box`(회색)·`.box.warning`·`.fit`을 써요.

## 상태 색 (2026-12-08 Calm & Clear)
정상(참석 가능·예산 충족·예약 가능·응답 완료)은 색과 아이콘 없이 글자로. 성공색은 예약 완료에만. 미응답은 오류가 아니에요.

## 컴포넌트 (`components/ui.tsx`, `patterns.tsx`)
| 컴포넌트 | 상태·변형 | 규칙 |
|---|---|---|
| Button | primary·secondary·outline·ghost·danger / xl·lg·md·sm / disabled·loading | 화면의 채운 주요 버튼은 하나 |
| `.card` | 기본 · `.subtle` · `.info` · `.selectable(.selected)` · `.flush` | 선택은 테두리+라디오, 면을 채우지 않음 |
| Checks | 충족(회색)·warning·error | 아이콘·배경 없는 글자 줄 |
| `.counter` · `.pick` | | 인원 Stepper · 후보 선택 체크박스 |
| Status | 5톤 | 글자만. 정상·중립은 회색, 확인 필요 주황, 문제 빨강 |
| attendanceNote | 어려움·확인 필요·미응답 | 0명인 상태는 숨김 |
| Option / TimeOption | checked·disabled | 56px 라디오 카드 |
| MeetingChangeCard | 마감 / 변경 시간 | 전→후, 이유, 유지, 다시 확인 |
| Chips, Fold, Sheet, ConfirmDialog | 네이티브 input·details·dialog | |
| `.rows` | 식당 목록 | 식당 한 곳 = 흰 카드, 88px 썸네일, 적합성은 `.fit` 회색 상자 |
| GroupConditionSummary | 요약 상자 + 시트 | 전체 조건은 시트에서 |
| Stepper | 단계 한 줄 + 3칸 막대 | |
| `.compare` | 3열 비교표 | 상세·이동시간은 접기 |
| `.decide` `.cand` | 라디오 후보 카드 | 흰 카드 + 이름 줄 구분선, 선택하면 2px 파란 테두리·옅은 면, 해결책은 카드 안 |
| Shift | 현재 → 제안 | 예산·시간 변경 |
| `.ballot` | 의견 입력 | 식당 한 곳 = 흰 카드, 같은 너비 응답 3개 |
| `.bottomcta` | | safe-area 반영, 행동이 없으면 만들지 않음 |
| `main.grouped` | 홈(확정 후 포함)·의견·결정·예약 확인·일정 변경·예산 조정 요청 | `--color-bg-page` 바탕 위 흰 카드 한 장 = 한 묶음 |

## 접근성
측정값은 `MOAMOA_QA_REPORT.md`. 옅은 면(`.subtle` `.info` `.feedback`) 위에서는 tertiary 글자색을 secondary로 바꿔요.

## Figma 옮길 때 (아직 만들지 않았어요)
- Variables: 01 Primitive = `primitive.css`, 02 Semantic = `semantic.css`(Alias로 연결), 03 Component = 위 4개
- Components: 위 표 그대로. 상태는 Variant, 문구는 Text property, 아이콘은 Instance swap, Auto Layout
- Screens 매핑: `MOAMOA_UXUI_CHANGELOG.md`의 24개 ID
