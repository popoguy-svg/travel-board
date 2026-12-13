import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { OWNER_EMAILS } from '../firebase';
import { useAuth } from '../auth/AuthProvider';
import { createSeedPersonal, createSeedShared, DEFAULT_CATEGORIES } from '../data/seed';
import type {
  AppState,
  CoinSettings,
  Expense,
  HistoryEntry,
  Level,
  PersonalState,
  SharedState,
  TripInfo,
} from '../types';
import {
  isSharedAction,
  normalizeLegacyState,
  personalReducer,
  uid as makeUid,
  type Action,
  type PersonalAction,
} from './reducer';
import { DEFAULT_COIN_SETTINGS, safeRate } from './coin';
import {
  applySharedAction,
  coinSettingsDocRef,
  deleteExpenseDoc,
  editorDocRef,
  expensesColRef,
  historyColRef,
  levelsColRef,
  overwriteSharedTrip,
  profileDocRef,
  progressDocRef,
  restoreHistoryEntry,
  saveCoinSettingsDoc,
  saveExpense,
  savePersonalDone,
  savePersonalProfile,
  tripDocRef,
  unlockEditCode,
  updateEditCode,
} from './cloud';
import { ensurePersonalInitialized, ensureTripInitialized, fillKo } from './migrate';

export type SyncStatus = 'synced' | 'syncing' | 'offline';

interface StoreCtx {
  state: AppState;
  loading: boolean;
  tripMissing: boolean;
  isOwner: boolean;
  canEdit: boolean;
  hasEditCode: boolean;
  syncStatus: SyncStatus;
  history: HistoryEntry[];
  expenses: Expense[];
  coinSettings: CoinSettings;
  error: string | null;
  dispatch: (a: Action) => void;
  unlockEdit: (code: string) => Promise<{ ok: boolean; reason?: string }>;
  setEditCode: (code: string) => Promise<void>;
  undoHistory: (entry: HistoryEntry) => Promise<void>;
  importData: (data: AppState) => Promise<void>;
  resetTrip: () => Promise<void>;
  addExpense: (draft: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  updateExpense: (id: string, patch: Partial<Expense>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  toggleExpenseSettled: (id: string) => Promise<void>;
  updateCoinSettings: (patch: Partial<CoinSettings>) => Promise<void>;
  addExpenseCategory: (name: string) => Promise<void>;
}

const Ctx = createContext<StoreCtx | null>(null);

const EMPTY_PERSONAL: PersonalState = {
  wishes: [],
  categories: DEFAULT_CATEGORIES,
  done: {},
};

const EMPTY_TRIP: TripInfo = {
  title: '',
  dateRange: '',
  hotels: [],
  flightOut: '',
  flightBack: '',
  transport: [],
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [trip, setTrip] = useState<TripInfo | null>(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const [personal, setPersonal] = useState<PersonalState>(EMPTY_PERSONAL);
  const [codeVersion, setCodeVersion] = useState(0);
  const [editorCodeVersion, setEditorCodeVersion] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [coinSettings, setCoinSettings] = useState<CoinSettings>(DEFAULT_COIN_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [tripMissing, setTripMissing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced',
  );
  const [error, setError] = useState<string | null>(null);

  const personalRef = useRef(personal);
  personalRef.current = personal;
  const levelsRef = useRef(levels);
  levelsRef.current = levels;
  const expensesRef = useRef(expenses);
  expensesRef.current = expenses;
  const coinSettingsRef = useRef(coinSettings);
  coinSettingsRef.current = coinSettings;

  const isOwner = !!(
    user?.email &&
    user.emailVerified &&
    OWNER_EMAILS.includes(user.email)
  );
  const hasEditCode = codeVersion > 0;
  const canEdit = isOwner || (codeVersion > 0 && editorCodeVersion === codeVersion);

  useEffect(() => {
    const onOnline = () => setSyncStatus('synced');
    const onOffline = () => setSyncStatus('offline');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    const unsubs: (() => void)[] = [];
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const [tripStatus] = await Promise.all([
          ensureTripInitialized(isOwner),
          ensurePersonalInitialized(user.uid),
        ]);
        if (!alive) return;
        if (tripStatus === 'missing') setTripMissing(true);

        const actorReady = {
          trip: false,
          levels: false,
          profile: false,
          progress: false,
        };
        const checkDone = () => {
          if (actorReady.trip && actorReady.levels && actorReady.profile && actorReady.progress) {
            setLoading(false);
          }
        };

        unsubs.push(
          onSnapshot(
            tripDocRef(),
            (snap) => {
              if (!snap.exists()) {
                setTrip(null);
                setTripMissing(true);
              } else {
                const d = snap.data();
                setTrip({
                  title: String(d.title ?? ''),
                  dateRange: String(d.dateRange ?? ''),
                  hotels: Array.isArray(d.hotels) ? d.hotels : [],
                  flightOut: String(d.flightOut ?? ''),
                  flightBack: String(d.flightBack ?? ''),
                  transport: Array.isArray(d.transport) ? d.transport : [],
                });
                setCodeVersion(typeof d.codeVersion === 'number' ? d.codeVersion : 0);
                setTripMissing(false);
              }
              if (snap.metadata.hasPendingWrites) setSyncStatus('syncing');
              else if (navigator.onLine) setSyncStatus('synced');
              actorReady.trip = true;
              checkDone();
            },
            (e) => setError(e.message),
          ),
        );

        unsubs.push(
          onSnapshot(
            query(levelsColRef(), orderBy('day', 'asc')),
            (snap) => {
              setLevels(snap.docs.map((d) => ({ ...(d.data() as Level), id: d.id })));
              actorReady.levels = true;
              checkDone();
            },
            (e) => setError(e.message),
          ),
        );

        unsubs.push(
          onSnapshot(
            profileDocRef(user.uid),
            (snap) => {
              if (snap.exists()) {
                const d = snap.data();
                setPersonal((prev) => ({
                  ...prev,
                  wishes: Array.isArray(d.wishes) ? d.wishes : [],
                  categories: Array.isArray(d.categories) ? d.categories : DEFAULT_CATEGORIES,
                }));
              }
              actorReady.profile = true;
              checkDone();
            },
            (e) => setError(e.message),
          ),
        );

        unsubs.push(
          onSnapshot(
            progressDocRef(user.uid),
            (snap) => {
              if (snap.exists()) {
                const d = snap.data();
                setPersonal((prev) => ({ ...prev, done: d.done ?? {} }));
              }
              actorReady.progress = true;
              checkDone();
            },
            (e) => setError(e.message),
          ),
        );

        unsubs.push(
          onSnapshot(editorDocRef(user.uid), (snap) => {
            if (snap.exists()) {
              const d = snap.data();
              setEditorCodeVersion(typeof d.codeVersion === 'number' ? d.codeVersion : null);
            } else {
              setEditorCodeVersion(null);
            }
          }),
        );

        unsubs.push(
          onSnapshot(
            query(historyColRef(), orderBy('ts', 'desc'), limit(30)),
            (snap) => {
              setHistory(snap.docs.map((d) => ({ ...(d.data() as Omit<HistoryEntry, 'id'>), id: d.id })));
            },
          ),
        );

        unsubs.push(
          onSnapshot(
            query(expensesColRef(user.uid), orderBy('createdAt', 'desc')),
            (snap) => {
              setExpenses(snap.docs.map((d) => ({ ...(d.data() as Omit<Expense, 'id'>), id: d.id })));
            },
            (e) => setError(e.message),
          ),
        );

        unsubs.push(
          onSnapshot(
            coinSettingsDocRef(user.uid),
            (snap) => {
              if (snap.exists()) {
                const d = snap.data();
                setCoinSettings({
                  krwPerTwd: typeof d.krwPerTwd === 'number' ? safeRate(d.krwPerTwd) : DEFAULT_COIN_SETTINGS.krwPerTwd,
                  budgetTwd: typeof d.budgetTwd === 'number' && d.budgetTwd > 0 ? d.budgetTwd : null,
                  categories:
                    Array.isArray(d.categories) && d.categories.length > 0
                      ? d.categories
                      : DEFAULT_COIN_SETTINGS.categories,
                });
              } else {
                setCoinSettings(DEFAULT_COIN_SETTINGS);
              }
            },
            (e) => setError(e.message),
          ),
        );
      } catch (e) {
        if (alive) {
          setError((e as Error).message);
          setLoading(false);
        }
      }
    })();

    return () => {
      alive = false;
      unsubs.forEach((u) => u());
    };
  }, [user?.uid, isOwner]);

  const actor = useMemo(
    () => ({
      uid: user?.uid ?? '',
      name: user?.displayName || user?.email || '旅伴',
    }),
    [user?.uid, user?.displayName, user?.email],
  );

  const runPersonal = useCallback(
    (a: PersonalAction) => {
      if (!user) return;
      const next = personalReducer(personalRef.current, a);
      personalRef.current = next;
      setPersonal(next);
      setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
      const task =
        a.type === 'toggleTask'
          ? savePersonalDone(user.uid, next.done)
          : savePersonalProfile(user.uid, next.wishes, next.categories);
      task
        .then(() => {
          if (navigator.onLine) setSyncStatus('synced');
        })
        .catch((e) => alert(`儲存失敗：${(e as Error).message}`));
    },
    [user],
  );

  const dispatch = useCallback(
    (a: Action) => {
      if (!user) return;
      if (a.type === 'import' || a.type === 'reset') return;

      if (a.type === 'scheduleWish') {
        if (!canEdit) {
          alert('目前為唯讀模式，請先點右上角「⋯ → 輸入編輯密碼」解鎖行程編輯權限');
          return;
        }
        const w = personalRef.current.wishes.find((x) => x.id === a.wishId);
        if (!w) return;
        setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
        applySharedAction(
          { type: 'scheduleWishTask', levelId: a.levelId, time: a.time, wish: w },
          actor,
          levelsRef.current,
        )
          .then(() => navigator.onLine && setSyncStatus('synced'))
          .catch((e) => alert(`排入失敗（可能是密碼已更新或權限不足）：${(e as Error).message}`));
        return;
      }

      if (isSharedAction(a)) {
        if (!canEdit) {
          alert('目前為唯讀模式，請先點右上角「⋯ → 輸入編輯密碼」解鎖行程編輯權限');
          return;
        }
        setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
        applySharedAction(a, actor, levelsRef.current)
          .then(() => navigator.onLine && setSyncStatus('synced'))
          .catch((e) => alert(`儲存失敗（可能是密碼已更新或網路問題）：${(e as Error).message}`));
        return;
      }

      runPersonal(a);
    },
    [user, canEdit, actor, runPersonal],
  );

  const unlockEdit = useCallback(
    async (code: string) => {
      if (!user) return { ok: false, reason: '尚未登入' };
      if (!hasEditCode) return { ok: false, reason: '主辦人尚未設定編輯密碼' };
      try {
        await unlockEditCode(user.uid, code, codeVersion);
        return { ok: true };
      } catch (e) {
        const c = (e as { code?: string }).code;
        if (c === 'permission-denied') return { ok: false, reason: '編輯密碼不正確' };
        return { ok: false, reason: (e as Error).message };
      }
    },
    [user, hasEditCode, codeVersion],
  );

  const setEditCode = useCallback(
    async (code: string) => {
      if (!isOwner) throw new Error('僅主辦人可設定密碼');
      await updateEditCode(code, codeVersion + 1);
    },
    [isOwner, codeVersion],
  );

  const undoHistory = useCallback(
    async (entry: HistoryEntry) => {
      if (!canEdit) {
        alert('需要編輯權限才能復原');
        return;
      }
      await restoreHistoryEntry(entry, actor);
    },
    [canEdit, actor],
  );

  const importData = useCallback(
    async (raw: AppState) => {
      if (!user) return;
      const norm = fillKo(normalizeLegacyState(raw));
      if (isOwner) {
        const shared: SharedState = { trip: norm.trip, levels: norm.levels };
        await overwriteSharedTrip(shared, actor, '匯入 JSON 覆蓋行程');
      }
      const nextPersonal: PersonalState = {
        wishes: norm.wishes,
        categories: norm.categories ?? DEFAULT_CATEGORIES,
        done: norm.done,
      };
      personalRef.current = nextPersonal;
      setPersonal(nextPersonal);
      await Promise.all([
        savePersonalProfile(user.uid, nextPersonal.wishes, nextPersonal.categories),
        savePersonalDone(user.uid, nextPersonal.done),
      ]);
    },
    [user, isOwner, actor],
  );

  const resetTrip = useCallback(async () => {
    if (!user || !isOwner) return;
    const shared = createSeedShared();
    const pers = createSeedPersonal();
    await overwriteSharedTrip(shared, actor, '重設行程為預設資料');
    personalRef.current = pers;
    setPersonal(pers);
    await Promise.all([
      savePersonalProfile(user.uid, pers.wishes, pers.categories),
      savePersonalDone(user.uid, pers.done),
    ]);
  }, [user, isOwner, actor]);

  const addExpense = useCallback(
    async (draft: Omit<Expense, 'id' | 'createdAt'>) => {
      if (!user) return;
      const item: Expense = { ...draft, id: makeUid('e'), createdAt: Date.now() };
      setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
      await saveExpense(user.uid, item);
      if (navigator.onLine) setSyncStatus('synced');
    },
    [user],
  );

  const updateExpense = useCallback(
    async (id: string, patch: Partial<Expense>) => {
      if (!user) return;
      const prev = expensesRef.current.find((x) => x.id === id);
      if (!prev) return;
      const next: Expense = { ...prev, ...patch, id: prev.id, createdAt: prev.createdAt };
      setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
      await saveExpense(user.uid, next);
      if (navigator.onLine) setSyncStatus('synced');
    },
    [user],
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      if (!user) return;
      setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
      await deleteExpenseDoc(user.uid, id);
      if (navigator.onLine) setSyncStatus('synced');
    },
    [user],
  );

  const toggleExpenseSettled = useCallback(
    async (id: string) => {
      if (!user) return;
      const prev = expensesRef.current.find((x) => x.id === id);
      if (!prev) return;
      await updateExpense(id, { settled: !prev.settled });
    },
    [user, updateExpense],
  );

  const updateCoinSettings = useCallback(
    async (patch: Partial<CoinSettings>) => {
      if (!user) return;
      const cur = coinSettingsRef.current;
      const next: CoinSettings = {
        krwPerTwd: patch.krwPerTwd !== undefined ? safeRate(patch.krwPerTwd) : cur.krwPerTwd,
        budgetTwd: patch.budgetTwd !== undefined ? patch.budgetTwd : cur.budgetTwd,
        categories: patch.categories ?? cur.categories,
      };
      coinSettingsRef.current = next;
      setCoinSettings(next);
      setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
      await saveCoinSettingsDoc(user.uid, next);
      if (navigator.onLine) setSyncStatus('synced');
    },
    [user],
  );

  const addExpenseCategory = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const cur = coinSettingsRef.current;
      if (cur.categories.includes(trimmed)) return;
      await updateCoinSettings({ categories: [...cur.categories, trimmed] });
    },
    [updateCoinSettings],
  );

  const state: AppState = useMemo(
    () => ({
      version: 1,
      trip: trip ?? EMPTY_TRIP,
      levels,
      wishes: personal.wishes,
      categories: personal.categories,
      done: personal.done,
    }),
    [trip, levels, personal],
  );

  return (
    <Ctx.Provider
      value={{
        state,
        loading,
        tripMissing,
        isOwner,
        canEdit,
        hasEditCode,
        syncStatus,
        history,
        expenses,
        coinSettings,
        error,
        dispatch,
        unlockEdit,
        setEditCode,
        undoHistory,
        importData,
        resetTrip,
        addExpense,
        updateExpense,
        deleteExpense,
        toggleExpenseSettled,
        updateCoinSettings,
        addExpenseCategory,
      }}
    >
      {children}
    </Ctx.Provider>
  );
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
