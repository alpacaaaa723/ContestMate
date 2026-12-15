// 공모전을 카드 격자 / 한 줄 목록 / 세로 포스터 중 무엇으로 볼지 — 테마와 따로 고르는 설정
import { useSyncExternalStore } from 'react';

const KEY = 'cm-view';
export const VIEW_MODES = ['card', 'list', 'poster'];

const listeners = new Set();

export const getViewMode = () => {
  try {
    const v = localStorage.getItem(KEY);
    return VIEW_MODES.includes(v) ? v : 'card';
  } catch {
    return 'card';
  }
};

export const setViewMode = (mode) => {
  try {
    localStorage.setItem(KEY, VIEW_MODES.includes(mode) ? mode : 'card');
  } catch {}
  listeners.forEach((fn) => fn());
};

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// 어느 화면에서 바꿔도 다른 화면이 같이 바뀐다
export const useViewMode = () => useSyncExternalStore(subscribe, getViewMode, () => 'card');
