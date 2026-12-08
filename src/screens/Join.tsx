// S02 구성원 조건 입력: 필요한 조건만 펼친다. 음식 제한 유무는 꼭 답한다.
import { useState } from 'react';
import { Armchair, Car, Lock, MapPin, MessageSquare, Plus, Utensils, Wallet } from 'lucide-react';
import { useApp } from '../app.ts';
import { emptyCond, locked, members, saveCondition, won, type Cond, type Level } from '../logic.ts';
import { Button, Chips, ConfirmDialog, Feedback, Header, Sheet, Status } from '../components/ui.tsx';
import { dateLabel, Option } from '../components/patterns.tsx';

const LEVELS: [string, string][] = [['required', '꼭 지켜주세요'], ['preferred', '가능하면 좋아요']];
const levelText = (l: string) => (l === 'required' ? '꼭 지켜주세요' : l === 'preferred' ? '가능하면 좋아요' : '상관없어요');
const same = (list: string[]) => list.map((v) => [v, v] as [string, string]);
const PRESETS = ['20000', '30000', '50000'];
// 타일: [이름, 아이콘, 입력한 값 요약. 빈 문자열이면 미입력]
const TILES: [string, typeof Car, (c: Cond) => string][] = [
  ['예산', Wallet, (c) => (c.budget ? `${won(c.budget)} 이하 · ${c.budgetLevel === 'required' ? '필수' : '선호'}` : c.budget === 0 ? '상관없어요' : '')],
  ['주차', Car, (c) => (c.parking === 'required' ? '꼭 필요해요' : c.parking ? levelText(c.parking) : '')],
  ['출발지·교통수단', MapPin, (c) => [c.origin, c.transport].filter(Boolean).join(' · ')],
  ['음식 취향', Utensils, (c) => c.likes.join(', ')],
  ['분위기', Armchair, (c) => (c.mood.length ? `${c.mood.join(', ')} · ${c.moodLevel === 'required' ? '필수' : '선호'}` : '')],
  ['추가 조건', MessageSquare, (c) => c.note],
];

export default function Join() {
  const { s, set, go, toast } = useApp();
  const me = members(s).find((m) => m.id === s.role) ?? members(s)[0];
  const host = members(s)[0].name;
  const saved = s.conditions[me.id];
  const [name, setName] = useState(me.name);
  const [c, setC] = useState<Cond>(saved ?? emptyCond());
  const [custom, setCustom] = useState(!!c.budget && !PRESETS.includes(String(c.budget)));
  const [leaving, setLeaving] = useState(false);
  const [edit, setEdit] = useState('');
  const put = (patch: Partial<Cond>) => setC((x) => ({ ...x, ...patch }));
  const dirty = name !== me.name || JSON.stringify(c) !== JSON.stringify(saved ?? emptyCond());
  const budgetValue = custom ? ['custom'] : c.budget === null ? [] : [String(c.budget)];

  const blocker = !name.trim() ? '닉네임을 입력해 주세요.'
    : !c.diet ? '음식 제한 유무를 골라 주세요.'
    : c.diet === 'has' && !c.allergy.trim() ? '피해야 하는 음식을 입력해 주세요.'
    : custom && !(c.budget && c.budget > 0) ? '예산은 0원보다 크게 입력해 주세요.' : '';
  const stored = !!saved && !dirty;

  const submit = () => {
    set((st) => ({ ...saveCondition(st, me.id, c), names: { ...st.names, [me.id]: name.trim() } }));
    toast('내 조건을 전달했어요.');
    go('home');
  };

  if (locked(s)) {
    return (<><Header title="내 조건" onBack={() => go('home')} /><main><Feedback tone="info" title="예약이 진행된 모임이라 조건을 바꿀 수 없어요." /></main></>);
  }

  return (
    <>
      <Header title="내 조건" onBack={() => (dirty ? setLeaving(true) : go('home'))} />
      <main>
        <div className="stack tight">
          {s.meeting && <p className="cap">{host}님의 초대 · {s.meeting.name} · {dateLabel(s.meeting.date)} {s.meeting.time}</p>}
          <h1>나에게 중요한 조건을 알려주세요.</h1>
          <p className="sub">필요한 항목만 골라도 괜찮아요.</p>
        </div>

        <label className="field"><span>닉네임 (필수)</span><input className="input" value={name} maxLength={10} onChange={(e) => setName(e.target.value)} /></label>

        <fieldset className="field">
          <legend>피해야 하는 음식이 있나요? (필수)</legend>
          <div className="stack tight">
            {([['none', '없어요'], ['has', '있어요'], ['unsure', '아직 확인이 필요해요']] as const).map(([v, label]) => (
              <Option key={v} name="diet" checked={c.diet === v} onSelect={() => put(v === 'has' ? { diet: 'has' } : { diet: v, allergy: '', dietNote: '' })}>{label}</Option>
            ))}
          </div>
          <p className="row nowrap cap"><Lock size={16} aria-hidden />다른 구성원에게는 이름 없이 음식 제한 조건만 보여요.</p>
          {c.diet === 'has' && (
            <>
              <label className="field"><span>피해야 하는 음식</span><input className="input" value={c.allergy} placeholder="예: 갑각류" onChange={(e) => put({ allergy: e.target.value })} /></label>
              <label className="field"><span>추가 설명 (선택)</span><input className="input" value={c.dietNote} onChange={(e) => put({ dietNote: e.target.value })} /></label>
            </>
          )}
        </fieldset>

        <section className="stack tight">
          <h2 className="title-lg">나에게 중요한 조건 (선택)</h2>
          <div className="condtiles">
            {TILES.map(([title, Icon, value]) => (
              <button type="button" key={title} className={`condtile${value(c) ? ' on' : ''}`} aria-haspopup="dialog" onClick={() => setEdit(title)}>
                <Icon size={20} aria-hidden />
                {!value(c) && <Plus size={16} className="add" aria-hidden />}
                <span className="name">{title}</span>
                <span className="value">{value(c) || '조건 추가'}</span>
              </button>
            ))}
          </div>
        </section>
        {c.transport === '대중교통' && c.parking === 'required' && (
          <Feedback tone="info" title="대중교통인데 주차를 꼭 필요로 골랐어요.">함께 타는 차가 있다면 그대로 전달해 주세요.</Feedback>
        )}
        {saved && saved.budget !== c.budget && <Feedback tone="info" title="조건을 바꾸면 영향받는 의견만 다시 확인해요." />}
      </main>
      <div className="bottomcta">
        {stored ? (
          <>
            <p role="status"><Status tone="success">저장된 조건이에요. 항목을 눌러 수정할 수 있어요.</Status></p>
            <Button size="lg" look="secondary" onClick={() => go('home')}>모임 홈 보기</Button>
          </>
        ) : (
          <>
            {blocker && <p className="cap" id="join-blocker">{blocker}</p>}
            <Button size="xl" disabled={!!blocker} aria-describedby={blocker ? 'join-blocker' : undefined} onClick={submit}>{saved ? '수정한 조건 전달하기' : '내 조건 전달하기'}</Button>
          </>
        )}
      </div>
      <Sheet title={edit} open={!!edit} onClose={() => setEdit('')}>
        {edit === '예산' && (<>
            <Chips legend="1인당 얼마까지 괜찮나요?" value={budgetValue}
              options={[['20000', '2만원 이하'], ['30000', '3만원 이하'], ['50000', '5만원 이하'], ['custom', '직접 입력'], ['0', '상관없어요']]}
              onChange={([v]) => { setCustom(v === 'custom'); put({ budget: v === 'custom' ? null : Number(v) }); }} />
            {custom && (
              <label className="field"><span>최대 금액 (원)</span>
                <input className="input" inputMode="numeric" value={c.budget ? c.budget.toLocaleString('ko-KR') : ''}
                  onChange={(e) => put({ budget: Number(e.target.value.replace(/\D/g, '')) || null })} />
              </label>
            )}
            {!!c.budget && <Chips legend="예산은 얼마나 중요한가요?" options={LEVELS} value={[c.budgetLevel]} onChange={([v]) => put({ budgetLevel: v as Level })} />}
        </>)}
        {edit === '주차' && (<>
            <Chips legend="주차가 필요한가요?" value={[c.parking]} onChange={([v]) => put({ parking: v as Level })}
              options={[['required', '꼭 필요해요'], ['preferred', '가능하면 좋아요'], ['indifferent', '상관없어요']]} />
        </>)}
        {edit === '출발지·교통수단' && (<>
            <label className="field"><span>출발지 (역 또는 지역)</span><input className="input" value={c.origin} placeholder="예: 강남역" onChange={(e) => put({ origin: e.target.value })} /></label>
            <Chips legend="교통수단" options={same(['대중교통', '자가용'])} value={[c.transport]} onChange={([v]) => put({ transport: v as Cond['transport'] })} />
        </>)}
        {edit === '음식 취향' && (<>
            <Chips legend="좋아하는 음식 (여러 개)" multiple options={same(['한식', '일식', '이탈리안', '중식'])} value={c.likes} onChange={(likes) => put({ likes })} />
        </>)}
        {edit === '분위기' && (<>
            <Chips legend="원하는 분위기 (여러 개)" multiple options={same(['조용한', '캐주얼'])} value={c.mood} onChange={(mood) => put({ mood })} />
            {!!c.mood.length && <Chips legend="분위기는 얼마나 중요한가요?" options={LEVELS} value={[c.moodLevel]} onChange={([v]) => put({ moodLevel: v as Level })} />}
        </>)}
        {edit === '추가 조건' && (<>
            <label className="field"><span>추가 조건</span><textarea className="input" rows={3} value={c.note} onChange={(e) => put({ note: e.target.value })} /></label>
        </>)}
        <Button size="xl" onClick={() => setEdit('')}>입력 완료</Button>
      </Sheet>
      <ConfirmDialog open={leaving} title="작성한 내용을 버릴까요?" cancel="계속 작성하기" confirm="버리고 나가기"
        onClose={() => setLeaving(false)} onConfirm={() => go('home')}>
        아직 전달하지 않은 조건은 저장되지 않아요.
      </ConfirmDialog>
    </>
  );
}
