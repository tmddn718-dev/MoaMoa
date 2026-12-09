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
const LIVE = 'https://tmddn718-dev.github.io/MoaMoa/'; // 바꾸면 docs/submission/qr_live.png도 다시 만든다.
const FIGMA = 'https://www.figma.com/design/ExcZyJf8xf6qBCntUYoUAl';
const PROTO = 'https://www.figma.com/proto/ExcZyJf8xf6qBCntUYoUAl?page-id=1%3A3&node-id=36-361&starting-point-node-id=36%3A361';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = mkdtempSync(join(tmpdir(), 'moamoa-deck-'));
execFileSync('npx', ['vite', 'build', '--outDir', join(tmp, 'site'), '--logLevel', 'error']);
execFileSync('node', ['scripts/artboards.mjs', join(tmp, 'boards.json')]);
cpSync('public/photos', join(tmp, 'site/photos'), { recursive: true });
cpSync('docs/submission/qr_live.png', join(tmp, 'site/qr.png'));
cpSync('node_modules/pretendard/dist/web/variable', join(tmp, 'site/font'), { recursive: true });
const css = readdirSync(join(tmp, 'site/assets')).find((f) => f.endsWith('.css'));
const END = 'z-index:4"></div>'; // artboards.mjs의 기기 영역 끝. 설명 자료에는 기기 프레임을 넣지 않는다.
for (const b of JSON.parse(readFileSync(join(tmp, 'boards.json'))).flatMap((r) => r.boards)) {
  writeFileSync(join(tmp, 'site', `${b.id}.html`),
    `<!doctype html><html lang="ko"><meta charset="utf-8"><link rel="stylesheet" href="assets/${css}"><style>html,body{overflow:hidden}.app{border:0;height:844px;min-height:0;overflow:hidden}.app main{flex:1;min-height:0;overflow:hidden}.app main>*{flex-shrink:0}.app>*:not(main):not(form){flex-shrink:0}.bottomcta{box-shadow:none}</style><body><div class="app">${b.html.split(END)[1]}</div>`);
}

// 의견 입력 화면은 선호 선택까지 보이도록 아래로 스크롤한 위치를 따로 만든다.
writeFileSync(join(tmp, 'site/M-vote-pref.html'), readFileSync(join(tmp, 'site/M-vote.html'), 'utf8').replace('</style><body>', '.app main>:first-child{margin-top:-700px}</style><body>'));

const ui = (id, caption, scale = 1.02) => `<figure class="ui"><div style="width:${390 * scale}px;height:${844 * scale}px"><iframe src="${id}.html" scrolling="no" style="transform:scale(${scale})"></iframe></div><figcaption>${caption}</figcaption></figure>`;
const notes = (list) => `<ol class="notes">${list.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>`;
const steps = (list) => `<div class="steps">${list.map((x) => `<span>${x}</span>`).join('<i>→</i>')}</div>`;
const src = (t, u) => `<a href="${u}">${t}</a>`;
// 설명은 왼쪽, 화면은 오른쪽에 크게 둔다.
const feature = (label, title, lead, body, screens) => `<div class="feature"><div class="text"><p class="label">${label}</p><h2>${title}</h2><p class="lead">${lead}</p>${body}</div><div class="uis">${screens}</div></div>`;
const head = (label, title) => `<p class="label">${label}</p><h2>${title}</h2>`;
const links = (list) => `<ul class="links">${list.map(([t, d, u]) => `<li><b>${src(t, u)}</b><span>${d}</span></li>`).join('')}</ul>`;
const qr = `<a class="qr" href="${LIVE}"><img src="qr.png" width="176" height="176" alt="웹 프로토타입 QR코드"><span>휴대폰으로 체험하기</span></a>`;

const PAGES = [
  // 01
  `<div class="coverL">
    <p class="word">모아모아</p>
    <h1>식당을 찾는 경험에서,<br>함께 결정하는 경험으로.</h1>
    <p class="lead">서로 다른 조건을 가진 사람들이<br>함께 식당을 결정하고 예약하는 서비스.</p>
    <p class="meta">Daum UX Designer 사전 과제${APPLICANT && ` · ${APPLICANT}`}${PERIOD && ` · ${PERIOD}`}</p>
    <div class="access">${qr}${links([['Figma Design', '전체 화면과 설계', FIGMA], ['Live Prototype', 'tmddn718-dev.github.io/MoaMoa', LIVE]])}</div>
    <p class="fine">식당·구성원·예약 정보는 가상 데이터이고, 식당 사진은 AI로 생성했어요. Daum의 공식 서비스가 아니에요.</p>
  </div><div class="uis">${ui('S03', '모임 홈', 0.98)}${ui('S05', '모임 의견 결과', 0.98)}</div>`,
  // 02
  `${head('Research', '식당을 정하는 과정에는<br>반복적인 확인과 조율이 필요해요.')}
  <div class="cols3">${[
    ['구성원마다 조건이 달라요', '수영 모임 총무가 넓은 장소, 조용함, 무난한 메뉴, 3만 원 미만을 함께 맞췄지만 결정 뒤에 불만이 나왔어요.', ['클리앙 · 모임 회식 (2026.03)', 'https://www.clien.net/service/board/park/19164629'], '조건을 결정 전에 각자에게서 받아야 해요.'],
    ['의견과 정보가 흩어져요', '친구들이 “다 좋아”라고 답한 뒤 한 사람이 검색, 주차·룸 확인, 링크 공유를 했지만 다시 “다 좋아”가 돌아왔어요.', ['브런치 · 친구 송년회 (2019.12)', 'https://brunch.co.kr/@hjl0520/75'], '좋다는 반응과 갈 수 있다는 답은 달라요.'],
    ['고른 뒤에도 상황이 바뀌어요', '약 30명 행사에서 가격 조건이 달라져 식당을 다시 찾고 행사 시간까지 늦췄어요.', ['네이버 블로그 · 약 30명 행사 (2026.10)', 'https://m.blog.naver.com/nacf5915/224454601552'], '바뀐 것만 다시 확인할 수 있어야 해요.'],
  ].map(([t, seen, from, read]) => `<section><h3>${t}</h3><p class="tag">관찰한 사례</p><blockquote>${seen}<cite>${src(...from)}</cite></blockquote><p class="tag blue">해석</p><p class="read">${read}</p></section>`).join('')}</div>
  <p class="fine">AI를 활용한 공개 커뮤니티·블로그 데스크 리서치(2026.12.08)예요. 사례는 원문을 요약했고 사실관계는 따로 검증하지 않았어요. 인터뷰는 하지 않았고, 인원과 상황이 과제(친구 5명)와 다른 사례가 있어요.</p>`,
  // 03
  `${head('Problem & Strategy', '좋아하는 식당보다<br>모두가 갈 수 있는 식당을 먼저 찾도록.')}
  <p class="problem">조건, 의견, 예약 정보가 흩어져 있어 주최자가 반복해서 확인하고 조율해야 해요.<br>조건이나 예약 상황이 바뀌면 이미 내린 결정까지 다시 하게 돼요.</p>
  <div class="cols3 flat">
    <section><em>01</em><h3>각자의 조건을 한곳에 모으기</h3></section>
    <section><em>02</em><h3>참석 가능 여부와 선호 구분하기</h3></section>
    <section><em>03</em><h3>바뀐 항목만 다시 확인하기</h3></section>
  </div>
  <div class="journey">${steps(['조건 모으기', '후보 탐색·비교', '의견 전달', '식당 결정', '예약 확인·완료'])}</div>`,
  // 04
  feature('Collect', '각자의 조건을<br>한곳에 모아요.', '모든 항목을 요구하지 않고, 꼭 확인할 음식 제한과 각자에게 중요한 조건을 나눴어요.',
    `${notes([
      ['음식 제한은 꼭 답하기', '“없음”과 “아직 모름”을 구분해야 빠뜨리지 않아요. 다른 구성원에게는 이름 없이 조건만 보여요.'],
      ['필수인지 선호인지는 본인이 결정', '필수 조건만 식당 후보를 거르고, 선호 조건은 비교할 때 참고해요.'],
    ])}<p class="fine">주최자가 모임을 만들고 링크로 초대하면 구성원이 각자 입력해요.<br>배경 사례: 단체방에서 식이 제한을 꺼내기 어색했던 경험 (${src('Mumsnet, 2023.06', 'https://www.mumsnet.com/talk/_chat/4835040-help-me-out-here-i-dont-want-to-look-awkward')})</p>`,
    ui('S02', '① 내 조건 입력 (첫 화면)', 1.1)),
  // 05
  feature('Explore & Compare', '우리 모임에 맞는 식당을<br>한눈에 비교해요.', '개인 취향만이 아니라 모임의 예산, 주차, 이동시간, 예약 가능 여부를 같은 기준으로 봐요.',
    `${notes([
      ['맞지 않는 이유까지 보이기', '“초과”, “불가”, “마감”처럼 어떤 조건이 걸리는지 후보마다 드러내요.'],
      ['점수 대신 근거', '합산 점수 없이 “우선 검토” 이유를 문장으로 알려주고, 판단은 사람이 해요.'],
    ])}<p class="fine">③은 구성원의 참석 응답이 모인 뒤의 상태예요.<br>식당 사진은 AI 생성 이미지예요.</p>`,
    ui('S03', '② 모임 홈·식당 후보 (첫 화면)') + ui('S04', '③ 후보 비교 (첫 화면)')),
  // 06
  feature('Decide', '가고 싶은 곳과<br>갈 수 있는 곳을 구분해요.', '선호가 많아도 누군가 못 가면 좋은 선택이 아닐 수 있어요.',
    `<div class="versus"><div class="hit"><b>온담 한식당</b><span><strong>5/5</strong>명 참석 가능</span><span>선호 2명</span></div><div><b>모락 다이닝</b><span><strong>4/5</strong>명 참석 가능</span><span>선호 3명</span></div></div>
    ${notes([
      ['두 질문을 따로 묻기', '“갈 수 있나요?”는 후보마다, “가장 가고 싶은 곳”은 한 번만 골라요.'],
      ['참석 가능을 먼저 보기', '다수결이면 모락이지만 한 명이 빠져요. 선호는 그다음 기준이에요.'],
    ])}<p class="fine">인원은 가상 시나리오 데이터이며 사용자 조사 결과가 아니에요.</p>`,
    ui('M-vote-pref', '④ 개인 의견 입력 (스크롤한 위치)') + ui('S05', '⑤ 모임 의견 결과 (첫 화면)')),
  // 07
  feature('Reservation', '모두가 참석할 수 있어도<br>예약 전 확인은 필요해요.', '참석할 수 있다는 답과 실제로 예약이 되는지는 다른 정보예요.',
    `${notes([
      ['매장 답변과 당사자 확인을 거치기', '음식 제한은 매장 답변을 기록하고 당사자가 확인해요. 안전을 보장한다는 뜻은 아니에요.'],
      ['확인 완료와 예약 완료를 구분하기', '확인이 끝나야 주최자가 예약할 수 있고, 성공 응답을 받아야 “예약 완료”가 돼요.'],
    ])}${steps(['매장 답변', '당사자 확인', '예약 요청', '예약 완료'])}<p class="fine">식당 사진은 AI 생성 이미지예요.</p>`,
    ui('S06', '⑥ 예약 전 확인 (첫 화면)', 1.1)),
  // 08
  feature('Exception', '예약 시간이 바뀌어도<br>처음부터 다시 결정하지 않아요.', '19:00이 마감되면 모아둔 정보는 두고, 새 시간의 영향을 받는 것만 다시 확인해요.',
    `${steps(['19:00 마감', '19:30 선택', '참석 재확인', '예약 조건 확인', '예약'])}
    <div class="keep">
      <section><h3>그대로 두기</h3><p>모임 구성원<br>식당 후보<br>예산·선호 조건<br>이전 응답 기록</p></section>
      <section class="hit"><h3>다시 확인하기</h3><p>새 시간의 참석 가능 여부<br>새 시간의 예약 가능 여부<br>음식 제한 관련 매장 답변</p></section>
    </div>
    <p>이전 응답은 새 시간에 자동으로 적용하지 않아요.</p>
    <p class="fine">예산 충돌, 미응답, 음식 제한 미확인, 예약 요청 실패 등은 ${src('Figma', FIGMA)}에서 볼 수 있어요.</p>`,
    ui('S07-B2', '⑦ 변경 시간 참석 확인 (첫 화면)', 1.1)),
  // 09
  `${head('Decisions & Validation', '필요한 경험에 집중하고,<br>검증할 과제를 남겼어요.')}
  <div class="cols3 plainlist">
    <section><h3>주요 디자인 판단</h3>
      <dl><dt>다수결보다 참석 가능 우선</dt><dd>인기 있는 곳을 골라도 누군가 빠질 수 있어요.</dd>
      <dt>자동 완화 대신 당사자 동의</dt><dd>필수 조건은 말한 사람만 바꿀 수 있어야 해요.</dd>
      <dt>재시작 대신 바뀐 항목 재확인</dt><dd>이미 모은 정보까지 다시 묻지 않으려고요.</dd></dl></section>
    <section><h3>이번 과제에서 뺀 것</h3>
      <ul><li>자체 메신저</li><li>결제·정산</li><li>실제 예약 시스템 연동</li><li>전체 브랜드 시스템</li></ul>
      <p class="read">조건을 모아 함께 정하고 예약하는 문제에 집중했어요.</p></section>
    <section><h3>앞으로 검증할 것</h3>
      <ul><li>식당을 정하기까지 걸리는 시간</li><li>빠뜨린 조건과 다시 확인한 횟수</li><li>참석 가능과 선호를 구분해 이해하는지</li><li>일정 변경 때 무엇을 다시 확인하는지 이해하는지</li></ul>
      <p class="read">아직 실행하지 않았어요. 단체 식사를 해본 3~5명과 과업 테스트를 할 계획이에요.</p></section>
  </div>`,
  // 10
  `${head('AI & Prototype', '설계한 경험을 직접 확인해 보세요.')}
  <table><thead><tr><th>AI 도구</th><th>활용한 단계와 목적</th><th>직접 보고 고친 것</th><th>한계</th></tr></thead><tbody>${[
    ['AI 웹 탐색', '리서치: 공개 사례 정리', '원문 대조는 아직 하지 않았어요', '사실관계 미검증'],
    ['ChatGPT', '개선안 탐색: 문제 항목과 UI 예시', '필요한 항목을 요청서로 정리했어요', '조사 결과가 아님'],
    ['Figma 이미지 생성<br>(gemini-3.1-flash-image)', '가상 식당 사진 3장', '자리표시 대신 사진을 넣도록 정했어요', '실제 식당이 아님'],
    ['Claude Code · 디자인 캔버스<br>Figma MCP', 'UI 구현, 점검, Figma 정리, 이 자료의 문구·편집', '읽기 어려운 선택 배경, 기기 영역, 화면 잘림, 빠진 단계를 지적해 고쳤어요', '실제 휴대폰·보조기기 미검증'],
  ].map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <p>여러 상태를 빠르게 구현하고 반복해서 점검할 수 있었어요. 시간 단축은 측정하지 않았어요.</p>
  <div class="access end">${qr}${links([['Figma Design', '전체 디자인 작업물 보기', FIGMA], ['Figma Prototype', '핵심 사용자 흐름 확인하기', PROTO], ['Live Prototype (웹)', '실제 모바일 인터랙션 체험하기 · tmddn718-dev.github.io/MoaMoa', LIVE]])}
    <div class="try"><h3>추천 체험</h3><p>① 함께 식당을 정하고 예약하기<br>② 예약 마감 뒤 일정 변경하기</p><p class="fine">가상 데이터로 만든 프로토타입이라<br>실제 예약은 되지 않아요.</p></div></div>`,
];

const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><link rel="stylesheet" href="font/pretendardvariable.css"><style>
@page{size:1920px 1080px;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Pretendard Variable',sans-serif;color:#191f28;word-break:keep-all;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:1920px;height:1080px;padding:80px 104px 72px;position:relative;overflow:hidden;break-after:page;display:flex;flex-direction:column;gap:40px}
.no{position:absolute;left:104px;bottom:28px;font-size:16px;color:#5b6573}
h1{font-size:72px;line-height:1.25;letter-spacing:-.02em}h2{font-size:52px;line-height:1.3;letter-spacing:-.02em;margin-top:-24px}
h3{font-size:28px;line-height:1.4}p,li,td,dd,dt{font-size:24px;line-height:1.6}
a{color:#2563d9;text-decoration:none}
.label{font-size:20px;font-weight:700;color:#2563d9}
.fine,cite{font-size:18px;color:#5b6573;line-height:1.6;font-style:normal}figcaption{font-size:18px;color:#5b6573}
.lead{font-size:26px;color:#4e5968;line-height:1.6}
.cover{flex-direction:row;align-items:center;justify-content:space-between;gap:56px}.coverL{display:flex;flex-direction:column;gap:32px}
.word{font-size:36px;font-weight:800;color:#2563d9}.meta{font-size:22px;font-weight:600}
.access{display:flex;gap:40px;align-items:center}.qr{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:18px;color:#5b6573}
.links{list-style:none;display:flex;flex-direction:column;gap:12px}.links b{display:block;font-size:24px;line-height:1.4}.links span{display:block;font-size:18px;color:#5b6573}.links a{text-decoration:underline;text-underline-offset:4px}
.uis{display:flex;gap:32px;align-items:center}
.ui{display:flex;flex-direction:column;gap:12px;align-items:center}
.ui>div{border:1px solid #d1d6db;border-radius:24px;overflow:hidden;background:#fff}
iframe{width:390px;height:844px;border:0;transform-origin:0 0;display:block}
.feature{display:flex;justify-content:space-between;align-items:stretch;gap:64px;flex:1;min-height:0}
.feature .text{display:flex;flex-direction:column;gap:28px;flex:1;min-width:0;max-width:860px}.feature h2{margin-top:-12px}.feature .uis{flex-shrink:0}
.notes{list-style:none;display:flex;flex-direction:column;gap:24px;counter-reset:n}.notes li{counter-increment:n;display:flex;flex-direction:column;gap:4px;padding-left:52px;position:relative}
.notes li::before{content:counter(n);position:absolute;left:0;top:2px;width:34px;height:34px;border-radius:17px;background:#2563d9;color:#fff;font:700 18px/34px 'Pretendard Variable';text-align:center}
.notes b{font-size:26px}.notes span{font-size:22px;line-height:1.6;color:#4e5968}
.steps{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.steps span{border:1px solid #d1d6db;border-radius:12px;padding:10px 14px;font-size:19px;font-weight:600}.steps i{font-style:normal;color:#5b6573;font-size:18px}
.journey{margin-top:56px}.journey .steps{flex-wrap:nowrap;justify-content:space-between}.journey span{font-size:28px;padding:28px 36px}.journey i{font-size:28px}
.cols3{margin-top:32px;display:grid;grid-template-columns:repeat(3,1fr);gap:48px;align-content:start}
.cols3 section{border-top:3px solid #2563d9;padding-top:28px;display:flex;flex-direction:column;gap:16px}
.cols3.flat section{padding-bottom:8px}.flat h3{font-size:32px}
.tag{font-size:18px;font-weight:700;color:#5b6573;margin-top:12px}.tag.blue{color:#2563d9}
blockquote{background:#f4f5f7;border-radius:16px;padding:24px 28px;font-size:23px;line-height:1.65;min-height:216px;display:flex;flex-direction:column;justify-content:space-between;gap:12px}
.read{font-size:26px;font-weight:700;line-height:1.5}
.problem{font-size:30px;line-height:1.7;background:#f4f5f7;border-radius:16px;padding:32px 40px}
em{font-style:normal;font-weight:800;color:#2563d9;font-size:24px}
.versus{display:flex;gap:16px}.versus>div{flex:1;border:1px solid #d1d6db;border-radius:16px;padding:16px 24px;display:flex;flex-direction:column}.versus .hit{border:3px solid #2563d9}
.versus b{font-size:22px}.versus span{font-size:20px}.versus strong{font-size:44px;margin-right:6px}
.keep{display:grid;grid-template-columns:1fr 1fr;gap:16px}.keep section{border:1px solid #d1d6db;border-radius:16px;padding:20px 24px}.keep .hit{border:3px solid #2563d9}.keep h3{font-size:24px;margin-bottom:8px}.keep p{font-size:21px}
dt{font-weight:700;font-size:28px;margin-top:20px}dd{color:#4e5968;font-size:23px}ul{padding-left:26px}.links{padding:0}
.plainlist li{font-size:28px;margin-bottom:20px}.plainlist h3{font-size:32px}.plainlist .read{font-size:23px;font-weight:600;color:#4e5968;margin-top:12px}
table{width:100%;border-collapse:collapse;text-align:left}th{font-size:18px;color:#5b6573;font-weight:600;border-bottom:2px solid #191f28;padding:0 24px 12px 0;text-align:left}
td{border-bottom:1px solid #e5e7eb;padding:14px 24px 14px 0;vertical-align:top;font-size:20px;line-height:1.5}
.access.end{gap:56px;margin-top:auto;background:#f4f5f7;border-radius:24px;padding:32px 40px}.try{margin-left:auto;display:flex;flex-direction:column;gap:8px}
</style><body>${PAGES.map((body, i) => `<div class="page${i ? '' : ' cover'}">${body}${i ? `<span class="no">모아모아 · ${i + 1} / ${PAGES.length}</span>` : ''}</div>`).join('')}</body></html>`;

// 페이지별 최종 문구를 함께 남긴다(화면 안의 문구는 앱 코드에 있다).
const text = (body) => body.replace(/<\/(h\d|p|li|dt|dd|tr|section|blockquote|figcaption|div)>|<br>/g, '\n').replace(/<cite>/g, ' — ').replace(/<\/(td|th|span|cite|b|a)>/g, ' ').replace(/<[^>]+>/g, '')
  .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n\n');
writeFileSync('docs/submission/02_MOAMOA_UX_Writing.md', `# 모아모아 설명 자료 · 페이지별 문구\n\n\`scripts/casestudy.mjs\`가 PDF를 만들 때 함께 갱신합니다. 이름·기간은 빠져 있습니다.\n\n${PAGES.map((b, i) => `## ${i + 1}쪽\n\n${text(APPLICANT ? b.replace(` · ${APPLICANT}`, '') : b)}`).join('\n\n')}\n`);

writeFileSync(join(tmp, 'site/deck.html'), html);
// 넘치는 페이지를 찾으려면: DECK_HTML=1 node scripts/casestudy.mjs 로 HTML 위치를 받아 브라우저에서 연다.
if (process.env.DECK_HTML) console.log(join(tmp, 'site/deck.html'));
const out = resolve(process.env.OUT ?? 'docs/submission/01_MOAMOA_Case_Study.pdf');
mkdirSync(dirname(out), { recursive: true });
execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--allow-file-access-from-files', `--user-data-dir=${join(tmp, 'profile')}`,
  '--virtual-time-budget=15000', `--print-to-pdf=${out}`, pathToFileURL(join(tmp, 'site/deck.html')).href], { stdio: 'ignore', timeout: 90000 });
console.log(out);
