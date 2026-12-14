# Architecture — Busan × Gyeongju Travel Arcade

Y2K 街機風旅遊 App。React + Vite 前端搭配 Firebase（Google Authentication + Cloud Firestore + Hosting）。

## 技術棧
- Vite 5 + React 18 + TypeScript（`strict`）
- Firebase Web SDK（Auth + Firestore，啟用 `persistentLocalCache` 離線快取）
- `vite-plugin-pwa`（PWA Service Worker 離線快取、安裝／更新提示與 iOS 引導）
- `@dnd-kit/*`（任務拖曳排序）
- Vitest（reducer / coin / ready 純函式單元測試）
- GitHub Actions（PR Preview Channel 與 `main` 自動部署 Firebase Hosting）
- 字體：Google Fonts（Press Start 2P / DotGothic16 / Noto Sans TC），需連網
- 指令：`npm run dev`（3000）、`npm run build`（`tsc -b && vite build`）、`npm test`

## 目錄
```
.github/workflows/
  firebase-hosting-pull-request.yml  PR 自動測試＋7 天 Firebase 預覽部署
  firebase-hosting-merge.yml         合併至 main 自動部署正式站
public/                    PWA 圖示（icon.svg、apple-touch-icon、pwa-192/512/maskable）
index.html                 字體載入、#root
firebase.json              Hosting (dist + SPA rewrite) & Firestore 規則設定
.firebaserc                Firebase 預設專案 ID
firestore.rules            Firestore 安全規則（主辦人、編輯密碼驗證、個人資料隔離）
.env.example               Firebase Web SDK 環境變數範本（實際值填於 .env.local）
src/
  main.tsx                 AuthProvider + App
  firebase.ts              initializeApp、Auth、Firestore（persistentLocalCache）、OWNER_EMAILS
  App.tsx                  登入閘門、外殼、頂欄與角色/同步徽章、選單、分頁切換與捲動還原
  types.ts                 SharedState / PersonalState / AppState / HistoryEntry / Expense / CoinSettings / ReadyState
  styles.css               全部樣式
  auth/AuthProvider.tsx    Google 登入/登出、useAuth
  pwa/PWAContext.tsx       PWA 安裝偵測、更新提示與離線狀態 Context
  data/seed.ts             初始資料（5 天行程、23 筆願望）+ KO 韓文搜尋詞對照表
  data/readySeed.ts        READY 12 月釜山 × 慶州冬季行前待辦與行李打包範本
  store/
    reducer.ts             sharedReducer / personalReducer / reducer、進度計算、describeSharedAction
    reducer.test.ts        單元測試（7 個）
    coin.ts                記帳換算、代墊拆帳、統計彙總與 CSV 匯出純函式
    coin.test.ts           記帳純函式單元測試（7 個）
    ready.ts               READY 進度計算、多維度篩選、分類分組與 Firestore 正規化純函式
    ready.test.ts          READY 純函式單元測試（7 個）
    migrate.ts             首次登入初始化雲端共用行程、個人資料與 READY 預設範本
    cloud.ts               Firestore transaction（行程修改＋寫入 history、復原、密碼解鎖/設定）與個人記帳/READY CRUD
    store.tsx              StoreProvider（onSnapshot 即時訂閱、權限判斷、syncStatus、expenses/coinSettings/ready）
  components/
    ui.tsx                 WinCard / Modal / ProgressBar / Field
    PWAControls.tsx        PWA 安裝／更新橫幅、iOS 安裝教學 Modal 與離線狀態指示
    LoginScreen.tsx        街機風 Google 登入頁 + Firebase 環境變數未設定提示
    EditCodeDialog.tsx     輸入編輯密碼解鎖 / 主辦人設定與更改密碼對話框
    HistoryDialog.tsx      最近 30 筆共用行程修改紀錄與單鍵復原
    ScrollTopButton.tsx    回到頂端懸浮按鈕（scrollY>300 顯示）
    level/                 LevelPage · TripInfoCard · LevelDetail(個人勾選 + 🪙快捷記帳 + 依 canEdit 切換編輯) · TaskEditor
    wish/WishPage.tsx      個人願望清單、WishEditor、ScheduleDialog（!canEdit 時停用排入）
    coin/                  CoinPage · CoinStats · ExpenseEditor（雙幣別換算、預算血條、代墊追蹤、CSV 匯出）
    ready/                 ReadyPage · ReadyItemEditor（雙子分頁、分類折疊、快速新增、釜山冬季範本）
```

## Firestore 資料模型與權限
```
trips/main                      共用行程總覽 + codeVersion + updatedAt
trips/main/levels/{levelId}     每天一份 doc（不含個人 done，含 rev 版本號）
trips/main/private/config       { editCode, codeVersion } — 任何用戶端不可讀，僅主辦人可寫
trips/main/editors/{uid}        { code, codeVersion } — 規則比對 private/config 驗證密碼
trips/main/history/{autoId}     每次共用修改的前一版快照（ts, uid, name, summary, target, before）
users/{uid}/profile/main        個人願望清單、自訂分類
users/{uid}/progress/main       個人任務勾選（done: { [taskId]: true }）
users/{uid}/expenses/{expId}    個人記帳明細（幣別、分類、付款方式、分攤代墊與結清狀態）
users/{uid}/coin/settings       個人記帳設定（krwPerTwd 匯率、budgetTwd 總預算、自訂分類）
users/{uid}/ready/main          個人行前待辦與行李打包清單（items、prepCategories、packCategories）
```
- **主辦人**（`popoguy@gmail.com`、`piinpyng@gmail.com`）：寫死在 `firestore.rules` 的 `isOwner()`；可設/改編輯密碼、匯入/重設、直接編輯。
- **編輯密碼**：由 Firestore Rules 在伺服器端驗證；主辦人換密碼（遞增 `codeVersion`）會使舊編輯者立即失效。
- **任務完成狀態**：改為個人化存在 `users/{uid}/progress/main`。

## 注意事項 / 地雷
- **Windows PowerShell 5.1 的 `Get-Content | Set-Content` 會破壞 UTF-8 中文/符號**。改檔請用編輯工具。CSS 的 ★ 用 `'\2605'` 跳脫。
- `npm install` 需在沙盒外執行。
- `src/firebase.ts` 的 `OWNER_EMAILS` 僅供 UI 顯示，真正權限以 `firestore.rules` 為準；兩邊清單需保持一致。
