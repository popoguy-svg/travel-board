import { describe, expect, it } from 'vitest';
import { createSeedReady } from '../data/readySeed';
import type { ReadyItem, ReadyState } from '../types';
import {
  filterReadyItems,
  groupItemsByCategory,
  normalizeReadyState,
  readyProgress,
  sanitizeReadyForFirestore,
} from './ready';

const makeItem = (patch: Partial<ReadyItem> = {}): ReadyItem => ({
  id: 'r1',
  kind: 'prep',
  title: '測試項目',
  category: '證件與保險',
  done: false,
  note: '',
  createdAt: 1000,
  stage: 'before',
  ...patch,
});

describe('createSeedReady', () => {
  it('預載範本具備唯一 ID、完整 prep/pack 項目與對應分類', () => {
    const seed = createSeedReady();
    const prep = seed.items.filter((i) => i.kind === 'prep');
    const pack = seed.items.filter((i) => i.kind === 'pack');

    expect(prep.length).toBeGreaterThanOrEqual(10);
    expect(pack.length).toBeGreaterThanOrEqual(20);

    const ids = new Set(seed.items.map((i) => i.id));
    expect(ids.size).toBe(seed.items.length);

    for (const item of prep) {
      expect(seed.prepCategories).toContain(item.category);
    }
    for (const item of pack) {
      expect(seed.packCategories).toContain(item.category);
    }
  });
});

describe('readyProgress', () => {
  it('正確計算總進度與各子分頁完成百分比', () => {
    expect(readyProgress([])).toEqual({ done: 0, total: 0, pct: 0 });

    const items: ReadyItem[] = [
      makeItem({ id: 'p1', kind: 'prep', done: true }),
      makeItem({ id: 'p2', kind: 'prep', done: false }),
      makeItem({ id: 'k1', kind: 'pack', done: true }),
      makeItem({ id: 'k2', kind: 'pack', done: true }),
    ];

    expect(readyProgress(items)).toEqual({ done: 3, total: 4, pct: 75 });
    expect(readyProgress(items, 'prep')).toEqual({ done: 1, total: 2, pct: 50 });
    expect(readyProgress(items, 'pack')).toEqual({ done: 2, total: 2, pct: 100 });
  });
});

describe('filterReadyItems', () => {
  const items: ReadyItem[] = [
    makeItem({ id: 'p1', kind: 'prep', category: '證件與保險', stage: 'before', important: true, done: false }),
    makeItem({ id: 'p2', kind: 'prep', category: '交通與網路', stage: 'soon', important: false, done: true }),
    makeItem({ id: 'p3', kind: 'prep', category: '證件與保險', stage: 'day', important: true, done: true }),
    makeItem({ id: 'k1', kind: 'pack', category: '證件與錢包', bag: 'carry', done: false }),
    makeItem({ id: 'k2', kind: 'pack', category: '冬季衣物', bag: 'checked', done: true }),
    makeItem({ id: 'k3', kind: 'pack', category: '生活小物', bag: '', done: false }),
  ];

  it('行前待辦支援狀態、分類、時程與必做複合篩選', () => {
    expect(filterReadyItems(items, { kind: 'prep', status: 'todo' }).map((i) => i.id)).toEqual(['p1']);
    expect(filterReadyItems(items, { kind: 'prep', status: 'done' }).map((i) => i.id)).toEqual(['p2', 'p3']);
    expect(filterReadyItems(items, { kind: 'prep', stage: 'soon' }).map((i) => i.id)).toEqual(['p2']);
    expect(filterReadyItems(items, { kind: 'prep', onlyImportant: true }).map((i) => i.id)).toEqual(['p1', 'p3']);
    expect(
      filterReadyItems(items, {
        kind: 'prep',
        category: '證件與保險',
        stage: 'day',
        onlyImportant: true,
        status: 'done',
      }).map((i) => i.id),
    ).toEqual(['p3']);
  });

  it('行李打包支援隨身/託運與狀態篩選', () => {
    expect(filterReadyItems(items, { kind: 'pack', bag: 'carry' }).map((i) => i.id)).toEqual(['k1']);
    expect(filterReadyItems(items, { kind: 'pack', bag: 'checked', status: 'done' }).map((i) => i.id)).toEqual(['k2']);
    expect(filterReadyItems(items, { kind: 'pack', status: 'todo' }).map((i) => i.id)).toEqual(['k1', 'k3']);
  });
});

describe('groupItemsByCategory', () => {
  it('依照分類順序分組、保留自訂分類於後端並計算各組進度', () => {
    const items: ReadyItem[] = [
      makeItem({ id: 'a1', category: '自訂類', done: true }),
      makeItem({ id: 'b1', category: '預約與訂位', done: false }),
      makeItem({ id: 'c1', category: '證件與保險', done: true }),
      makeItem({ id: 'c2', category: '證件與保險', done: false }),
    ];
    const groups = groupItemsByCategory(items, ['證件與保險', '交通與網路', '預約與訂位']);

    expect(groups.map((g) => g.category)).toEqual(['證件與保險', '預約與訂位', '自訂類']);
    expect(groups[0]).toMatchObject({ category: '證件與保險', done: 1, total: 2 });
    expect(groups[1]).toMatchObject({ category: '預約與訂位', done: 0, total: 1 });
    expect(groups[2]).toMatchObject({ category: '自訂類', done: 1, total: 1 });
  });
});

describe('sanitizeReadyForFirestore & normalizeReadyState', () => {
  it('寫入 Firestore 前移除所有 undefined 欄位並正規化數量', () => {
    const dirty: ReadyState = {
      items: [
        {
          id: 'p1',
          kind: 'prep',
          title: '待辦',
          category: '證件與保險',
          done: false,
          note: '',
          createdAt: 1000,
          stage: undefined,
          important: undefined,
          qty: undefined,
          bag: undefined,
        },
        {
          id: 'k1',
          kind: 'pack',
          title: '發熱衣',
          category: '冬季衣物',
          done: false,
          note: '',
          createdAt: 1001,
          bag: '',
          qty: 3.8,
        },
      ],
      prepCategories: ['證件與保險'],
      packCategories: ['冬季衣物'],
    };

    const clean = sanitizeReadyForFirestore(dirty);
    for (const item of clean.items) {
      for (const v of Object.values(item)) {
        expect(v).not.toBeUndefined();
      }
    }
    expect(clean.items[0].stage).toBe('before');
    expect('important' in clean.items[0]).toBe(false);
    expect('bag' in clean.items[1]).toBe(false);
    expect(clean.items[1].qty).toBe(3);
  });

  it('normalizeReadyState 容錯缺失欄位並過濾無效輸入', () => {
    expect(normalizeReadyState(null)).toBeNull();
    expect(normalizeReadyState({})).toBeNull();

    const parsed = normalizeReadyState({
      items: [
        { id: 'x1', kind: 'pack', title: '  轉接頭 ', category: '3C 與電器', done: 1, qty: 2 },
        { id: '', title: '無 ID 應忽略' },
      ],
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.items).toHaveLength(1);
    expect(parsed?.items[0]).toMatchObject({
      id: 'x1',
      kind: 'pack',
      title: '轉接頭',
      category: '3C 與電器',
      done: true,
      qty: 2,
    });
    expect(parsed?.prepCategories.length).toBeGreaterThan(0);
    expect(parsed?.packCategories.length).toBeGreaterThan(0);
  });
});
