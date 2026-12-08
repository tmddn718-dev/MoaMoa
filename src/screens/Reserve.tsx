// S06 예약 전 확인 → 예약 요청 → 완료(결과 상태)
import { useEffect, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { shareLink, useApp } from '../app.ts';
import { HOST, restaurant } from '../data.ts';
import {
  checkOutcome, confirmDiet, dietCheck, dietState, gates, groupConditions, isOpen, members, recordDiet,
  resolveBooking, slotTime, startBooking, type DietAnswer,
} from '../logic.ts';
import { Button, Feedback, Fold, Header, Sheet, Status, When } from '../components/ui.tsx';
import { dateLabel, Option, ReservationSummary, Thumb } from '../components/patterns.tsx';

// [선택지 문구, 별도 조리 요청, 교차 접촉 방지]
const ANSWERS: Record<DietAnswer, [string, string, string]> = {
  ok: ['별도 조리 가능, 교차 접촉도 분리할 수 있다고 답함', '가능하다고 답변', '분리 조리가 가능하다고 답변'],
  unclear: ['별도 조리는 가능하지만 교차 접촉 방지는 보장할 수 없다고 답함', '가능하다고 답변', '보장할 수 없음'],
  incompatible: ['해당 음식을 뺄 수 없다고 답함', '불가하다고 답변', '확인되지 않음'],
};

export default function Reserve() {
  const { s, set, go, toast } = useApp();
  const [answer, setAnswer] = useState('');
  const [asking, setAsking] = useState(false);
  const rid = s.selected;
  const host = s.role === HOST;
  const { status } = s.reservation;
  const closed = !!rid && !!s.meeting && !isOpen(s, rid, slotTime(s, rid)) && status !== 'confirmed' && status !== 'outcome_unknown';

  useEffect(() => { if (closed) go('change'); }, [closed]); // 마감이면 S07
  useEffect(() => {
    if (status !== 'pending') return;
    const t = setTimeout(() => set((st) => resolveBooking(st, new Date().toISOString())), 900);
    return () => clearTimeout(t);
  }, [status]);

  if (!rid) {
    return (<><Header title="예약" onBack={() => go('home')} /><main><Feedback tone="info" title="아직 검토할 식당을 고르지 않았어요."
      action={<Button look="secondary" onClick={() => go('vote')}>의견 보러 가기</Button>} /></main></>);
  }

  const time = slotTime(s, rid);

  if (status === 'confirmed') {
    // 완료 화면은 확정 피드백과 공유까지만. 방문 정보는 모임 홈에서 본다.
    const r = restaurant(rid);
    return (
      <>
        <Header title="예약 완료" />
        <main className="finish">
          <div className="stack center hero">
            <span className="done-mark tone-success"><CircleCheck size={40} aria-hidden /></span>
            <h1>예약이 완료됐어요.</h1>
            <p className="cap">시연용 가상 예약이에요. 실제 예약되지 않았어요.</p>
          </div>
          <div className="stack">
            <Thumb rid={rid} wide />
            <div className="center">
              <h3>{r.name}</h3>
              <p className="num">{time}</p>
              <When date={dateLabel(s.meeting!.date)} people={s.meeting!.headcount} />
            </div>
          </div>
        </main>
        <div className="bottomcta">
          <Button size="xl" onClick={() => shareLink(toast, 'reserve', `${s.meeting!.name} · ${r.name} ${dateLabel(s.meeting!.date)} ${time}`, '확정 일정 링크를 복사했어요.')}>예약 정보 공유하기</Button>
          <Button size="lg" look="ghost" onClick={() => go('home')}>모임 홈으로 돌아가기</Button>
        </div>
      </>
    );
  }

  const g = groupConditions(s);
  const check = gates(s, rid);
  const left = check.list.filter((x) => !x.ok);
  const diet = dietState(s, rid);
  const record = dietCheck(s, rid);
  const older = !record && s.dietChecks.filter((c) => c.rid === rid).at(-1);
  const isParty = g.allergyMembers.includes(s.role);
  const unsent = status === 'idle' || status === 'failed';
  // 음식 제한이 해결되지 않으면 예약 대신 다른 식당 검토가 주요 행동이다.
  const blocked = unsent && (diet === 'unclear' || diet === 'incompatible');
  // 당사자에게는 매장 답변 확인이 이 화면의 주요 행동이다.
  const myTurn = diet === 'party' && isParty && !record!.confirmedBy.includes(s.role);
  const done = check.list.filter((x) => x.ok);
  const others = left.filter((x) => x.key !== 'allergy' || diet === 'none');
  const sent = status === 'failed' || status === 'outcome_unknown';
  const canRecord = host && unsent && ['inquiry', 'unclear', 'incompatible'].includes(diet);
  // 위에서부터: 지금 상태(또는 예약할 수 없는 이유) → 해결할 것 → 예약 정보 → 완료한 확인
  const [title, text] = status === 'failed' ? ['예약 요청을 보내지 못했어요.', '입력한 내용은 그대로 유지돼요.']
    : status === 'outcome_unknown' ? ['예약 결과를 확인하지 못했어요.', '중복 예약을 막기 위해 기존 예약 결과를 먼저 확인해 주세요.']
    : status === 'pending' ? ['예약 요청을 확인하고 있어요.', '']
    : diet === 'unclear' ? ['음식 제한을 추가로 확인해야 해요.', '매장 답변만으로는 교차 접촉 방지 여부를 확인하기 어려워요.']
    : diet === 'incompatible' ? ['이 식당은 음식 제한을 맞추기 어려워요.', '매장이 해당 음식을 뺄 수 없다고 답했어요.']
    : !left.length ? ['예약 전 확인을 마쳤어요.', '아직 예약이 확정된 것은 아니에요.']
    : others.length ? ['예약 전에 확인할 것이 있어요.', '아래 항목을 확인하면 예약할 수 있어요.']
    : ['음식 제한을 추가로 확인해 주세요.', '확인하기 전에는 예약할 수 없어요.'];
  const dietRecord = diet !== 'none' && diet !== 'member_unsure' && (
    <>
      {record ? (
        <dl className="answers">
          <div><dt>별도 조리</dt><dd>{ANSWERS[record.answer][1]}</dd></div>
          <div><dt>교차 접촉 방지</dt><dd className={record.answer === 'ok' ? undefined : 'warn'}>{ANSWERS[record.answer][2]}</dd></div>
          {(diet === 'party' || diet === 'done') && <div><dt>당사자 확인</dt><dd>{diet === 'done' ? '완료' : '필요'}</dd></div>}
        </dl>
      ) : <p>아직 매장에 문의하지 않았어요.</p>}
      <p className="cap">매장 문의 결과 · {record ? record.time : time} 방문 기준{record && ' · 가상 답변'}</p>
    </>
  );

  return (
    <>
      <Header title="예약 확인" onBack={() => go(host ? 'vote' : 'home')} />
      <main className="grouped">
        <div className="stack tight">
          <h1>{title}</h1>
          {text && <p className="sub">{text}</p>}
        </div>

        {!!others.length && !sent && (
          <ul className="list card flush" aria-label="해결되지 않은 확인 사항">
            {others.map((x) => <li key={x.key}><span className="grow">{x.label}<div className="cap">{x.detail}</div></span><Status tone="warning">확인 필요</Status></li>)}
          </ul>
        )}

        {diet !== 'none' && diet !== 'done' && (
          <section className="box warning" aria-label="음식 제한 확인">
            <h2 className="warn">{g.allergies.join(', ') || '음식'} 제한 · {diet === 'incompatible' ? '대응 불가' : '추가 확인 필요'}</h2>
            {diet === 'member_unsure' && <p>해당 구성원이 내 조건에서 유무를 알려주면 이어갈 수 있어요.</p>}
            {older && <p>{time}에도 같은 조리 조건이 적용되는지 매장에 다시 확인해 주세요.</p>}
            {dietRecord}
            {older && <p className="cap">이전 기록 ({older.time} 기준) · 별도 조리 {ANSWERS[older.answer][1]} · 교차 접촉 방지 {ANSWERS[older.answer][2]}</p>}
            {diet === 'party' && <p className="cap">당사자의 확인은 안전을 보장한다는 뜻이 아니에요.{!myTurn && ` 음식 제한을 입력한 본인이 직접 확인해야 해요. (시연 패널에서 ${members(s).filter((m) => g.allergyMembers.includes(m.id)).map((m) => m.name).join(', ')} 화면으로 전환)`}</p>}
          </section>
        )}

        {sent || left.length ? <ReservationSummary s={s} rid={rid} time={time} compact /> : (
          <section className="stack tight">
            <h2 className="title-lg">예약 정보</h2>
            <ReservationSummary s={s} rid={rid} time={time} />
          </section>
        )}

        <div className="card">
          {!sent && (
            <div className="check-progress">
              <p className="row between"><span className="title-lg">예약 전 확인</span><strong>{done.length}/{check.list.length} 완료</strong></p>
              <progress value={done.length} max={check.list.length} aria-label={`예약 전 확인 ${check.list.length}개 중 ${done.length}개 완료`} />
            </div>
          )}
          <Fold title={`완료된 확인 사항 ${done.length}개`}>
            <ul className="list">
              {done.map((x) => <li key={x.key}><span className="grow">{x.label}<div className="cap">{x.detail}</div></span><Status tone="neutral">확인 완료</Status></li>)}
            </ul>
            <p className="cap">예약 가능은 좌석이 확보됐다는 뜻이 아니에요.</p>
          </Fold>
          {diet === 'done' && <Fold title="음식 제한 확인 기록" summary="매장 답변 · 당사자 확인 완료">{dietRecord}</Fold>}
        </div>
        {s.availOld && host && <Button look="secondary" onClick={() => { set((st) => ({ ...st, availOld: false })); toast('예약 가능 여부를 다시 확인했어요. (시연)'); }}>예약 가능 여부 다시 확인하기</Button>}
      </main>
      <div className="bottomcta">
        {myTurn ? (
          <>
            <Button size="xl" onClick={() => { set((st) => confirmDiet(st, rid, st.role)); toast('확인 결과를 전달했어요.'); }}>매장 답변을 확인했고 방문할게요</Button>
            <Button look="ghost" onClick={() => go('vote')}>방문이 어려워요 · 의견 바꾸기</Button>
          </>
        ) : !host ? <p className="cap">예약은 주최자가 진행해요.</p>
          : status === 'outcome_unknown' ? (
            <Button size="xl" onClick={() => set((st) => checkOutcome(st, new Date().toISOString()))}>예약 결과 확인하기</Button>
          ) : blocked ? (
            <>
              <p className="cap">음식 제한이 확인되기 전에는 예약할 수 없어요.</p>
              <Button size="xl" onClick={() => go('compare')}>다른 식당 검토하기</Button>
              {canRecord && <Button look="ghost" onClick={() => setAsking(true)}>매장에 추가 확인하기</Button>}
            </>
          ) : canRecord ? (
            <>
              <p className="cap">음식 제한이 확인되기 전에는 예약할 수 없어요.</p>
              <Button size="xl" onClick={() => setAsking(true)}>매장 문의 결과 기록하기</Button>
            </>
          ) : (
            <>
              {!check.ok && <p className="cap">남은 확인: {left.map((x) => x.label).join(', ')}</p>}
              <Button size="xl" disabled={!check.ok} loading={status === 'pending'} onClick={() => set(startBooking)}>
                {status === 'pending' ? '예약 요청 확인 중' : status === 'failed' ? '다시 예약 요청하기 (시연)' : '예약하기 (시연)'}
              </Button>
            </>
          )}
      </div>
      <Sheet title="매장 문의 결과" open={asking} onClose={() => setAsking(false)}>
        <fieldset className="field">
          <legend>매장이 어떻게 답했나요? (시연)</legend>
          <div className="stack tight">
            {(Object.keys(ANSWERS) as DietAnswer[]).map((k) => <Option key={k} name="diet-answer" checked={answer === k} onSelect={() => setAnswer(k)}>{ANSWERS[k][0]}</Option>)}
          </div>
        </fieldset>
        <Button size="lg" disabled={!answer} onClick={() => { set((st) => recordDiet(st, rid, answer as DietAnswer)); setAnswer(''); setAsking(false); toast('문의 결과를 기록했어요.'); }}>문의 결과 저장하기</Button>
      </Sheet>
    </>
  );
}
