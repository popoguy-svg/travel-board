import { useLayoutEffect, useRef, useState } from 'react';
import { firebaseConfigured } from './firebase';
import { useAuth } from './auth/AuthProvider';
import { StoreProvider, exportJson, useStore } from './store/store';
import { isValidState } from './store/reducer';
import ScrollTopButton from './components/ScrollTopButton';
import LevelPage from './components/level/LevelPage';
import WishPage from './components/wish/WishPage';
import CoinPage from './components/coin/CoinPage';
import ReadyPage from './components/ready/ReadyPage';
import LoginScreen, { FirebaseSetupScreen } from './components/LoginScreen';
import { SetEditCodeDialog, UnlockEditDialog } from './components/EditCodeDialog';
import HistoryDialog from './components/HistoryDialog';
import { WinCard } from './components/ui';
import { PWAProvider } from './pwa/PWAContext';
import {
  IOSInstallModal,
  OfflineIndicator,
  PWAInstallBanner,
  PWAInstallButton,
  PWAUpdateBanner,
} from './components/PWAControls';

type Tab = 'level' | 'wish' | 'coin' | 'ready';

const TABS: { id: Tab; en: string; zh: string; icon: string; color: string; soon?: boolean }[] = [
  { id: 'level', en: 'LEVEL', zh: '行程', icon: '🗺', color: 'var(--sky)' },
  { id: 'wish', en: 'WISH', zh: '願望', icon: '💖', color: 'var(--pink)' },
  { id: 'coin', en: 'COIN', zh: '金幣', icon: '🪙', color: 'var(--cream-deep)' },
  { id: 'ready', en: 'READY', zh: '準備', icon: '✔', color: 'var(--purple)' },
];

function MainShell() {
  const { user, logout } = useAuth();
  const {
    state,
    loading,
    tripMissing,
    isOwner,
    canEdit,
    hasEditCode,
    syncStatus,
    history,
    ready,
    error,
    importData,
    resetTrip,
  } = useStore();

  const [tab, setTab] = useState<Tab>('level');
  const [menu, setMenu] = useState(false);
  const [unlockDlg, setUnlockDlg] = useState(false);
  const [setCodeDlg, setSetCodeDlg] = useState(false);
  const [historyDlg, setHistoryDlg] = useState(false);

  const file = useRef<HTMLInputElement>(null);
  const scrollPos = useRef<Record<Tab, number>>({ level: 0, wish: 0, coin: 0, ready: 0 });

  const switchTab = (next: Tab) => {
    if (next === tab) return;
    scrollPos.current[tab] = window.scrollY;
    setTab(next);
  };

  useLayoutEffect(() => {
    window.scrollTo(0, scrollPos.current[tab]);
  }, [tab]);

  const onImport = async (f?: File) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!isValidState(data)) throw new Error('bad');
      if (confirm('匯入會覆蓋雲端共用行程與你的個人願望，確定？')) {
        await importData(data);
      }
    } catch {
      alert('JSON 格式不正確或寫入失敗');
    }
    if (file.current) file.current.value = '';
    setMenu(false);
  };

  if (loading) {
    return (
      <div className="shell login-shell">
        <WinCard title="LOADING..." color="blue">
          <p className="dot" style={{ textAlign: 'center', margin: '18px 0' }}>讀取雲端行程資料中…</p>
        </WinCard>
      </div>
    );
  }

  if (error) {
    return (
      <div className="shell login-shell">
        <WinCard title="ERROR" color="pink">
          <p style={{ fontSize: 14 }}>讀取雲端資料發生錯誤：{error}</p>
          <div className="row">
            <button className="btn" onClick={() => location.reload()}>重新整理</button>
            <button className="btn danger" onClick={logout}>登出</button>
          </div>
        </WinCard>
      </div>
    );
  }

  if (tripMissing) {
    return (
      <div className="shell login-shell">
        <WinCard title="STANDBY" sub="尚未初始化" color="blue">
          <h3 className="dot" style={{ marginTop: 0 }}>主辦人尚未建立行程資料</h3>
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>
            請先請主辦人（popoguy 或 piinpyng）登入一次完成初始化，之後你就能即時看到共用行程。
          </p>
          <div className="row">
            <button className="btn sky" onClick={() => location.reload()}>重新檢查</button>
            <button className="btn" onClick={logout}>登出（{user?.email}）</button>
          </div>
        </WinCard>
      </div>
    );
  }

  const roleBadge = isOwner ? '👑 主辦人' : canEdit ? '✎ 可編輯' : '🔒 唯讀';
  const syncBadge =
    syncStatus === 'offline' ? '☁ 離線快取' : syncStatus === 'syncing' ? '↻ 同步中' : '● 已同步';

  return (
    <div className="shell">
      <header className="topbar">
        <button className="round-btn" aria-label="PRESS START" title="PRESS START" onClick={() => switchTab('level')}>★</button>
        <h1>
          BUSAN × GYEONGJU
          <br />
          TRAVEL ARCADE
          <small>
            {tab === 'level'
              ? 'PRESS START · 行程關卡'
              : tab === 'wish'
                ? 'WISHLIST · 願望清單'
                : tab === 'coin'
                  ? 'COIN LOG · 個人記帳'
                  : 'PRE-FLIGHT · 行前與行李'}
          </small>
        </h1>
        <button className="round-btn" aria-label="選單" onClick={() => setMenu((m) => !m)}>⋯</button>
      </header>

      <div className="status-strip">
        <button
          className={`badge ${canEdit ? 'ok' : 'lock'}`}
          onClick={() => (!canEdit ? setUnlockDlg(true) : isOwner && setSetCodeDlg(true))}
          title={!canEdit ? '點擊輸入編輯密碼' : isOwner ? '點擊管理編輯密碼' : '已取得編輯權限'}
        >
          {roleBadge}{!canEdit ? '（點此解鎖）' : ''}
        </button>
        <span className={`badge ${syncStatus}`}>{syncBadge}</span>
      </div>

      <PWAUpdateBanner />
      <PWAInstallBanner />

      {isOwner && !hasEditCode && (
        <div className="hint-bar" style={{ marginBottom: 12 }}>
          <span>👑 你是主辦人，尚未設定「編輯密碼」（團員目前只能看、不能改）。</span>
          <button className="btn sm pink" style={{ marginLeft: 8 }} onClick={() => setSetCodeDlg(true)}>
            設定密碼
          </button>
        </div>
      )}

      {menu && (
        <div className="menu-pop">
          <div className="menu-user">
            <b>{user?.displayName || '旅伴'}</b>
            <small>{user?.email}</small>
          </div>
          <PWAInstallButton className="btn sm sky" onClickAfter={() => setMenu(false)} />
          {!canEdit && (
            <button className="btn sm mint" onClick={() => { setUnlockDlg(true); setMenu(false); }}>
              🔑 輸入編輯密碼
            </button>
          )}
          {isOwner && (
            <button className="btn sm yellow" onClick={() => { setSetCodeDlg(true); setMenu(false); }}>
              🔐 {hasEditCode ? '更改編輯密碼' : '設定編輯密碼'}
            </button>
          )}
          <button className="btn sm" onClick={() => { setHistoryDlg(true); setMenu(false); }}>
            📜 修改紀錄（{history.length}）
          </button>
          <button className="btn sm" onClick={() => { exportJson(state, ready); setMenu(false); }}>
            ⬇ 匯出 JSON
          </button>
          {isOwner && (
            <>
              <button className="btn sm" onClick={() => file.current?.click()}>
                ⬆ 匯入 JSON
              </button>
              <button
                className="btn sm danger"
                onClick={() => {
                  if (confirm('重設會覆蓋雲端共用行程與你的個人願望為初始資料，確定？')) {
                    resetTrip().catch((e) => alert(`重設失敗：${(e as Error).message}`));
                  }
                  setMenu(false);
                }}
              >
                ↺ 重設行程
              </button>
            </>
          )}
          <button className="btn sm" onClick={() => { setMenu(false); logout(); }}>
            🚪 登出
          </button>
        </div>
      )}
      <input ref={file} type="file" accept="application/json" hidden onChange={(e) => onImport(e.target.files?.[0])} />

      <main>
        <div hidden={tab !== 'level'}>
          <LevelPage />
        </div>
        <div hidden={tab !== 'wish'}>
          <WishPage />
        </div>
        <div hidden={tab !== 'coin'}>
          <CoinPage />
        </div>
        <div hidden={tab !== 'ready'}>
          <ReadyPage />
        </div>
      </main>
      <ScrollTopButton />

      <nav className="nav">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'on' : ''}
            disabled={t.soon}
            onClick={() => !t.soon && switchTab(t.id as Tab)}
            aria-label={t.en}
          >
            <span className="ic" style={{ background: t.color }}>{t.icon}</span>
            <span className="px">{t.en}</span>
            <b>{t.soon ? <span className="soon px">SOON</span> : t.zh}</b>
          </button>
        ))}
      </nav>

      {unlockDlg && <UnlockEditDialog onClose={() => setUnlockDlg(false)} />}
      {setCodeDlg && <SetEditCodeDialog onClose={() => setSetCodeDlg(false)} />}
      {historyDlg && <HistoryDialog onClose={() => setHistoryDlg(false)} />}
    </div>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  if (!firebaseConfigured) return <FirebaseSetupScreen />;
  if (loading) {
    return (
      <div className="shell login-shell">
        <WinCard title="BOOTING..." color="blue">
          <p className="dot" style={{ textAlign: 'center', margin: '18px 0' }}>檢查登入狀態中…</p>
        </WinCard>
      </div>
    );
  }
  if (!user) return <LoginScreen />;

  return (
    <StoreProvider>
      <MainShell />
    </StoreProvider>
  );
}

export default function App() {
  return (
    <PWAProvider>
      <AppContent />
      <OfflineIndicator />
      <IOSInstallModal />
    </PWAProvider>
  );
}
