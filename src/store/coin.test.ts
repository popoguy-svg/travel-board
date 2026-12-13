import { describe, expect, it } from 'vitest';
import type { Expense } from '../types';
import {
  expenseBreakdown,
  expensesToCsv,
  mapTaskTagToExpenseCategory,
  summarizeExpenses,
  toKrw,
  toTwd,
} from './coin';

const baseExpense = (patch: Partial<Expense> = {}): Expense => ({
  id: 'e1',
  title: '豬肉湯飯',
  amount: 43000,
  currency: 'KRW',
  category: '美食',
  dayKey: 'lv1',
  payment: 'card',
  note: '',
  splitMode: 'none',
  createdAt: 1000,
  ...patch,
});

describe('currency conversion', () => {
  it('KRW 與 TWD 雙向換算，無效匯率 fallback 預設 43', () => {
    expect(toTwd(43000, 'KRW', 43)).toBe(1000);
    expect(toTwd(500, 'TWD', 43)).toBe(500);
    expect(toKrw(1000, 'TWD', 43)).toBe(43000);
    expect(toKrw(15000, 'KRW', 43)).toBe(15000);
    expect(toTwd(43000, 'KRW', 0)).toBe(1000);
    expect(toTwd(43000, 'KRW', -10)).toBe(1000);
  });
});

describe('expenseBreakdown', () => {
  it('none 模式無代墊', () => {
    const b = expenseBreakdown(baseExpense({ amount: 43000 }), 43);
    expect(b.totalTwd).toBe(1000);
    expect(b.selfTwd).toBe(1000);
    expect(b.owedTwd).toBe(0);
    expect(b.unsettledOwedTwd).toBe(0);
    expect(b.hasSplit).toBe(false);
  });

  it('equal 模式三人平分且支援已結清切換', () => {
    const exp = baseExpense({
      amount: 3000,
      currency: 'TWD',
      splitMode: 'equal',
      splitPeople: 3,
      splitWith: '旅伴A、B',
      settled: false,
    });
    const unsettled = expenseBreakdown(exp, 43);
    expect(unsettled.selfTwd).toBe(1000);
    expect(unsettled.owedTwd).toBe(2000);
    expect(unsettled.unsettledOwedTwd).toBe(2000);
    expect(unsettled.hasSplit).toBe(true);

    const settled = expenseBreakdown({ ...exp, settled: true }, 43);
    expect(settled.selfTwd).toBe(1000);
    expect(settled.owedTwd).toBe(2000);
    expect(settled.unsettledOwedTwd).toBe(0);
  });

  it('custom 模式代墊金額不超過總額', () => {
    const exp = baseExpense({
      amount: 1000,
      currency: 'TWD',
      splitMode: 'custom',
      splitOwed: 1500,
      settled: false,
    });
    const b = expenseBreakdown(exp, 43);
    expect(b.owedTwd).toBe(1000);
    expect(b.selfTwd).toBe(0);
    expect(b.unsettledOwedTwd).toBe(1000);
  });
});

describe('summarizeExpenses', () => {
  it('依個人實花計算預算基礎、分類佔比與每日小計，並獨立統計未結清代墊', () => {
    const list: Expense[] = [
      baseExpense({ id: 'e1', amount: 43000, currency: 'KRW', category: '美食', dayKey: 'lv1' }),
      baseExpense({
        id: 'e2',
        amount: 2000,
        currency: 'TWD',
        category: '購物',
        dayKey: 'lv2',
        splitMode: 'equal',
        splitPeople: 2,
        settled: false,
      }),
      baseExpense({
        id: 'e3',
        amount: 500,
        currency: 'TWD',
        category: '購物',
        dayKey: 'lv2',
        splitMode: 'custom',
        splitOwed: 200,
        settled: true,
      }),
    ];

    const s = summarizeExpenses(list, 43);
    // e1 self=1000, e2 self=1000 (owed=1000 unsettled), e3 self=300 (owed=200 settled)
    expect(s.selfTwd).toBe(2300);
    expect(s.totalTwd).toBe(3500);
    expect(s.unsettledOwedTwd).toBe(1000);
    expect(s.unsettledCount).toBe(1);
    expect(s.byCategory[0]).toMatchObject({ category: '購物', selfTwd: 1300, count: 2, pct: 57 });
    expect(s.byCategory[1]).toMatchObject({ category: '美食', selfTwd: 1000, count: 1, pct: 43 });
    expect(s.byDay.lv1).toMatchObject({ selfTwd: 1000, count: 1 });
    expect(s.byDay.lv2).toMatchObject({ selfTwd: 1300, count: 2 });
  });
});

describe('helpers & CSV', () => {
  it('對應 LEVEL 任務標籤至記帳分類', () => {
    expect(mapTaskTagToExpenseCategory('美食')).toBe('美食');
    expect(mapTaskTagToExpenseCategory('預約／體驗')).toBe('門票');
    expect(mapTaskTagToExpenseCategory('景點')).toBe('門票');
    expect(mapTaskTagToExpenseCategory('未知')).toBe('其他');
  });

  it('CSV 含 UTF-8 BOM 並正確跳脫逗號、雙引號與換行', () => {
    const csv = expensesToCsv(
      [
        baseExpense({
          title: '市場, "魚板"',
          note: '第一行\n第二行',
          splitMode: 'equal',
          splitPeople: 2,
          splitWith: '小明',
        }),
      ],
      43,
      { lv1: 'LV.01 12/25' },
    );
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"市場, ""魚板"""');
    expect(csv).toContain('"第一行\n第二行"');
    expect(csv).toContain('未結清');
  });
});
