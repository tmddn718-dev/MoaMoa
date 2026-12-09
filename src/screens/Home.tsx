// S03 모임 홈: 상태·주요 행동 → 조건 → 식당 → 구성원. 예약 확정 뒤에는 일정 중심.
import { useState } from 'react';
import { ChevronDown, ChevronUp, Pencil, SlidersHorizontal, UserPlus } from 'lucide-react';
import { shareLink, useApp } from '../app.ts';
import { HOST, restaurant } from '../data.ts';
import {
  addCandidate, answerAdjust, applyFilters, DIET_LABEL, dietState, groupConditions, isOpen, latestRecheck, locked, match, members,
  openTimes, previewBudget, recommended, removeCandidate, requestAdjust, responded, slotTime, tally, travelOf, travelStats, priceRange, won,
} from '../logic.ts';
import { Button, Chips, EmptyState, Feedback, Fold, Header, SectionHeader, SelectWrap, Sheet, Status, Term, When } from '../components/ui.tsx';
import {
  attendanceNote, Checks, ConditionMatchRows, ConfirmedCard, dateLabel, GroupConditionSummary, MeetingChangeCard,
  MemberRows, Option, Shift, Stepper, Thumb,
} from '../components/patterns.tsx';

const jump = (id: string) => {
  const el = document.getElementById(id);
  if (el instanceof HTMLDetailsElement) el.open = true;
  el?.scrollIntoView({ behavior: 'smooth' });
};

export default function Home() {
  const { s, set, go, toast } = useApp();
  const [filters, setFilters] = useState<string[]>([]);
  const [showFail, setShowFail] = useState(false);
  const [detail, setDetail] = useState('');
  const [sort, setSort] = useState('fit');
  const [budget, setBudget] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]); // 적용 전 임시 선택. 닫으면 버린다.
  const [touched, setTouched] = useState(false); // 이번 방문에서 비교 후보를 직접 골랐는지
  const meeting = s.meeting!;
  const g = groupConditions(s);
  const host = s.role === HOST;
  const hostName = members(s)[0].name;
  const mine = s.conditions[s.role];
  const booked = s.reservation.status === 'confirmed';
  const frozen = locked(s);
  const time = s.selected ? slotTime(s, s.selected) : meeting.time;
  const step = booked || s.selected ? 2 : g.answered === g.total || s.compare.length ? 1 : 0;
  const votes = members(s).filter((m) => responded(s, m.id)).length;
  const records = (
    <>
      <Fold title="구성원 응답 현황" id="members" summary={mine ? `내가 한 일: 조건 전달${s.asked && responded(s, s.role) ? ' · 의견 전달' : ''}` : '구성원별 조건 입력 상태'}>
        <MemberRows s={s} status={(id) => !s.conditions[id] ? <Status tone="neutral">미응답</Status>
          : s.conditions[id].diet === 'unsure' ? <Status tone="warning">재확인 필요</Status>
          : <Status tone="success">응답 완료</Status>} />
        {g.answered < g.total && <Button look="outline" size="lg" onClick={() => shareLink(toast, 'join', meeting.name)}>참여 링크 다시 공유하기</Button>}
      </Fold>
    </>
  );
  const header = (
    <Header title={<span className="wordmark">모아모아</span>}
      trailing={<button className="iconbtn" aria-label="초대 링크 공유" onClick={() => shareLink(toast, 'join', meeting.name)}><UserPlus aria-hidden /></button>} />
  );

  if (booked) {
    return (
      <>
        {header}
        <main className="grouped">
          <div className="stack tight">
            <p className="sub">{dateLabel(meeting.date)}</p>
            <h1>{meeting.name}</h1>
            <p className="sub">우리의 저녁이 정해졌어요.</p>
          </div>
          <ConfirmedCard s={s} rid={s.selected} time={time} onShare={() => shareLink(toast, 'reserve', `${meeting.name} 확정 일정`, '확정 일정 링크를 복사했어요.')} />
          <div className="card flush">
            <Fold title="이전 기록" summary="모임 조건 · 후보 · 응답">
              <GroupConditionSummary s={s} />
              <Button look="secondary" onClick={() => go('compare')}>후보 비교 기록 보기</Button>
              {records}
            </Fold>
          </div>
        </main>
      </>
    );
  }

  // 조정 요청을 받은 당사자는 이 결정 하나만 본다.
  if (s.adjust?.responses[s.role] === 'pending') {
    const answer = (agree: boolean) => { set((st) => answerAdjust(st, st.role, agree)); toast(agree ? '조정에 동의했어요.' : '기존 조건을 유지해요.'); };
    return (
      <>
        {header}
        <main className="grouped">
          <div className="stack tight">
            <p className="reco">모임 주최자의 요청</p>
            <h1>예산을 조금 높여도 괜찮을까요?</h1>
            <p className="sub">현재 예산{g.parkingRequired && '과 주차'} 조건을 모두 충족하는 식당이 없어요.</p>
          </div>
          <div className="card">
            <Shift label="예산" before={won(mine!.budget!)} after={won(s.adjust.to)} />
            <p className="cap center">1인 기준 · 기존 조건을 유지해도 괜찮아요.</p>
          </div>
        </main>
        <div className="bottomcta">
          <Button size="xl" onClick={() => answer(true)}>1인 {won(s.adjust.to)}까지 동의하기</Button>
          <Button size="xl" look="outline" onClick={() => answer(false)}>기존 예산 유지하기</Button>
        </div>
      </>
    );
  }

  // ---------- 역할·상태별 카드 ----------
  const req = s.selected ? latestRecheck(s, s.selected) : undefined;
  const needsDiet = s.selected && g.allergyMembers.includes(s.role) && dietState(s, s.selected) === 'party';
  const noMatch = g.budgetCap !== null && !previewBudget(s, g.budgetCap).length;
  type Next = { title: string; text?: string; cta: string; run: () => void; sub?: [string, () => void]; quiet?: boolean };
  const next: Next = !mine
    ? { title: host ? '내 조건을 아직 전달하지 않았어요.' : '친구들이 조건을 모으고 있어요.', text: host ? undefined : `${hostName}님이 초대했어요. 나에게 중요한 조건을 알려주세요.`, cta: '내 조건 입력하기', run: () => go('join') }
    : s.reservation.status === 'outcome_unknown' ? { title: '예약 결과를 확인해야 해요.', cta: '예약 결과 확인하기', run: () => go('reserve') }
    : needsDiet ? { title: '음식 제한 확인 요청이 왔어요.', cta: '문의 결과 확인하기', run: () => go('reserve') }
    : req ? { title: '모임 시간이 변경됐어요.', text: `${meeting.time} → ${req.time}`, cta: !host && !req.responses[s.role] ? '참석 여부 다시 전달하기' : '변경된 시간 확인하기', run: () => go('change') }
    : noMatch && !s.compare.length ? { title: g.parkingRequired ? '예산과 주차 조건을 모두 충족하는 식당이 없어요.' : '예산 조건을 충족하는 식당이 없어요.', text: '어떤 조건을 조정하면 좋을지 확인해 보세요.', cta: '조건 조정 방법 보기', run: () => jump('restaurants') }
    : host && s.selected ? { title: `${restaurant(s.selected).name}을 검토하고 있어요.`, text: '아직 예약된 것은 아니에요.', cta: '예약 조건 확인하기', run: () => go('reserve'), sub: ['의견 현황 보기', () => go('vote')] }
    : s.asked && !responded(s, s.role) ? { title: `식당 후보 ${s.compare.length}곳이 정해졌어요.`, text: '참석할 수 있는 곳을 알려주세요.', cta: '내 의견 남기기', run: () => go('vote') }
    : s.asked && host && votes === g.total ? { title: '친구들의 의견이 모두 모였어요.', cta: '의견 결과 보기', run: () => go('vote'), quiet: true }
    : s.asked ? { title: '친구들의 의견을 모으고 있어요.', cta: host ? '의견 현황 보기' : '내 의견 수정하기', run: () => go('vote'), sub: ['후보 비교하기', () => go('compare')] }
    : !host ? { title: '내 조건을 전달했어요.', text: '식당 후보가 정해지면 의견을 남길 수 있어요.', cta: '모임 현황 보기', run: () => jump('members') }
    : g.answered < g.total ? { title: `아직 ${g.total - g.answered}명이 답하지 않았어요.`, text: `${g.answered}/${g.total}명 조건 입력 완료 · 미응답자의 조건은 아직 반영되지 않았어요.`, cta: '응답 현황 확인하기', run: () => jump('members'), sub: ['현재 조건으로 식당 미리 보기', () => jump('restaurants')] }
    : { title: '조건이 모두 모였어요.', text: '식당 후보를 담아 비교해 보세요.', cta: '식당 찾아보기', run: () => jump('restaurants') };

  // ---------- 식당 ----------
  const filtered = applyFilters(s, filters);
  if (sort === 'price') filtered.sort((x, y) => x.priceMax - y.priceMax);
  if (sort === 'travel') filtered.sort((x, y) => (travelStats(s, x.id).max ?? 999) - (travelStats(s, y.id).max ?? 999));
  const main = filtered.filter((r) => match(s, r.id).group !== 'fail');
  const failed = filtered.filter((r) => match(s, r.id).group === 'fail');

  const toggle = (rid: string) => {
    setTouched(true);
    if (s.compare.includes(rid)) return set((st) => removeCandidate(st, rid));
    if (s.compare.length >= 3) return toast('비교는 최대 3곳까지예요. 한 곳을 빼고 담아 주세요.');
    set((st) => addCandidate(st, rid));
    toast('후보에 담았어요.');
  };

  const top = s.asked && votes === g.total ? recommended(s) : undefined;
  // 모든 후보가 같은 순서: 이름·가격 → 참석·예약 → 충족 조건 → 확인할 것
  const row = (rid: string) => {
    const r = restaurant(rid);
    const picked = s.compare.includes(rid);
    const { max } = travelStats(s, rid);
    const t = tally(s, rid);
    const voted = s.asked && picked;
    return (
      <li key={rid}>
        <button className="rowmain" onClick={() => setDetail(rid)}>
          <span className="top">
            <Thumb rid={rid} />
            <span className="grow stack info">
              {rid === top && <span className="reco">우선 검토</span>}
              <h3>{r.name}</h3>
              <span className="meta">{r.category} · {r.area}</span>
              <span><span className="price">{priceRange(r)}</span> <span className="cap">/ 1인</span></span>
            </span>
          </span>
          <span className="fit">
            <span className="row between">
              {voted && <strong>{t.all ? `${t.total}명 모두 참석 가능` : `${t.total}명 중 ${t.available}명 참석 가능`}</strong>}
              <span className="cap">{max === null ? '이동시간 정보 없음' : `최장 ${max}분`}</span>
            </span>
            <Checks s={s} rid={rid} slot />
            {voted && !t.all && <span className="cap">{attendanceNote(s, rid).join(' · ')}</span>}
          </span>
        </button>
        {/* 네모 체크박스 대신 글자가 있는 담기 버튼. 상태는 글자와 면색으로 알린다. */}
        {host && !frozen && (
          <label className="chip pick">
            <input type="checkbox" checked={picked} onChange={() => toggle(rid)} aria-label={`${r.name} 비교에 담기`} />
            {picked ? '비교에 담음' : '비교에 담기'}
          </label>
        )}
      </li>
    );
  };

  // ---------- 필수 조건 미충족 ----------
  const preview = budget ? Number(budget) : g.budgetCap ?? 0;
  const found = noMatch ? previewBudget(s, preview) : [];
  const ownBudget = mine?.budgetLevel === 'required' && !!mine.budget && mine.budget < preview;
  const adjustStates = Object.values(s.adjust?.responses ?? {});
  const waiting = adjustStates.includes('pending');
  const declined = adjustStates.includes('declined');

  const change = s.change;
  const changed = change ? s.compare.filter((id) => match(s, id).group === 'fail') : [];
  const d = detail ? restaurant(detail) : null;
  // 조건에 맞는 식당이 없으면 아래 조정 영역이 안내와 행동을 맡는다.
  const showNext = !(noMatch && !s.compare.length && mine && !req);
  // 화면의 주요 버튼은 하나(하단). 비교 후보를 고르는 중이면 비교가, 아니면 다음 행동이 주요 행동이다.
  const comparing = host && !frozen && !!s.compare.length && (!s.asked || touched);
  const compareLabel = s.compare.length < 2 ? '2곳 이상 선택해 주세요' : `선택한 후보 ${s.compare.length}곳 비교하기`;
  const second: [string, () => void] | undefined = comparing
    ? (showNext && s.asked ? [next.cta, next.run] : undefined)
    : showNext ? next.sub ?? (host && !frozen && s.asked && s.compare.length >= 2 ? [compareLabel, () => go('compare')] : undefined) : undefined;
  const QUICK: [string, string][] = [['open', '예약 가능'], ['quiet', '조용한 곳']];
  const KINDS = ['한식', '일식', '이탈리안'];
  // 시트의 한 묶음(group)만 바꾸고 나머지 선택은 둔다.
  const pickDraft = (group: string[], values: string[]) => setDraft((d) => [...d.filter((x) => !group.includes(x)), ...values.filter((v) => group.includes(v))]);
  const hidden = s.compare.filter((id) => !filtered.some((r) => r.id === id)).length;

  return (
    <>
      {header}
      <main className="home grouped">
        <section className="stack">
          <div className="stack tight">
            <p className="sub">{dateLabel(meeting.date)} {time} · {meeting.headcount}명</p>
            <div className="row between nowrap">
              <h1 className="grow">{meeting.name}</h1>
              {host && !frozen && <button className="iconbtn" aria-label="모임 정보 수정" onClick={() => go('start')}><Pencil size={20} aria-hidden /></button>}
            </div>
            <Stepper step={step} />
          </div>

          {showNext && !next.quiet && !(comparing && !s.asked) && (
            <div className="notice">
              <h2 className="title-lg">{next.title}</h2>
              {next.text && <p className="sub">{next.text}</p>}
            </div>
          )}
          {s.asked && (votes === g.total ? <p>{g.total}명 모두 의견을 남겼어요.</p> : (
            <div className="check-progress">
              <p>응답 완료 <strong>{votes}/{g.total}명</strong></p>
              <progress value={votes} max={g.total} aria-label={`의견 응답 ${g.total}명 중 ${votes}명`} />
            </div>
          ))}

          {change && (
            <>
              <h3>모임 조건이 변경됐어요.</h3>
              <MeetingChangeCard label={change.label} before={change.before} after={change.after} reason="구성원이 조건을 수정했어요"
                keep="다른 조건 · 후보 · 식당 선호" recheck="후보의 조건 충족 여부 · 영향받은 의견">
                {changed.map((id) => <p key={id} className="row between">{restaurant(id).name}<Status tone="error">{match(s, id).rows.filter((x) => x.required && x.status === 'unmatched').map((x) => x.label).join('·')} 미충족</Status></p>)}
                <Button look="secondary" onClick={() => { set((st) => ({ ...st, change: null })); jump('restaurants'); }}>변경된 조건으로 식당 다시 보기</Button>
              </MeetingChangeCard>
            </>
          )}
        </section>

        <GroupConditionSummary s={s} onEdit={mine && !frozen ? () => go('join') : undefined} />

        <section className="stack" id="restaurants">
          {noMatch ? (
            <div className="stack">
              <h2>{g.parkingRequired ? '예산과 주차 조건에 맞는 식당이 없어요.' : '예산 조건에 맞는 식당이 없어요.'}</h2>
              {declined ? (
                <div className="box">
                  <h3>친구가 기존 예산을 유지하기로 했어요.</h3>
                  <p className="sub">조건은 바뀌지 않았어요. 같은 요청을 다시 보내지 않고 다른 방법을 볼 수 있어요.</p>
                  <Button look="secondary" size="lg" onClick={() => setShowFail(true)}>지금 조건으로 식당 살펴보기</Button>
                  {host && <Button look="ghost" onClick={() => go('start')}>모임 시간·지역 바꾸기</Button>}
                </div>
              ) : (<>
              <fieldset className="field">
                <legend>예산을 조정해 볼까요?</legend>
                <p className="sub">해당 조건을 입력한 친구에게 먼저 동의를 받아요.</p>
                <div className="stack tight">
                  {[...new Set([g.budgetCap!, 25000, 30000])].filter((n) => n >= g.budgetCap!).map((n) => (
                    <Option key={n} name="budget" checked={preview === n} onSelect={() => setBudget(String(n))}>
                      {n === g.budgetCap ? '현재 예산 유지' : `1인 ${won(n)} 이하`}
                    </Option>
                  ))}
                </div>
              </fieldset>
              <div role="status">
                <p>예산 조정 시 예상 후보 <strong>{found.length}곳</strong></p>
                {!!found.length && <p className="sub">{found.map((r) => r.name).join(', ')}</p>}
                <p className="cap">예산{g.parkingRequired && '·주차'} 기준이에요. 예약 가능 여부와 음식 제한은 별도로 확인해요.</p>
              </div>
              {adjustStates.includes('agreed') && <p className="cap">친구가 조정에 동의했어요.</p>}
              {ownBudget ? <Button size="xl" onClick={() => go('join')}>내 예산 조건 수정하기</Button>
                : host && <Button size="xl" disabled={preview <= g.budgetCap! || waiting}
                  onClick={() => { set((st) => requestAdjust(st, preview)); toast('조건 입력자에게 조정 요청을 남겼어요.'); }}>{waiting ? '친구의 동의를 기다리는 중' : '조건 조정 요청하기'}</Button>}
              {host && !ownBudget && !waiting && preview <= g.budgetCap! && <p className="cap">조정할 예산을 고르면 요청할 수 있어요.</p>}
              </>)}
            </div>
          ) : (
            <>
              <SectionHeader title={`검토할 식당 ${main.length}곳`} description={`${time} 기준`}
                action={
                  <SelectWrap><select className="select" aria-label="정렬" value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="fit">조건 우선순</option>
                    <option value="travel">이동시간 짧은 순</option>
                    <option value="price">비용 낮은 순</option>
                  </select></SelectWrap>
                } />
              {adjustStates.includes('agreed') && !waiting && !s.compare.length && (
                <Feedback tone="info" title="친구가 예산 조정에 동의했어요.">1인 {won(s.adjust!.to)} 이하 기준으로 다시 찾았어요.</Feedback>
              )}
              {g.answered < g.total && (
                <Feedback tone="warning" title={`아직 ${g.total - g.answered}명의 조건이 반영되지 않았어요.`}>응답이 오면 결과가 달라질 수 있어요.</Feedback>
              )}
              <div className="filterbar">
                <Button look="outline" size="sm" onClick={() => { setDraft(filters); setFilterOpen(true); }}><SlidersHorizontal size={16} aria-hidden />필터{filters.length ? ` ${filters.length}` : ''}</Button>
                <Chips legend="빠른 필터" hideLegend multiple value={filters} onChange={setFilters} options={QUICK} />
              </div>
              {!!hidden && <p className="cap" role="status">비교 후보로 고른 {s.compare.length}곳 중 {hidden}곳은 필터에 가려져 있어요. 선택은 유지돼요.</p>}
              {!main.length && (
                <EmptyState title="조건에 맞는 식당을 찾지 못했어요."
                  action={<Button look="secondary" size="lg" onClick={() => (filters.length ? setFilters([]) : go('join'))}>{filters.length ? '탐색 필터 해제하기' : '내 조건 확인하기'}</Button>}>
                  {filters.length ? '선택한 탐색 필터가 결과를 제한하고 있어요.' : '필수 조건은 입력한 사람만 바꿀 수 있어요.'}
                </EmptyState>
              )}
            </>
          )}
          {!!main.length && <ul className="rows">{main.map((r) => row(r.id))}</ul>}
          {!!failed.length && (
            <>
              <button type="button" className="linkrow" aria-expanded={showFail} onClick={() => setShowFail(!showFail)}>
                조건에 맞지 않는 식당 {failed.length}곳 {showFail ? '접기' : '보기'}
                {showFail ? <ChevronUp size={20} aria-hidden /> : <ChevronDown size={20} aria-hidden />}
              </button>
              {showFail && <ul className="rows">{failed.map((r) => row(r.id))}</ul>}
            </>
          )}
        </section>

        <section className="card flush">{records}</section>
      </main>

      {(comparing || showNext) && (
        <div className="bottomcta">
          {comparing
            ? <Button size="xl" disabled={s.compare.length < 2} onClick={() => go('compare')}>{compareLabel}</Button>
            : <Button size="xl" onClick={next.run}>{next.cta}</Button>}
          {second && <Button look="ghost" onClick={second[1]}>{second[0]}</Button>}
        </div>
      )}

      <Sheet title="필터" open={filterOpen} onClose={() => setFilterOpen(false)}>
        <div className="box">
          <p className="cap">우리 모임의 필수 조건은 유지돼요.</p>
          {(g.budgetCap !== null || g.parkingRequired) && <p className="sub">{[g.budgetCap !== null && `1인 ${won(g.budgetCap)} 이하`, g.parkingRequired && '주차 가능'].filter(Boolean).join(' · ')}</p>}
        </div>
        <Chips big multiple legend="예약 가능 여부" value={draft} onChange={(v) => pickDraft(['open'], v)} options={[['open', `${time} 예약 가능`]]} />
        <Chips big multiple legend="분위기" value={draft} onChange={(v) => pickDraft(['quiet'], v)} options={[['quiet', '조용한 곳']]} />
        {!g.parkingRequired && <Chips big multiple legend="주차" value={draft} onChange={(v) => pickDraft(['parking'], v)} options={[['parking', '주차 가능']]} />}
        <Chips big legend="음식 종류" value={[KINDS.find((k) => draft.includes(k)) ?? 'all']} onChange={(v) => pickDraft(KINDS, v)}
          options={[['all', '전체'], ...KINDS.map((k) => [k, k] as [string, string])]} />
        <Chips big legend="최장 이동시간" value={[draft.find((x) => x === 't30' || x === 't60') ?? 'any']} onChange={(v) => pickDraft(['t30', 't60'], v)}
          options={[['any', '제한 없음'], ['t30', '30분 이내'], ['t60', '60분 이내']]} />
        <p className="cap" role="status">이 필터에 해당하는 식당 {applyFilters(s, draft).length}곳</p>
        <div className="sheetfoot">
          <Button look="ghost" size="lg" disabled={!draft.length} onClick={() => setDraft([])}>초기화</Button>
          <Button size="lg" onClick={() => { setFilters(draft); setFilterOpen(false); }}>필터 적용하기{draft.length ? ` (${draft.length})` : ''}</Button>
        </div>
      </Sheet>

      <Sheet title={d?.name ?? ''} open={!!d} onClose={() => setDetail('')}>
        {d && (
          <>
            <Thumb rid={d.id} wide />
            <p className="sub">{d.category} · {d.area}</p>
            <p className="price">1인 {priceRange(d)} <span className="cap">예상</span></p>
            <ConditionMatchRows rows={match(s, d.id).rows} />
            <dl className="kv">
              <div><Term>분위기</Term><dd>{d.mood}</dd></div>
              <div><Term>주차</Term><dd>{d.parking || '불가'}</dd></div>
              <div><Term>개별룸</Term><dd>{d.privateRoom ? '있음 · 이용 가능 여부 확인 필요' : '없음'}</dd></div>
              <div><Term>음식 제한</Term><dd>{DIET_LABEL[dietState(s, d.id)]}</dd></div>
              <div><Term>주소</Term><dd>{d.address}</dd></div>
            </dl>
            <Fold title="대표 메뉴와 가격">
              <dl className="kv">{d.menu.map(([n, p]) => <div key={n}><dt>{n}</dt><dd>{won(p)}</dd></div>)}</dl>
            </Fold>
            <Fold title="친구들의 이동시간" summary={travelStats(s, d.id).max === null ? '정보 없음' : `최장 ${travelStats(s, d.id).max}분`}>
              <dl className="kv">{members(s).map((m) => <div key={m.id}><dt>{m.name}</dt><dd>{travelOf(s, d.id, m.id) === undefined ? '정보 없음' : `${travelOf(s, d.id, m.id)}분 · ${s.conditions[m.id].transport || '교통수단 미입력'}`}</dd></div>)}</dl>
            </Fold>
            <Fold title="예약 가능한 시간" summary={openTimes(s, d.id).join(', ') || '없음'}>
              <p className="cap">{s.availOld ? '다시 확인이 필요해요.' : '방금 확인'} 예약 가능은 좌석이 확보됐다는 뜻이 아니에요.</p>
            </Fold>
            {host && !frozen && <Button size="lg" onClick={() => { toggle(d.id); setDetail(''); }}>{s.compare.includes(d.id) ? '비교 후보에서 빼기' : '비교 후보에 추가하기'}</Button>}
          </>
        )}
      </Sheet>
    </>
  );
}
