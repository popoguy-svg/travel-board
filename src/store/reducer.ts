import type { AppState, Level, Task, TripInfo, Wish } from '../types';
import { createSeedState } from '../data/seed';

export type Action =
  | { type: 'toggleTask'; levelId: string; taskId: string }
  | { type: 'addTask'; levelId: string; task: Omit<Task, 'id' | 'done'> }
  | { type: 'updateTask'; levelId: string; taskId: string; patch: Partial<Task> }
  | { type: 'deleteTask'; levelId: string; taskId: string }
  | { type: 'moveTask'; levelId: string; taskId: string; dir: -1 | 1 }
  | { type: 'reorderTasks'; levelId: string; from: number; to: number }
  | { type: 'updateLevel'; levelId: string; patch: Partial<Level> }
  | { type: 'updateTrip'; patch: Partial<TripInfo> }
  | { type: 'addWish'; wish: Omit<Wish, 'id'> }
  | { type: 'updateWish'; id: string; patch: Partial<Wish> }
  | { type: 'deleteWish'; id: string }
  | { type: 'scheduleWish'; wishId: string; levelId: string; time: string }
  | { type: 'addCategory'; name: string }
  | { type: 'import'; state: AppState }
  | { type: 'reset' };

export const uid = (p: string) =>
  `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const mapLevel = (s: AppState, levelId: string, fn: (l: Level) => Level): AppState => ({
  ...s,
  levels: s.levels.map((l) => (l.id === levelId ? fn(l) : l)),
});

export function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'toggleTask':
      return mapLevel(s, a.levelId, (l) => ({
        ...l,
        tasks: l.tasks.map((t) => (t.id === a.taskId ? { ...t, done: !t.done } : t)),
      }));
    case 'addTask':
      return mapLevel(s, a.levelId, (l) => ({
        ...l,
        tasks: [...l.tasks, { ...a.task, id: uid('t'), done: false }],
      }));
    case 'updateTask':
      return mapLevel(s, a.levelId, (l) => ({
        ...l,
        tasks: l.tasks.map((t) => (t.id === a.taskId ? { ...t, ...a.patch, id: t.id } : t)),
      }));
    case 'deleteTask':
      return mapLevel(s, a.levelId, (l) => ({
        ...l,
        tasks: l.tasks.filter((t) => t.id !== a.taskId),
      }));
    case 'moveTask':
      return mapLevel(s, a.levelId, (l) => {
        const i = l.tasks.findIndex((t) => t.id === a.taskId);
        const j = i + a.dir;
        if (i < 0 || j < 0 || j >= l.tasks.length) return l;
        const tasks = [...l.tasks];
        [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
        return { ...l, tasks };
      });
    case 'reorderTasks':
      return mapLevel(s, a.levelId, (l) => {
        if (a.from === a.to || a.from < 0 || a.to < 0) return l;
        const tasks = [...l.tasks];
        const [m] = tasks.splice(a.from, 1);
        tasks.splice(a.to, 0, m);
        return { ...l, tasks };
      });
    case 'updateLevel':
      return mapLevel(s, a.levelId, (l) => ({ ...l, ...a.patch, id: l.id }));
    case 'updateTrip':
      return { ...s, trip: { ...s.trip, ...a.patch } };
    case 'addWish':
      return { ...s, wishes: [{ ...a.wish, id: uid('w') }, ...s.wishes] };
    case 'updateWish':
      return {
        ...s,
        wishes: s.wishes.map((w) => (w.id === a.id ? { ...w, ...a.patch, id: w.id } : w)),
      };
    case 'deleteWish':
      return { ...s, wishes: s.wishes.filter((w) => w.id !== a.id) };
    case 'scheduleWish': {
      const w = s.wishes.find((x) => x.id === a.wishId);
      if (!w) return s;
      return mapLevel(s, a.levelId, (l) => ({
        ...l,
        tasks: [
          ...l.tasks,
          {
            id: uid('t'),
            time: a.time,
            title: w.name,
            place: w.mapQuery || w.name,
            note: w.note,
            tag: w.category,
            ko: w.ko,
            done: false,
            wishId: w.id,
          },
        ],
      }));
    }
    case 'addCategory': {
      const name = a.name.trim();
      if (!name || s.categories.includes(name)) return s;
      return { ...s, categories: [...s.categories, name] };
    }
    case 'import':
      return a.state;
    case 'reset':
      return createSeedState();
  }
}

export const pct = (done: number, total: number) =>
  total === 0 ? 0 : Math.round((done / total) * 100);

export const levelProgress = (l: Level) => {
  const done = l.tasks.filter((t) => t.done).length;
  return { done, total: l.tasks.length, pct: pct(done, l.tasks.length) };
};

export const tripProgress = (s: AppState) => {
  const all = s.levels.flatMap((l) => l.tasks);
  const done = all.filter((t) => t.done).length;
  return { done, total: all.length, pct: pct(done, all.length) };
};

/** 回傳願望已排入的關卡天數（去重排序） */
export const scheduledDays = (s: AppState, wishId: string): number[] =>
  s.levels.filter((l) => l.tasks.some((t) => t.wishId === wishId)).map((l) => l.day);

export const mapUrl = (q: string) =>
  `https://map.naver.com/p/search/${encodeURIComponent(q)}`;

/** Naver 搜尋關鍵字：韓文 ko → 地點 → 標題 */
export const searchQuery = (x: { ko?: string; place?: string; mapQuery?: string; title?: string; name?: string }) =>
  x.ko?.trim() || x.place?.trim() || x.mapQuery?.trim() || x.title?.trim() || x.name?.trim() || '';

export const isValidState = (x: unknown): x is AppState => {
  const s = x as AppState;
  return !!s && s.version === 1 && Array.isArray(s.levels) && Array.isArray(s.wishes) && !!s.trip;
};
