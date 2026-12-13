import { useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { WinCard } from './ui';

export function FirebaseSetupScreen() {
  return (
    <div className="shell login-shell">
      <WinCard title="SETUP REQUIRED" sub="Firebase 設定" color="pink">
        <h2 className="dot" style={{ marginTop: 0 }}>尚未設定 Firebase 環境變數</h2>
        <p style={{ fontSize: 14, lineHeight: 1.6 }}>
          請先依照計畫在 Firebase Console 建立專案與 Web App，並把設定值填入專案根目錄的 <code>.env.local</code>
          （可參考 <code>.env.example</code>），再重啟開發伺服器。
        </p>
        <pre className="setup-code">
{`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...`}
        </pre>
      </WinCard>
    </div>
  );
}

export default function LoginScreen() {
  const { login } = useAuth();
  const [busy, setBusy] = useState(false);

  const onLogin = async () => {
    setBusy(true);
    try {
      await login();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="shell login-shell">
      <div className="hero" style={{ marginBottom: 18 }}>
        <div className="stars" />
        <div className="skyline" />
        <div className="lvl">INSERT COIN · PLAYER LOGIN</div>
        <h2>BUSAN × GYEONGJU<br />TRAVEL ARCADE</h2>
        <p>5 DAYS · SHARED QUESTS · PERSONAL WISHES</p>
      </div>

      <WinCard title="PRESS START" sub="旅伴登入" color="blue">
        <p style={{ marginTop: 0, fontSize: 14, lineHeight: 1.6 }}>
          登入 Google 帳號後即可：
        </p>
        <ul className="info-list" style={{ marginBottom: 14 }}>
          <li>查看共用行程與即時更新</li>
          <li>勾選屬於你自己的任務進度</li>
          <li>管理個人願望清單與未來記帳</li>
        </ul>
        <button className="btn pink" style={{ width: '100%', padding: '12px 16px' }} disabled={busy} onClick={onLogin}>
          {busy ? '連線中…' : '▶ 使用 Google 帳號登入'}
        </button>
      </WinCard>
    </div>
  );
}
