import { useLayoutEffect, useRef, useState } from 'react';
import ScrollTopButton from './components/ScrollTopButton';
import { exportJson, useStore } from './store/store';
import { isValidState } from './store/reducer';
import LevelPage from './components/level/LevelPage';
import WishPage from './components/wish/WishPage';

type Tab = 'level' | 'wish';

const TABS: { id: Tab | 'coin' | 'ready'; en: string; zh: string; icon: string; color: string; soon?: boolean }[] = [
  { id: 'level', en: 'LEVEL', zh: '行程', icon: '🗺', color: 'var(--sky)' },
  { id: 'wish', en: 'WISH', zh: '願望', icon: '💖', color: 'var(--pink)' },
  { id: 'coin', en: 'COIN', zh: '金幣', icon: '🪙', color: 'var(--cream-deep)', soon: true },
  { id: 'ready', en: 'READY', zh: '準備', icon: '✔', color: 'var(--purple)', soon: true },
];

export default function App() {
  const { state, dispatch } = useStore();
  const [tab, setTab] = useState<Tab>('level');
  const [menu, setMenu] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const scrollPos = useRef<Record<Tab, number>>({ level: 0, wish: 0 });
  const prevTab = useRef<Tab>('level');

  const switchTab = (next: Tab) => {
    if (next === tab) return;
    scrollPos.current[tab] = window.scrollY;
    prevTab.current = tab;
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
      if (confirm('匯入會覆蓋目前資料，確定？')) dispatch({ type: 'import', state: data });
    } catch {
      alert('JSON 格式不正確');
    }
    if (file.current) file.current.value = '';
    setMenu(false);
  };

  return (
    <div className="shell">
      <header className="topbar">
        <button className="round-btn" aria-label="PRESS START" title="PRESS START" onClick={() => switchTab('level')}>★</button>
        <h1>
          BUSAN × GYEONGJU
          <br />
          TRAVEL ARCADE
          <small>{tab === 'level' ? 'PRESS START · 行程關卡' : 'WISHLIST · 願望清單'}</small>
        </h1>
        <button className="round-btn" aria-label="選單" onClick={() => setMenu((m) => !m)}>⋯</button>
      </header>
      {menu && (
        <div className="menu-pop">
          <button className="btn sm" onClick={() => { exportJson(state); setMenu(false); }}>⬇ 匯出 JSON</button>
          <button className="btn sm" onClick={() => file.current?.click()}>⬆ 匯入 JSON</button>
          <button
            className="btn sm danger"
            onClick={() => {
              if (confirm('重設會清除所有修改並還原初始資料，確定？')) dispatch({ type: 'reset' });
              setMenu(false);
            }}
          >
            ↺ 重設資料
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
    </div>
  );
}
