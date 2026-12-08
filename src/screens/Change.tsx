// S07 예약 불가 및 변경 대응 (EC-01). A/B/C는 데이터에서 파생한다.
import { useState } from 'react';
import { copyLink, useApp } from '../app.ts';
import { HOST, restaurant, TIMES } from '../data.ts';
import { isOpen, latestRecheck, locked, openTimes, requestRecheck, respondRecheck, tally, type Att } from '../logic.ts';
import { Button, Feedback, Fold, Header, Status } from '../components/ui.tsx';
import { AttStatus, dateLabel, MemberRows, Option, Shift, TimeOption } from '../components/patterns.tsx';

const CHOICES: [string, string][] = [['available', '참석할 수 있어요'], ['unavailable', '참석하기 어려워요'], ['needs_confirmation', '아직 확인이 필요해요']];

export default function Change() {
  const { s, set, go, toast } = useApp();
  const [slot, setSlot] = useState('');
  const [answer, setAnswer] = useState('');
  const [rechoose, setRechoose] = useState(false);
  const rid = s.selected;
  const host = s.role === HOST;
  const meeting = s.meeting!;

  if (!rid || locked(s)) {
    return (<><Header title="일정 변경" onBack={() => go('home')} /><main><Feedback tone="info" title="변경된 예약이 없어요."
      action={<Button look="secondary" onClick={() => go('home')}>모임으로 가기</Button>} /></main></>);
  }

  const r = restaurant(rid);
  const req = latestRecheck(s, rid);
  const live = req && isOpen(s, rid, req.time) ? req : undefined;
  const t = tally(s, rid);
  const answered = t.total - t.unanswered;
  const state = !live || rechoose ? 'A' : t.all ? 'C' : 'B';
  const previous = req && !live ? req.time : meeting.time;
  const times = openTimes(s, rid).filter((x) => x !== (rechoose ? live?.time : ''));
  const where = `${r.name} · ${dateLabel(meeting.date)} · ${meeting.headcount}명`;

  const header = <Header title="일정 변경" onBack={() => (rechoose ? setRechoose(false) : go('home'))} />;
  // 긴 설명은 접고, 이전 응답이 자동 적용되지 않는다는 점만 기본으로 보인다.
  const scope = (
    <div>
      <p className="sub">이전 응답은 새 시간에 자동으로 적용되지 않아요.</p>
      <Fold title="유지되는 것과 다시 확인하는 것">
        <dl className="kv">
          <div><dt>유지</dt><dd>구성원 · 조건 · 후보 · 선호</dd></div>
          <div><dt>다시 확인</dt><dd>참석 · 예약 가능 · 음식 제한 답변 · 비용 · 주차</dd></div>
        </dl>
      </Fold>
    </div>
  );
  const compareButton = <Button size="lg" look="ghost" onClick={() => go('compare')}>기존 식당 후보 다시 보기</Button>;

  if (state === 'A') {
    return (
      <>
        {header}
        <main className="grouped">
          <div className="stack tight"><h1>{isOpen(s, rid, previous) ? '다른 시간을 골라 주세요.' : `${previous} 예약이 마감됐어요.`}</h1><p className="sub">{where}</p></div>
          {!host ? <Feedback tone="info" title="주최자가 새 시간을 고르고 있어요.">정해지면 참석 여부를 다시 여쭤볼게요.</Feedback>
            : times.length ? (
              <fieldset className="field">
                <legend>대체 시간</legend>
                <p className="cap">{s.availOld ? '다시 확인이 필요한 정보예요.' : '방금 확인 · 시연 데이터'}</p>
                <div className="stack tight">
                  {TIMES.filter((x) => x !== previous && r.times.includes(x)).map((x) => (
                    <TimeOption key={x} time={x} open={times.includes(x)} checked={slot === x} onSelect={() => setSlot(x)} />
                  ))}
                </div>
              </fieldset>
            ) : <Feedback tone="warning" title="남은 시간이 없어요.">기존 후보 중에서 다시 골라 주세요.</Feedback>}
          {scope}
        </main>
        <div className="bottomcta">
          {host && !!times.length && (
            <Button size="xl" disabled={!times.includes(slot)} onClick={() => {
              set((st) => requestRecheck(st, rid, slot));
              setRechoose(false);
              copyLink(toast, 'change', `${slot} 재확인 링크를 복사했어요.`);
            }}>{times.includes(slot) ? '선택한 시간으로 다시 확인하기' : '시간을 골라 주세요'}</Button>
          )}
          {compareButton}
        </div>
      </>
    );
  }

  if (state === 'C') {
    return (
      <>
        {header}
        <main className="grouped">
          <div className="stack tight">
            <h1>모두 참석할 수 있다고 응답했어요.</h1>
            <p className="sub">{where}</p>
          </div>
          <div className="card">
            <div className="duo">
              <p><span className="cap">참석 가능 응답</span><br /><span className="num">{t.available}/{t.total}명</span></p>
              <p><span className="cap">변경 시간</span><br /><span className="num">{live!.time}</span></p>
            </div>
            <p className="sub center">아직 예약 전이에요. 변경된 시간의 예약 조건을 확인해 주세요.</p>
          </div>
          <div className="card flush"><MemberRows s={s} status={(id) => <AttStatus a={t.answers[id]} />} /></div>
        </main>
        <div className="bottomcta">
          {host ? <Button size="xl" onClick={() => go('reserve')}>예약 조건 확인하기</Button> : <p className="cap">주최자가 예약을 이어서 진행해요.</p>}
        </div>
      </>
    );
  }

  const mine = t.answers[s.role];
  const problem = t.unavailable > 0;
  const waiting = answered < t.total || !!t.needs_confirmation;
  const changing = !mine || (!!answer && answer !== mine);
  const share = <Button size="lg" look="secondary" onClick={() => copyLink(toast, 'change', '변경 내용 링크를 복사했어요.')}>변경 내용 공유하기</Button>;
  return (
    <>
      {header}
      <main className="grouped">
        <div className="stack tight"><h1>변경된 시간에 참석할 수 있나요?</h1><p className="sub">{where}</p></div>
        <div className="card">
          <Shift label="시간" from="기존" before={meeting.time} after={live!.time} />
          <p className="cap">{live!.reason === 'soldout' ? `${meeting.time} 좌석이 마감됐어요.` : '참석하기 어려운 친구가 있어 시간을 조정해요.'}</p>
        </div>
        <fieldset className="field">
          <legend>{mine ? '내 응답 바꾸기' : `${live!.time} 내 참석 여부`}</legend>
          <div className="stack tight">
            {CHOICES.map(([v, label]) => (
              <Option key={v} name="attend" checked={(answer || mine) === v} onSelect={() => setAnswer(v)}>{label}</Option>
            ))}
          </div>
          {!changing && <p role="status"><Status tone="success">응답이 저장됐어요. 다른 항목을 고르면 바꿀 수 있어요.</Status></p>}
        </fieldset>
        {host && problem && <Feedback tone="warning" title="참석하기 어려운 구성원이 있어요.">다른 시간을 고르거나 기존 후보를 다시 비교해 주세요.</Feedback>}
        <section className="card">
          <div className="row between"><h2>친구들의 응답</h2><p className="title-lg">{answered}/{t.total}명</p></div>
          <progress value={answered} max={t.total} aria-label="재확인 응답 현황" />
          <MemberRows s={s} status={(id) => <AttStatus a={t.answers[id]} />} />
        </section>
        {scope}
      </main>
      {/* 주요 버튼은 하나: 내 응답이 먼저, 그다음 주최자의 시간 재선택·공유 */}
      <div className="bottomcta">
        {changing ? (
          <>
            <Button size="xl" disabled={!answer} onClick={() => { set((st) => respondRecheck(st, live!.id, st.role, answer as Att)); setAnswer(''); toast('의견을 전달했어요.'); }}>
              {mine ? '응답 변경하기' : '참석 여부 전달하기'}
            </Button>
            {host && waiting && share}
          </>
        ) : host ? (
          <>
            {problem && <Button size="xl" onClick={() => { setSlot(''); setRechoose(true); }}>다른 시간 고르기</Button>}
            {waiting && share}
            {problem && compareButton}
          </>
        ) : <Button size="lg" look="secondary" onClick={() => go('home')}>모임 홈 보기</Button>}
      </div>
    </>
  );
}
