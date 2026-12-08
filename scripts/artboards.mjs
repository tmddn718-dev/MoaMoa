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

const out = rows.map(([title, list]) => ({ title, boards: list.map(([id, name, comp, s, props]) => ({
  id, name,
  html: renderToStaticMarkup(h(AppContext.Provider, { value: { s, set() {}, go() {}, toast() {} } }, h(screen[comp], props)))
    .replace(/<dialog[\s\S]*?<\/dialog>/g, ''),
})) }));
writeFileSync(process.argv[2], JSON.stringify(out));
await vite.close();
