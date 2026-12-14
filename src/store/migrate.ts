import { doc, getDoc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { KO, createSeedPersonal, createSeedShared } from '../data/seed';
import { createSeedReady } from '../data/readySeed';
import type { AppState, PersonalState, SharedState } from '../types';
import { isValidState, normalizeLegacyState } from './reducer';
import { sanitizeReadyForFirestore } from './ready';

export const LOCAL_KEY = 'busan-arcade-v1';
export const TRIP_ID = 'main';

/** 舊存檔補上韓文搜尋詞（只補沒有 ko 的項目） */
export const fillKo = (s: AppState): AppState => ({
  ...s,
  levels: s.levels.map((l) => ({
    ...l,
    tasks: l.tasks.map((t) => (t.ko || !KO[t.place] ? t : { ...t, ko: KO[t.place] })),
  })),
  wishes: s.wishes.map((x) => (x.ko || !KO[x.mapQuery] ? x : { ...x, ko: KO[x.mapQuery] })),
});

export const readLocalLegacy = (): AppState | null => {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidState(parsed)) return null;
    return fillKo(normalizeLegacyState(parsed));
  } catch {
    return null;
  }
};

export async function ensureTripInitialized(isOwner: boolean): Promise<'ready' | 'created' | 'missing'> {
  const tripRef = doc(db, 'trips', TRIP_ID);
  const snap = await getDoc(tripRef);
  if (snap.exists()) return 'ready';
  if (!isOwner) return 'missing';

  const legacy = readLocalLegacy();
  const shared: SharedState = legacy ? { trip: legacy.trip, levels: legacy.levels } : createSeedShared();
  const batch = writeBatch(db);
  batch.set(tripRef, { ...shared.trip, codeVersion: 0, updatedAt: Date.now() });
  for (const l of shared.levels) {
    batch.set(doc(db, 'trips', TRIP_ID, 'levels', l.id), { ...l, rev: 1 });
  }
  await batch.commit();
  return 'created';
}

export async function ensurePersonalInitialized(uid: string): Promise<void> {
  const profileRef = doc(db, 'users', uid, 'profile', 'main');
  const snap = await getDoc(profileRef);
  if (snap.exists()) return;

  const legacy = readLocalLegacy();
  const personal: PersonalState = legacy
    ? { wishes: legacy.wishes, categories: legacy.categories, done: legacy.done }
    : createSeedPersonal();

  const batch = writeBatch(db);
  batch.set(profileRef, {
    wishes: personal.wishes,
    categories: personal.categories,
    migratedAt: Date.now(),
  });
  batch.set(doc(db, 'users', uid, 'progress', 'main'), {
    done: personal.done,
    updatedAt: Date.now(),
  });
  await batch.commit();
}

export async function ensureReadyInitialized(uid: string): Promise<void> {
  const readyRef = doc(db, 'users', uid, 'ready', 'main');
  const snap = await getDoc(readyRef);
  if (snap.exists()) return;
  await setDoc(readyRef, {
    ...sanitizeReadyForFirestore(createSeedReady()),
    updatedAt: Date.now(),
  });
}
