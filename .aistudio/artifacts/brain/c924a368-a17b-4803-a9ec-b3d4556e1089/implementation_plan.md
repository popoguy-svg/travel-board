# Busan × Gyeongju Travel Arcade — PWA 化實施計畫

將現有的 Y2K 街機風旅遊協作應用（`BUSAN × GYEONGJU TRAVEL ARCADE`）升級為符合標準且可離線使用的 Progressive Web App（PWA），讓旅伴在韓國釜山／慶州旅遊期間，能將應用安裝至手機主畫面、於地鐵或無網路環境順暢開啟行程與記帳資料，並在部署新版時安全地接收更新提示。

---

## User Review & Critical Decisions

> [!IMPORTANT]
> 以下四項核心架構決策已依據第一階段訪談結果確認，將作為本輪實作的唯一準則：

- **Confirmed Decision 1（離線範圍）**：採「完整 App 殼＋字體離線快取」。透過 Service Worker 預快取靜態資源，並針對 Google Fonts（`Press Start 2P`、`DotGothic16`、`Noto Sans TC`）進行長效執行期快取，搭配現有的 Firestore `persistentLocalCache`，確保已登入使用者在完全斷網時仍可正常啟動、瀏覽行程、勾選任務、檢視願望與記帳。
- **Confirmed Decision 2（安裝引導入口）**：在主畫面頂部提供「可關閉的 Y2K 街機風安裝提示列」（並支援登入畫面顯示），同時將安裝選項收納進右上角「⋯」選單中；當偵測到已處於 `standalone` 獨立視窗模式時自動隱藏；針對不支援 `beforeinstallprompt` 的 iOS Safari 提供圖文步驟彈窗引導。
- **Confirmed Decision 3（版本更新策略）**：採用 `prompt` 互動式更新策略。偵測到新版 Service Worker 就緒時，於畫面顯示街機風更新提示條，由使用者主動點擊「立即更新」才重新載入，避免在編輯行程或輸入記帳明細途中被強制重整而遺失未存表單狀態。
- **Confirmed Decision 4（圖示資產）**：依現有 Y2K 街機像素風（天空藍 `#6ec1ff`、奶油黃 `#fff3b0`、街機粉 `#ff6fae`、粗黑框 `#111`）生成向量品牌圖示（SVG）與完整規格 PNG 圖示組（`192x192`、`512x512`、具安全邊距的 `maskable 512x512`，以及 `180x180` iOS 專用圖示）。

---

## 1. Overview & Core Concept

- **What It Does**：在不更動既有商業邏輯與資料庫結構的前提下，為應用加入 Web App Manifest、Workbox Service Worker 離線快取、全套桌面圖示、PWA 安裝引導 UI，以及新版更新提示機制。
- **Target Audience / Persona**：赴韓國釜山與慶州自由行的旅伴團隊（使用 Android Chrome 或 iOS Safari），經常在機場、地鐵、地下街或跨境漫遊訊號不穩時快速開啟行程表、韓文地圖連結與記帳功能。
- **Key Value**：從「必須打開瀏覽器分頁且依賴網路載入字體與頁面」升級為「主畫面一鍵啟動、全螢幕獨立視窗、斷網秒開且資料同步狀態透明」的準原生旅遊隨身工具。

---

## 2. User Experience & Visual Design

- **Key User Flows**：
  1. **首次造訪與安裝引導**：
     - 使用者於 Android/Desktop Chrome 造訪時，若尚未安裝且未手動關閉提示，主畫面頂部（狀態列下方）會顯示一張可關閉的 Y2K 安裝提示列，提供「▶ 安裝至主畫面」按鈕觸發系統原生安裝視窗。
     - 使用者若關閉提示列，該偏好將暫存於本機，但仍可隨時從右上角「⋯」選單點擊「📲 安裝 App」再次喚起安裝流程或查看 iOS Safari 操作指南（分享按鈕 → 加入主畫面）。
     - 一旦從手機主畫面以 `standalone` 模式開啟，所有安裝提示與選單安裝項目自動隱藏。
  2. **離線啟動與雙重快取體驗**：
     - 已登入使用者於飛航模式或無網路環境從主畫面開啟 App 時，Service Worker 直接從本機快取秒速載入 HTML、JS、CSS 與已快取的像素／繁中字體；Firestore 讀取本地 IndexedDB 快取資料並將新增／修改寫入排隊，頂部狀態列顯示 `☁ 離線快取` 提示。
     - 若於未登入狀態且完全離線時嘗試首次 Google 登入，登入按鈕會明確提示需要網路連線才能完成帳號驗證，而非靜默失敗。
  3. **無痛版本更新流程**：
     - 當新版本部署至伺服器後，Service Worker 於背景下載新資源完成並進入等待狀態，畫面頂部或下方浮現街機風格更新提示條（「★ 發現新版本！點擊套用更新」），使用者可選擇立即重整套用或稍後再說。
- **Visual Identity & Theme**：
  - 延續既有 Y2K 街機視窗設計語言：保留 `--sky` (`#6ec1ff`)、 `--sky-light` (`#d6eeff`)、`--cream` (`#fff3b0`)、`--pink` (`#ff6fae`)、`--mint` (`#7be0a8`) 與 `--ink` (`#111`) 等色彩變數、`3px solid #111` 硬邊框與 `4px 4px 0 #111` 實體陰影。
  - **PWA Icon 設計**：以街機卡帶／像素星辰與釜山海浪為意象，結合 `--sky` 底色、`--cream` 螢幕與 `--pink` 點綴；`maskable` 版本將主視覺嚴格縮放於中央 80% 安全區內（四周保留 10–15% 滿版底色留白），確保 Android 圓形或圓角矩形裁切不被截斷。
  - **字體與版面**：沿用 `Press Start 2P`、`DotGothic16` 與 `Noto Sans TC`，確保離線開啟時字型不退回系統預設字體。
- **Interactive Feedback & Motion**：
  - 安裝提示列與更新提示條採用與 `.hint-bar`、`.win` 一致的粗框卡片風格與點擊下壓回饋（`translate(2px, 2px)` 陰影消退）。
  - iOS 安裝引導使用現有 `Modal` 視窗呈現清晰的兩步驟圖文教學。

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1：Service Worker 工具選型與開發預覽支援**
  - *Chosen Approach*：採用 Vite 官方生態的 `vite-plugin-pwa`（基於 Workbox），並啟用 `devOptions` 支援開發環境即時驗證 Service Worker。
  - *Why*：零手寫 SW 樣板碼負擔，能自動追蹤 Vite 建置產出的雜湊檔名並生成精確的預快取清單，同時在預覽環境即可測試。
  - *Alternatives Considered*：手寫原生 Service Worker 腳本，但每次建置需手動維護檔案清單與版本號，極易因快取錯位導致白屏。

- **Decision 2：更新模式選擇（Prompt vs. AutoUpdate）**
  - *Chosen Approach*：採用 `registerType: 'prompt'`，由使用者點擊提示條確認更新。
  - *Why*：旅伴在移動過程中可能正在編輯行程任務或輸入跨幣別記帳明細；若採自動更新強制重整頁面，將導致尚未送出的表單內容遺失。
  - *Alternatives Considered*：`autoUpdate` 背景靜默切換，雖無須點擊但有中斷編輯體驗的風險。

- **Decision 3：路徑基準（Base Path）與 Firebase Auth 路由保護**
  - *Chosen Approach*：將專案建置路徑與 Manifest 的 `id`、`start_url`、`scope` 統一設為根路徑 `'/'`，並在 Workbox 導航回退規則中排除 Firebase 保留路徑（`/^\/__/`），同時針對 `sw.js` 設定不快取 HTTP 標頭（於 Hosting 設定）。
  - *Why*：PWA 獨立視窗啟動依賴穩定的 `start_url` 與 `scope`；若保留相對路徑 `'./'` 或未排除 `/__/*`，可能導致 Firebase Auth 輔助路徑被 SPA 回退攔截或瀏覽器快取舊版 Service Worker。
  - *Alternatives Considered*：維持 `base: './'`，但會在 PWA 安裝識別與部分瀏覽器的 scope 匹配上產生不確定性。

- **Decision 4：預快取容量上限與字體快取策略**
  - *Chosen Approach*：將 Workbox 的 `maximumFileSizeToCacheInBytes` 調升至 4 MiB（覆蓋目前含 Firebase SDK 約 1.1 MB 的主打包檔），對本地靜態資源採預快取（Precache），對 Google Fonts（CSS 與 WOFF2 字型檔）採 `CacheFirst` 搭配 1 年有效期與 `cacheableResponse`（允許 `status: 0, 200`）；Firebase API 連線則維持交由 Firebase SDK 原生機制處理，不經 SW HTTP 快取。
  - *Why*：預設 2 MiB 上限未來若新增功能可能接近邊界導致主程式被靜默跳過；字體屬於不變資源適合 `CacheFirst`；而 Firestore 與 Auth 狀態已由 IndexedDB 與 SDK 管理，若再由 SW 快取容易造成權限與即時同步錯亂。
  - *Alternatives Considered*：將 Google Fonts 下載內嵌至專案內（Self-hosting），但會大幅增加初始打包體積與維護成本，執行期 `CacheFirst` 更輕量且同樣達成離線可用。

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**：

```text
┌──────────────────────────────────────────────────────────────────────┐
│                        Browser / Installed PWA                       │
│                                                                      │
│  ┌─────────────────────────┐      ┌───────────────────────────────┐  │
│  │   HTML Entry & Meta     │      │   Web App Manifest & Icons    │  │
│  │  - viewport / theme     │      │  - id, start_url, scope ('/') │  │
│  │  - apple-mobile-web-app │      │  - display: standalone        │  │
│  │  - apple-touch-icon PNG │      │  - 192 / 512 / maskable PNG   │  │
│  └────────────┬────────────┘      └──────────────┬────────────────┘  │
│               │                                  │                   │
│               ▼                                  ▼                   │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │                   React Application Shell                      │  │
│  │  ┌───────────────────────┐   ┌──────────────────────────────┐  │  │
│  │  │  PWA Lifecycle Hooks  │   │  App Shell & Feature Views   │  │  │
│  │  │  - usePWAInstall      │   │  - LoginScreen (+Install)    │  │  │
│  │  │  - usePWAUpdate       │   │  - MainShell (Banner & Menu) │  │  │
│  │  │  - useOnlineStatus    │   │  - Level / Wish / Coin       │  │  │
│  │  └──────────┬────────────┘   └──────────────┬───────────────┘  │  │
│  └─────────────┼───────────────────────────────┼──────────────────┘  │
│                │                               │                     │
│                ▼                               ▼                     │
│  ┌──────────────────────────┐    ┌────────────────────────────────┐  │
│  │  Workbox Service Worker  │    │  Firebase Web SDK (Client)     │  │
│  │  - Precache: App Bundle  │    │  - Auth (Session Persistence)  │  │
│  │  - CacheFirst: Fonts     │    │  - Firestore IndexedDB Cache   │  │
│  │  - Denylist: /__/*       │    │    (persistentLocalCache)      │  │
│  └──────────────────────────┘    └────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

- **Data Model & State**：
  - **PWA 安裝狀態**：追蹤 `deferredPrompt` 事件物件、`isInstalled`（透過 `display-mode: standalone` 與 Safari `navigator.standalone` 偵測）、`isIOS` 裝置判斷，以及使用者手動關閉提示列的本地偏好旗標（儲存於 `localStorage`）。
  - **Service Worker 更新狀態**：透過虛擬模組註冊事件追蹤 `needRefresh`（新版待套用）、`offlineReady`（離線資源快取完成）與 `updateServiceWorker` 觸發函式。
  - **連線狀態與同步狀態**：結合瀏覽器 `online` / `offline` 事件與現有 Firestore `syncStatus`（`synced` / `syncing` / `offline`），於介面即時回饋。

- **Interactive Component & State Mapping**：
  - **安裝提示列（Banner）與選單按鈕**：
    - `isInstalled === true` → 完全不渲染提示列與選單安裝項。
    - Chromium 可安裝（`isInstallable === true`）→ 點擊「▶ 安裝 App」呼叫 `deferredPrompt.prompt()`，依使用者選擇結果更新安裝狀態。
    - iOS Safari（`isIOS === true && !isInstalled`）→ 點擊「▶ 加到主畫面」開啟 `Modal` 顯示 Safari 分享與加入主畫面引導。
    - 使用者點擊提示列上的關閉鈕「✕」→ 隱藏主畫面提示列並寫入本地關閉紀錄，選單內的安裝入口仍維持可用。
  - **版本更新提示條（Update Prompt）**：
    - 當 `needRefresh === true` 時渲染街機提示條，提供「立即更新」與「稍後」按鈕；點擊「立即更新」執行 `updateServiceWorker(true)` 啟用新版 Service Worker 並安全重載頁面。
  - **登入畫面連線防呆**：
    - 登入畫面於 `!isOnline` 時顯示離線警示並提示需連網才能進行首次 Google 登入。

- **Key Sequences & Integrations**：
  - **Icon 資產生成流程**：設計高對比 Y2K 街機像素 SVG 作為品牌來源，並透過自動化腳本輸出符合規格的 PNG 檔案（`192x192`、`512x512`、`maskable 512x512`、`180x180` apple-touch-icon）至靜態資源目錄，確保無依賴外部圖檔且可通過瀏覽器安裝門檻檢查。
  - **Firebase Hosting 部署整合**：於 Hosting 設定檔為 Service Worker 與 Manifest 檔案加上正確的快取控制標頭（`Cache-Control: no-cache`），確保部署新版後用戶端能於下次開啟立即偵測更新。
