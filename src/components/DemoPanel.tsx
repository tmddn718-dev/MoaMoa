// 시연 패널 (PRD 17.3). 서비스 UI와 분리. 주소에 ?demo=0 을 붙이면 숨긴다.
import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useApp, type Route } from '../app.ts';
import { HOST } from '../data.ts';
import {
  closeSlot, confirmDiet, demoConditions, demoMeeting, dietState, emptyCond, fillVotes, groupConditions, initialState, latestRecheck,
  members, recordDiet, respondRecheck, scenario, type Scenario, type State,
} from '../logic.ts';
import { Button, Chips, Sheet } from './ui.tsx';
import { guide, TOURS } from '../tour.ts';

function simulate(s: State): State {
  let next: State = { ...s, meeting: s.meeting ?? demoMeeting() };
  const req = next.selected ? latestRecheck(next, next.selected) : undefined;
  if (members(next).some((m) => !next.conditions[m.id])) {
    for (const m of members(next)) next.conditions = { [m.id]: demoConditions[m.id] ?? { ...emptyCond(), diet: 'none' }, ...next.conditions };
    return next;
  }
  if (next.selected && dietState(next, next.selected) === 'party') {
    for (const id of groupConditions(next).allergyMembers) next = confirmDiet(next, next.selected, id);
    return next;
  }
  if (req) {
    for (const m of members(next)) if (!req.responses[m.id]) next = respondRecheck(next, req.id, m.id, 'available');
    return next;
  }
  return next.asked ? fillVotes(next) : next;
}

const SCENARIOS: [Scenario, Route, string, string][] = [
  ['normal', 'vote', 'A 정상 흐름: 의견이 모인 상태', '정상 시나리오로 초기화했어요.'],
  ['ec01', 'reserve', 'D 19:00 예약 마감', '예약하기를 누르면 19:00이 마감돼요.'],
  ['nomatch', 'home', 'B 필수 조건에 맞는 식당 없음', '필수 예산을 2만원으로 맞췄어요.'],
  ['conflict', 'vote', 'C 의견 충돌 (시간)', '민지가 19:30만 가능하다고 답했어요.'],
  ['diet', 'reserve', 'E 음식 제한 미해결', '교차 접촉이 불확실한 상태예요.'],
  ['unknown', 'reserve', 'F 예약 결과 불명확', '예약하기를 누르면 결과가 불명확해져요.'],
];

export default function DemoPanel() {
  const { s, set, go, toast } = useApp();
  const [open, setOpen] = useState(false);
  const run = (fn: (s: State) => State, msg: string) => { set(fn); toast(msg); setOpen(false); };
  const req = s.selected ? latestRecheck(s, s.selected) : undefined;
  const me = members(s).find((m) => m.id === s.role);
  const tour = TOURS.find((t) => t.id === s.tour);
  const g = tour && guide(s);

  return (
    <>
      <div className="demobar">
        <span>{tour ? `시나리오 ${tour.id} · ` : ''}{me?.name ?? '민호'} 화면</span>
        {tour && <button onClick={() => { set(() => ({ ...tour.start(), tour: tour.id, run: Date.now() })); go(tour.route); }}>처음부터</button>}
        {tour && <button onClick={() => go('tour')}>목록</button>}
        <button onClick={() => setOpen(true)}><SlidersHorizontal size={16} aria-hidden />시연 패널</button>
      </div>
      {g && (
        <div className="guide" role="note" aria-label="시연 안내">
          <p>{g.hint}</p>
          {g.act && <button onClick={() => { set(g.act!.run); go(g.act!.route); }}>시연 · {g.act.label}</button>}
        </div>
      )}
      <Sheet title="시연 패널" open={open} onClose={() => setOpen(false)}>
        <Chips legend="누구의 화면으로 볼까요?" value={[s.role]}
          options={members(s).map((m, i) => [m.id, i === 0 ? `${m.name} (주최자)` : m.name])}
          onChange={([role]) => { set((st) => ({ ...st, role })); setOpen(false); }} />
        <h3>시나리오</h3>
        {SCENARIOS.map(([kind, route, label, msg]) => (
          <Button key={kind} look="secondary" size="lg" onClick={() => { run(() => scenario(kind), msg); go(route); }}>{label}</Button>
        ))}
        <Button look="outline" onClick={() => { run(initialState, '처음 상태로 돌렸어요.'); go('start'); }}>처음부터 (모임 만들기)</Button>
        <h3>상황 만들기</h3>
        <Button look="secondary" size="lg" onClick={() => run(simulate, '남은 응답을 채웠어요.')}>친구들 응답 채우기</Button>
        <Button look="outline" onClick={() => run((st) => ({ ...st, demo: { ...st.demo, soldout: true } }), '다음 예약 요청에서 모임 시간이 마감돼요.')}>다음 예약 때 시간 마감</Button>
        <Button look="outline" disabled={!req} onClick={() => run((st) => closeSlot(st, req!.rid, req!.time), `${req!.time}도 마감됐어요.`)}>재확인 중인 시간도 마감</Button>
        <Button look="outline" onClick={() => run((st) => ({ ...st, demo: { ...st.demo, fail: true } }), '다음 예약 요청이 한 번 실패해요.')}>다음 예약 요청 실패</Button>
        <Button look="outline" onClick={() => run((st) => ({ ...st, demo: { ...st.demo, unknown: 'ok' } }), '다음 예약 결과가 불명확해져요. 조회하면 확정이에요.')}>다음 예약 결과 불명 (조회 시 확정)</Button>
        <Button look="outline" onClick={() => run((st) => ({ ...st, demo: { ...st.demo, unknown: 'lost' } }), '다음 예약 결과가 불명확해져요. 조회하면 실패예요.')}>다음 예약 결과 불명 (조회 시 실패)</Button>
        <Button look="outline" onClick={() => run((st) => ({ ...st, availOld: true }), '예약 정보를 다시 확인해야 하는 상태예요.')}>예약 정보 오래됨</Button>
        <Button look="outline" disabled={!s.selected} onClick={() => run((st) => ({ ...recordDiet({ ...st, role: HOST }, st.selected, 'unclear'), role: st.role }), '매장 답변을 불확실로 바꿨어요.')}>매장 답변: 교차 접촉 불확실</Button>
        <Button look="outline" disabled={!s.selected} onClick={() => run((st) => ({ ...recordDiet({ ...st, role: HOST }, st.selected, 'ok'), role: st.role }), '매장 답변을 기록했어요. 당사자 확인이 필요해요.')}>매장 답변: 조건 충족</Button>
        <Button look="outline" disabled={!s.meeting} onClick={() => run((st) => ({ ...st, conditions: Object.fromEntries(Object.entries(st.conditions).filter(([id]) => id !== 'js' && id !== 'sy')) }), '지수·서연의 조건을 비웠어요.')}>조건 미응답 2명 만들기</Button>
        <Button look="outline" disabled={!s.asked} onClick={() => run((st) => ({ ...st, voted: Object.fromEntries(Object.entries(st.voted).filter(([id]) => id !== 'sy')), attendance: Object.fromEntries(Object.entries(st.attendance).map(([r, a]) => [r, Object.fromEntries(Object.entries(a).filter(([id]) => id !== 'sy'))])) }), '서연의 의견을 비웠어요.')}>의견 미응답 1명 만들기</Button>
      </Sheet>
    </>
  );
}
