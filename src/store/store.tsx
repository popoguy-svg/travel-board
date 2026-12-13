import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react';
import type { AppState } from '../types';
import { KO, createSeedState } from '../data/seed';
import { isValidState, reducer, type Action } from './reducer';

const KEY = 'busan-arcade-v1';

/** 舊存檔補上韓文搜尋詞（只補沒有 ko 的項目） */
const fillKo = (s: AppState): AppState => ({
  ...s,
  levels: s.levels.map((l) => ({
    ...l,
    tasks: l.tasks.map((t) => (t.ko || !KO[t.place] ? t : { ...t, ko: KO[t.place] })),
  })),
  wishes: s.wishes.map((x) => (x.ko || !KO[x.mapQuery] ? x : { ...x, ko: KO[x.mapQuery] })),
});

const load = (): AppState => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (isValidState(p)) return fillKo(p);
    }
  } catch {
    /* ignore */
  }
  return createSeedState();
};

const Ctx = createContext<{ state: AppState; dispatch: Dispatch<Action> } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>;
}

export const useStore = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
};

export const exportJson = (state: AppState) => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `busan-arcade-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
};
