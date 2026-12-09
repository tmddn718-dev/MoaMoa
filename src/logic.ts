// 조건 매칭·응답·예약 규칙 (PRD 10~12). 화면과 분리한 순수 함수.
import { HOST, MEMBERS, RESTAURANTS, restaurant } from './data.ts';

export type Level = 'required' | 'preferred' | 'indifferent';
export type Cond = {
  origin: string;
  transport: '' | '대중교통' | '자가용';
  budget: number | null; // null = 미입력, 0 = 상관없어요
  budgetLevel: Level;
  likes: string[];
  diet: '' | 'none' | 'has' | 'unsure'; // 음식 제한 유무는 명시적으로 받는다
  allergy: string;
  dietNote: string;
  parking: Level | ''; // '' = 미입력
  mood: string[];
  moodLevel: Level;
  note: string;
};
export const emptyCond = (): Cond => ({
  origin: '', transport: '', budget: null, budgetLevel: 'preferred', likes: [], diet: '', allergy: '', dietNote: '',
  parking: '', mood: [], moodLevel: 'preferred', note: '',
});

export type Att = 'available' | 'unavailable' | 'needs_confirmation' | 'stale';
export type Meeting = { name: string; date: string; time: string; headcount: number; area: string; deadline: string };
export type Recheck = { id: string; rid: string; time: string; reason: 'soldout' | 'members'; responses: Record<string, Att> };
export type Reason = { why: string[]; times: string[] };
export type DietAnswer = 'ok' | 'unclear' | 'incompatible';
export type DietCheck = { rid: string; date: string; time: string; items: string; answer: DietAnswer; confirmedBy: string[]; at?: string };
export type Change = { label: string; before: string; after: string };
export type Adjust = { to: number; responses: Record<string, 'pending' | 'agreed' | 'declined'> };
export type State = {
  role: string;
  tour?: number; // 평가자용 시나리오 번호
  run?: number; // 시나리오를 다시 시작하면 바뀐다
  meeting: Meeting | null;
  names: Record<string, string>;
  conditions: Record<string, Cond>;
  saved: string[];
  compare: string[];
  setVersion: number;
  rev: number; // 조건·일정·후보가 바뀔 때마다 증가. 오래된 화면의 제출을 막는다.
  asked: boolean;
  attendance: Record<string, Record<string, Att>>; // rid → member → 모임 시간에 대한 응답
  reasons: Record<string, Record<string, Reason>>; // rid → member → 어려움 이유
  prefs: Record<string, { rid: string; setVersion: number }>;
  voted: Record<string, number>; // member → 제출 당시 setVersion
  selected: string;
  rechecks: Recheck[];
  closed: Record<string, string[]>;
  dietChecks: DietCheck[]; // 기록은 지우지 않고 쌓는다
  change: Change | null;
  adjust: Adjust | null;
  availOld: boolean; // 예약 가능 정보를 다시 확인해야 함
  reservation: { status: 'idle' | 'pending' | 'confirmed' | 'failed' | 'outcome_unknown'; code?: string; checkedAt?: string; lost?: boolean };
  demo: { soldout: boolean; fail: boolean; unknown?: '' | 'ok' | 'lost' };
};

export const initialState = (): State => ({
  role: HOST, meeting: null, names: {}, conditions: {}, saved: [], compare: [], setVersion: 1, rev: 1, asked: false,
  attendance: {}, reasons: {}, prefs: {}, voted: {}, selected: '', rechecks: [], closed: {}, dietChecks: [],
  change: null, adjust: null, availOld: false, reservation: { status: 'idle' }, demo: { soldout: false, fail: false },
});

/** 확정됐거나 결과를 모르는 예약이 있으면 조건·일정·의견을 바꾸지 않는다. */
export const locked = (s: State) => ['pending', 'confirmed', 'outcome_unknown'].includes(s.reservation.status);
/** 주최자 전용 행동(후보·문의 기록·시간 제안·조정 요청·일정 수정)은 여기서도 막는다. */
const guest = (s: State) => s.role !== HOST;

export const members = (s: State) =>
  Array.from({ length: s.meeting?.headcount ?? 5 }, (_, i) => {
    const m = MEMBERS[i] ?? { id: `m${i + 1}`, name: `친구 ${i + 1}` };
    return { id: m.id, name: s.names[m.id] || m.name };
  });

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
export const priceRange = (r: { priceMin: number; priceMax: number }) => `${r.priceMin.toLocaleString('ko-KR')}~${won(r.priceMax)}`;

export function groupConditions(s: State) {
  const list = members(s).map((m) => s.conditions[m.id]).filter(Boolean);
  const budgets = list.filter((c) => c.budget);
  const required = budgets.filter((c) => c.budgetLevel === 'required').map((c) => c.budget!);
  const preferred = budgets.filter((c) => c.budgetLevel === 'preferred').map((c) => c.budget!);
  const moods = (level: Level) => [...new Set(list.filter((c) => c.moodLevel === level).flatMap((c) => c.mood))];
  return {
    answered: list.length,
    total: members(s).length,
    budgetCap: required.length ? Math.min(...required) : null,
    budgetPref: preferred.length ? Math.min(...preferred) : null,
    parkingRequired: list.some((c) => c.parking === 'required'),
    parkingPreferred: list.some((c) => c.parking === 'preferred'),
    moodRequired: moods('required'),
    moodPreferred: moods('preferred'),
    likes: [...new Set(list.flatMap((c) => c.likes))],
    allergies: [...new Set(list.map((c) => c.allergy.trim()).filter(Boolean))],
    allergyMembers: members(s).filter((m) => s.conditions[m.id]?.allergy.trim()).map((m) => m.id),
    dietUnsure: list.filter((c) => c.diet === 'unsure').length,
  };
}

export type MatchStatus = 'matched' | 'unmatched' | 'unknown' | 'na';
export type Row = { key: string; label: string; value: string; status: MatchStatus; required: boolean; evidence: string };

export const latestRecheck = (s: State, rid: string) => s.rechecks.filter((r) => r.rid === rid).at(-1);
export const slotTime = (s: State, rid: string) => latestRecheck(s, rid)?.time ?? s.meeting?.time ?? '19:00';
export const isOpen = (s: State, rid: string, time: string) =>
  restaurant(rid).times.includes(time) && !s.closed[rid]?.includes(time);
export const openTimes = (s: State, rid: string) => restaurant(rid).times.filter((t) => isOpen(s, rid, t));

export const dietCheck = (s: State, rid: string) => {
  const items = groupConditions(s).allergies.join(', ');
  const time = slotTime(s, rid);
  return s.dietChecks.filter((c) => c.rid === rid && c.time === time && c.date === s.meeting?.date && c.items === items).at(-1);
};
export type DietState = 'none' | 'member_unsure' | 'inquiry' | 'unclear' | 'incompatible' | 'party' | 'done';
export const DIET_LABEL: Record<DietState, string> = {
  none: '해당 없음', member_unsure: '구성원 확인 필요', inquiry: '미확인', unclear: '추가 확인 필요',
  incompatible: '조건 미충족', party: '당사자 확인 필요', done: '매장 문의 및 당사자 확인 완료',
};
/** 'done'은 확인 절차를 마쳤다는 뜻이며 안전을 보장하지 않는다. */
export function dietState(s: State, rid: string): DietState {
  const g = groupConditions(s);
  if (g.dietUnsure) return 'member_unsure';
  if (!g.allergies.length) return 'none';
  const c = dietCheck(s, rid);
  if (!c) return 'inquiry';
  if (c.answer !== 'ok') return c.answer;
  return g.allergyMembers.every((id) => c.confirmedBy.includes(id)) ? 'done' : 'party';
}
export function recordDiet(s: State, rid: string, answer: DietAnswer): State {
  if (guest(s) || locked(s)) return s;
  const items = groupConditions(s).allergies.join(', ');
  return { ...s, dietChecks: [...s.dietChecks, { rid, date: s.meeting!.date, time: slotTime(s, rid), items, answer, confirmedBy: [], at: new Date().toISOString() }] };
}
/** 당사자 본인만, 매장 답변상 조건을 충족한 경우에만 확인할 수 있다. */
export function confirmDiet(s: State, rid: string, id: string): State {
  const c = dietCheck(s, rid);
  if (!c || c.answer !== 'ok' || c.confirmedBy.includes(id) || !groupConditions(s).allergyMembers.includes(id)) return s;
  return { ...s, dietChecks: s.dietChecks.map((x) => (x === c ? { ...c, confirmedBy: [...c.confirmedBy, id] } : x)) };
}

export function match(s: State, rid: string) {
  const r = restaurant(rid);
  const g = groupConditions(s);
  const rows: Row[] = [];
  const cap = g.budgetCap ?? g.budgetPref;
  if (cap) {
    rows.push({
      key: 'budget', label: '예산', required: g.budgetCap !== null,
      value: `1인 ${won(cap)} 이하`,
      evidence: `예상 1인 ${priceRange(r)}`,
      status: r.priceMax <= cap ? 'matched' : r.priceMin > cap ? 'unmatched' : 'unknown',
    });
  }
  if (g.parkingRequired || g.parkingPreferred) {
    rows.push({ key: 'parking', label: '주차', required: g.parkingRequired, value: r.parking ? '주차 가능' : '주차 불가', evidence: '식당 등록 정보', status: r.parking ? 'matched' : 'unmatched' });
  }
  const diet = dietState(s, rid);
  if (diet !== 'none') {
    rows.push({ key: 'allergy', label: '음식 제한', required: true, value: [g.allergies.join(', '), DIET_LABEL[diet]].filter(Boolean).join(' · '),
      evidence: diet === 'done' ? '안전을 보장하는 것은 아니에요' : '매장 확인이 필요해요', status: diet === 'done' ? 'matched' : diet === 'incompatible' ? 'unmatched' : 'unknown' });
  }
  for (const [list, required] of [[g.moodRequired, true], [g.moodPreferred, false]] as const) {
    if (list.length) rows.push({ key: required ? 'mood' : 'moodPref', label: '분위기', required, value: list.join(', '), evidence: `이 식당은 ${r.mood} 분위기`, status: list.includes(r.mood) ? 'matched' : 'unmatched' });
  }
  const req = rows.filter((x) => x.required);
  const group: 'ok' | 'check' | 'fail' = req.some((x) => x.status === 'unmatched') ? 'fail' : req.some((x) => x.status === 'unknown') ? 'check' : 'ok';
  return { rows, group };
}

/** 출발지를 입력하지 않은 사람의 이동시간은 0이 아니라 '정보 없음'이다. */
export const travelOf = (s: State, rid: string, id: string): number | undefined =>
  (s.conditions[id]?.origin.trim() ? restaurant(rid).travel[id] : undefined);
export function travelStats(s: State, rid: string) {
  const t = members(s).map((m) => travelOf(s, rid, m.id)).filter((x): x is number => x !== undefined);
  return {
    n: t.length, total: members(s).length,
    max: t.length ? Math.max(...t) : null,
    avg: t.length ? Math.round(t.reduce((a, x) => a + x, 0) / t.length) : null,
  };
}
const far = (s: State, rid: string) => travelStats(s, rid).max ?? 999;

/** 우선순위: 필수 조건 → 요청 시간 예약 가능 → 최장 이동시간. 종합 점수는 만들지 않는다. */
export const rankRestaurants = (s: State) => {
  const g = { ok: 0, check: 1, fail: 2 };
  return [...RESTAURANTS].sort((x, y) =>
    g[match(s, x.id).group] - g[match(s, y.id).group] ||
    Number(!isOpen(s, x.id, slotTime(s, x.id))) - Number(!isOpen(s, y.id, slotTime(s, y.id))) ||
    far(s, x.id) - far(s, y.id));
};

/** 탐색 필터. 모임의 필수 조건을 바꾸지 않고 목록만 좁힌다. t30·t60 = 최장 이동시간(정보 없으면 제외). */
export function applyFilters(s: State, filters: string[]) {
  const kinds = filters.filter((f) => ['한식', '일식', '이탈리안'].includes(f));
  const limit = filters.includes('t30') ? 30 : filters.includes('t60') ? 60 : null;
  return rankRestaurants(s).filter((r) =>
    (!filters.includes('open') || (isOpen(s, r.id, slotTime(s, r.id)) && !s.availOld)) &&
    (!filters.includes('parking') || r.parking) &&
    (!filters.includes('quiet') || r.mood === '조용한') &&
    (!kinds.length || kinds.includes(r.category)) &&
    (limit === null || (travelStats(s, r.id).max ?? Infinity) <= limit));
}

export function tally(s: State, rid: string) {
  const answers = latestRecheck(s, rid)?.responses ?? s.attendance[rid] ?? {};
  const t = { available: 0, unavailable: 0, needs_confirmation: 0, stale: 0, unanswered: 0, prefer: 0, total: 0 };
  for (const m of members(s)) {
    t.total++;
    t[answers[m.id] ?? 'unanswered']++;
    if (s.prefs[m.id]?.rid === rid && s.prefs[m.id].setVersion === s.setVersion) t.prefer++;
  }
  return { ...t, answers, all: t.available === t.total };
}

/** 현재 후보 전부에 유효한 답이 있어야 '의견 응답'으로 센다. */
export const responded = (s: State, id: string) =>
  s.voted[id] !== undefined && s.compare.every((rid) => { const a = tally(s, rid).answers[id]; return a && a !== 'stale'; });

/** 예약 요청 전에 모두 충족해야 하는 조건 */
export function gates(s: State, rid: string) {
  const g = groupConditions(s);
  const t = tally(s, rid);
  const time = slotTime(s, rid);
  const diet = dietState(s, rid);
  const hard = match(s, rid).rows.filter((x) => x.required && x.key !== 'allergy' && x.status !== 'matched');
  const open = isOpen(s, rid, time);
  const list = [
    { key: 'conditions', ok: g.answered === g.total, label: '모두의 조건 응답', detail: `${g.total}명 중 ${g.answered}명 응답 완료` },
    { key: 'attendance', ok: t.all, label: `${time} 전원 참석 가능`, detail: `${t.total}명 중 ${t.available}명 참석 가능` },
    { key: 'required', ok: !hard.length, label: '예산·주차 등 필수 조건', detail: hard.length ? hard.map((x) => `${x.label} ${x.status === 'unknown' ? '확인 필요' : '미충족'}`).join(', ') : '충족' },
    { key: 'allergy', ok: diet === 'none' || diet === 'done', label: '음식 제한 확인', detail: DIET_LABEL[diet] },
    { key: 'slot', ok: open && !s.availOld, label: `${time} 예약 가능 여부`, detail: !open ? '예약 마감' : s.availOld ? '다시 확인이 필요해요' : '방금 확인' },
  ];
  return { list, ok: list.every((x) => x.ok) };
}

/** 우선 검토 후보: 필수 조건 미충족이 아니고 예약 가능하며, 의견을 요청했다면 전원 참석 가능해야 한다.
 *  여럿이면 미확인 조건이 없는 곳 → 선호가 많은 곳 → 최장 이동시간이 짧은 곳. */
export const recommended = (s: State) =>
  s.compare
    .filter((id) => match(s, id).group !== 'fail' && isOpen(s, id, slotTime(s, id)) && (!s.asked || tally(s, id).all))
    .sort((x, y) => Number(match(s, x).group !== 'ok') - Number(match(s, y).group !== 'ok') || tally(s, y).prefer - tally(s, x).prefer || far(s, x) - far(s, y))[0];

export type NextStep = 'pick' | 'diet' | 'closed' | 'required' | 'attendance' | 'waiting' | 'check' | 'ready';
/** 고른 식당의 다음 행동. 예약을 진행할 수 없는 문제를 먼저 안내한다. */
export function nextStep(s: State, rid: string): NextStep {
  if (!rid) return 'pick';
  if (['unclear', 'incompatible'].includes(dietState(s, rid))) return 'diet';
  if (!isOpen(s, rid, slotTime(s, rid))) return 'closed';
  if (match(s, rid).group === 'fail') return 'required';
  const t = tally(s, rid);
  if (t.unavailable || t.needs_confirmation || t.stale) return 'attendance';
  if (members(s).some((m) => !responded(s, m.id))) return 'waiting';
  return gates(s, rid).ok ? 'ready' : 'check';
}

export function saveMeeting(s: State, m: Meeting): State {
  const old = s.meeting;
  if (guest(s)) return s;
  if (!old) return { ...s, meeting: m };
  if (locked(s)) return s;
  const dateChanged = old.date !== m.date;
  const scheduleChanged = dateChanged || old.time !== m.time;
  if (!scheduleChanged && old.headcount === m.headcount) return { ...s, meeting: m };
  const stale = (a: Record<string, Att>) => Object.fromEntries(Object.keys(a).map((k) => [k, 'stale' as Att]));
  return {
    ...s, meeting: m, rev: s.rev + 1, reservation: { status: 'idle' },
    // 조건·선호·문의 기록은 유지하고, 일정이 바뀐 참석 응답만 다시 받는다.
    attendance: scheduleChanged ? Object.fromEntries(Object.entries(s.attendance).map(([k, v]) => [k, stale(v)])) : s.attendance,
    rechecks: scheduleChanged ? [] : s.rechecks,
    closed: dateChanged ? {} : s.closed,
  };
}

export function saveCondition(s: State, id: string, c: Cond): State {
  if (locked(s)) return s;
  const next: State = { ...s, rev: s.rev + 1, conditions: { ...s.conditions, [id]: c } };
  const old = s.conditions[id];
  const hard = (st: State, rid: string) => JSON.stringify(match(st, rid).rows.filter((r) => r.required && r.key !== 'allergy'));
  const moved = !!old && (old.origin !== c.origin || old.transport !== c.transport);
  const affected = s.saved.filter((rid) => moved || hard(s, rid) !== hard(next, rid));

  if (s.compare.length) {
    const a = groupConditions(s);
    const b = groupConditions(next);
    const cap = (n: number | null) => (n ? `${won(n)} 이하` : '제한 없음');
    if (a.budgetCap !== b.budgetCap) next.change = { label: '필수 예산', before: cap(a.budgetCap), after: cap(b.budgetCap) };
    else if (a.parkingRequired !== b.parkingRequired) next.change = { label: '주차', before: a.parkingRequired ? '필수' : '필수 아님', after: b.parkingRequired ? '필수' : '필수 아님' };
    else if (a.allergies.join() !== b.allergies.join()) next.change = { label: '음식 제한', before: a.allergies.join(', ') || '없음', after: b.allergies.join(', ') || '없음' };
  }
  if (!affected.length) return next;
  next.attendance = { ...s.attendance };
  for (const rid of affected) {
    if (next.attendance[rid]?.[id]) next.attendance[rid] = { ...next.attendance[rid], [id]: 'stale' };
  }
  next.rechecks = s.rechecks.map((r) => (affected.includes(r.rid) && r.responses[id] ? { ...r, responses: { ...r.responses, [id]: 'stale' } } : r));
  return next;
}

/** 예산·주차만 기준으로 한 예상 후보. 음식 제한·예약 가능 여부는 따로 확인한다. */
export const previewBudget = (s: State, cap: number) => {
  const { parkingRequired } = groupConditions(s);
  return RESTAURANTS.filter((r) => r.priceMax <= cap && (!parkingRequired || r.parking));
};
/** 주최자는 남의 필수 조건을 바꾸지 못한다. 요청하고, 당사자가 동의해야 바뀐다. */
export function requestAdjust(s: State, to: number): State {
  if (guest(s) || locked(s)) return s;
  const ids = members(s).map((m) => m.id).filter((id) => {
    const c = s.conditions[id];
    return id !== HOST && c?.budgetLevel === 'required' && !!c.budget && c.budget < to;
  });
  return ids.length ? { ...s, adjust: { to, responses: Object.fromEntries(ids.map((id) => [id, 'pending'])) } } : s;
}
export function answerAdjust(s: State, id: string, agree: boolean): State {
  if (s.adjust?.responses[id] !== 'pending') return s;
  const next = agree ? saveCondition(s, id, { ...s.conditions[id], budget: s.adjust.to }) : s;
  return { ...next, adjust: { ...s.adjust, responses: { ...s.adjust.responses, [id]: agree ? 'agreed' : 'declined' } } };
}

export function addCandidate(s: State, rid: string): State {
  if (guest(s) || locked(s)) return s;
  if (s.compare.includes(rid) || s.compare.length >= 3) {
    return s.saved.includes(rid) ? s : { ...s, saved: [...s.saved, rid] };
  }
  return { ...s, saved: s.saved.includes(rid) ? s.saved : [...s.saved, rid], compare: [...s.compare, rid], setVersion: s.setVersion + 1, rev: s.rev + 1 };
}
export function removeCandidate(s: State, rid: string): State {
  if (guest(s) || locked(s)) return s;
  return { ...s, compare: s.compare.filter((x) => x !== rid), selected: s.selected === rid ? '' : s.selected, setVersion: s.setVersion + 1, rev: s.rev + 1 };
}

export function submitVote(s: State, id: string, answers: Record<string, Att>, prefer: string, reasons: Record<string, Reason> = {}): State {
  if (locked(s)) return s;
  const attendance = { ...s.attendance };
  const why = { ...s.reasons };
  let rechecks = s.rechecks;
  for (const [rid, a] of Object.entries(answers)) {
    const req = rechecks.filter((r) => r.rid === rid).at(-1);
    // 시간이 바뀐 후보는 최신 요청에 담고, 이전 시간의 이력은 건드리지 않는다.
    if (req) rechecks = rechecks.map((r) => (r === req ? { ...r, responses: { ...r.responses, [id]: a } } : r));
    else attendance[rid] = { ...attendance[rid], [id]: a };
    const mine = { ...why[rid] };
    if (a !== 'available' && reasons[rid]) mine[id] = reasons[rid]; else delete mine[id];
    why[rid] = mine;
  }
  const prefs = { ...s.prefs };
  if (prefer && answers[prefer] === 'available') prefs[id] = { rid: prefer, setVersion: s.setVersion };
  else delete prefs[id];
  return { ...s, attendance, rechecks, reasons: why, prefs, voted: { ...s.voted, [id]: s.setVersion } };
}

/** 수집한 이유를 이름 없이 인원수로 묶는다. */
export function conflicts(s: State, rid: string) {
  const { answers } = tally(s, rid);
  const list = members(s).filter((m) => answers[m.id] && answers[m.id] !== 'available').map((m) => s.reasons[rid]?.[m.id]).filter((x): x is Reason => !!x);
  const count = (key: string) => list.filter((r) => r.why.includes(key)).length;
  const times = openTimes(s, rid).filter((t) => t !== slotTime(s, rid))
    .map((t) => [t, list.filter((r) => r.times.includes(t)).length] as const).filter(([, n]) => n);
  return { budget: count('예산'), diet: count('음식 제한'), times };
}

export function requestRecheck(s: State, rid: string, time: string): State {
  if (guest(s) || locked(s) || !isOpen(s, rid, time)) return s;
  const reason = isOpen(s, rid, slotTime(s, rid)) ? 'members' : 'soldout';
  const req: Recheck = { id: `req-${s.rechecks.length + 1}`, rid, time, reason, responses: {} };
  return { ...s, selected: rid, rev: s.rev + 1, rechecks: [...s.rechecks, req], reservation: { status: 'idle' } };
}

/** 이전 요청에 대한 응답은 최신 집계에 넣지 않는다. */
export function respondRecheck(s: State, requestId: string, id: string, a: Att): State {
  const req = s.rechecks.find((r) => r.id === requestId);
  if (!req || locked(s) || latestRecheck(s, req.rid) !== req) return s;
  return { ...s, rechecks: s.rechecks.map((r) => (r === req ? { ...r, responses: { ...r.responses, [id]: a } } : r)) };
}

export const closeSlot = (s: State, rid: string, time: string): State =>
  ({ ...s, closed: { ...s.closed, [rid]: [...(s.closed[rid] ?? []), time] } });

/** 주최자만, 모든 조건이 해결됐을 때만 요청을 시작한다. */
export function startBooking(s: State): State {
  if (s.role !== HOST || locked(s) || !s.selected || !gates(s, s.selected).ok) return s;
  return { ...s, reservation: { status: 'pending' } };
}

/** 가상 예약 응답. 요청 직전 재고를 다시 확인한다. */
export function resolveBooking(s: State, now: string): State {
  const rid = s.selected;
  // 결과가 불명확하면 재요청하지 않고 조회부터 한다.
  if (!rid || s.reservation.status === 'confirmed' || s.reservation.status === 'outcome_unknown') return s;
  const time = slotTime(s, rid);
  if (s.demo.soldout) {
    return { ...closeSlot(s, rid, time), demo: { ...s.demo, soldout: false }, reservation: { status: 'idle', checkedAt: now } };
  }
  if (!gates(s, rid).ok) return { ...s, reservation: { status: 'idle', checkedAt: now } };
  if (s.demo.fail) return { ...s, demo: { ...s.demo, fail: false }, reservation: { status: 'failed', checkedAt: now } };
  if (s.demo.unknown) return { ...s, demo: { ...s.demo, unknown: '' }, reservation: { status: 'outcome_unknown', checkedAt: now, lost: s.demo.unknown === 'lost' } };
  return confirm(s, now);
}
const confirm = (s: State, now: string): State =>
  ({ ...s, change: null, reservation: { status: 'confirmed', code: `MM-${now.replace(/\D/g, '').slice(-6)}`, checkedAt: now } });
/** 기존 요청의 결과만 조회한다. 새 예약 요청을 보내지 않는다. */
export const checkOutcome = (s: State, now: string): State => {
  if (s.reservation.status !== 'outcome_unknown') return s;
  return s.reservation.lost ? { ...s, reservation: { status: 'failed', checkedAt: now } } : confirm(s, now);
};

// ---------- 시연 데이터 ----------
export function nextFriday(from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + (7 - ((d.getDay() + 6) % 7)) + 4); // 다음 주 월요일 + 4
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 과제 시나리오 날짜(2026-12-18). 지난 뒤에는 다음 주 금요일을 쓴다. */
const demoDate = () => (new Date().toLocaleDateString('sv-SE') < '2026-12-18' ? '2026-12-18' : nextFriday());
export const demoMeeting = (): Meeting => ({ name: '우리의 금요일 저녁', date: demoDate(), time: '19:00', headcount: 5, area: '서울', deadline: '' });

const base = (): Cond => ({ ...emptyCond(), diet: 'none' });
export const demoConditions: Record<string, Cond> = {
  sw: { ...base(), origin: '강남역', transport: '대중교통', budget: 30000, budgetLevel: 'preferred' },
  mj: { ...base(), origin: '홍대입구역', transport: '대중교통', mood: ['조용한'] },
  hw: { ...base(), origin: '잠실역', transport: '자가용', parking: 'required' },
  js: { ...base(), origin: '서울역', transport: '대중교통', diet: 'has', allergy: '갑각류' },
  sy: { ...base(), origin: '왕십리역', transport: '대중교통', budget: 30000, budgetLevel: 'required' },
};

const DEMO_VOTES: [string, Record<string, Att>, string][] = [
  ['sw', { a: 'available', b: 'available', c: 'available' }, 'b'],
  ['mj', { a: 'available', b: 'available', c: 'needs_confirmation' }, 'b'],
  ['hw', { a: 'available', b: 'unavailable', c: 'available' }, 'a'],
  ['js', { a: 'available', b: 'available', c: 'available' }, 'b'],
  ['sy', { a: 'available', b: 'available', c: 'available' }, 'a'],
];

export function fillVotes(s: State): State {
  return DEMO_VOTES.reduce((acc, [id, answers, prefer]) => {
    if (acc.voted[id] === acc.setVersion) return acc;
    const mine = Object.fromEntries(acc.compare.map((rid) => [rid, acc.attendance[rid]?.[id] && acc.attendance[rid][id] !== 'stale' ? acc.attendance[rid][id] : answers[rid] ?? 'available']));
    return submitVote(acc, id, mine, mine[prefer] ? prefer : '');
  }, s);
}

export type Scenario = 'normal' | 'nomatch' | 'conflict' | 'ec01' | 'diet' | 'unknown';
/** 시연 시나리오 A~F의 시작 상태 */
export function scenario(kind: Scenario): State {
  let s: State = { ...initialState(), meeting: demoMeeting(), conditions: { ...demoConditions }, asked: true };
  if (kind === 'nomatch') return { ...s, asked: false, conditions: { ...s.conditions, sy: { ...demoConditions.sy, budget: 20000 } } };
  for (const r of RESTAURANTS) s = addCandidate(s, r.id);
  s = fillVotes(s);
  if (kind === 'conflict') return submitVote(s, 'mj', { a: 'unavailable', b: 'available', c: 'needs_confirmation' }, 'b', { a: { why: ['시간'], times: ['19:30'] } });
  if (kind === 'normal') return s;
  s = { ...s, selected: 'a' };
  if (kind === 'diet') return recordDiet(s, 'a', 'unclear');
  s = confirmDiet(recordDiet(s, 'a', 'ok'), 'a', 'js');
  return { ...s, demo: kind === 'ec01' ? { soldout: true, fail: false } : { soldout: false, fail: false, unknown: 'ok' } };
}
