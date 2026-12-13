import { describe, expect, it } from 'vitest';
import { createSeedState } from '../data/seed';
import {
  describeSharedAction,
  levelProgress,
  mapUrl,
  normalizeLegacyState,
  reducer,
  scheduledDays,
  searchQuery,
  tripProgress,
} from './reducer';
import type { AppState } from '../types';

describe('naver', () => {
  it('mapUrl 是 Naver，ko 優先', () => {
    expect(mapUrl('부산역')).toBe('https://map.naver.com/p/search/%EB%B6%80%EC%82%B0%EC%97%AD');
    expect(searchQuery({ ko: '부산역', place: '釜山站', title: 'x' })).toBe('부산역');
    expect(searchQuery({ place: '釜山站', title: 'x' })).toBe('釜山站');
    expect(searchQuery({ title: 'x' })).toBe('x');
  });
});

describe('reducer', () => {
  it('seed 有 5 關', () => {
    const s = createSeedState();
    expect(s.levels).toHaveLength(5);
    expect(s.levels[0].tasks).toHaveLength(6);
    expect(s.levels[1].tasks).toHaveLength(11);
  });

  it('勾選更新個人進度', () => {
    let s = createSeedState();
    const t = s.levels[0].tasks[0];
    s = reducer(s, { type: 'toggleTask', taskId: t.id });
    expect(levelProgress(s.levels[0], s.done).done).toBe(1);
    expect(tripProgress(s.levels, s.done).done).toBe(1);
    s = reducer(s, { type: 'toggleTask', taskId: t.id });
    expect(levelProgress(s.levels[0], s.done).done).toBe(0);
  });

  it('新增/刪除/移動/重排', () => {
    let s = createSeedState();
    s = reducer(s, { type: 'addTask', levelId: 'lv1', task: { time: '', title: 'X', place: '', note: '', tag: '景點' } });
    expect(s.levels[0].tasks).toHaveLength(7);
    const first = s.levels[0].tasks[0].id;
    s = reducer(s, { type: 'moveTask', levelId: 'lv1', taskId: first, dir: 1 });
    expect(s.levels[0].tasks[1].id).toBe(first);
    s = reducer(s, { type: 'moveTask', levelId: 'lv1', taskId: s.levels[0].tasks[0].id, dir: -1 });
    s = reducer(s, { type: 'reorderTasks', levelId: 'lv1', from: 0, to: 3 });
    s = reducer(s, { type: 'deleteTask', levelId: 'lv1', taskId: first });
    expect(s.levels[0].tasks).toHaveLength(6);
  });

  it('願望排入某天並保留願望', () => {
    let s = createSeedState();
    const w = s.wishes[0];
    s = reducer(s, { type: 'scheduleWish', wishId: w.id, levelId: 'lv3', time: '12:00' });
    expect(s.wishes).toHaveLength(createSeedState().wishes.length);
    expect(scheduledDays(s.levels, w.id)).toEqual([3]);
    expect(s.levels[2].tasks.at(-1)?.wishId).toBe(w.id);
  });

  it('重設回到初始', () => {
    let s = createSeedState();
    s = reducer(s, { type: 'deleteWish', id: s.wishes[0].id });
    s = reducer(s, { type: 'reset' });
    expect(s).toEqual(createSeedState());
  });

  it('修改摘要與舊存檔正規化', () => {
    const s = createSeedState();
    expect(
      describeSharedAction(s, { type: 'deleteTask', levelId: 'lv1', taskId: s.levels[0].tasks[0].id }),
    ).toContain('LV.01 刪除');

    const legacy = {
      ...s,
      levels: s.levels.map((l, idx) =>
        idx === 0 ? { ...l, tasks: l.tasks.map((t, j) => (j === 0 ? { ...t, done: true } : t)) } : l,
      ),
    } as unknown as AppState;
    const norm = normalizeLegacyState(legacy);
    expect(norm.done[s.levels[0].tasks[0].id]).toBe(true);
    expect('done' in norm.levels[0].tasks[0]).toBe(false);
  });
});
