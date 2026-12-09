// 과제 설명 자료(1920×1080, 10쪽) PDF를 만든다. 화면은 실제 앱 컴포넌트를 그대로 렌더한다.
// 사용: node scripts/casestudy.mjs   (설치된 Google Chrome 필요) → docs/submission/01_MOAMOA_Case_Study.pdf
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// 지원자 정보와 공개 링크. 비워 두면 PDF에 넣지 않는다. 저장소가 공개라 이름은 파일에 적지 않는다.
// 제출용: APPLICANT=이름 PERIOD=기간 OUT=../제출/01_MOAMOA_Case_Study.pdf node scripts/casestudy.mjs
const APPLICANT = process.env.APPLICANT ?? '';
const PERIOD = process.env.PERIOD ?? '';
const LINKS = [['웹 프로토타입', 'https://tmddn718-dev.github.io/MoaMoa/'], ['Figma', 'https://www.figma.com/design/ExcZyJf8xf6qBCntUYoUAl']];

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = mkdtempSync(join(tmpdir(), 'moamoa-deck-'));
execFileSync('npx', ['vite', 'build', '--outDir', join(tmp, 'site'), '--logLevel', 'error']);
execFileSync('node', ['scripts/artboards.mjs', join(tmp, 'boards.json')]);
cpSync('public/photos', join(tmp, 'site/photos'), { recursive: true });
cpSync('docs/shots/after-audit11/E-conflict.jpg', join(tmp, 'site/before.jpg'));
cpSync('node_modules/pretendard/dist/web/variable', join(tmp, 'site/font'), { recursive: true });
const css = readdirSync(join(tmp, 'site/assets')).find((f) => f.endsWith('.css'));
const END = 'z-index:4"></div>'; // artboards.mjs의 기기 영역 끝. 설명 자료에는 기기 프레임을 넣지 않는다.
for (const b of JSON.parse(readFileSync(join(tmp, 'boards.json'))).flatMap((r) => r.boards)) {
  writeFileSync(join(tmp, 'site', `${b.id}.html`),
    `<!doctype html><html lang="ko"><meta charset="utf-8"><link rel="stylesheet" href="assets/${css}"><style>html,body{overflow:hidden}.app{border:0;height:844px;min-height:0;overflow:hidden}.app main{flex:1;min-height:0;overflow:hidden}.app main>*{flex-shrink:0}.app>*:not(main):not(form){flex-shrink:0}.bottomcta{box-shadow:none}</style><body><div class="app">${b.html.split(END)[1]}</div>`);
}

const ui = (id, caption, scale = 0.82) => `<figure class="ui"><div style="width:${390 * scale}px;height:${844 * scale}px"><iframe src="${id}.html" scrolling="no" style="transform:scale(${scale})"></iframe></div><figcaption>${caption}</figcaption></figure>`;
const table = (head, rows, cls = '') => `<table class="${cls}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const notes = (list) => `<ol class="notes">${list.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>`;
const steps = (list) => `<div class="steps">${list.map((x) => `<span>${x}</span>`).join('<i>→</i>')}</div>`;
const src = (t, u) => `<a href="${u}">${t}</a>`;

const PAGES = [
  // 01
  ['cover', `<div class="coverL">
    <p class="word">모아모아</p>
    <h1>식당을 찾는 경험에서,<br>함께 결정하는 경험으로.</h1>
    <p class="lead">서로 다른 조건과 취향을 가진 사람들이<br>함께 식당을 결정하고 예약하도록 돕는 모바일 서비스</p>
    <p class="meta">Daum UX Design Assignment${APPLICANT && ` · ${APPLICANT}`}${PERIOD && ` · ${PERIOD}`}</p>
    <p class="fine">식당·구성원·예약 정보는 시연용 가상 데이터이며 Daum의 공식 서비스가 아닙니다.</p>
  </div><div class="uis">${ui('S03', '모임 홈', 0.9)}${ui('S05', '식당 결정', 0.9)}</div>`],
  // 02
  ['Discovery', `<h2>식당을 찾는 것보다,<br>모두가 갈 수 있는 곳을 정하는 것이 어렵습니다.</h2>
  <div class="cols3">
    <section><h3>1. 조건 수집의 부담</h3><p>여러 사람의 조건을 주최자가 따로 확인하고 정리합니다.</p>
      <blockquote>총무가 넓은 장소, 조용함, 무난한 메뉴, 3만원 미만을 혼자 맞췄지만 결정 뒤에 불만이 나옴<cite>${src('클리앙 · 수영 모임 회식 (2026.03)', 'https://www.clien.net/service/board/park/19164629')}</cite></blockquote>
      <blockquote>식이 제한은 식당에 직접 문의해야 했고, 단체방에서 건강 정보를 꺼내기 어색함<cite>${src('Mumsnet · 친구 생일 브런치 (2023.06)', 'https://www.mumsnet.com/talk/_chat/4835040-help-me-out-here-i-dont-want-to-look-awkward')}</cite></blockquote></section>
    <section><h3>2. 모호한 의사결정</h3><p>좋다는 반응만으로는 실제로 갈 수 있는지 알 수 없습니다.</p>
      <blockquote>“다 좋아” 응답 뒤 주최자가 검색·주차·룸 확인·링크 공유를 했지만 다시 “다 좋아”<cite>${src('브런치 · 친구 송년회 (2019.12)', 'https://brunch.co.kr/@hjl0520/75')}</cite></blockquote>
      <blockquote>이동이 괜찮은 사람과 조금만 멀어도 불편한 사람이 섞여 장소를 정하기 어려움<cite>${src('아하! · 지인 모임 장소 고민 (2025.04)', 'https://www.a-ha.io/questions/4dacdaf56ba62ca3895d06d5f4d188d9')}</cite></blockquote></section>
    <section><h3>3. 반복되는 조율</h3><p>예약 상황이나 조건이 바뀌면 다시 확인해야 합니다.</p>
      <blockquote>3주 전에 문의해도 원하는 룸이 만석이라 작은 방을 이어 예약<cite>${src('티스토리 · 가족 식사 20여 명 (2023)', 'https://seed2u.tistory.com/7')}</cite></blockquote>
      <blockquote>가격 조건이 달라져 식당을 다시 찾고 행사 시간까지 늦춤<cite>${src('네이버 블로그 · 약 30명 행사 (2026.10)', 'https://m.blog.naver.com/nacf5915/224454601552')}</cite></blockquote></section>
  </div>
  <p class="fine">조사 방법: AI를 활용한 공개 커뮤니티·블로그 데스크 리서치(2026.12.08). 위 문장은 원문의 직접 인용이 아닌 요약입니다. 인터뷰는 진행하지 않았고 게시물의 사실관계는 따로 검증하지 않았으며, 일부는 가족·단체 행사·해외 사례라 5인 친구 모임으로 일반화할 수 없습니다. 제목과 1~3은 조사 결과를 바탕으로 한 해석입니다.</p>`],
  // 03
  ['Define', `<h2>조건·의견·예약 정보가 흩어져 있어<br>주최자가 같은 것을 반복해서 확인합니다.</h2>
  <div class="split">
    <div><h3>지금의 여정 (사례를 종합한 가정)</h3>${steps(['조건 수집', '식당 탐색', '후보 공유', '의견 확인', '예약 확인'])}
      <p class="loop">↺ 조건 누락 · 조건 충돌 · 참석 여부 불명확 · 예약 시간 변경 · 음식 제한 추가 확인이 생기면 앞 단계로 되돌아갑니다.</p>
      <h3>How Might We</h3>
      <p class="quote">서로 다른 조건의 사람들이 각자 상황에 맞게 참여하고, 주최자가 반복 확인 없이 모두가 갈 수 있는 식당을 정하려면?</p></div>
    <div><h3>먼저 풀 문제</h3>${table(['순위', '문제', '설계 방향'], [
      ['P0', '필수 조건 누락', '참석에 영향을 주는 조건부터 확인'],
      ['P0', '선호와 참석 가능이 섞임', '두 응답을 따로 받기'],
      ['P1', '조건·예약 상황 변경', '영향받는 정보만 다시 확인'],
      ['P2', '후보를 반복해서 찾음', '같은 기준으로 비교'],
    ])}<p class="fine">순위는 실측한 발생 빈도가 아니라, 과제 상황에서의 영향도를 따진 디자인 판단입니다. P0는 틀리면 누군가 못 가게 되는 문제입니다.</p></div>
  </div>`],
  // 04
  ['Strategy', `<h2>고민하는 시간보다<br>함께하는 시간에 집중하도록.</h2>
  <div class="cols4">
    <section><em>01</em><h3>각자의 조건 모으기</h3><p>예산 · 주차 · 음식 제한 · 출발지 · 취향</p></section>
    <section><em>02</em><h3>함께 비교하기</h3><p>필수 조건 · 예약 가능 · 이동시간 · 예상 비용</p></section>
    <section><em>03</em><h3>의견으로 결정하기</h3><p>참석 가능 · 선호 · 미응답 · 조건 충돌</p></section>
    <section><em>04</em><h3>예약 조건 확인하기</h3><p>시간 · 인원 · 음식 제한 · 예약 조건 · 완료</p></section>
  </div>
  <h3>설계 원칙과 실제 기능</h3>
  ${table(['원칙', '뜻', '화면에서'], [
    ['Low Effort', '필요한 것만 입력', '음식 제한 유무만 필수, 나머지는 골라서 추가. 링크로 참여'],
    ['Inclusive', '인기보다 참석 가능', '참석과 선호 분리, 미응답은 동의가 아님, 남의 필수 조건은 못 바꿈'],
    ['Transparent', '근거를 직접 판단', '같은 줄에서 비교, 미충족·미확인 표시, 점수 합산 없음'],
    ['Resilient', '처음부터 다시 하지 않기', '조건·후보·선호 유지, 바뀐 시간의 참석·예약·음식 제한만 재확인'],
  ])}`],
  // 05
  ['Design 01 · 조건', `<h2>각자의 조건이<br>모임의 탐색 기준이 됩니다.</h2>
  <div class="withui"><div>${notes([
    ['음식 제한만 필수', '“없음”과 “아직 안 답함”을 구분하려고 유무를 꼭 받습니다. 다른 조건은 필요한 사람만 추가합니다.'],
    ['필수와 선호를 입력한 사람이 정함', '“꼭 지켜주세요”만 후보를 거릅니다. 선호는 거르지 않습니다.'],
    ['맞지 않는 식당도 숨기지 않음', '접어 두고 이유와 함께 볼 수 있습니다. 왜 빠졌는지 확인할 수 있어야 합니다.'],
  ])}<p class="fine">개인 조건 → 모임 조건 요약(예: 필수 예산은 가장 낮은 필수값) → 후보 목록. 긴 화면은 첫 화면(390×844)만 보여줍니다.</p></div>
  <div class="uis">${ui('S02', '01 내 조건 입력')}<span class="arrow">→</span>${ui('S03', '02 모임 현황·식당 탐색')}</div></div>`],
  // 06
  ['Design 02 · 결정', `<h2>가장 인기 있는 식당보다<br>모두가 갈 수 있는 식당을 먼저 봅니다.</h2>
  <div class="withui"><div>
    <div class="versus"><div class="hit"><b>온담 한식당</b><span><strong>5</strong>명 참석 가능</span><span>선호 2명</span></div><div><b>모락 다이닝</b><span><strong>4</strong>명 참석 가능</span><span>선호 3명</span></div></div>
    ${notes([
      ['참석과 선호를 따로 받음', '다수결이면 모락이 되고 한 명이 빠집니다. 선호는 참석 가능 안에서 보조 기준입니다.'],
      ['같은 기준의 표 하나', '참석 → 선호 → 필수 조건 → 예약 → 음식 제한 → 비용 → 이동 순서로 비교합니다.'],
      ['“우선 검토”까지만 제안', '온담도 음식 제한 확인이 남아 있어 “예약 가능”이라고 말하지 않습니다.'],
    ])}<p class="fine">인원·가격은 시연용 가상 데이터이며 사용자 테스트 결과가 아닙니다.</p></div>
  <div class="uis">${ui('S04', '03 후보 비교')}${ui('S05', '04 의견 취합·최종 결정')}</div></div>`],
  // 07
  ['Design 03 · 예약', `<h2>식당을 정하는 것과<br>예약이 되는 것은 다릅니다.</h2>
  <div class="withui"><div>
    ${steps(['식당 선택', '매장 답변 기록', '당사자 확인', '예약 요청', '성공 응답', '예약 완료'])}
    ${notes([
      ['확인이 끝나야 예약 버튼이 켜짐', '전원 조건·참석·필수 조건·음식 제한·예약 가능, 5가지를 모두 확인합니다.'],
      ['매장 답변과 당사자 확인을 분리', '별도 조리와 교차 접촉 방지를 따로 적습니다. 당사자만 확인할 수 있고, 안전 보장이 아닙니다.'],
      ['성공 응답 뒤에만 “완료”', '확인 완료는 좌석 확보가 아닙니다. 완료 후 모임 홈은 방문 정보 중심으로 바뀝니다.'],
    ])}</div>
  <div class="uis">${ui('S06', '05 예약 전 확인')}<span class="arrow">→</span>${ui('S06-done', '06 예약 완료')}</div></div>`],
  // 08
  ['Exception', `<h2>상황이 바뀌어도<br>처음부터 다시 정하지 않습니다.</h2>
  <div class="withui"><div>
    ${steps(['19:00 마감', '19:30 선택', '참석 재확인 0/5→5/5', '매장·당사자 재확인', '19:30 예약'])}
    ${table(['그대로 두는 것', '다시 확인하는 것'], [['구성원 · 개인 조건<br>식당 후보 · 선호 기록<br>이전 매장 답변(기록)', '새 시간의 참석 여부<br>새 시간의 예약 가능<br>새 시간의 매장 답변 · 비용 · 주차']])}
    <p class="fine">기존 선호는 남기지만, 새 시간에 대한 동의로 보지 않습니다.</p>
    ${table(['다른 예외', '할 수 있는 것'], [
      ['맞는 식당 없음', '조건 입력자에게 조정 동의 요청, 거절하면 유지'],
      ['미응답', '다시 요청, 후보 먼저 검토(결정은 보류)'],
      ['참석 불가', '대체 시간 제안 후 다시 확인'],
      ['음식 제한 미해결', '추가 확인 또는 다른 식당, 예약 제한'],
      ['요청 실패(전송 안 됨)', '입력 유지, 다시 요청'],
      ['결과 불명(성공 여부 모름)', '새 요청 막고 기존 결과부터 조회'],
    ], 'small')}</div>
  <div class="uis">${ui('S07-A', '07 예약 마감·대체 시간 선택', 0.9)}</div></div>`],
  // 09
  ['Rationale & Validation', `<h2>기능을 늘리기보다<br>결정에 필요한 경험에 집중했습니다.</h2>
  <div class="split">
    <div><h3>설계 방향 비교</h3>${table(['다른 방법', '선택', '이유'], [
      ['다수결 투표', '참석과 선호 분리', '일부가 빠지는 결정 방지'],
      ['자동 조건 완화', '당사자 동의 후 조정', '개인의 필수 조건 존중'],
      ['종합 매칭 점수', '조건별 충족 표시', '근거를 직접 확인'],
      ['변경 시 전체 초기화', '필요한 것만 재확인', '반복 작업 감소'],
      ['AI 챗봇 탐색', '구조화된 입력·비교', '같은 기준 확보'],
    ], 'small')}<h3>이번 범위에서 뺀 것</h3><p>자체 메신저 · 리뷰 · 결제·정산 · 회원가입 상세 · 리워드 · 브랜드 아이덴티티 · 실제 예약 API · 기기 간 동기화</p></div>
    <div><h3>검증 계획 (아직 실행하지 않음)</h3>${table(['가설', '볼 것'], [
      ['조건 수집이 쉬워진다', '입력 완료율, 필수 조건 누락 수'],
      ['선택 근거가 분명해진다', '결정 시간, 선택 이유를 말할 수 있는지'],
      ['참석과 선호를 구분한다', '응답 오류, 상태 이해'],
      ['변경 시 반복이 준다', '다시 입력한 항목 수, 재결정 시간'],
      ['예약 상태를 이해한다', '완료 오인, 중복 예약 시도'],
    ], 'small')}<p>최근 단체 식사를 주최·참여한 3~5명이 같은 조건의 과업을 “메신저+지도 앱”과 프로토타입으로 수행하며 생각을 말합니다. 소규모 결과는 전체 사용자로 일반화하지 않습니다.</p></div>
  </div>`],
  // 10
  ['AI & Prototype', `<h2>AI로 탐색과 구현을 빠르게 하고,<br>판단은 사람이 확인하고 고쳤습니다.</h2>
  <div class="withui"><div style="width:1180px;gap:12px">
    ${table(['단계', '도구', '쓴 목적', '사람이 보고 고친 것', '한계'], [
      ['리서치', 'AI 웹 탐색', '공개 사례 정리', '원문 대조는 아직 하지 않음', '사실관계 미검증'],
      ['개선안 탐색', 'ChatGPT', '문제 항목·UI 예시', '요청서로 정리해 전달', '조사 결과가 아님'],
      ['화면 이미지', 'Figma 이미지 생성<br>(gemini-3.1-flash-image)', '가상 식당 사진 3장', '자리표시를 사진으로 바꾸도록 요청', '실제 식당 아님'],
      ['구현·QA·문서', 'Claude Code<br>(UIBowl 참고 포함)', '코드, 상태 규칙, 점검, 이 자료', '화면을 보며 수정 요청', '실기기·보조기기 미검증'],
      ['프로토타입 화면', 'Claude 디자인 캔버스<br>Figma MCP', '화면 모음·재생·연결', '전환 중 잘림 확인 요청', 'Figma는 웹 화면을 변환한 레이어'],
    ], 'small')}
    <h3>사람의 판단으로 바뀐 것</h3>
    <ul class="plain"><li>선택한 카드의 파란 배경이 정보를 읽기 어렵게 해 테두리만 남김 (오른쪽 전후)</li><li>상태 표시줄·노치·홈 인디케이터를 고려한 화면과 상·하단 고정</li><li>의견 시트, 19:30 예약 단계, 전환 중 잘림을 지적해 보완</li></ul>
    <p>효과: 여러 상태를 빠르게 구현하고 같은 조건에서 반복 점검했습니다. 시간 단축 수치는 측정하지 않았습니다.</p>
    <h3>직접 체험하기</h3><p>시나리오 ① 정상 예약 ② 19:00 마감 후 일정 변경 ③ 예산 조정 동의·거절${LINKS.map(([t, u]) => `<br>${t}: ${src(u, u)}`).join('')}</p>
  </div>
  <div class="uis ba"><figure class="ui"><div style="width:250px;height:560px;overflow:hidden"><img src="before.jpg" width="250"></div><figcaption>이전 (위쪽 일부)</figcaption></figure>
    <figure class="ui"><div style="width:250px;height:560px;overflow:hidden"><iframe src="E-conflict.html" scrolling="no" style="transform:scale(${250 / 390})"></iframe></div><figcaption>이후 (첫 화면)</figcaption></figure></div></div>`],
];

const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><link rel="stylesheet" href="font/pretendardvariable.css"><style>
@page{size:1920px 1080px;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Pretendard Variable',sans-serif;color:#191f28;word-break:keep-all;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:1920px;height:1080px;padding:72px 96px 56px;position:relative;overflow:hidden;break-after:page;display:flex;flex-direction:column;gap:32px}
.page>header{display:flex;justify-content:space-between;font-size:18px;color:#5b6573;font-weight:600}
h1{font-size:68px;line-height:1.25;letter-spacing:-.02em}h2{font-size:48px;line-height:1.3;letter-spacing:-.02em}
h3{font-size:28px;margin:0 0 16px}p,li,td,th{font-size:22px;line-height:1.6}
a{color:#2563d9;text-decoration:none}
.fine,figcaption,cite{font-size:16px;color:#5b6573;line-height:1.5;font-style:normal}
.cover{flex-direction:row;align-items:center;justify-content:space-between}.coverL{display:flex;flex-direction:column;gap:32px}
.word{font-size:32px;font-weight:800;color:#2563d9}.lead{font-size:28px;color:#4e5968}.meta{font-size:22px;font-weight:600;margin-top:48px}
.uis{display:flex;gap:32px;align-items:center}.arrow{font-size:36px;color:#98a2b3}
.ui{display:flex;flex-direction:column;gap:12px;align-items:center}
.ui>div{border:1px solid #d1d6db;border-radius:24px;overflow:hidden;background:#fff}
iframe{width:390px;height:844px;border:0;transform-origin:0 0;display:block}
.cols3{display:grid;grid-template-columns:repeat(3,1fr);gap:48px;flex:1;align-content:start}
.cols3 section{border-top:3px solid #2563d9;padding-top:24px;display:flex;flex-direction:column;gap:20px}.cols3 h3{margin:0}
blockquote{background:#f4f5f7;border-radius:16px;padding:20px 24px;font-size:20px;line-height:1.6}cite{display:block;margin-top:8px}
.cols4{display:grid;grid-template-columns:repeat(4,1fr);gap:24px;margin-bottom:16px}.cols4 section{background:#f4f5f7;border-radius:16px;padding:32px}
em{font-style:normal;font-weight:800;color:#2563d9;font-size:22px}
.split{display:grid;grid-template-columns:1fr 1fr;gap:72px}.split>div{display:flex;flex-direction:column;gap:20px;align-content:start}.split h3{margin:12px 0 0}
.steps{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.steps span{border:1px solid #d1d6db;border-radius:12px;padding:12px 18px;font-size:20px;font-weight:600}.steps i{font-style:normal;color:#98a2b3}
.loop{background:#edf3ff;border-radius:16px;padding:24px}.quote{font-size:30px;font-weight:700;line-height:1.5}
table{width:100%;border-collapse:collapse;text-align:left}th{font-size:18px;color:#5b6573;font-weight:600;border-bottom:2px solid #191f28;padding:10px 16px 10px 0;text-align:left}
td{border-bottom:1px solid #e5e7eb;padding:16px 16px 16px 0;vertical-align:top}table.small td{font-size:19px;padding:9px 14px 9px 0;line-height:1.45}
.withui{display:flex;justify-content:space-between;gap:56px;flex:1;min-height:0}.withui>div:first-child{display:flex;flex-direction:column;gap:20px;flex:1}.withui .uis{align-items:flex-start}
.notes{list-style:none;display:flex;flex-direction:column;gap:28px;counter-reset:n}.notes li{counter-increment:n;display:flex;flex-direction:column;gap:4px;padding-left:56px;position:relative}
.notes li::before{content:counter(n);position:absolute;left:0;top:0;width:36px;height:36px;border-radius:18px;background:#2563d9;color:#fff;font:700 18px/36px 'Pretendard Variable';text-align:center}
.notes b{font-size:26px}.notes span{font-size:21px;line-height:1.6;color:#4e5968}
.versus{display:flex;gap:20px}.versus>div{flex:1;border:1px solid #d1d6db;border-radius:16px;padding:20px 28px;display:flex;flex-direction:column;gap:2px}.versus .hit{border:3px solid #2563d9}
.versus b{font-size:24px}.versus span{font-size:20px}.versus strong{font-size:48px;margin-right:4px}
.plain{padding-left:24px}.plain li{font-size:20px}.ba{gap:16px}
</style><body>${PAGES.map(([name, body], i) => `<div class="page${i ? '' : ' cover'}">${i ? `<header><span>${name}</span><span>모아모아 · ${i + 1} / ${PAGES.length}</span></header>` : ''}${body}</div>`).join('')}</body></html>`;

writeFileSync(join(tmp, 'site/deck.html'), html);
// 넘치는 페이지를 찾으려면: DECK_HTML=1 node scripts/casestudy.mjs 로 HTML 위치를 받아 브라우저에서 연다.
if (process.env.DECK_HTML) console.log(join(tmp, 'site/deck.html'));
const out = resolve(process.env.OUT ?? 'docs/submission/01_MOAMOA_Case_Study.pdf');
mkdirSync(dirname(out), { recursive: true });
execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--allow-file-access-from-files', `--user-data-dir=${join(tmp, 'profile')}`,
  '--virtual-time-budget=15000', `--print-to-pdf=${out}`, pathToFileURL(join(tmp, 'site/deck.html')).href], { stdio: 'ignore', timeout: 90000 });
console.log(out);
