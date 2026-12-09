import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AppContext, type Route } from './app.ts';
import { HOST } from './data.ts';
import { initialState, type State } from './logic.ts';
import DemoPanel from './components/DemoPanel.tsx';
import Start from './screens/Start.tsx';
import Join from './screens/Join.tsx';
import Home from './screens/Home.tsx';
import Compare from './screens/Compare.tsx';
import Vote from './screens/Vote.tsx';
import Reserve from './screens/Reserve.tsx';
import Change from './screens/Change.tsx';
import Tour from './screens/Tour.tsx';
import './styles/global.css';

const KEY = 'moamoa:v2';
const SCREENS = { tour: Tour, start: Start, join: Join, home: Home, compare: Compare, vote: Vote, reserve: Reserve, change: Change };
const showDemo = !new URLSearchParams(location.search).has('demo', '0');

function load(): State {
  try {
    const s: State = { ...initialState(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
    if (s.reservation.status === 'pending') s.reservation = { status: 'idle' };
    if (s.names[HOST] === '승우') delete s.names[HOST]; // 이름 변경 전에 저장된 주최자 이름
    return s;
  } catch {
    return initialState();
  }
}
const readRoute = (): Route => {
  const r = location.hash.slice(2);
  return r in SCREENS ? (r as Route) : r ? 'home' : 'tour';
};

function Root() {
  const [s, set] = useState(load);
  const [route, setRoute] = useState(readRoute);
  const [message, setMessage] = useState('');
  const timer = useRef(0);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(s)); }
    catch { setMessage('저장하지 못했어요. 새로고침하면 입력이 사라질 수 있어요.'); }
  }, [s]);
  useEffect(() => {
    const on = () => { setRoute(readRoute()); window.scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);

  // 화면을 옮기면 새 제목으로 포커스를 옮긴다 (첫 진입 제외).
  const seen = useRef(route);
  useEffect(() => {
    if (seen.current === route) return;
    seen.current = route;
    const h = document.querySelector<HTMLElement>('main h1');
    h?.setAttribute('tabindex', '-1');
    h?.focus({ preventScroll: true });
  }, [route]);

  const go = (r: Route) => { location.hash = `/${r}`; };
  const toast = (m: string) => {
    setMessage(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(''), 2800);
  };
  // 모임이 없으면 주소도 start로 맞춰, 생성 직후 완료 화면이 유지되게 한다.
  useEffect(() => { if (!s.meeting && route !== 'start' && route !== 'tour') go('start'); }, [s.meeting, route]);
  const Screen = SCREENS[s.meeting || route === 'tour' ? route : 'start'];

  return (
    <AppContext.Provider value={{ s, set, go, toast }}>
      <div className="app">
        {showDemo && route !== 'tour' && <DemoPanel />}
        {/* 역할·시나리오가 바뀌면 화면의 임시 입력을 버린다. */}
        <Screen key={`${route}:${s.role}:${s.run ?? 0}`} />
        <div className="toast" role="status">{message}</div>
      </div>
    </AppContext.Provider>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>);
