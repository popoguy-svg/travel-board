import type { CoinSettings, Currency, Expense, PaymentMethod } from '../types';

export const DEFAULT_EXPENSE_CATEGORIES = [
  '美食',
  '交通',
  '購物',
  '門票',
  '住宿',
  '伴手禮',
  '其他',
];

export const DEFAULT_COIN_SETTINGS: CoinSettings = {
  krwPerTwd: 43,
  budgetTwd: null,
  categories: DEFAULT_EXPENSE_CATEGORIES,
};

export const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; icon: string }[] = [
  { id: 'cash', label: '現金', icon: '💵' },
  { id: 'card', label: '刷卡', icon: '💳' },
  { id: 'wowpass', label: 'WOWPASS', icon: '🪪' },
  { id: 'tmoney', label: 'T-money', icon: '🚇' },
];

export const paymentLabel = (p: PaymentMethod): string => {
  const found = PAYMENT_OPTIONS.find((x) => x.id === p);
  return found ? `${found.icon} ${found.label}` : p;
};

export const safeRate = (rate: number): number =>
  rate > 0 && Number.isFinite(rate) ? rate : DEFAULT_COIN_SETTINGS.krwPerTwd;

export const toTwd = (amount: number, currency: Currency, krwPerTwd: number): number => {
  if (!Number.isFinite(amount)) return 0;
  return currency === 'TWD' ? Math.round(amount) : Math.round(amount / safeRate(krwPerTwd));
};

export const toKrw = (amount: number, currency: Currency, krwPerTwd: number): number => {
  if (!Number.isFinite(amount)) return 0;
  return currency === 'KRW' ? Math.round(amount) : Math.round(amount * safeRate(krwPerTwd));
};

export const formatMoney = (n: number, currency: Currency): string => {
  const val = Math.round(n).toLocaleString('en-US');
  return currency === 'TWD' ? `NT$ ${val}` : `₩${val}`;
};

export interface ExpenseBreakdown {
  totalTwd: number;
  totalKrw: number;
  selfTwd: number;
  selfKrw: number;
  owedTwd: number;
  owedKrw: number;
  unsettledOwedTwd: number;
  unsettledOwedKrw: number;
  hasSplit: boolean;
}

export function expenseBreakdown(exp: Expense, krwPerTwd: number): ExpenseBreakdown {
  const amount = Math.max(0, Number.isFinite(exp.amount) ? exp.amount : 0);
  let owedOrig = 0;

  if (exp.splitMode === 'equal') {
    const people = Math.max(2, Math.floor(exp.splitPeople ?? 2));
    owedOrig = (amount * (people - 1)) / people;
  } else if (exp.splitMode === 'custom') {
    const rawOwed = Number.isFinite(exp.splitOwed ?? 0) ? (exp.splitOwed ?? 0) : 0;
    owedOrig = Math.min(amount, Math.max(0, rawOwed));
  }

  const selfOrig = Math.max(0, amount - owedOrig);
  const totalTwd = toTwd(amount, exp.currency, krwPerTwd);
  const totalKrw = toKrw(amount, exp.currency, krwPerTwd);
  const selfTwd = toTwd(selfOrig, exp.currency, krwPerTwd);
  const selfKrw = toKrw(selfOrig, exp.currency, krwPerTwd);
  const owedTwd = toTwd(owedOrig, exp.currency, krwPerTwd);
  const owedKrw = toKrw(owedOrig, exp.currency, krwPerTwd);
  const hasSplit = exp.splitMode !== 'none' && owedOrig > 0;
  const settled = !!exp.settled;

  return {
    totalTwd,
    totalKrw,
    selfTwd,
    selfKrw,
    owedTwd,
    owedKrw,
    unsettledOwedTwd: settled ? 0 : owedTwd,
    unsettledOwedKrw: settled ? 0 : owedKrw,
    hasSplit,
  };
}

export interface CategorySummary {
  category: string;
  selfTwd: number;
  selfKrw: number;
  count: number;
  pct: number;
}

export interface DaySummary {
  selfTwd: number;
  selfKrw: number;
  count: number;
}

export interface ExpenseSummary {
  selfTwd: number;
  selfKrw: number;
  totalTwd: number;
  totalKrw: number;
  unsettledOwedTwd: number;
  unsettledOwedKrw: number;
  unsettledCount: number;
  byCategory: CategorySummary[];
  byDay: Record<string, DaySummary>;
}

export function summarizeExpenses(expenses: Expense[], krwPerTwd: number): ExpenseSummary {
  let selfTwd = 0;
  let selfKrw = 0;
  let totalTwd = 0;
  let totalKrw = 0;
  let unsettledOwedTwd = 0;
  let unsettledOwedKrw = 0;
  let unsettledCount = 0;

  const catMap = new Map<string, { selfTwd: number; selfKrw: number; count: number }>();
  const byDay: Record<string, DaySummary> = {};

  for (const exp of expenses) {
    const b = expenseBreakdown(exp, krwPerTwd);
    selfTwd += b.selfTwd;
    selfKrw += b.selfKrw;
    totalTwd += b.totalTwd;
    totalKrw += b.totalKrw;
    if (b.hasSplit && !exp.settled) {
      unsettledOwedTwd += b.unsettledOwedTwd;
      unsettledOwedKrw += b.unsettledOwedKrw;
      unsettledCount += 1;
    }

    const cat = exp.category || '其他';
    const prevCat = catMap.get(cat) ?? { selfTwd: 0, selfKrw: 0, count: 0 };
    catMap.set(cat, {
      selfTwd: prevCat.selfTwd + b.selfTwd,
      selfKrw: prevCat.selfKrw + b.selfKrw,
      count: prevCat.count + 1,
    });

    const day = exp.dayKey || 'other';
    const prevDay = byDay[day] ?? { selfTwd: 0, selfKrw: 0, count: 0 };
    byDay[day] = {
      selfTwd: prevDay.selfTwd + b.selfTwd,
      selfKrw: prevDay.selfKrw + b.selfKrw,
      count: prevDay.count + 1,
    };
  }

  const byCategory: CategorySummary[] = Array.from(catMap.entries())
    .map(([category, v]) => ({
      category,
      selfTwd: v.selfTwd,
      selfKrw: v.selfKrw,
      count: v.count,
      pct: selfTwd > 0 ? Math.round((v.selfTwd / selfTwd) * 100) : 0,
    }))
    .sort((a, b) => b.selfTwd - a.selfTwd);

  return {
    selfTwd,
    selfKrw,
    totalTwd,
    totalKrw,
    unsettledOwedTwd,
    unsettledOwedKrw,
    unsettledCount,
    byCategory,
    byDay,
  };
}

export function mapTaskTagToExpenseCategory(tag: string): string {
  switch (tag.trim()) {
    case '美食':
      return '美食';
    case '交通':
      return '交通';
    case '購物':
      return '購物';
    case '住宿':
      return '住宿';
    case '景點':
    case '預約／體驗':
      return '門票';
    default:
      return '其他';
  }
}

const escapeCsvCell = (raw: string | number): string => {
  const s = String(raw);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

export function expensesToCsv(
  expenses: Expense[],
  krwPerTwd: number,
  dayLabelMap: Record<string, string>,
): string {
  const header = [
    '日期/天數',
    '項目',
    '分類',
    '原幣金額',
    '幣別',
    '換算台幣(總額)',
    '個人實花(TWD)',
    '代墊金額(TWD)',
    '代墊對象',
    '結清狀態',
    '付款方式',
    '備註',
  ];

  const rows = expenses.map((exp) => {
    const b = expenseBreakdown(exp, krwPerTwd);
    const payOpt = PAYMENT_OPTIONS.find((x) => x.id === exp.payment);
    const settleText = !b.hasSplit ? '-' : exp.settled ? '已結清' : '未結清';
    return [
      dayLabelMap[exp.dayKey] ?? exp.dayKey,
      exp.title,
      exp.category,
      exp.amount,
      exp.currency,
      b.totalTwd,
      b.selfTwd,
      b.owedTwd,
      exp.splitWith ?? '',
      settleText,
      payOpt?.label ?? exp.payment,
      exp.note,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return `\uFEFF${[header.map(escapeCsvCell).join(','), ...rows].join('\r\n')}`;
}

export function sanitizeExpenseForFirestore(exp: Expense): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(exp)) {
    if (v !== undefined) clean[k] = v;
  }
  return clean;
}
