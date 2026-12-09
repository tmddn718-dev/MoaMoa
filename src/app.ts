import { createContext, useContext } from 'react';
import type { State } from './logic.ts';

export type Route = 'tour' | 'start' | 'join' | 'home' | 'compare' | 'vote' | 'reserve' | 'change';
export type App = {
  s: State;
  set: (fn: (s: State) => State) => void;
  go: (r: Route) => void;
  toast: (msg: string) => void;
};
export const AppContext = createContext<App>(null!);
export const useApp = () => useContext(AppContext);

/** 지원하면 네이티브 공유, 아니면 링크 복사. 공유 창을 닫은 것은 오류가 아니다. */
export async function shareLink(toast: App['toast'], route: Route, title: string, msg?: string) {
  if (typeof navigator.share === 'function') {
    try { return await navigator.share({ title, url: `${location.origin}${location.pathname}#/${route}` }); }
    catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  await copyLink(toast, route, msg);
}

/** 복사에 성공한 뒤에만 성공 피드백. 건강·위치 정보는 링크에 넣지 않는다. */
export async function copyLink(toast: App['toast'], route: Route, msg = '참여 링크를 복사했어요.') {
  try {
    await navigator.clipboard.writeText(`${location.origin}${location.pathname}#/${route}`);
    toast(msg);
  } catch {
    toast('링크를 복사하지 못했어요. 주소창의 링크를 직접 복사해 주세요.');
  }
}
