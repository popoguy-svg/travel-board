import { DEFAULT_PACK_CATEGORIES, DEFAULT_PREP_CATEGORIES } from '../data/readySeed';
import type { BagType, PrepStage, ReadyItem, ReadyKind, ReadyState } from '../types';
import { pct } from './reducer';

export const EMPTY_READY_STATE: ReadyState = {
  items: [],
  prepCategories: [...DEFAULT_PREP_CATEGORIES],
  packCategories: [...DEFAULT_PACK_CATEGORIES],
};

export const PREP_STAGE_OPTIONS: { id: PrepStage; label: string; short: string }[] = [
  { id: 'before', label: '行前準備', short: '行前' },
  { id: 'soon', label: '出發前 3 天', short: '前3天' },
  { id: 'day', label: '出發當天', short: '當天' },
];

export const PREP_STAGE_LABELS: Record<PrepStage, string> = {
  before: '行前準備',
  soon: '出發前 3 天',
  day: '出發當天',
};

export const BAG_OPTIONS: { id: BagType; label: string }[] = [
  { id: 'carry', label: '隨身 🎒' },
  { id: 'checked', label: '託運 🧳' },
  { id: '', label: '未指定' },
];

export const BAG_LABELS: Record<BagType, string> = {
  carry: '隨身 🎒',
  checked: '託運 🧳',
  '': '未指定',
};

export interface ReadyProgress {
  done: number;
  total: number;
  pct: number;
}

export function readyProgress(items: ReadyItem[], kind?: ReadyKind): ReadyProgress {
  const target = kind ? items.filter((i) => i.kind === kind) : items;
  const done = target.filter((i) => i.done).length;
  const total = target.length;
  return { done, total, pct: pct(done, total) };
}

export interface ReadyFilter {
  kind: ReadyKind;
  status?: 'all' | 'todo' | 'done';
  category?: string;
  bag?: 'all' | 'carry' | 'checked';
  stage?: 'all' | PrepStage;
  onlyImportant?: boolean;
}

export function filterReadyItems(items: ReadyItem[], filter: ReadyFilter): ReadyItem[] {
  return items.filter((item) => {
    if (item.kind !== filter.kind) return false;
    if (filter.status === 'todo' && item.done) return false;
    if (filter.status === 'done' && !item.done) return false;
    if (filter.category && filter.category !== 'all' && item.category !== filter.category) {
      return false;
    }
    if (filter.kind === 'pack' && filter.bag && filter.bag !== 'all') {
      if ((item.bag ?? '') !== filter.bag) return false;
    }
    if (filter.kind === 'prep') {
      if (filter.stage && filter.stage !== 'all' && (item.stage ?? 'before') !== filter.stage) {
        return false;
      }
      if (filter.onlyImportant && !item.important) return false;
    }
    return true;
  });
}

export interface ReadyCategoryGroup {
  category: string;
  items: ReadyItem[];
  done: number;
  total: number;
}

export function groupItemsByCategory(
  items: ReadyItem[],
  categoryOrder: string[],
): ReadyCategoryGroup[] {
  const byCat = new Map<string, ReadyItem[]>();
  for (const item of items) {
    const key = item.category || '其他';
    const arr = byCat.get(key);
    if (arr) arr.push(item);
    else byCat.set(key, [item]);
  }

  const orderedCats: string[] = [];
  for (const cat of categoryOrder) {
    if (byCat.has(cat) && !orderedCats.includes(cat)) orderedCats.push(cat);
  }
  for (const cat of byCat.keys()) {
    if (!orderedCats.includes(cat)) orderedCats.push(cat);
  }

  return orderedCats.map((category) => {
    const groupItems = byCat.get(category) ?? [];
    const done = groupItems.filter((i) => i.done).length;
    return {
      category,
      items: groupItems,
      done,
      total: groupItems.length,
    };
  });
}

function sanitizeReadyItem(item: ReadyItem): ReadyItem {
  const clean: ReadyItem = {
    id: String(item.id),
    kind: item.kind === 'pack' ? 'pack' : 'prep',
    title: String(item.title ?? ''),
    category: String(item.category ?? ''),
    done: !!item.done,
    note: String(item.note ?? ''),
    createdAt: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
  };

  if (clean.kind === 'prep') {
    clean.stage =
      item.stage === 'soon' || item.stage === 'day' || item.stage === 'before'
        ? item.stage
        : 'before';
    if (item.important) clean.important = true;
  } else {
    if (item.bag === 'carry' || item.bag === 'checked') {
      clean.bag = item.bag;
    }
    if (typeof item.qty === 'number' && Number.isFinite(item.qty) && item.qty >= 1) {
      const normalizedQty = Math.floor(item.qty);
      if (normalizedQty >= 1) clean.qty = normalizedQty;
    }
  }

  return clean;
}

export function sanitizeReadyForFirestore(state: ReadyState): ReadyState {
  return {
    items: state.items.map(sanitizeReadyItem),
    prepCategories: state.prepCategories.filter((c) => typeof c === 'string' && c.trim().length > 0),
    packCategories: state.packCategories.filter((c) => typeof c === 'string' && c.trim().length > 0),
  };
}

export function normalizeReadyState(raw: unknown): ReadyState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.items)) return null;

  const items: ReadyItem[] = [];
  for (const entry of obj.items) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    const title = typeof e.title === 'string' ? e.title.trim() : '';
    const id = typeof e.id === 'string' ? e.id.trim() : '';
    if (!id || !title) continue;
    const kind: ReadyKind = e.kind === 'pack' ? 'pack' : 'prep';
    const category =
      typeof e.category === 'string' && e.category.trim()
        ? e.category.trim()
        : kind === 'prep'
          ? DEFAULT_PREP_CATEGORIES[0]
          : DEFAULT_PACK_CATEGORIES[0];

    items.push(
      sanitizeReadyItem({
        id,
        kind,
        title,
        category,
        done: !!e.done,
        note: typeof e.note === 'string' ? e.note : '',
        createdAt: typeof e.createdAt === 'number' ? e.createdAt : Date.now(),
        stage: e.stage as PrepStage | undefined,
        important: typeof e.important === 'boolean' ? e.important : undefined,
        qty: typeof e.qty === 'number' ? e.qty : undefined,
        bag: e.bag as BagType | undefined,
      }),
    );
  }

  const normalizeCats = (arr: unknown, fallback: string[]) => {
    if (!Array.isArray(arr)) return [...fallback];
    const filtered = arr
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .map((x) => x.trim());
    return filtered.length > 0 ? Array.from(new Set(filtered)) : [...fallback];
  };

  return {
    items,
    prepCategories: normalizeCats(obj.prepCategories, DEFAULT_PREP_CATEGORIES),
    packCategories: normalizeCats(obj.packCategories, DEFAULT_PACK_CATEGORIES),
  };
}
