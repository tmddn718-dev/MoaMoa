// 평가자용 시연 시나리오 3개. 서비스 규칙은 logic.ts 그대로 쓰고, 여기서는 시작 상태와 안내만 만든다.
import { HOST } from './data.ts';
import {
  dietCheck, dietState, emptyCond, demoConditions, fillVotes, gates, groupConditions, initialState, isOpen, latestRecheck, members,
  previewBudget, respondRecheck, responded, scenario, slotTime, tally, type State,
} from './logic.ts';
import type { Route } from './app.ts';

export const TOURS: { id: number; title: string; text: string; cta: string; route: Route; start: () => State }[] = [
  { id: 1, title: '친구들과 식당 정하기', text: '5명의 조건과 의견을 비교해 식당을 결정하고 예약해요.', cta: '정상 흐름 체험하기', route: 'start', start: initialState },
  { id: 2, title: '예약 시간이 마감됐어요', text: '결정한 내용은 유지하고, 새 시간에 참석할 수 있는지만 다시 확인해요.', cta: '일정 변경 체험하기', route: 'reserve', start: () => scenario('ec01') },
  { id: 3, title: '조건에 맞는 식당이 없어요', text: '친구에게 예산 조정을 제안하고, 동의를 받아 다시 찾아요.', cta: '조건 조정 체험하기', route: 'home', start: () => scenario('nomatch') },
];

/** 그 밖의 예외 상태. 안내 없이 해당 상태에서 바로 시작한다. */
export const EXTRAS: { title: string; text: string; route: Route; start: () => State }[] = [
  { title: '아직 답하지 않은 친구', text: '4/5명 응답. 미응답은 동의로 보지 않아요.', route: 'vote', start: () => {
    const s = scenario('normal');
    const { sy: _, ...voted } = s.voted;
    return { ...s, voted, attendance: Object.fromEntries(Object.entries(s.attendance).map(([r, a]) => [r, Object.fromEntries(Object.entries(a).filter(([id]) => id !== 'sy'))])), prefs: Object.fromEntries(Object.entries(s.prefs).filter(([id]) => id !== 'sy')) };
  } },
  { title: '모두 갈 수 있는 곳이 없어요', text: '의견이 엇갈려 대체 시간을 다시 확인해요.', route: 'vote', start: () => scenario('conflict') },
  { title: '음식 제한이 해결되지 않았어요', text: '확인 전에는 예약할 수 없어요.', route: 'reserve', start: () => scenario('diet') },
  { title: '예약 요청 실패', text: "'예약하기'를 누르면 전송에 실패해요.", route: 'reserve', start: () => ({ ...scenario('unknown'), demo: { soldout: false, fail: true } }) },
  { title: '예약 결과를 알 수 없어요', text: "'예약하기'를 누르면 결과 조회부터 해야 해요.", route: 'reserve', start: () => scenario('unknown') },
];

export type Guide = { hint: string; act?: { label: string; run: (s: State) => State; route: Route } };

const toList = { label: '시나리오 목록 보기', run: (s: State) => s, route: 'tour' as Route };

/** 지금 상태에서 평가자가 할 일. act는 다른 사람의 행동을 대신 보여주는 시연용 전환이다. */
export function guide(s: State): Guide {
  if (!s.meeting) return { hint: "모임 정보를 확인하고 '모임 만들기'를 눌러 주세요." };
  const all = members(s);
  const name = (id: string) => all.find((m) => m.id === id)?.name ?? '';
  const host = s.role === HOST;
  const rid = s.selected;
  const as = (id: string, route: Route, label: string) => ({ label, run: (st: State) => ({ ...st, role: id }), route });

  const asked = Object.entries(s.adjust?.responses ?? {}).find(([, v]) => v === 'pending')?.[0];
  if (asked) return s.role === asked
    ? { hint: `지금은 ${name(asked)} 화면이에요. 동의하거나 기존 예산을 유지할 수 있어요.` }
    : { hint: `예산은 입력한 ${name(asked)}만 바꿀 수 있어요.`, act: as(asked, 'home', `${name(asked)} 화면에서 답하기`) };

  const party = rid && dietState(s, rid) === 'party'
    ? groupConditions(s).allergyMembers.find((id) => !dietCheck(s, rid)!.confirmedBy.includes(id)) : undefined;
  if (party && s.reservation.status === 'idle') return s.role === party
    ? { hint: `지금은 ${name(party)} 화면이에요. 매장 답변은 본인만 확인할 수 있어요.` }
    : { hint: '음식 제한은 주최자가 대신 확인할 수 없어요.', act: as(party, 'reserve', `${name(party)} 화면에서 확인하기`) };
  if (!host) return { hint: `지금은 ${name(s.role)} 화면이에요.`, act: as(HOST, rid ? 'reserve' : 'home', `${name(HOST)} 화면으로 돌아가기`) };

  if (s.reservation.status === 'confirmed') return { hint: "예약이 끝났어요. '모임 홈'에서 방문 정보도 확인해 보세요.", act: toList };
  if (!s.conditions[HOST]) return { hint: "'내 조건 입력하기'에서 음식 제한 유무를 고르고 전달해 주세요." };
  const missing = all.filter((m) => !s.conditions[m.id]);
  if (missing.length) return {
    hint: '친구들은 각자 링크에서 조건을 입력해요.',
    act: { label: `친구 ${missing.length}명의 조건 받기`, route: 'home', run: (st) => ({ ...st, conditions: { ...Object.fromEntries(missing.map((m) => [m.id, demoConditions[m.id] ?? { ...emptyCond(), diet: 'none' as const }])), ...st.conditions } }) },
  };

  if (rid && !isOpen(s, rid, slotTime(s, rid))) return { hint: "대체 시간을 고르고 '선택한 시간으로 다시 확인하기'를 눌러 주세요. 대표 흐름은 19:30이에요." };
  const req = rid ? latestRecheck(s, rid) : undefined;
  if (req) {
    const t = tally(s, req.rid);
    if (!t.answers[HOST]) return { hint: `${req.time}에 대한 내 참석 여부를 전달해 주세요. 이전 응답은 옮겨오지 않아요.` };
    const rest = all.filter((m) => !t.answers[m.id]);
    if (rest.length) {
      const some = rest.length === all.length - 1 ? rest.slice(0, 1) : rest;
      return {
        hint: '친구들은 각자 편한 때에 답해요.',
        act: { label: some.length === 1 ? `${some[0].name}의 응답 받기` : `남은 ${some.length}명 응답 받기`, route: 'change', run: (st) => some.reduce((a, m) => respondRecheck(a, req.id, m.id, 'available'), st) },
      };
    }
  }
  if (rid) {
    if (s.demo.soldout) return { hint: "'예약하기'를 누르면 요청하는 순간 19:00이 마감되는 상황이 시작돼요." };
    if (dietState(s, rid) === 'inquiry') return { hint: "예약 확인 화면의 '매장 문의 결과 기록하기'에서 매장 답변을 골라 주세요." };
    if (gates(s, rid).ok) return { hint: "'예약하기'를 눌러 주세요. 실제 예약은 발생하지 않아요." };
    return { hint: "'예약 조건 확인하기'에서 남은 항목을 확인해 주세요." };
  }
  if (s.asked) {
    if (!responded(s, HOST)) return { hint: "내 의견을 전달해 주세요. 선호를 '모락 다이닝'으로 고르면 인기와 참석 가능의 차이가 보여요." };
    const waiting = all.filter((m) => !responded(s, m.id)).length;
    if (waiting) return { hint: '친구들은 각자 링크에서 의견을 남겨요.', act: { label: `친구 ${waiting}명의 의견 받기`, route: 'vote', run: fillVotes } };
    return { hint: "참석 가능 인원과 선호를 비교한 뒤 '예약 조건 확인하기'를 눌러 주세요." };
  }
  const cap = groupConditions(s).budgetCap;
  if (cap !== null && !previewBudget(s, cap).length) return Object.values(s.adjust?.responses ?? {}).includes('declined')
    ? { hint: '친구가 거절하면 조건은 그대로예요. 여기까지가 거절 흐름이에요.', act: toList }
    : { hint: "조정할 예산을 고르고 '조건 조정 요청하기'를 눌러 주세요." };
  if (s.adjust) return { hint: '동의한 예산으로 다시 찾았어요. 여기까지가 조건 조정 흐름이에요.', act: toList };
  if (s.compare.length < 2) return { hint: "식당 3곳을 '비교에 담기'로 골라 주세요. 모락 다이닝은 '조건에 맞지 않는 식당 보기'에 있어요." };
  return { hint: "후보를 비교한 뒤 '친구들에게 의견 요청하기'를 눌러 주세요." };
}
