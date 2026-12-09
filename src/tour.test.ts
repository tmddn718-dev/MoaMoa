import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXTRAS, guide, TOURS } from './tour.ts';
import {
  addCandidate, answerAdjust, confirmDiet, demoConditions, demoMeeting, match, recordDiet, requestAdjust, requestRecheck, resolveBooking,
  respondRecheck, saveCondition, saveMeeting, slotTime, startBooking, submitVote, latestRecheck, tally, members, responded, recommended, type State,
} from './logic.ts';

const demo = (s: State) => { const g = guide(s); assert.ok(g.act, `시연 버튼 없음: ${g.hint}`); return g.act!.run(s); };
const book = (s: State) => {
  s = recordDiet(s, 'a', 'ok');
  s = demo(s); assert.equal(s.role, 'js'); // 당사자 화면
  s = demo(confirmDiet(s, 'a', 'js')); assert.equal(s.role, 'sw');
  return resolveBooking(startBooking(s), '2026-12-09T10:00:00.000Z');
};

test('시나리오 1: 모임 만들기부터 19:00 예약까지', () => {
  let s = saveMeeting(TOURS[0].start(), demoMeeting());
  s = demo(saveCondition(s, 'sw', demoConditions.sw));
  for (const id of ['a', 'b', 'c']) s = addCandidate(s, id);
  s = demo(submitVote({ ...s, asked: true }, 'sw', { a: 'available', b: 'available', c: 'available' }, 'b'));
  assert.deepEqual([tally(s, 'a').available, tally(s, 'a').prefer, tally(s, 'b').available, tally(s, 'b').prefer], [5, 2, 4, 3]);
  s = book({ ...s, selected: 'a' });
  assert.equal(s.reservation.status, 'confirmed');
});

test('시나리오 2: 마감 → 19:30 재확인 → 예약', () => {
  let s = resolveBooking(startBooking(TOURS[1].start()), '2026-12-09T10:00:00.000Z');
  s = requestRecheck(s, 'a', '19:30');
  s = respondRecheck(s, latestRecheck(s, 'a')!.id, 'sw', 'available');
  s = demo(s); assert.equal(tally(s, 'a').available, 2);
  s = demo(s); assert.equal(tally(s, 'a').available, 5);
  s = book(s);
  assert.equal(s.reservation.status, 'confirmed');
  assert.equal(slotTime(s, 'a'), '19:30');
});

test('시나리오 3: 동의하면 바뀌고 거절하면 유지', () => {
  const asked = demo(requestAdjust(TOURS[2].start(), 25000));
  assert.equal(asked.role, 'sy');
  const yes = demo(answerAdjust(asked, 'sy', true));
  assert.equal(yes.conditions.sy.budget, 25000);
  assert.notEqual(match(yes, 'a').group, 'ok'); // 25,000~29,000원은 충족으로 보지 않는다
  const no = demo(answerAdjust(asked, 'sy', false));
  assert.equal(no.conditions.sy.budget, 20000);
  assert.equal(guide(no).act!.route, 'tour');
});

test('시나리오 2: 18:30·20:00을 골라도 예약까지 간다', () => {
  for (const time of ['18:30', '20:00']) {
    let s = resolveBooking(startBooking(TOURS[1].start()), '2026-12-09T10:00:00.000Z');
    s = requestRecheck(s, 'a', time);
    s = respondRecheck(s, latestRecheck(s, 'a')!.id, 'sw', 'available');
    s = book(demo(demo(s)));
    assert.deepEqual([s.reservation.status, slotTime(s, 'a')], ['confirmed', time]);
  }
});

test('시나리오 3: 3만원에 동의하면 온담이 예산을 충족한다', () => {
  const s = answerAdjust(requestAdjust(TOURS[2].start(), 30000), 'sy', true);
  assert.equal(match(s, 'a').rows.find((r) => r.key === 'budget')!.status, 'matched');
});

test('추가 예외 상태의 시작 조건', () => {
  const [waiting, conflict, diet, failed, unknown] = EXTRAS.map((x) => x.start());
  assert.equal(members(waiting).filter((m) => responded(waiting, m.id)).length, 4);
  assert.equal(recommended(conflict), undefined);
  assert.equal(startBooking({ ...diet, selected: 'a' }).reservation.status, 'idle');
  const f = resolveBooking(startBooking(failed), 'T1'); assert.equal(f.reservation.status, 'failed');
  const u = resolveBooking(startBooking(unknown), 'T1'); assert.equal(u.reservation.status, 'outcome_unknown');
  assert.equal(startBooking(u).reservation.status, 'outcome_unknown'); // 중복 요청 불가
});
