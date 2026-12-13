import type { AppState, DoneMap, Level, PersonalState, SharedState, Task, TripInfo, Wish } from '../types';
import { createSeedState } from '../data/seed';

export type SharedAction =
  | { type: 'addTask'; levelId: string; task: Omit<Task, 'id'> }
  | { type: 'updateTask'; levelId: string; taskId: string; patch: Partial<Task> }
  | { type: 'deleteTask'; levelId: string; taskId: string }
  | { type: 'moveTask'; levelId: string; taskId: string; dir: -1 | 1 }
  | { type: 'reorderTasks'; levelId: string; from: number; to: number }
  | { type: 'updateLevel'; levelId: string; patch: Partial<Level> }
  | { type: 'updateTrip'; patch: Partial<TripInfo> }
  | { type: 'scheduleWishTask'; levelId: string; time: string; wish: Wish };

export type PersonalAction =
  | { type: 'toggleTask'; taskId: string }
  | { type: 'addWish'; wish: Omit<Wish, 'id'> }
  | { type: 'updateWish'; id: string; patch: Partial<Wish> }
  | { type: 'deleteWish'; id: string }
  | { type: 'addCategory'; name: string };

export type Action =
  | SharedAction
  | PersonalAction
  | { type: 'scheduleWish'; wishId: string; levelId: string; time: string }
  | { type: 'import'; state: AppState }
  | { type: 'reset' };

export const uid = (p: string) =>
  `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const mapLevel = <T extends { levels: Level[] }>(s: T, levelId: string, fn: (l: Level) => Level): T => ({
  ...s,
  levels: s.levels.map((l) => (l.id === levelId ? fn(l) : l)),
});

export function wishToTask(wish: Wish, time: string): Task {
  return {
    id: uid('t'),
    time,
    title: wish.name,
    place: wish.mapQuery || wish.name,
    note: wish.note,
    tag: wish.category,
    ko: wish.ko,
    wishId: wish.id,
  };
}

export function applyLevelAction(l: Level, a: Exclude<SharedAction, { type: 'updateTrip' }>): Level {
  switch (a.type) {
    case 'addTask':
      return { ...l, tasks: [...l.tasks, { ...a.task, id: uid('t') }] };
    case 'updateTask':
      return {
        ...l,
        tasks: l.tasks.map((t) => (t.id === a.taskId ? { ...t, ...a.patch, id: t.id } : t)),
      };
    case 'deleteTask':
      return { ...l, tasks: l.tasks.filter((t) => t.id !== a.taskId) };
    case 'moveTask': {
      const i = l.tasks.findIndex((t) => t.id === a.taskId);
      const j = i + a.dir;
      if (i < 0 || j < 0 || j >= l.tasks.length) return l;
      const tasks = [...l.tasks];
      [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
      return { ...l, tasks };
    }
    case 'reorderTasks': {
      if (a.from === a.to || a.from < 0 || a.to < 0) return l;
      const tasks = [...l.tasks];
      const [m] = tasks.splice(a.from, 1);
      if (!m) return l;
      tasks.splice(a.to, 0, m);
      return { ...l, tasks };
    }
    case 'updateLevel':
      return { ...l, ...a.patch, id: l.id };
    case 'scheduleWishTask':
      return { ...l, tasks: [...l.tasks, wishToTask(a.wish, a.time)] };
  }
}

export function sharedReducer(s: SharedState, a: SharedAction): SharedState {
  if (a.type === 'updateTrip') return { ...s, trip: { ...s.trip, ...a.patch } };
  return mapLevel(s, a.levelId, (l) => applyLevelAction(l, a));
}

export function personalReducer(s: PersonalState, a: PersonalAction): PersonalState {
  switch (a.type) {
    case 'toggleTask': {
      const next = { ...s.done };
      if (next[a.taskId]) delete next[a.taskId];
      else next[a.taskId] = true;
      return { ...s, done: next };
    }
    case 'addWish':
      return { ...s, wishes: [{ ...a.wish, id: uid('w') }, ...s.wishes] };
    case 'updateWish':
      return {
        ...s,
        wishes: s.wishes.map((w) => (w.id === a.id ? { ...w, ...a.patch, id: w.id } : w)),
      };
    case 'deleteWish':
      return { ...s, wishes: s.wishes.filter((w) => w.id !== a.id) };
    case 'addCategory': {
      const name = a.name.trim();
      if (!name || s.categories.includes(name)) return s;
      return { ...s, categories: [...s.categories, name] };
    }
  }
}

export function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'import':
      return a.state;
    case 'reset':
      return createSeedState();
    case 'scheduleWish': {
      const w = s.wishes.find((x) => x.id === a.wishId);
      if (!w) return s;
      return { ...s, ...sharedReducer(s, { type: 'scheduleWishTask', levelId: a.levelId, time: a.time, wish: w }) };
    }
    case 'toggleTask':
    case 'addWish':
    case 'updateWish':
    case 'deleteWish':
    case 'addCategory':
      return { ...s, ...personalReducer(s, a) };
    default:
      return { ...s, ...sharedReducer(s, a) };
  }
}

export function isSharedAction(a: Action): a is SharedAction {
  return (
    a.type === 'addTask' ||
    a.type === 'updateTask' ||
    a.type === 'deleteTask' ||
    a.type === 'moveTask' ||
    a.type === 'reorderTasks' ||
    a.type === 'updateLevel' ||
    a.type === 'updateTrip' ||
    a.type === 'scheduleWishTask'
  );
}

export function describeSharedAction(s: { levels: Level[] }, a: SharedAction): string {
  if (a.type === 'updateTrip') return '編輯旅程總覽';
  const lv = s.levels.find((l) => l.id === a.levelId);
  const tag = lv ? `LV.${String(lv.day).padStart(2, '0')}` : a.levelId;
  switch (a.type) {
    case 'addTask':
      return `${tag} 新增「${a.task.title}」`;
    case 'updateTask': {
      const prev = lv?.tasks.find((t) => t.id === a.taskId);
      return `${tag} 編輯「${a.patch.title ?? prev?.title ?? '任務'}」`;
    }
    case 'deleteTask': {
      const prev = lv?.tasks.find((t) => t.id === a.taskId);
      return `${tag} 刪除「${prev?.title ?? '任務'}」`;
    }
    case 'moveTask':
    case 'reorderTasks':
      return `調整 ${tag} 排序`;
    case 'updateLevel':
      return `編輯 ${tag} 關卡資訊`;
    case 'scheduleWishTask':
      return `排入願望「${a.wish.name}」至 ${tag}`;
  }
}

export const pct = (done: number, total: number) =>
  total === 0 ? 0 : Math.round((done / total) * 100);

export const levelProgress = (l: Level, doneMap: DoneMap = {}) => {
  const done = l.tasks.filter((t) => !!doneMap[t.id]).length;
  return { done, total: l.tasks.length, pct: pct(done, l.tasks.length) };
};

export const tripProgress = (levels: Level[], doneMap: DoneMap = {}) => {
  const all = levels.flatMap((l) => l.tasks);
  const done = all.filter((t) => !!doneMap[t.id]).length;
  return { done, total: all.length, pct: pct(done, all.length) };
};

/** 回傳願望已排入的關卡天數（去重排序） */
export const scheduledDays = (levels: Level[], wishId: string): number[] =>
  levels.filter((l) => l.tasks.some((t) => t.wishId === wishId)).map((l) => l.day);

export const mapUrl = (q: string) =>
  `https://map.naver.com/p/search/${encodeURIComponent(q)}`;

/** Naver 搜尋關鍵字：韓文 ko → 地點 → 標題 */
export const searchQuery = (x: { ko?: string; place?: string; mapQuery?: string; title?: string; name?: string }) =>
  x.ko?.trim() || x.place?.trim() || x.mapQuery?.trim() || x.title?.trim() || x.name?.trim() || '';

export const isValidState = (x: unknown): x is AppState => {
  const s = x as AppState;
  return !!s && s.version === 1 && Array.isArray(s.levels) && Array.isArray(s.wishes) && !!s.trip;
};

/** 把舊版（task 內含 done）正規化成新版 AppState（抽出 done map） */
export const normalizeLegacyState = (raw: AppState): AppState => {
  const done: DoneMap = { ...(raw.done ?? {}) };
  const levels = raw.levels.map((l) => ({
    ...l,
    tasks: l.tasks.map((t) => {
      const legacy = t as Task & { done?: boolean };
      if (legacy.done) done[legacy.id] = true;
      const { done: _ignored, ...rest } = legacy;
      return rest;
    }),
  }));
  return { ...raw, levels, done };
};
