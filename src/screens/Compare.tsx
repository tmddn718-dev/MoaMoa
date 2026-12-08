// S04 후보 비교: 추천 근거 → 최대 3곳을 같은 기준의 표 하나로 → 편의·이동시간은 접어 둔다.
import { Fragment, useState, type ReactNode } from 'react';
import { copyLink, useApp } from '../app.ts';
import { HOST, RESTAURANTS, restaurant } from '../data.ts';
import {
  addCandidate, dietState, groupConditions, isOpen, locked, match, members, openTimes, recommended, removeCandidate, slotTime, tally,
  travelOf, travelStats, priceRange,
} from '../logic.ts';
import { Button, Feedback, Fold, Header, Sheet, Status } from '../components/ui.tsx';

const short = (name: string) => name.split(' ')[0];
const man = (n: number) => n / 10000;

export default function Compare() {
  const { s, set, go, toast } = useApp();
  const [diff, setDiff] = useState(false);
  const [editing, setEditing] = useState(false);
  const host = s.role === HOST;
  const edit = host && !locked(s);
  const list = s.compare.map(restaurant);
  const g = groupConditions(s);
  const top = recommended(s);
  const met = top ? match(s, top).rows.filter((x) => x.required && x.status === 'matched').map((x) => x.label) : [];

  const head = (
    <thead>
      <tr>
        <th scope="col"><span className="sr-only">항목</span></th>
        {list.map((r) => <th scope="col" key={r.id} className={r.id === top ? 'top' : undefined}><span aria-hidden>{short(r.name)}</span><span className="sr-only">{r.name}{r.id === top && ' (우선 검토)'}</span></th>)}
      </tr>
    </thead>
  );
  const row = (label: string, cell: (id: string) => ReactNode) => (
    <tr key={label}><th scope="row">{label}</th>{list.map((r) => <td key={r.id}>{cell(r.id)}</td>)}</tr>
  );
  // 정상은 기본 글자, 미충족만 빨강, 미확인만 주황.
  const matchCell = (id: string, key: string) => {
    const m = match(s, id).rows.find((x) => x.key === key);
    if (!m) return '해당 없음';
    const word = { budget: ['충족', '초과'], parking: ['가능', '불가'] }[key as 'budget' | 'parking'] ?? ['충족', '미충족'];
    return m.status === 'matched' ? word[0] : <Status tone={m.status === 'unmatched' ? 'error' : 'warning'}>{m.status === 'unmatched' ? word[1] : '확인 필요'}</Status>;
  };
  const dietCell = (id: string) => {
    const d = dietState(s, id);
    return d === 'done' ? '확인함' : <Status tone={d === 'incompatible' ? 'error' : 'warning'}>{d === 'incompatible' ? '대응 불가' : d === 'unclear' ? '불확실' : '미확인'}</Status>;
  };
  const requiredKeys = [...new Map(list.flatMap((r) => match(s, r.id).rows).filter((x) => x.required && x.key !== 'allergy').map((x) => [x.key, x.label]))];
  const hasDiet = list.some((r) => dietState(s, r.id) !== 'none');
  const allUnchecked = hasDiet && list.every((r) => !['none', 'done'].includes(dietState(s, r.id)));

  // 상세 비교의 글자 항목. '차이점만 보기'는 후보가 모두 같은 줄만 접는다.
  const details: [string, (id: string) => string][] = [
    ['대체 시간', (id) => openTimes(s, id).filter((t) => t !== slotTime(s, id)).join(', ') || '없음'],
    ['음식', (id) => restaurant(id).category],
    ['분위기', (id) => restaurant(id).mood],
    ['개별룸', (id) => (restaurant(id).privateRoom ? '있음 · 확인 필요' : '없음')],
    ['주차 요금', (id) => (restaurant(id).parking ? '정보 없음' : '주차 불가')],
    ['대표 메뉴', (id) => restaurant(id).menu[0][0]],
    ['확인 시점', () => (s.availOld ? '다시 확인 필요' : '방금 (시연)')],
  ];
  const shownDetails = details.filter(([, f]) => !diff || new Set(list.map((r) => f(r.id))).size > 1);

  return (
    <>
      <Header title="후보 비교" onBack={() => go('home')} />
      <main className="compare">
        <div className="stack tight">
          <h1>어디가 우리 모임에 잘 맞을까요?</h1>
          {top && (
            <div className="box">
              <p className="reco lead">{restaurant(top).name}을 우선 검토해 보세요.</p>
              <p className="sub">{s.asked ? `${tally(s, top).total}명 모두 참석 가능하다고 답했어요.` : met.length ? `${met.join('·')} 조건을 충족해요.` : '미충족인 필수 조건이 없어요.'}</p>
            </div>
          )}
        </div>
        {list.length < 2 && (
          <Feedback tone="info" title="비교하려면 후보가 2곳 이상 필요해요."
            action={<Button look="secondary" onClick={() => go('home')}>식당 찾기</Button>} />
        )}
        {!!list.length && (
          <>
            <div className="row between">
              <p className="cap">{list.map((r) => r.name).join(' · ')} (가상 데이터)</p>
              {edit && <Button look="ghost" size="sm" onClick={() => setEditing(true)}>후보 변경</Button>}
            </div>
            <table aria-label="핵심 비교표">
              {head}
              <tbody>
                {s.asked && row('참석 가능', (id) => {
                  const t = tally(s, id);
                  return <span className="num-md">{t.available}<span className="unit">/{t.total}명</span></span>;
                })}
                {s.asked && row('선호', (id) => `${tally(s, id).prefer}명`)}
                {requiredKeys.map(([key, label]) => <Fragment key={key}>{row(label, (id) => matchCell(id, key))}</Fragment>)}
                {row(`${s.meeting!.time} 예약`, (id) => {
                  const t = slotTime(s, id);
                  const changed = t !== s.meeting!.time && <div className="cap">{t}</div>;
                  return <>{!isOpen(s, id, t) ? <Status tone="error">마감</Status> : s.availOld ? <Status tone="warning">재확인</Status> : '가능'}{changed}</>;
                })}
                {hasDiet && row('음식 제한', dietCell)}
                {row('1인 비용', (id) => {
                  const r = restaurant(id);
                  return <><span aria-hidden>{man(r.priceMin)}~{man(r.priceMax)}만</span><span className="sr-only">{priceRange(r)}</span></>;
                })}
                {row('최장 이동', (id) => {
                  const t = travelStats(s, id);
                  return t.max === null ? '정보 없음' : <>{t.max}분{t.n < t.total && <div className="cap">{t.n}명 기준</div>}</>;
                })}
              </tbody>
            </table>

            {allUnchecked && (
              <div className="box warning">
                <p className="warn">모든 후보에서 음식 제한 확인이 필요해요.</p>
                <p className="sub">{g.allergies.join(', ') || '확인 중인 항목'} 제한은 예약 전에 매장에 확인해야 해요.</p>
              </div>
            )}
            <div>
              <Fold title="상세 비교 보기" summary="대체 시간 · 분위기 · 편의">
                <label className="checkline"><input type="checkbox" checked={diff} onChange={(e) => setDiff(e.target.checked)} />차이점만 보기</label>
                <table aria-label="취향·편의 비교표">
                  {head}
                  <tbody>{shownDetails.map(([label, f]) => row(label, f))}</tbody>
                </table>
              </Fold>
              <Fold title="구성원별 이동시간 보기">
                <table aria-label="구성원별 이동시간">
                  {head}
                  <tbody>
                    {row('평균', (id) => (travelStats(s, id).avg === null ? '정보 없음' : `${travelStats(s, id).avg}분`))}
                    {members(s).map((m) => (
                      <Fragment key={m.id}>{row(m.name, (id) => travelOf(s, id, m.id) === undefined
                        ? <span className="cap">미입력</span>
                        : <>{travelOf(s, id, m.id)}분<div className="cap">{s.conditions[m.id].transport}</div></>)}</Fragment>
                    ))}
                  </tbody>
                </table>
                <p className="cap">실제 경로 검색이 아닌 가상 이동시간이에요.</p>
              </Fold>
            </div>
          </>
        )}
      </main>
      {list.length >= 2 && !locked(s) && (
        <div className="bottomcta">
          <Button size="xl" onClick={() => {
            if (!host || s.asked) return go('vote');
            set((st) => ({ ...st, asked: true }));
            copyLink(toast, 'vote', '의견 요청 링크를 복사했어요.');
            go('vote');
          }}>{!host ? '의견 남기기' : s.asked ? '의견 결과 보기' : '친구들에게 의견 요청하기'}</Button>
        </div>
      )}
      <Sheet title="후보 변경" open={editing} onClose={() => setEditing(false)}>
        <p className="sub">{s.compare.length}/3곳 선택{s.asked && ' · 후보를 바꾸면 가고 싶은 곳은 다시 받아요.'}</p>
        {RESTAURANTS.map((r) => {
          const on = s.compare.includes(r.id);
          return (
            <label className="option" key={r.id}>
              <input type="checkbox" checked={on} disabled={!on && s.compare.length >= 3}
                onChange={() => set((st) => (on ? removeCandidate(st, r.id) : addCandidate(st, r.id)))} />
              <span className="grow">{r.name}</span>
              {match(s, r.id).group === 'fail' && <Status tone="error">조건 미충족</Status>}
            </label>
          );
        })}
        <Button size="lg" disabled={s.compare.length < 2} onClick={() => setEditing(false)}>
          {s.compare.length < 2 ? '2곳 이상 선택해 주세요' : `${s.compare.length}곳 비교하기`}
        </Button>
      </Sheet>
    </>
  );
}
