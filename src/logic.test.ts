import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from './logic.ts';

const NOW = '2026-12-08T10:00:00.000Z';

test('필수 예산은 가장 낮은 필수값, 가격 범위가 걸치면 확인 필요', () => {
  const s = L.scenario('normal');
  assert.equal(L.groupConditions(s).budgetCap, 30000);
  assert.equal(L.match(s, 'b').group, 'fail');
  const t = L.saveCondition(s, 'sy', { ...s.conditions.sy, budget: 27000 });
  assert.equal(L.match(t, 'a').rows[0].status, 'unknown');
  assert.equal(t.attendance.a.sy, 'stale');
  assert.equal(t.attendance.a.mj, 'available');
});

test('음식 제한은 확인 전까지 충족으로 치지 않는다', () => {
  const s = { ...L.scenario('normal'), selected: 'a' };
  assert.equal(L.match(s, 'a').group, 'check');
  assert.equal(L.resolveBooking(s, NOW).reservation.status, 'idle');
});

test('EC-01: 마감 → 0/5 재확인 → 전원 가능해야 예약', () => {
  let s = L.resolveBooking(L.scenario('ec01'), NOW);
  assert.equal(L.isOpen(s, 'a', '19:00'), false);
  assert.notEqual(s.reservation.status, 'confirmed');

  s = L.requestRecheck(s, 'a', '19:30');
  assert.equal(L.tally(s, 'a').available, 0);
  assert.equal(Object.keys(s.attendance.a).length, 5, '19:00 이력 보존');
  assert.equal(L.tally(s, 'a').prefer, 2, '선호 유지');

  const id = L.latestRecheck(s, 'a')!.id;
  for (const m of ['sw', 'mj', 'hw', 'js']) s = L.respondRecheck(s, id, m, 'available');
  s = L.respondRecheck(s, id, 'sy', 'needs_confirmation');
  assert.equal(L.tally(s, 'a').all, false);
  s = L.respondRecheck(s, id, 'sy', 'available');
  assert.equal(L.tally(s, 'a').all, true);

  assert.equal(L.dietState(s, 'a'), 'inquiry', '새 시간은 음식 제한 재확인');
  assert.equal(s.dietChecks.length, 1, '19:00 문의 기록 보존');
  s = L.confirmDiet(L.recordDiet(s, 'a', 'ok'), 'a', 'js');
  assert.equal(L.resolveBooking(s, NOW).reservation.status, 'confirmed');
  assert.equal(L.resolveBooking(L.closeSlot(s, 'a', '19:30'), NOW).reservation.status, 'idle', '오래된 재고');

  const again = L.requestRecheck(L.closeSlot(s, 'a', '19:30'), 'a', '20:00');
  assert.equal(L.respondRecheck(again, id, 'sw', 'available'), again, '이전 링크 응답 무시');
});

test('예약 요청 실패 후 재시도', () => {
  let s: L.State = { ...L.scenario('ec01'), demo: { soldout: false, fail: true } };
  s = L.resolveBooking(s, NOW);
  assert.equal(s.reservation.status, 'failed');
  assert.equal(L.resolveBooking(s, NOW).reservation.status, 'confirmed');
});

test('예약 결과 불명은 재요청하지 않고 조회로 확정', () => {
  let s: L.State = { ...L.scenario('ec01'), demo: { soldout: false, fail: false, unknown: 'ok' } };
  s = L.resolveBooking(s, NOW);
  assert.equal(s.reservation.status, 'outcome_unknown');
  assert.equal(L.resolveBooking(s, NOW), s);
  assert.equal(L.checkOutcome(s, NOW).reservation.status, 'confirmed');
});

test('참석 어려움은 선호 불가, 후보가 바뀌면 선호만 재확인', () => {
  let s = L.scenario('normal');
  s = L.submitVote(s, 'hw', { b: 'unavailable' }, 'b');
  assert.equal(s.prefs.hw, undefined);
  s = L.removeCandidate(s, 'c');
  assert.equal(L.tally(s, 'a').available, 5);
  assert.equal(L.tally(s, 'a').prefer, 0);
});

test('음식 제한: 불확실한 답은 동의로 풀리지 않고, 당사자만 확인한다', () => {
  let s = L.scenario('diet');
  assert.equal(L.confirmDiet(s, 'a', 'js'), s);
  assert.equal(L.startBooking(s), s);
  s = L.recordDiet(s, 'a', 'ok');
  assert.equal(L.confirmDiet(s, 'a', 'sw'), s, '주최자가 대신 확인 불가');
  assert.equal(L.dietState(L.confirmDiet(s, 'a', 'js'), 'a'), 'done');
});

test('필수 조건 미충족: 당사자가 동의해야 조건이 바뀐다', () => {
  const s = L.scenario('nomatch');
  assert.deepEqual([20000, 25000, 30000].map((n) => L.previewBudget(s, n).length), [0, 1, 2]);
  const asked = L.requestAdjust(s, 25000);
  assert.equal(asked.conditions.sy.budget, 20000);
  assert.equal(L.answerAdjust(asked, 'sy', false).conditions.sy.budget, 20000);
  assert.equal(L.answerAdjust(asked, 'sy', true).conditions.sy.budget, 25000);
});

test('출발지 미입력은 0분이 아니고, 확정 뒤에는 조건 변경이 반영되지 않는다', () => {
  const s = L.scenario('normal');
  const t = L.saveCondition(s, 'sy', { ...s.conditions.sy, origin: '' });
  assert.equal(L.travelStats(t, 'a').n, 4);
  assert.equal(L.responded(t, 'sy'), false);
  const done: L.State = { ...s, reservation: { status: 'confirmed' } };
  assert.equal(L.saveCondition(done, 'sy', { ...s.conditions.sy, budget: 20000 }), done);
});

test('결과 조회가 실패로 확인되면 다시 요청할 수 있다', () => {
  let s: L.State = { ...L.scenario('unknown'), demo: { soldout: false, fail: false, unknown: 'lost' } };
  s = L.checkOutcome(L.resolveBooking(s, NOW), NOW);
  assert.equal(s.reservation.status, 'failed');
  assert.equal(L.startBooking(s).reservation.status, 'pending');
});

test('주최자 전용 행동은 참여자 상태에서 무시한다', () => {
  const s = { ...L.scenario('normal'), role: 'mj' };
  for (const next of [L.removeCandidate(s, 'a'), L.requestRecheck(s, 'a', '19:30'), L.recordDiet(s, 'a', 'ok'),
    L.requestAdjust(s, 99000), L.saveMeeting(s, { ...s.meeting!, time: '20:00' })]) assert.equal(next, s);
});

test('추천과 다음 행동: 선호가 많아도 필수 조건 미충족은 추천하지 않는다', () => {
  const s = L.scenario('normal');
  assert.equal(L.tally(s, 'b').prefer, 3);
  assert.equal(L.recommended(s), 'a');
  assert.deepEqual(['', 'a', 'b', 'c'].map((id) => L.nextStep(s, id)), ['pick', 'check', 'required', 'closed']);
  assert.equal(L.nextStep(L.scenario('diet'), 'a'), 'diet');
  assert.equal(L.nextStep(L.confirmDiet(L.recordDiet(s, 'a', 'ok'), 'a', 'js'), 'a'), 'ready');
  assert.equal(L.nextStep(L.scenario('conflict'), 'a'), 'attendance');
});

test('탐색 필터는 목록만 좁히고 조건과 후보는 그대로다', () => {
  const s = L.scenario('normal');
  const ids = (f: string[]) => L.applyFilters(s, f).map((r) => r.id).sort().join('');
  assert.deepEqual([ids([]), ids(['open']), ids(['한식']), ids(['t30']), ids(['t60'])], ['abc', 'ab', 'a', '', 'abc']);
  assert.equal(L.applyFilters({ ...s, availOld: true }, ['open']).length, 0);
});

test('다음 주 금요일', () => {
  assert.equal(L.nextFriday(new Date(2026, 11, 8)), '2026-12-18');
  assert.equal(L.nextFriday(new Date(2026, 11, 13)), '2026-12-18');
});

test('색 대비: 실제로 쓰는 전경/배경 조합', () => {
  const css = (f: string) => readFileSync(new URL(`./styles/tokens/${f}.css`, import.meta.url), 'utf8');
  const prim = Object.fromEntries([...css('primitive').matchAll(/--([\w-]+): (#\w{6})/g)].map((m) => [m[1], m[2]]));
  const sem = Object.fromEntries([...css('semantic').matchAll(/--color-([\w-]+): var\(--([\w-]+)\)/g)].map((m) => [m[1], prim[m[2]]]));
  const lum = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a: string, b: string) => { const [x, y] = [lum(sem[a]), lum(sem[b])].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const text: [string, string][] = [
    ['text-primary', 'bg-canvas'], ['text-secondary', 'bg-canvas'], ['text-tertiary', 'bg-canvas'], ['text-secondary', 'bg-subtle'], ['text-primary', 'bg-page'], ['text-secondary', 'bg-page'], ['text-tertiary', 'bg-page'], ['text-secondary', 'bg-information'], ['text-link', 'bg-information'],
    ['text-secondary', 'bg-secondary'], ['text-secondary', 'bg-selected'], ['text-link', 'bg-selected'], ['text-link', 'bg-canvas'], ['action-primary-text', 'action-primary'],
    ['action-secondary-text', 'action-secondary'], ['action-danger-text', 'action-danger'], ['text-inverse', 'bg-inverse'],
    ...['success', 'warning', 'error', 'info', 'neutral'].map((t) => [`status-${t}-fg`, `status-${t}-bg`] as [string, string]),
    ...[1, 2, 3, 4, 5].map((i) => [`decor-${i}-fg`, `decor-${i}-bg`] as [string, string]),
  ];
  for (const [f, b] of text) assert.ok(ratio(f, b) >= 4.5, `${f} on ${b}: ${ratio(f, b).toFixed(2)}`);
  for (const [f, b] of [['border-control', 'bg-canvas'], ['border-focus', 'bg-canvas'], ['border-selected', 'bg-canvas']] as const)
    assert.ok(ratio(f, b) >= 3, `${f}: ${ratio(f, b).toFixed(2)}`);
});
