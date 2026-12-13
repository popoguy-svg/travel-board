import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, type Auth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
};

export const firebaseConfigured = !!(cfg.apiKey && cfg.projectId && cfg.appId);

const app = firebaseConfigured ? initializeApp(cfg) : undefined;

// 未設定時不會被使用（Root 會先擋下並顯示設定提示）
export const auth = (app ? getAuth(app) : undefined) as unknown as Auth;
export const db = (app
  ? initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true,
    })
  : undefined) as unknown as Firestore;
export const googleProvider = new GoogleAuthProvider();

/** 僅作 UI 顯示用；真正的權限由 firestore.rules 決定 */
export const OWNER_EMAILS = ['popoguy@gmail.com', 'piinpyng@gmail.com'];
