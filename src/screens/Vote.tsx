// S05 의견 남기기·취합. 참석 가능과 선호는 따로, 어려움 이유는 선택.
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { copyLink, useApp } from '../app.ts';
import { HOST, restaurant } from '../data.ts';
import {
  conflicts, groupConditions, isOpen, locked, match, members, nextStep, openTimes, recommended as recommend, requestAdjust, requestRecheck,
  responded, slotTime, submitVote, tally, travelOf, priceRange, type Att, type NextStep, type Reason, type State,
} from '../logic.ts';
import { Avatar, Button, Chips, Feedback, Fold, Header, Sheet, Status } from '../components/ui.tsx';
import { ATT, attendanceNote, AttStatus, Checks, ConditionMatchRows, MemberRows, Option, Shift } from '../components/patterns.tsx';

const CHOICES = (['available', 'unavailable', 'needs_confirmation'] as Att[]).map((a) => [a, ATT[a][1]] as [string, string]);
const WHY = ['예산', '시간', '이동거리', '주차', '음식 제한', '개인 사정', '기타'].map((v) => [v, v] as [string, string]);
const NONE: Reason = { why: [], times: [] };

/** '구성원별 의견' 시트 내용. 디자인 캔버스 프로토타입(scripts/artboards.mjs)도 같이 쓴다. */
export function Responses({ s, picked, onReserve }: { s: State; picked: string; onReserve?: () => void }) {
  return (
    <>
      <MemberRows s={s} status={(m) => <Status tone={responded(s, m) ? 'success' : 'neutral'}>{responded(s, m) ? '응답 완료' : '미응답'}</Status>} />
      {s.compare.map((id) => (
        <Fold key={id} title={restaurant(id).name} summary={`참석 가능 ${tally(s, id).available}/${members(s).length}명`} open={id === picked}>
          <MemberRows s={s} status={(m) => <AttStatus a={tally(s, id).answers[m]} />} />
        </Fold>
      ))}
      {onReserve && !!picked && <Button look="secondary" size="lg" onClick={onReserve}>예약 조건 확인하기</Button>}
    </>
  );
}

export default function Vote() {
  const { s, set, go, toast } = useApp();
  const host = s.role === HOST;
  const [rev, setRev] = useState(s.rev);
  const [tab, setTab] = useState<'mine' | 'all'>(host && responded(s, s.role) ? 'all' : 'mine');
  const [answers, setAnswers] = useState<Record<string, Att>>(() => Object.fromEntries(
    s.compare.map((id) => [id, tally(s, id).answers[s.role]]).filter(([, a]) => a && a !== 'stale'),
  ));
  const [reasons, setReasons] = useState<Record<string, Reason>>(() => Object.fromEntries(
    s.compare.flatMap((id) => (s.reasons[id]?.[s.role] ? [[id, s.reasons[id][s.role]]] : [])),
  ));
  const [prefer, setPrefer] = useState(s.prefs[s.role]?.setVersion === s.setVersion ? s.prefs[s.role].rid : '');
  const [dropped, setDropped] = useState(false);
  const total = members(s).length;
  const votedCount = members(s).filter((m) => responded(s, m.id)).length;
  const waiting = members(s).map((m, i) => ({ ...m, i })).filter((m) => !responded(s, m.id));
  const complete = s.compare.every((id) => answers[id]);
  const outdated = rev !== s.rev && tab === 'mine';

  const recommended = recommend(s);
  // 전원 가능한 곳이 없으면, 시간을 바꿔 해결할 수 있는 후보를 먼저 보여준다.
  const solvable = s.compare.find((id) => match(s, id).group !== 'fail' && conflicts(s, id).times.length);
  const [pick, setPick] = useState('');
  const [sheet, setSheet] = useState<'' | 'responses' | 'required'>('');
  const picked = [pick, s.selected, recommended, solvable].find((id) => !!id && s.compare.includes(id)) ?? '';
  const time = picked ? slotTime(s, picked) : '';
  const needsOtherTime = !!picked && !isOpen(s, picked, time);
  const clash = picked ? conflicts(s, picked) : null;

  // 전달한 의견과 화면 입력이 같으면 '저장됨'으로 보여준다.
  const stored = responded(s, s.role) && (s.prefs[s.role]?.setVersion === s.setVersion ? s.prefs[s.role].rid : '') === prefer
    && s.compare.every((id) => answers[id] === tally(s, id).answers[s.role] && JSON.stringify(reasons[id] ?? NONE) === JSON.stringify(s.reasons[id]?.[s.role] ?? NONE));
  const submit = () => {
    set((st) => submitVote(st, st.role, answers, prefer, reasons));
    toast('의견을 전달했어요.');
    if (host) setTab('all'); else go('home');
  };
  const answer = (id: string, v: Att) => {
    setAnswers({ ...answers, [id]: v });
    if (v !== 'available' && prefer === id) { setPrefer(''); setDropped(true); }
  };
  const reason = (id: string, patch: Partial<Reason>) => setReasons({ ...reasons, [id]: { ...NONE, ...reasons[id], ...patch } });
  const choose = () => set((st) => ({ ...st, selected: picked }));
  // 참석이 어려운 친구가 있고 대체 시간 제안이 있으면, 시간 조정이 이 화면의 주요 행동이다.
  const altTime = host && picked && !needsOtherTime && !tally(s, picked).all ? clash?.times[0] : undefined;

  const toReserve = () => { choose(); go('reserve'); };
  const step = nextStep(s, picked);
  const ACTION: Record<NextStep, [string, () => void]> = {
    pick: ['우선 검토할 식당을 선택해 주세요', () => {}],
    diet: ['예약 조건 확인하기', toReserve],
    closed: ['시간 다시 확인하기', () => { choose(); go('change'); }],
    required: ['다른 식당 검토하기', () => setSheet('required')],
    attendance: altTime
      ? [`${altTime[0]} 참석 여부 다시 확인하기`, () => { set((st) => requestRecheck(st, picked, altTime[0])); go('change'); }]
      : ['참석 의견 다시 확인하기', () => setSheet('responses')],
    waiting: ['응답 현황 보기', () => setSheet('responses')],
    check: ['예약 조건 확인하기', toReserve],
    ready: ['예약 조건 확인하기', toReserve],
  };
  const together = s.compare.filter((id) => tally(s, id).all).length;
  const answeredCount = s.compare.filter((id) => answers[id]).length;
  // 모두 응답했는데 전원 가능한 곳이 없으면, 고른 곳과 해결 방법만 펼친다.
  const stuck = votedCount === total && !together;

  if (!s.compare.length || locked(s)) {
    return (<><Header title="의견" onBack={() => go('home')} /><main><Feedback tone="info" title={locked(s) ? '예약이 진행돼 의견 수집이 끝났어요.' : '아직 후보가 없어요.'}
      action={<Button look="secondary" onClick={() => go('home')}>모임으로 가기</Button>} /></main></>);
  }

  return (
    <>
      <Header title={!host ? '의견 남기기' : tab === 'all' ? '식당 결정하기' : '내 의견'} onBack={() => go('compare')} />
      {host && (
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'mine'} onClick={() => setTab('mine')}>내 의견</button>
          <button role="tab" aria-selected={tab === 'all'} onClick={() => setTab('all')}>모임 현황</button>
        </div>
      )}
      <main className="grouped">
        {tab === 'mine' ? (
          <>
            <div className="stack tight">
              <h1>어느 식당에 갈 수 있나요?</h1>
              <p className="sub">{slotTime(s, s.compare[0])} 방문 · 내 일정과 조건을 기준으로 답해 주세요.</p>
              <div className="check-progress">
                <p role="status">{answeredCount === s.compare.length ? <strong>후보 {answeredCount}곳 모두 선택했어요</strong> : <>응답 완료 <strong>{answeredCount}/{s.compare.length}곳</strong></>}</p>
                <progress value={answeredCount} max={s.compare.length} aria-label="후보별 응답 현황" />
              </div>
              {outdated && (
                <Feedback tone="warning" title="모임 정보가 변경됐어요."
                  action={<Button look="secondary" onClick={() => setRev(s.rev)}>변경 내용 확인했어요</Button>}>
                  변경된 내용을 확인한 후 다시 의견을 남겨주세요. 입력한 값은 그대로예요.
                </Feedback>
              )}
              {!!s.voted[s.role] && !responded(s, s.role) && <Feedback tone="warning" title="다시 확인할 의견이 있어요.">조건이나 후보가 바뀐 곳만 다시 골라 주세요.</Feedback>}
            </div>
            <ul className="ballot">
              {s.compare.map((id) => {
                const r = restaurant(id);
                const t = slotTime(s, id);
                const mine = reasons[id] ?? NONE;
                const alt = openTimes(s, id).filter((x) => x !== t);
                return (
                  <li key={id}>
                    <div>
                      <h3>{r.name}</h3>
                      <p className="meta">{r.category} · {r.area}</p>
                    </div>
                    <div>
                      <p><span className="price">{priceRange(r)}</span> <span className="cap">/ 1인</span></p>
                      <p className="sub">{travelOf(s, id, s.role) === undefined ? '내 이동시간 정보 없음' : `내 이동시간 ${travelOf(s, id, s.role)}분`}</p>
                    </div>
                    <Checks s={s} rid={id} slot problems />
                    <Chips equal legend={`${r.name}에 참석할 수 있나요?`} hideLegend options={CHOICES} value={[answers[id] ?? '']} onChange={([v]) => answer(id, v as Att)} />
                    {!isOpen(s, id, t) && <p className="cap">내 일정에 대한 답이에요. 예약 가능 여부와는 별개예요.</p>}
                    {answers[id] && answers[id] !== 'available' && (
                      <>
                        <Chips legend="어떤 부분이 어려운가요? (선택)" multiple options={WHY} value={mine.why}
                          onChange={(why) => reason(id, { why, times: why.includes('시간') ? mine.times : [] })} />
                        {mine.why.includes('시간') && (
                          <Chips legend="다른 시간에는 참석할 수 있나요?" multiple value={mine.times} onChange={(times) => reason(id, { times })}
                            options={[...alt.map((x) => [x, x] as [string, string]), ['모름', '아직 모르겠어요']]} />
                        )}
                        <p className="cap">자세한 개인 사정은 알려주지 않아도 괜찮아요.</p>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="card">
              <fieldset className="field">
                <legend>가장 가고 싶은 식당 (선택)</legend>
                <div className="stack tight">
                  {[...s.compare, ''].map((id) => (
                    <Option key={id || 'none'} name="prefer" checked={prefer === id} disabled={!!id && answers[id] !== 'available'}
                      onSelect={() => { setPrefer(id); setDropped(false); }}>
                      <span className="grow">{id ? restaurant(id).name : '특별히 없어요'}</span>
                    </Option>
                  ))}
                </div>
                <p className="cap" role="status">{dropped ? '참석이 어려운 곳으로 바꿔서 선호 선택을 해제했어요.' : '참석 가능하다고 답한 곳 중에서 고를 수 있어요.'}</p>
              </fieldset>
            </div>
          </>
        ) : (
          <>
            {votedCount < total ? (
              <div className="stack">
                <h1>아직 {total - votedCount}명의 응답을 기다리고 있어요.</h1>
                <div className="card">
                  <div className="check-progress">
                    <p>응답 완료 <strong>{votedCount}/{total}명</strong></p>
                    <progress value={votedCount} max={total} aria-label="의견 응답 현황" />
                  </div>
                  <ul className="list">
                    {waiting.map((m) => (
                      <li key={m.id}>
                        <Avatar name={m.name} i={m.i} />
                        <span className="grow">{m.name}<div className="cap">아직 의견을 남기지 않았어요.</div></span>
                        <Button look="ghost" aria-label={`${m.name}에게 의견 다시 요청`}
                          onClick={() => copyLink(toast, 'vote', `${m.name}에게 보낼 링크를 복사했어요. 직접 보내 주세요.`)}>다시 요청</Button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="stack tight">
                <p className="sub">{total}명 모두 응답 완료</p>
                <h1>{together ? `모두 참석 가능하다고 답한 식당이 ${together}곳 있어요.` : '모두 참석 가능하다고 답한 식당이 아직 없어요.'}</h1>
              </div>
            )}
            <fieldset className="field">
              <legend className={votedCount < total ? 'title' : 'sr-only'}>{votedCount < total ? '먼저 검토할 식당을 골라보세요.' : host ? '검토할 식당 선택' : '후보별 의견'}</legend>
              {votedCount < total && <p className="sub">모두 응답한 뒤 최종 식당을 결정할 수 있어요.</p>}
              <div className="decide">
                {s.compare.map((id) => {
                  const t = tally(s, id);
                  const on = host && picked === id;
                  const brief = votedCount < total || (stuck && !on);
                                  const Body = host ? 'label' : 'div';
                  return (
                    <div key={id} className={`cand${on ? ' on' : ''}`}>
                      <Body className="body">
                        {id === recommended && <span className="reco">우선 검토</span>}
                        <span className="row nowrap head">
                          {host && <input type="radio" name="pick" checked={on} onChange={() => setPick(id)} />}
                          <h3 className="grow">{restaurant(id).name}</h3>
                          <span className="num">{t.available}/{t.total}<span className="unit">명 참석 가능</span></span>
                        </span>
                        {votedCount === total && <span className="sub">선호 {t.prefer}명</span>}
                        <Checks s={s} rid={id} slot stack problems={brief} quietDiet={!on && id !== recommended} note={attendanceNote(s, id).join(' · ')} />
                      </Body>
                      {on && clash && (altTime || !!clash.budget || !!clash.diet) && (
                        <div className="extra">
                          {altTime && (
                            <>
                              <h3 className="title-lg">시간을 바꿔볼까요?</h3>
                              <p className="sub">{altTime[1] === 1 ? '한 친구가' : `친구 ${altTime[1]}명이`} {altTime[0]}에는 참석할 수 있다고 답했어요.</p>
                              <Shift label="시간" from="기존" before={time} after={altTime[0]} />
                              <p className="cap">다른 친구들의 참석 여부와 예약 가능 여부를 다시 확인해야 해요.</p>
                            </>
                          )}
                          {!!clash.budget && (
                            <>
                              <p className="warn">예산이 어렵다고 답한 친구가 있어요.</p>
                              <Button look="ghost" size="sm" onClick={() => { set((st) => requestAdjust(st, restaurant(picked).priceMax)); go('home'); }}>예산 조건 조정 요청하기</Button>
                              <Button look="ghost" size="sm" onClick={() => go('compare')}>다른 후보 확인하기</Button>
                            </>
                          )}
                          {!!clash.diet && (
                            <>
                              <p className="warn">음식 제한에 대한 추가 확인이 필요해요.</p>
                              <Button look="ghost" size="sm" onClick={toReserve}>매장 문의 정보 확인하기</Button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>
            <div className="card flush">
              <button type="button" className="linkrow" onClick={() => setSheet('responses')}>친구들의 의견 보기<ChevronRight size={20} aria-hidden /></button>
              {votedCount < total && (
                <>
                  {host && !!picked && !!groupConditions(s).allergies.length && (
                    <button type="button" className="linkrow" onClick={toReserve}>
                      {restaurant(picked).name}의 음식 제한 정보 확인하기<ChevronRight size={20} aria-hidden />
                    </button>
                  )}
                  <Fold title="다른 예약 가능 시간 확인하기">
                    <dl className="split">{s.compare.map((id) => <div key={id}><dt>{restaurant(id).name}</dt><dd>{openTimes(s, id).join(', ') || '없음'}</dd></div>)}</dl>
                    <p className="cap">{s.availOld ? '다시 확인이 필요한 정보예요.' : '방금 확인'} 예약 가능은 좌석 확보가 아니에요.</p>
                  </Fold>
                </>
              )}
            </div>
          </>
        )}
      </main>
      <div className="bottomcta">
        {tab === 'mine' && stored && !outdated ? (
          <>
            <p role="status"><Status tone="success">의견을 전달했어요. 선택을 바꾸면 다시 전달할 수 있어요.</Status></p>
            <Button size="lg" look="secondary" onClick={() => go('home')}>모임 홈 보기</Button>
          </>
        ) : tab === 'mine' ? (
          <>
            {!complete && <p className="cap">후보마다 참석 여부를 고르면 전달할 수 있어요.</p>}
            <Button size="xl" disabled={!complete || outdated} onClick={submit}>의견 전달하기</Button>
          </>
        ) : !host ? <p className="cap">최종 후보는 주최자가 골라요.</p>
          : <Button size="xl" disabled={step === 'pick'} onClick={ACTION[step][1]}>{ACTION[step][0]}</Button>}
      </div>
      <Sheet title="구성원별 의견" open={sheet === 'responses'} onClose={() => setSheet('')}>
        <Responses s={s} picked={picked} onReserve={host ? toReserve : undefined} />
      </Sheet>
      <Sheet title="맞지 않는 조건" open={sheet === 'required'} onClose={() => setSheet('')}>
        {!!picked && <ConditionMatchRows rows={match(s, picked).rows.filter((x) => x.required)} />}
        <p className="cap">필수 조건은 입력한 사람이 동의해야 바뀌어요.</p>
        <Button size="lg" onClick={() => go('compare')}>다른 후보 비교하기</Button>
      </Sheet>
    </>
  );
}
