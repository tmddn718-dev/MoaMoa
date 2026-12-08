// Core components (DS 11). 선택·모달·진행률은 네이티브 요소를 그대로 쓴다.
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, CircleAlert, CircleCheck, CircleX, Clock, Info, LoaderCircle, SearchX, X } from 'lucide-react';

// 아이콘 크기: 본문 16 · 행·버튼 20 · 상단 24 (선 두께는 global.css). 항목 이름과 일정에는 장식 아이콘을 붙이지 않는다.
export const Term = ({ children }: { children: string }) => <dt>{children}</dt>;

/** 일정 한 줄: 날짜(시간) · 인원 */
export const When = ({ date, people }: { date: string; people: number }) => <p className="sub">{date} · {people}명</p>;

/** 네이티브 select + 같은 간격의 화살표 */
export const SelectWrap = ({ children }: { children: ReactNode }) => <span className="selectwrap">{children}<ChevronDown size={16} aria-hidden /></span>;

export function Button({ look = 'primary', size = 'md', loading, children, disabled, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { look?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'; size?: 'xl' | 'lg' | 'md' | 'sm'; loading?: boolean }) {
  return (
    <button type="button" {...p} disabled={disabled || loading} aria-busy={loading} className={`btn ${look} ${size}`}>
      {loading && <LoaderCircle size={20} className="spin" aria-hidden />}
      {children}
    </button>
  );
}

export type Tone = 'success' | 'warning' | 'error' | 'info' | 'neutral';
export const ICON = { success: CircleCheck, warning: CircleAlert, error: CircleX, info: Info, neutral: Clock };

export function Status({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`status tone-${tone}`}>{children}</span>;
}

export function Feedback({ tone, title, children, action }: { tone: Tone; title: string; children?: ReactNode; action?: ReactNode }) {
  const Icon = ICON[tone];
  return (
    <div className={`feedback tone-${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      <Icon size={20} aria-hidden />
      <div><strong>{title}</strong>{children && <div className="sub">{children}</div>}{action}</div>
    </div>
  );
}

export function Chips({ legend, options, value, onChange, multiple, disabled, scroll, hideLegend, big, equal }:
  { legend: string; options: [string, string][]; value: string[]; onChange: (v: string[]) => void; multiple?: boolean; disabled?: string[]; scroll?: boolean; hideLegend?: boolean; big?: boolean; equal?: boolean }) {
  return (
    <fieldset className="field">
      <legend className={hideLegend ? 'sr-only' : undefined}>{legend}</legend>
      <div className={`chips${scroll ? ' scroll' : ''}${big ? ' big' : ''}${equal ? ' equal' : ''}`}>
        {options.map(([v, label]) => (
          <label className="chip" key={v}>
            <input type={multiple ? 'checkbox' : 'radio'} checked={value.includes(v)} disabled={disabled?.includes(v)}
              onChange={() => onChange(!multiple ? [v] : value.includes(v) ? value.filter((x) => x !== v) : [...value, v])} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Header({ title, onBack, trailing }: { title: ReactNode; onBack?: () => void; trailing?: ReactNode }) {
  return (
    <header className="header">
      {onBack ? <button className="iconbtn" onClick={onBack} aria-label="뒤로"><ChevronLeft aria-hidden /></button> : <span />}
      <strong>{title}</strong>
      {trailing ?? <span />}
    </header>
  );
}

export function Sheet({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog className="sheet" ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title}>
      <header><h2>{title}</h2><button className="iconbtn" onClick={onClose} aria-label="닫기"><X aria-hidden /></button></header>
      <div className="stack">{open && children}</div>
    </dialog>
  );
}

/** 접기/펼치기. 네이티브 details라 키보드·스크린리더를 그대로 지원한다. */
export function Fold({ title, summary, icon, open, id, children }:
  { title: string; summary?: ReactNode; icon?: ReactNode; open?: boolean; id?: string; children: ReactNode }) {
  return (
    <details className="fold" open={open} id={id}>
      <summary>{icon}<span className="grow"><span className="title-lg">{title}</span>{summary && <span className="cap">{summary}</span>}</span><ChevronDown size={20} aria-hidden /></summary>
      <div className="stack">{children}</div>
    </details>
  );
}

export const Avatar = ({ name, i, small, pending }: { name: string; i: number; small?: boolean; pending?: boolean }) =>
  <span className={`avatar ${pending ? 'pending' : `d${(i % 5) + 1}`}${small ? ' small' : ''}`} aria-hidden>{name.slice(small ? -1 : 0, small ? undefined : 2)}</span>;

export function SectionHeader({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="row between">
      <div className="grow"><h2>{title}</h2>{description && <p className="cap">{description}</p>}</div>
      {action}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <SearchX size={48} aria-hidden />
      <h3>{title}</h3>
      {children && <p className="sub">{children}</p>}
      {action}
    </div>
  );
}

/** 되돌리기 어려운 행동의 확인. Esc·바깥 취소는 네이티브 dialog가 처리한다. */
export function ConfirmDialog({ open, title, children, confirm, cancel, onConfirm, onClose }:
  { open: boolean; title: string; children: ReactNode; confirm: string; cancel: string; onConfirm: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog className="modal" ref={ref} onClose={onClose} aria-label={title}>
      <h3>{title}</h3>
      <p className="sub">{children}</p>
      <Button size="lg" look="secondary" onClick={onClose}>{cancel}</Button>
      <Button size="lg" look="danger" onClick={onConfirm}>{confirm}</Button>
    </dialog>
  );
}
