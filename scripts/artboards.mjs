// 실제 화면 컴포넌트를 상태별 정적 마크업으로 뽑는다. 사용: node scripts/artboards.mjs <출력.json>
import { writeFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const load = (p) => vite.ssrLoadModule(p);
const L = await load('/src/logic.ts');
const { AppContext } = await load('/src/app.ts');
const screen = {};
for (const n of ['Start', 'Join', 'Home', 'Compare', 'Vote', 'Reserve', 'Change']) screen[n] = (await load(`/src/screens/${n}.tsx`)).default;

const NOW = '2026-12-08T10:00:00.000Z';
const normal = L.scenario('normal');
const picked = { ...normal, selected: 'a' };
const inquiry = L.recordDiet(picked, 'a', 'ok');
const ready = L.confirmDiet(inquiry, 'a', 'js');
const sold = L.resolveBooking(L.scenario('ec01'), NOW);
const re0 = L.requestRecheck(sold, 'a', '19:30');
const answer = (s, ids) => ids.reduce((acc, id) => L.respondRecheck(acc, 'req-1', id, 'available'), s);
const re2 = answer(re0, ['sw', 'mj']);
const re5 = answer(re0, ['sw', 'mj', 'hw', 'js', 'sy']);
const re5ok = L.confirmDiet(L.recordDiet(re5, 'a', 'ok'), 'a', 'js');
const without = (o, k) => Object.fromEntries(Object.entries(o).filter(([x]) => x !== k));
const waiting = { ...normal, voted: without(normal.voted, 'sy'), prefs: without(normal.prefs, 'sy'),
  attendance: Object.fromEntries(Object.entries(normal.attendance).map(([r, a]) => [r, without(a, 'sy')])) };
const member = { ...normal, role: 'mj', voted: without(normal.voted, 'mj') };
const none = L.scenario('nomatch');
const adjust = { ...L.requestAdjust(none, 25000), role: 'sy' };

const rows = [
  ['정상 흐름', [
    ['Main', 'S01 모임 만들기', 'Start', L.initialState()],
    ['S01-done', 'S01 생성 완료', 'Start', { ...L.initialState(), meeting: L.demoMeeting() }, { done: true }],
    ['S02', 'S02 조건 입력', 'Join', normal],
    ['S03', 'S03 모임 현황·식당 탐색', 'Home', normal],
    ['S04', 'S04 후보 비교', 'Compare', normal],
    ['S05', 'S05 의견 취합·최종 결정', 'Vote', normal],
    ['S06', 'S06 예약 확인', 'Reserve', ready],
    ['S06-done', 'S06 예약 완료', 'Reserve', L.resolveBooking(ready, NOW)],
    ['S03-booked', 'S03 예약 완료 후 모임 홈', 'Home', L.resolveBooking(ready, NOW)],
  ]],
  ['예외 흐름 EC-01 · 19:00 마감', [
    ['S07-A', 'S07-A 변경 인지', 'Change', sold],
    ['S07-B0', 'S07-B 재확인 0/5', 'Change', re0],
    ['S07-B2', 'S07-B 재확인 2/5', 'Change', re2],
    ['S07-C', 'S07-C 전원 참석 가능', 'Change', re5],
    ['S06-recheck', 'S06 새 시간 음식 제한 재확인', 'Reserve', re5],
    ['S06-1930', 'S06 19:30 예약 완료', 'Reserve', L.resolveBooking(re5ok, NOW)],
  ]],
  ['참여자 화면과 그 밖의 상태', [
    ['M-vote', '참여자 의견 입력', 'Vote', member],
    ['M-allergy', '당사자 음식 제한 확인', 'Reserve', { ...inquiry, role: 'js' }],
    ['E-waiting', '미응답 1명', 'Vote', waiting],
    ['E-empty', '조건에 맞는 식당 없음', 'Home', none],
    ['E-failed', '예약 요청 실패', 'Reserve', { ...ready, reservation: { status: 'failed' } }],
    ['E-unknown', '예약 결과 불명', 'Reserve', { ...ready, reservation: { status: 'outcome_unknown' } }],
    ['M-adjust', '당사자 예산 조정 요청', 'Home', adjust],
    ['E-conflict', '의견 충돌 · 시간 조정', 'Vote', L.scenario('conflict')],
    ['E-diet', '음식 제한 미해결', 'Reserve', L.scenario('diet')],
  ]],
];

// 시안 전용 기기 영역(390×844 노치 기기): 상태 바 47px, 홈 인디케이터 34px. 앱에서는 OS가 그린다.
const device = `<style>.app{--safe-top:47px;--safe-bottom:34px;position:relative}</style>`
  + `<svg aria-hidden="true" width="390" height="47" viewBox="0 0 390 47" fill="#000" style="position:absolute;top:0;left:0;z-index:4">`
  + `<path d="M108 0h174a6 6 0 0 0-6 6v4a20 20 0 0 1-20 20H134a20 20 0 0 1-20-20V6a6 6 0 0 0-6-6z"/>`
  + `<text x="55" y="30" text-anchor="middle" font-family="-apple-system, 'Pretendard Variable', sans-serif" font-size="17" font-weight="600">9:41</text>`
  + `<path d="M297 26h3v4h-3zM302 24h3v6h-3zM307 21.500h3v8.500h-3zM312 19h3v11h-3z"/>`
  + `<path d="M328 30l-3-3.600a4.500 4.500 0 0 1 6 0zM322.500 23.800a8.500 8.500 0 0 1 11 0l-1.700 2a6 6 0 0 0-7.600 0zM320 20.800a12.500 12.500 0 0 1 16 0l-1.700 2a10 10 0 0 0-12.600 0z"/>`
  + `<rect x="343.500" y="19" width="24" height="11.500" rx="3.500" fill="none" stroke="#000" stroke-opacity=".35"/><rect x="345.500" y="21" width="20" height="7.500" rx="2"/><path d="M369 22.500a2.500 2.500 0 0 1 0 4.500z" opacity=".4"/></svg>`
  + `<div aria-hidden="true" style="position:absolute;bottom:8px;left:128px;width:134px;height:5px;border-radius:3px;background:#000;z-index:4"></div>`;

const out = rows.map(([title, list]) => ({ title, boards: list.map(([id, name, comp, s, props]) => ({
  id, name,
  html: device + renderToStaticMarkup(h(AppContext.Provider, { value: { s, set() {}, go() {}, toast() {} } }, h(screen[comp], props)))
    .replace(/<dialog[\s\S]*?<\/dialog>/g, ''),
})) }));
// 프로토타입 전용: 캔버스 아트보드에는 없는 화면과, 닫혀 있어 정적 마크업에 안 나오는 의견 시트
const { Responses } = await load('/src/screens/Vote.tsx');
const markup = (comp, s, props) => renderToStaticMarkup(h(AppContext.Provider, { value: { s, set() {}, go() {}, toast() {} } }, h(comp, props)));
for (const row of rows) for (const [id, , comp, s] of row[1]) {
  const board = out.flatMap((r) => r.boards).find((b) => b.id === id);
  if (comp === 'Vote' && board.html.includes('친구들의 의견 보기')) {
    board.sheet = markup(Responses, s, { s, picked: board.html.includes('cand on') ? 'a' : '', onReserve() {} });
  }
}
out.push({ title: 'proto', boards: [{ id: 'S06-1930-ready', name: 'S06 19:30 예약 확인', html: device + markup(screen.Reserve, re5ok) },
  { id: 'S04-ask', name: 'S04 의견 요청', html: device + markup(screen.Compare, { ...normal, asked: false }) },
  { id: 'S03-booked-1930', name: 'S03 19:30 예약 후 모임 홈', html: device + markup(screen.Home, L.resolveBooking(re5ok, NOW)) },
] });
// Figma 프로토타입 전용: 평가자 시작 화면과 예산 조정 결과
const Tour = (await load('/src/screens/Tour.tsx')).default;
const asked = L.requestAdjust(none, 25000);
out.push({ title: 'figma', boards: [
  { id: 'X-tour', name: '프로토타입 시작', html: device + markup(Tour, L.initialState()) },
  { id: 'X-budget-agreed', name: '예산 조정 동의 결과', html: device + markup(screen.Home, L.answerAdjust(asked, 'sy', true)) },
  { id: 'X-budget-declined', name: '예산 조정 거절 결과', html: device + markup(screen.Home, L.answerAdjust(asked, 'sy', false)) },
  { id: 'X-diet-inquiry', name: '19:00 매장 문의 전', html: device + markup(screen.Reserve, picked) },
  { id: 'X-allergy-1930', name: '19:30 당사자 확인', html: device + markup(screen.Reserve, { ...L.recordDiet(re5, 'a', 'ok'), role: 'js' }) },
] });
writeFileSync(process.argv[2], JSON.stringify(out));
await vite.close();
