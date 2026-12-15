// 공모전을 카드 격자로 볼지, 한 줄 목록으로 볼지 — 테마와 따로 고르는 설정
import { useSyncExternalStore } from 'react';

const KEY = 'cm-view';
export const VIEW_MODES = ['card', 'list'];

const listeners = new Set();

export const getViewMode = () => {
  try {
    return localStorage.getItem(KEY) === 'list' ? 'list' : 'card';
  } catch {
    return 'card';
  }
};

export const setViewMode = (mode) => {
  try {
    localStorage.setItem(KEY, mode === 'list' ? 'list' : 'card');
  } catch {}
  listeners.forEach((fn) => fn());
};

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// 어느 화면에서 바꿔도 다른 화면이 같이 바뀐다
export const useViewMode = () => useSyncExternalStore(subscribe, getViewMode, () => 'card');
