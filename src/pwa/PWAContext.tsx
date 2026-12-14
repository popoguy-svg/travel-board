import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const BANNER_DISMISSED_KEY = 'busan-arcade-pwa-banner-dismissed';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isTouchMac = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return /iphone|ipad|ipod/.test(ua) || isTouchMac;
}

function readBannerDismissed(): boolean {
  try {
    return localStorage.getItem(BANNER_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

interface PWAContextValue {
  isOnline: boolean;
  isInstalled: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  canShowInstallBanner: boolean;
  canShowInstallAction: boolean;
  showIOSGuide: boolean;
  needRefresh: boolean;
  install: () => Promise<boolean>;
  openInstallFlow: () => Promise<void>;
  closeIOSGuide: () => void;
  dismissBanner: () => void;
  applyUpdate: () => Promise<void>;
  dismissUpdate: () => void;
}

const PWACtx = createContext<PWAContextValue | null>(null);

export function PWAProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(detectStandalone);
  const [isIOS] = useState<boolean>(detectIOS);
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(readBannerDismissed);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkForUpdate = () => {
        if (document.visibilityState === 'visible' && navigator.onLine) {
          registration.update().catch(() => {});
        }
      };
      document.addEventListener('visibilitychange', checkForUpdate);
    },
  });

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const media = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = () => setIsInstalled(detectStandalone());
    media.addEventListener('change', onDisplayModeChange);

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIOSGuide(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      media.removeEventListener('change', onDisplayModeChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const openInstallFlow = useCallback(async () => {
    if (isInstalled) return;
    if (deferredPrompt) {
      await install();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  }, [isInstalled, deferredPrompt, isIOS, install]);

  const closeIOSGuide = useCallback(() => setShowIOSGuide(false), []);

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true);
    try {
      localStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const applyUpdate = useCallback(async () => {
    await updateServiceWorker(true);
  }, [updateServiceWorker]);

  const dismissUpdate = useCallback(() => {
    setNeedRefresh(false);
  }, [setNeedRefresh]);

  const isInstallable = !!deferredPrompt;
  const canShowInstallAction = !isInstalled && (isInstallable || isIOS);
  const canShowInstallBanner = canShowInstallAction && !bannerDismissed;

  return (
    <PWACtx.Provider
      value={{
        isOnline,
        isInstalled,
        isInstallable,
        isIOS,
        canShowInstallBanner,
        canShowInstallAction,
        showIOSGuide,
        needRefresh,
        install,
        openInstallFlow,
        closeIOSGuide,
        dismissBanner,
        applyUpdate,
        dismissUpdate,
      }}
    >
      {children}
    </PWACtx.Provider>
  );
}

export function usePWA() {
  const ctx = useContext(PWACtx);
  if (!ctx) throw new Error('PWAProvider missing');
  return ctx;
}
