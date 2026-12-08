// S01 모임 생성 (편집 겸용)
import { useState, type FormEvent } from 'react';
import { CalendarCheck, Minus, Plus } from 'lucide-react';
import { shareLink, useApp } from '../app.ts';
import { TIMES, HOST } from '../data.ts';
import { demoMeeting, locked, saveMeeting } from '../logic.ts';
import { Button, Feedback, Fold, Header, SelectWrap } from '../components/ui.tsx';
import { dateLabel } from '../components/patterns.tsx';

const today = () => new Date().toLocaleDateString('sv-SE');

export default function Start({ done = false }) {
  const { s, set, go, toast } = useApp();
  const [m, setM] = useState(s.meeting ?? demoMeeting());
  const [created, setCreated] = useState(done);
  const editing = !!s.meeting && !created;

  if (s.role !== HOST) {
    return (<><Header title="모임" /><main><Feedback tone="info" title="모임 만들기와 수정은 주최자만 할 수 있어요."
      action={<Button look="secondary" onClick={() => go('home')}>모임으로 가기</Button>} /></main></>);
  }

  const errors = {
    name: m.name.trim() ? '' : '모임 이름을 입력해 주세요.',
    date: m.date >= today() ? '' : '오늘 이후 날짜를 골라 주세요.',
    headcount: Number.isInteger(m.headcount) && m.headcount >= 2 && m.headcount <= 12 ? '' : '인원은 2~12명으로 입력해 주세요.',
    deadline: !m.deadline || m.deadline < `${m.date}T${m.time}` ? '' : '모임 시작 전 시각으로 설정해 주세요.',
  };
  const valid = Object.values(errors).every((e) => !e);

  if (editing && locked(s)) {
    return (<><Header title="모임" onBack={() => go('home')} /><main><Feedback tone="info" title="예약이 진행된 모임은 여기서 바꿀 수 없어요.">확정되었거나 결과를 확인 중인 예약은 그대로 유지돼요.</Feedback></main></>);
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    set((st) => saveMeeting(st, m));
    if (editing) { toast('모임 정보를 저장했어요.'); go('home'); } else setCreated(true);
  };

  const field = (key: keyof typeof errors, label: string, input: React.ReactNode) => (
    <label className="field"><span>{label}</span>{input}
      {errors[key] && <span className="error" id={`err-${key}`}>{errors[key]}</span>}</label>
  );
  const aria = (key: keyof typeof errors) => ({ className: 'input', 'aria-invalid': !!errors[key], 'aria-describedby': `err-${key}` });

  if (created) {
    return (
      <>
        <Header title={<span className="wordmark">모아모아</span>} />
        <main className="finish">
          <div className="stack center hero">
            <span className="done-mark tone-info"><CalendarCheck size={32} aria-hidden /></span>
            <h1>모임이 만들어졌어요!</h1>
            <p className="sub">친구들을 초대하고 각자의 조건을 모아보세요.</p>
          </div>
          <div className="card subtle">
            <h3>{m.name}</h3>
            <p className="sub">{dateLabel(m.date)} {m.time}<br />{m.area && `${m.area} · `}{m.headcount}명</p>
            <p className="row between sub">조건 입력<span>{Object.keys(s.conditions).length}/{m.headcount}명</span></p>
          </div>
        </main>
        <div className="bottomcta">
          <Button size="xl" onClick={() => shareLink(toast, 'join', m.name, '초대 링크를 복사했어요.')}>친구 초대하기</Button>
          <Button look="secondary" size="lg" onClick={() => go('join')}>내 조건 입력하기</Button>
        </div>
      </>
    );
  }

  return (
    <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
      <Header title={editing ? '모임 정보 수정' : <span className="wordmark">모아모아</span>} onBack={editing ? () => go('home') : undefined} />
      <main>
        {!editing && (
          <div className="stack tight hero"><h1>함께 갈 식당을 정해볼까요?</h1><p className="sub">친구들과 조건을 모아 함께 갈 식당을 찾아보세요.</p></div>
        )}
        <div className="stack" style={{ gap: 'var(--spacing-6)' }}>
          {field('name', '모임 이름', <input {...aria('name')} value={m.name} onChange={(e) => setM({ ...m, name: e.target.value })} />)}
          <fieldset className="field">
            <legend>모임 일정</legend>
            <div className="schedule">
              <label className="field"><span className="cap">날짜</span><input {...aria('date')} type="date" min={today()} value={m.date} onChange={(e) => setM({ ...m, date: e.target.value })} /></label>
              <label className="field"><span className="cap">시간</span><SelectWrap><select className="input" value={m.time} onChange={(e) => setM({ ...m, time: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select></SelectWrap></label>
            </div>
            {errors.date ? <span className="error" id="err-date">{errors.date}</span> : <p className="cap">{dateLabel(m.date)} {m.time}</p>}
          </fieldset>
          <div className="field">
            <label htmlFor="headcount" className="title-lg">참석 인원</label>
            <div className="counter">
              <button type="button" className="iconbtn" aria-label="한 명 줄이기" disabled={m.headcount <= 2} onClick={() => setM({ ...m, headcount: Math.min(12, m.headcount - 1) })}><Minus size={20} aria-hidden /></button>
              <input id="headcount" type="number" inputMode="numeric" min={2} max={12} aria-invalid={!!errors.headcount} aria-describedby="err-headcount" value={m.headcount || ''} onChange={(e) => setM({ ...m, headcount: Number(e.target.value) })} />
              <span>명</span>
              <button type="button" className="iconbtn" aria-label="한 명 늘리기" disabled={m.headcount >= 12} onClick={() => setM({ ...m, headcount: Math.max(2, m.headcount + 1) })}><Plus size={20} aria-hidden /></button>
            </div>
            {errors.headcount && <span className="error" id="err-headcount">{errors.headcount}</span>}
          </div>
          <Fold title="추가 설정" summary="모임 지역 · 조건 입력 마감 (선택)" open={!!errors.deadline}>
            <label className="field"><span>모임 지역</span><input className="input" value={m.area} onChange={(e) => setM({ ...m, area: e.target.value })} /></label>
            {field('deadline', '조건 입력 마감', <input {...aria('deadline')} type="datetime-local" value={m.deadline} onChange={(e) => setM({ ...m, deadline: e.target.value })} />)}
          </Fold>
          {editing && <Feedback tone="info" title="일정을 바꾸면 참석 여부만 다시 받아요.">조건과 식당 선호는 그대로 유지돼요.</Feedback>}
        </div>
      </main>
      <div className="bottomcta"><Button size="xl" type="submit" disabled={!valid}>{editing ? '모임 정보 저장하기' : '모임 만들기'}</Button></div>
    </form>
  );
}
