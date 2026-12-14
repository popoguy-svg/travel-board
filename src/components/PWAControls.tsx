import { usePWA } from '../pwa/PWAContext';
import { Modal } from './ui';

export function PWAInstallBanner({ compact = false }: { compact?: boolean }) {
  const { canShowInstallBanner, isInstallable, isIOS, openInstallFlow, dismissBanner } = usePWA();

  if (!canShowInstallBanner) return null;

  return (
    <div className={`pwa-banner ${compact ? 'compact' : ''}`} role="region" aria-label="安裝應用程式">
      <div className="pwa-banner-text">
        <b>📲 安裝至主畫面</b>
        <small>
          {isInstallable
            ? '離線也能秒開行程、願望與記帳'
            : isIOS
              ? '使用 Safari 加入主畫面，全螢幕離線開啟'
              : ''}
        </small>
      </div>
      <div className="pwa-banner-actions">
        <button className="btn sm pink" onClick={openInstallFlow}>
          {isInstallable ? '▶ 安裝 App' : '查看步驟'}
        </button>
        <button className="btn sm" aria-label="關閉安裝提示" onClick={dismissBanner}>
          ✕
        </button>
      </div>
    </div>
  );
}

export function PWAInstallButton({
  className = 'btn sm sky',
  onClickAfter,
}: {
  className?: string;
  onClickAfter?: () => void;
}) {
  const { canShowInstallAction, isInstallable, openInstallFlow } = usePWA();

  if (!canShowInstallAction) return null;

  return (
    <button
      className={className}
      onClick={async () => {
        await openInstallFlow();
        onClickAfter?.();
      }}
    >
      {isInstallable ? '📲 安裝 App' : '📲 加到主畫面 (iOS)'}
    </button>
  );
}

export function PWAUpdateBanner() {
  const { needRefresh, applyUpdate, dismissUpdate } = usePWA();

  if (!needRefresh) return null;

  return (
    <div className="pwa-update-bar" role="status" aria-live="polite">
      <div className="pwa-banner-text">
        <b>★ 發現新版本</b>
        <small>確認手邊編輯已儲存後，點擊套用更新</small>
      </div>
      <div className="pwa-banner-actions">
        <button className="btn sm mint" onClick={applyUpdate}>
          ↻ 立即更新
        </button>
        <button className="btn sm" onClick={dismissUpdate}>
          稍後
        </button>
      </div>
    </div>
  );
}

export function OfflineIndicator() {
  const { isOnline } = usePWA();

  if (isOnline) return null;

  return (
    <div className="pwa-offline-pill" role="status" aria-live="polite">
      <span className="pwa-offline-dot" />
      <span>離線模式 · 使用本機快取資料</span>
    </div>
  );
}

export function IOSInstallModal() {
  const { showIOSGuide, closeIOSGuide } = usePWA();

  if (!showIOSGuide) return null;

  return (
    <Modal title="INSTALL ON iOS" onClose={closeIOSGuide}>
      <h3 className="dot pwa-modal-title">加入 iPhone / iPad 主畫面</h3>
      <ol className="info-list pwa-ios-steps">
        <li>
          請確認目前使用 <b>Safari</b> 開啟本頁，點擊工具列的 <b>「分享」</b>按鈕（方框加向上箭頭）。
        </li>
        <li>
          向下滑動選單，選擇 <b>「加入主畫面」</b>，再點右上角 <b>「新增」</b>即可。
        </li>
      </ol>
      <div className="hint-bar">
        完成後即可從桌面圖示以獨立視窗開啟，並支援斷網檢視已同步資料。
      </div>
      <div className="row pwa-modal-actions">
        <button className="btn pink grow" onClick={closeIOSGuide}>
          知道了
        </button>
      </div>
    </Modal>
  );
}
