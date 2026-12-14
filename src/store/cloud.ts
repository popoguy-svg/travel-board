import {
  collection,
  deleteDoc,
  doc,
  runTransaction,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import type {
  Category,
  CoinSettings,
  DoneMap,
  Expense,
  HistoryEntry,
  Level,
  ReadyState,
  SharedState,
  TripInfo,
  Wish,
} from '../types';
import { applyLevelAction, describeSharedAction, type SharedAction } from './reducer';
import { sanitizeExpenseForFirestore } from './coin';
import { sanitizeReadyForFirestore } from './ready';
import { TRIP_ID } from './migrate';

export const tripDocRef = () => doc(db, 'trips', TRIP_ID);
export const levelsColRef = () => collection(db, 'trips', TRIP_ID, 'levels');
export const levelDocRef = (id: string) => doc(db, 'trips', TRIP_ID, 'levels', id);
export const historyColRef = () => collection(db, 'trips', TRIP_ID, 'history');
export const configDocRef = () => doc(db, 'trips', TRIP_ID, 'private', 'config');
export const editorDocRef = (uid: string) => doc(db, 'trips', TRIP_ID, 'editors', uid);
export const profileDocRef = (uid: string) => doc(db, 'users', uid, 'profile', 'main');
export const progressDocRef = (uid: string) => doc(db, 'users', uid, 'progress', 'main');
export const expensesColRef = (uid: string) => collection(db, 'users', uid, 'expenses');
export const expenseDocRef = (uid: string, id: string) => doc(db, 'users', uid, 'expenses', id);
export const coinSettingsDocRef = (uid: string) => doc(db, 'users', uid, 'coin', 'settings');
export const readyDocRef = (uid: string) => doc(db, 'users', uid, 'ready', 'main');

export interface Actor {
  uid: string;
  name: string;
}

const pickTripInfo = (d: Record<string, unknown>): TripInfo => ({
  title: String(d.title ?? ''),
  dateRange: String(d.dateRange ?? ''),
  hotels: Array.isArray(d.hotels) ? d.hotels : [],
  flightOut: String(d.flightOut ?? ''),
  flightBack: String(d.flightBack ?? ''),
  transport: Array.isArray(d.transport) ? d.transport : [],
});

export async function applySharedAction(
  action: SharedAction,
  actor: Actor,
  currentLevels: Level[],
): Promise<void> {
  await runTransaction(db, async (tx) => {
    const historyRef = doc(historyColRef());
    if (action.type === 'updateTrip') {
      const snap = await tx.get(tripDocRef());
      if (!snap.exists()) throw new Error('Trip not found');
      const before = pickTripInfo(snap.data());
      const next: TripInfo = { ...before, ...action.patch };
      tx.update(tripDocRef(), { ...next, updatedAt: Date.now() });
      tx.set(historyRef, {
        ts: Date.now(),
        uid: actor.uid,
        name: actor.name,
        summary: '編輯旅程總覽',
        target: 'trip',
        before,
      });
      return;
    }

    const ref = levelDocRef(action.levelId);
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Level not found');
    const before = snap.data() as Level;
    const next = applyLevelAction(before, action);
    const summary = describeSharedAction(
      { levels: [before, ...currentLevels.filter((l) => l.id !== before.id)] },
      action,
    );
    tx.set(ref, { ...next, rev: (before.rev ?? 0) + 1 });
    tx.set(historyRef, {
      ts: Date.now(),
      uid: actor.uid,
      name: actor.name,
      summary,
      target: 'level',
      levelId: action.levelId,
      before,
    });
  });
}

export async function restoreHistoryEntry(entry: HistoryEntry, actor: Actor): Promise<void> {
  await runTransaction(db, async (tx) => {
    const historyRef = doc(historyColRef());
    if (entry.target === 'trip') {
      const snap = await tx.get(tripDocRef());
      if (!snap.exists()) throw new Error('Trip not found');
      const before = pickTripInfo(snap.data());
      const restored = entry.before as TripInfo;
      tx.update(tripDocRef(), { ...restored, updatedAt: Date.now() });
      tx.set(historyRef, {
        ts: Date.now(),
        uid: actor.uid,
        name: actor.name,
        summary: `復原：${entry.summary}`,
        target: 'trip',
        before,
      });
      return;
    }

    if (!entry.levelId) return;
    const ref = levelDocRef(entry.levelId);
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Level not found');
    const before = snap.data() as Level;
    const restored = entry.before as Level;
    tx.set(ref, { ...restored, rev: (before.rev ?? 0) + 1 });
    tx.set(historyRef, {
      ts: Date.now(),
      uid: actor.uid,
      name: actor.name,
      summary: `復原：${entry.summary}`,
      target: 'level',
      levelId: entry.levelId,
      before,
    });
  });
}

export async function unlockEditCode(uid: string, code: string, codeVersion: number): Promise<void> {
  await setDoc(editorDocRef(uid), {
    code: code.trim(),
    codeVersion,
    updatedAt: Date.now(),
  });
}

export async function updateEditCode(newCode: string, nextVersion: number): Promise<void> {
  const batch = writeBatch(db);
  batch.set(configDocRef(), {
    editCode: newCode.trim(),
    codeVersion: nextVersion,
    updatedAt: Date.now(),
  });
  batch.update(tripDocRef(), {
    codeVersion: nextVersion,
    updatedAt: Date.now(),
  });
  await batch.commit();
}

export async function savePersonalProfile(uid: string, wishes: Wish[], categories: Category[]): Promise<void> {
  await setDoc(
    profileDocRef(uid),
    { wishes, categories, updatedAt: Date.now() },
    { merge: true },
  );
}

export async function savePersonalDone(uid: string, done: DoneMap): Promise<void> {
  await setDoc(progressDocRef(uid), { done, updatedAt: Date.now() });
}

export async function saveExpense(uid: string, expense: Expense): Promise<void> {
  await setDoc(expenseDocRef(uid, expense.id), sanitizeExpenseForFirestore(expense));
}

export async function deleteExpenseDoc(uid: string, id: string): Promise<void> {
  await deleteDoc(expenseDocRef(uid, id));
}

export async function saveCoinSettingsDoc(uid: string, settings: CoinSettings): Promise<void> {
  await setDoc(coinSettingsDocRef(uid), { ...settings, updatedAt: Date.now() });
}

export async function saveReadyState(uid: string, ready: ReadyState): Promise<void> {
  await setDoc(readyDocRef(uid), {
    ...sanitizeReadyForFirestore(ready),
    updatedAt: Date.now(),
  });
}

export async function overwriteSharedTrip(shared: SharedState, actor: Actor, label: string): Promise<void> {
  const batch = writeBatch(db);
  batch.set(tripDocRef(), { ...shared.trip, updatedAt: Date.now() }, { merge: true });
  for (const l of shared.levels) {
    batch.set(levelDocRef(l.id), { ...l, rev: (l.rev ?? 0) + 1 });
  }
  batch.set(doc(historyColRef()), {
    ts: Date.now(),
    uid: actor.uid,
    name: actor.name,
    summary: label,
    target: 'trip',
    before: shared.trip,
  });
  await batch.commit();
}
