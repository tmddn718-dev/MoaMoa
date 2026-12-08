// Domain components (DS v2.0 §09): Core 조합으로만 만든다.
import { useState, type ReactNode } from 'react';
import { ArrowRight, ChevronDown, UtensilsCrossed } from 'lucide-react';
import { RESTAURANTS, restaurant } from '../data.ts';
import { groupConditions, isOpen, match, members, slotTime, tally, priceRange, won, type Att, type MatchStatus, type Row, type State } from '../logic.ts';
import { Avatar, Button, Fold, Sheet, Status, Term, When, type Tone } from './ui.tsx';

export const MATCH: Record<MatchStatus, [Tone, string]> = {
  matched: ['success', '조건 충족'], unmatched: ['error', '조건 미충족'], unknown: ['warning', '확인 필요'], na: ['neutral', '해당 없음'],
};
export const ATT: Record<Att | 'unanswered', [Tone, string]> = {
  available: ['success', '참석 가능'], unavailable: ['neutral', '참석 어려움'], needs_confirmation: ['neutral', '확인 필요'],
  stale: ['warning', '재확인 필요'], unanswered: ['neutral', '미응답'],
};
export const AttStatus = ({ a }: { a?: Att }) => <Status tone={ATT[a ?? 'unanswered'][0]}>{ATT[a ?? 'unanswered'][1]}</Status>;

export const dateLabel = (iso: string) =>
  new Date(`${iso}T00:00`).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });

/** 예약 판단 줄: 충족은 회색 한 줄, 문제와 확인 필요만 색. problems = 충족 줄을 생략. 안전·예약 완료를 뜻하지 않는다. */
export function Checks({ s, rid, slot, problems, quietDiet, stack, note }: { s: State; rid: string; slot?: boolean; problems?: boolean; quietDiet?: boolean; stack?: boolean; note?: string }) {
  const rows = match(s, rid).rows.filter((r) => r.required);
  const of = (status: MatchStatus) => rows.filter((r) => r.status === status && r.key !== 'allergy');
  const ok = of('matched');
  const bad = of('unmatched').map((r) => (r.key === 'budget' ? '예산 초과' : r.key === 'parking' ? '주차 불가' : `${r.label} 미충족`));
  const unknown = of('unknown').map((r) => r.label);
  const allergy = rows.find((r) => r.key === 'allergy');
  const t = slotTime(s, rid);
  const open = isOpen(s, rid, t);
  const met = [ok.length && `${ok.map((r) => r.label).join('·')} 충족`, slot && open && !s.availOld && `${t} 예약 가능`,
    allergy?.status === 'matched' && '음식 제한 확인 절차 완료'].filter((x): x is string => !!x);
  const lines: ['' | 'warning' | 'error', string][] = [];
  if (met.length && !problems) (stack ? met : [met.join(' · ')]).forEach((x) => lines.push(['', x]));
  if (bad.length) lines.push(['error', bad.join(' · ')]);
  if (slot && !open) lines.push(['error', `${t} 예약 마감`]);
  if (slot && open && s.availOld) lines.push(['warning', `${t} 예약 가능 여부 재확인 필요`]);
  if (unknown.length) lines.push(['warning', `${unknown.join('·')} 확인 필요`]);
  if (note) lines.push(['', note]);
  if (allergy?.status === 'unmatched') lines.push(['error', '음식 제한 조건 미충족']);
  // quietDiet = 지금 고른 곳이 아니면 회색으로만. 줄인 목록(problems)에서는 생략.
  if (allergy?.status === 'unknown' && !(quietDiet && problems)) lines.push(quietDiet ? ['', '음식 제한 미확인'] : ['warning', '음식 제한 확인 필요']);
  return lines.length ? <ul className="checks">{lines.map(([tone, label]) => <li key={label} className={tone || undefined}>{label}</li>)}</ul> : null;
}

/** 바뀌기 전 → 후. 숫자를 크게 보여준다. */
export function Shift({ label, before, after, from = '현재' }: { label: string; before: string; after: string; from?: string }) {
  return (
    <p className="change">
      <span><span className="cap">{from} {label}</span><span className="num-md sub">{before}</span></span>
      <ArrowRight size={20} aria-hidden />
      <span className="new"><span className="cap">제안 {label}</span><span className="num-md">{after}</span></span>
    </p>
  );
}

/** 조건명 · 조건값 · 상태 · 근거 */
export function ConditionMatchRows({ rows }: { rows: Row[] }) {
  return (
    <ul className="list">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="grow">
            <p className="title-lg">{r.label} <span className="cap">{r.required ? '필수' : '선호'}</span></p>
            <p className="sub">{r.value}</p>
            <p className="cap">{r.evidence}</p>
          </div>
          <Status tone={MATCH[r.status][0]}>{MATCH[r.status][1]}</Status>
        </li>
      ))}
    </ul>
  );
}

/** 가상 식당의 AI 생성 예시 이미지. 사진이 없거나 불러오지 못하면 같은 비율의 자리표시. wide = 16:9 */
export const Thumb = ({ rid, wide }: { rid: string; wide?: boolean }) => {
  const { photo } = restaurant(rid);
  const [broken, setBroken] = useState(false);
  const cls = `thumb d${RESTAURANTS.findIndex((r) => r.id === rid) + 1}${wide ? ' wide' : ''}`;
  return photo && !broken
    ? <figure className={cls}><img src={photo} alt="AI로 만든 가상 식당 예시 이미지" onError={() => setBroken(true)} /><figcaption>AI 예시</figcaption></figure>
    : <div className={cls} role="img" aria-label="가상 식당 예시 이미지"><UtensilsCrossed aria-hidden />예시 이미지</div>;
};

export function MemberRows({ s, status }: { s: State; status: (id: string) => React.ReactNode }) {
  return (
    <ul className="list">
      {members(s).map((m, i) => (
        <li key={m.id}><Avatar name={m.name} i={i} /><span className="grow">{m.name}{m.id === s.role && <span className="cap"> (나)</span>}</span>{status(m.id)}</li>
      ))}
    </ul>
  );
}

/** 진행 단계 한 줄: 현재 단계 이름과 순서, 나머지는 막대로. */
export function Stepper({ step }: { step: number }) {
  const names = ['조건 모으기', '식당 정하기', '예약하기'];
  return (
    <div className="progressline">
      <p className="row between"><strong>{names[step]}</strong><span className="cap">{step + 1}/3단계</span></p>
      <div className="stepbar" aria-hidden>{names.map((n, i) => <span key={n} className={i <= step ? 'on' : undefined} />)}</div>
    </div>
  );
}

/** 필수 조건 한 줄과 안전 관련 확인만 보여주고, 전체 조건은 시트에서. 이름은 연결하지 않는다. */
export function GroupConditionSummary({ s, onEdit }: { s: State; onEdit?: () => void }) {
  const [open, setOpen] = useState(false);
  const g = groupConditions(s);
  const count = (f: (id: string) => boolean) => members(s).filter((m) => s.conditions[m.id] && f(m.id)).length;
  const c = (id: string) => s.conditions[id];
  const required = [
    g.budgetCap && ['예산', `1인 ${won(g.budgetCap)} 이하`, count((id) => !!c(id).budget && c(id).budgetLevel === 'required')],
    g.parkingRequired && ['주차', '주차 가능', count((id) => c(id).parking === 'required')],
    g.moodRequired.length && ['분위기', g.moodRequired.join(', '), count((id) => c(id).moodLevel === 'required' && !!c(id).mood.length)],
  ].filter(Boolean) as [string, string, number][];
  const preferred = [
    g.budgetPref && ['예산', `1인 ${won(g.budgetPref)} 이하`, count((id) => !!c(id).budget && c(id).budgetLevel === 'preferred')],
    !g.parkingRequired && g.parkingPreferred && ['주차', '주차 가능', count((id) => c(id).parking === 'preferred')],
    g.moodPreferred.length && ['분위기', g.moodPreferred.join(', '), count((id) => c(id).moodLevel === 'preferred' && !!c(id).mood.length)],
    g.likes.length && ['음식', g.likes.join(', '), count((id) => !!c(id).likes.length)],
  ].filter(Boolean) as [string, string, number][];
  const pending = g.total - g.answered;
  const group = (list: [string, string, number][]) => (list.length
    ? <dl className="split">{list.map(([k, v, n]) => <div key={k}><Term>{k}</Term><dd>{v} <span className="cap">{n}명</span></dd></div>)}</dl>
    : <p className="cap">아직 없어요.</p>);
  const warnings = (!!g.allergies.length || !!pending || !!g.dietUnsure) && (
    <ul className="checks" aria-label="추가 확인이 필요한 조건">
      {!!g.allergies.length && <li className="warning">{g.allergies.join(', ')} 제한 확인 필요</li>}
      {!!g.dietUnsure && <li className="warning">음식 제한을 아직 확인 중인 구성원이 있어요</li>}
      {!!pending && <li>{pending}명의 조건은 아직 반영되지 않았어요</li>}
    </ul>
  );
  return (
    <div className="card subtle condbox">
      <div className="row between"><h2 className="title-lg">우리 모임 조건</h2><Button look="ghost" size="sm" onClick={() => setOpen(true)}>전체 보기</Button></div>
      <p>{required.length ? required.map(([, v]) => v).join(' · ') : '필수 조건 없음'}</p>
      {warnings}
      <Sheet title="우리 모임 조건" open={open} onClose={() => setOpen(false)}>
        <h3 className="title-lg">꼭 지켜야 해요</h3>{group(required)}
        <h3 className="title-lg">가능하면 좋아요</h3>{group(preferred)}
        {warnings}
        {onEdit && <Button size="lg" look="secondary" onClick={onEdit}>내 조건 수정</Button>}
      </Sheet>
    </div>
  );
}

/** 참석 가능 외의 응답은 있을 때만 한 줄로. 네 상태의 합은 전체 인원과 같다. */
export function attendanceNote(s: State, rid: string) {
  const t = tally(s, rid);
  return ([['참석 어려움', t.unavailable], ['확인 필요', t.needs_confirmation + t.stale], ['미응답', t.unanswered]] as const)
    .filter(([, n]) => n).map(([label, n]) => `${label} ${n}명`);
}

/** 시간·식당·인원·비용을 먼저. compact면 상세는 접어 문제 해결이 먼저 보이게 한다. */
export function ReservationSummary({ s, rid, time, compact }: { s: State; rid: string; time: string; compact?: boolean }) {
  const r = restaurant(rid);
  const meeting = s.meeting!;
  const detail = (
    <dl className="kv">
      <div><Term>주소</Term><dd>{r.address}</dd></div>
      <div><Term>예약자</Term><dd>{members(s)[0].name} (주최자)</dd></div>
      <div><Term>주차</Term><dd>{r.parking ? '가능 · 요금 정보 없음' : '불가'}</dd></div>
      <div><Term>예약금</Term><dd>없음 (가상)</dd></div>
      <div><Term>취소·변경</Term><dd>방문 하루 전까지 (가상)</dd></div>
    </dl>
  );
  if (compact) {
    return (
      <details className="fold card booking">
        <summary>
          <span className="grow">
            <span className="cap">예약 정보</span>
            <h3>{r.name}</h3>
            <span>{dateLabel(meeting.date)} {time} · {meeting.headcount}명</span>
            <span className="sub">1인 {priceRange(r)} 예상</span>
          </span>
          <ChevronDown size={20} aria-hidden />
        </summary>
        {detail}
      </details>
    );
  }
  return (
    <div className="card">
      <h2 className="cap">예약 정보</h2>
      <div className="summary-card">
        <div className="grow">
          <h3>{r.name}</h3>
          <p className="num">{time}</p><When date={dateLabel(meeting.date)} people={meeting.headcount} />
          <p className="sub">1인 {priceRange(r)} 예상</p>
        </div>
        <Thumb rid={rid} />
      </div>
      {detail}
    </div>
  );
}

/** 모임 정보가 바뀌었을 때의 공통 안내: 무엇이 · 왜 · 유지 · 재확인 */
export function MeetingChangeCard({ label, before, after, reason, keep, recheck, children }:
  { label: string; before: string; after?: string; reason: string; keep: string; recheck: string; children?: React.ReactNode }) {
  return (
    <div className="card">
      <p className="change">
        <span><span className="cap">기존 {label}</span><s className="num-md sub">{before}</s></span>
        <ArrowRight size={20} aria-hidden />
        <span className={after ? 'new' : undefined}><span className="cap">{after ? `변경 ${label}` : '상태'}</span>
          {after ? <span className={after.length > 6 ? 'num-md' : 'num'}>{after}</span> : <Status tone="error">예약 마감</Status>}</span>
      </p>
      <p>{reason}</p>
      <dl className="kv">
        <div><dt>유지</dt><dd>{keep}</dd></div>
        <div><dt>다시 확인</dt><dd>{recheck}</dd></div>
      </dl>
      {children}
    </div>
  );
}

/** 캘린더 파일. 시간대 없는 현지 시각, 길이는 2시간으로 둔다. */
function icsHref(title: string, date: string, time: string, location: string) {
  const day = date.replaceAll('-', '');
  const [h, m] = time.split(':').map(Number);
  const at = (hour: number) => `${day}T${String(hour).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//moamoa//demo//KO', 'BEGIN:VEVENT', `UID:moamoa-${at(h)}`,
    `DTSTAMP:${at(h)}`, `DTSTART:${at(h)}`, `DTEND:${at(Math.min(h + 2, 23))}`, `SUMMARY:${title} (시연)`, `LOCATION:${location}`,
    'DESCRIPTION:시연용 가상 예약이에요. 실제 예약되지 않았어요.', 'END:VEVENT', 'END:VCALENDAR'];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join('\r\n'))}`;
}

/** 확정된 일정. 방문 당일 필요한 위치·시간·주차를 접지 않고 보여준다. */
export function ConfirmedCard({ s, rid, time, onShare }: { s: State; rid: string; time: string; onShare: () => void }) {
  const r = restaurant(rid);
  const meeting = s.meeting!;
  const list = members(s);
  return (
    <div className="stack">
      <div className="card">
        <Thumb rid={rid} wide />
        <div className="stack tight">
          <span className="status ok">예약 완료 (시연)</span>
          <h2>{r.name}</h2>
          <p className="num">{time}</p>
          <When date={dateLabel(meeting.date)} people={meeting.headcount} />
        </div>
        <dl className="kv">
          <div><Term>위치</Term><dd>{r.address}<div className="cap">가상 식당이라 지도는 제공하지 않아요.</div></dd></div>
          <div><Term>주차</Term><dd>{r.parking ? '가능 · 요금 정보 없음' : '불가'}</dd></div>
        </dl>
      </div>
      <div className="tiles">
        <a className="btn secondary lg" href={icsHref(`${meeting.name} · ${r.name}`, meeting.date, time, r.address)} download="moamoa.ics">캘린더 추가</a>
        <button type="button" className="btn secondary lg" onClick={onShare}>일정 공유하기</button>
      </div>
      <p className="cap">캘린더 일정에도 '시연' 가상 예약으로 표시돼요.</p>
      <div className="card">
        <h3 className="title-lg">참석 예정 친구 {list.length}명</h3>
        <ul className="row">{list.map((m, i) => <li key={m.id}><Avatar name={m.name} i={i} /><span className="sr-only">{m.name}</span></li>)}</ul>
      </div>
      <div className="card flush">
        <Fold title="예약 상세 및 변경 조건">
          <dl className="kv">
            <div><Term>예약번호</Term><dd>{s.reservation.code} (가상)</dd></div>
            <div><Term>예약자</Term><dd>{list[0].name}</dd></div>
            <div><Term>예상 비용</Term><dd>1인 {priceRange(r)}</dd></div>
            <div><Term>예약금</Term><dd>없음 (가상)</dd></div>
            <div><Term>취소·변경</Term><dd>방문 하루 전까지 (가상)</dd></div>
            {match(s, rid).rows.some((x) => x.key === 'allergy') && <div><Term>안내</Term><dd>음식 제한은 방문할 때 매장에 한 번 더 알려주세요.</dd></div>}
          </dl>
        </Fold>
      </div>
    </div>
  );
}

/** 한 줄 전체가 눌리는 라디오 카드. 대체 시간과 참석 응답이 같이 쓴다. */
export function Option({ name, checked, disabled, onSelect, children }:
  { name: string; checked: boolean; disabled?: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <label className="option">
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onSelect} />
      {children}
    </label>
  );
}

export function TimeOption({ time, open, checked, onSelect }: { time: string; open: boolean; checked: boolean; onSelect: () => void }) {
  return (
    <Option name="time" checked={checked} disabled={!open} onSelect={onSelect}>
      <span className="grow num-md">{time}</span>
      {open ? <Status tone="success">예약 가능</Status> : <Status tone="error">예약 마감</Status>}
    </Option>
  );
}
