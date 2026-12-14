# Progress — 交接

更新：2026-12-14　架構請看 [architecture.md](architecture.md)

## 目前狀態
- `npm run build` ✅　`npm test` ✅（21/21）
- 線上網址：https://busan-travel-arcade.web.app（Firebase 專案 `busan-travel-arcade`，Spark 免費方案）
- GitHub Repo：https://github.com/popoguy-svg/travel-board
- PWA、GitHub Actions CI/CD 與 Phase 4 READY 已合併至 `main`（經手機 PR Preview 實測通過），推送 `main` 即自動建置並部署至正式 Hosting

## 已完成
**Phase 1 & 1.1**
- 街機風外殼、LEVEL（5 天行程 CRUD、排序、進度條、CLEAR）、WISH（23 筆預載、分類、一鍵排入）、Naver Map 韓文連結、TOP 按鈕、分頁捲動還原。

**Phase 2（已部署並線上實測通過）**
- **Google 登入**（`AuthProvider`、`LoginScreen`）＋未設定 `.env.local` 時的提示頁
- **Firestore 共用行程與個人化分離**：
  - `trips/main` + `levels/{id}` 共用（transaction 更新防互蓋），開啟離線快取 `persistentLocalCache`
  - `users/{uid}/progress/main`（各自勾選進度與 CLEAR）、`users/{uid}/profile/main`（各自願望清單）
  - 預留 `users/{uid}/expenses` 規則給未來 COIN 記帳
- **主辦人與編輯密碼權限**（`firestore.rules`）：
  - 主辦人：`popoguy@gmail.com`、`piinpyng@gmail.com`（兩者實測皆正常為主辦人）
  - 非主辦人預設唯讀（可看、可勾自己進度、可管自己願望；「排入行程」停用並提示），輸入編輯密碼後解鎖；主辦人換密碼會使舊編輯者失效
- **修改紀錄與復原**（`HistoryDialog`）：最近 30 筆修改摘要與單鍵復原
- **舊資料搬移**（`migrate.ts`）：主辦人首次登入把本機舊資料（或 seed）寫入雲端；每位使用者首次登入搬移本機願望與勾選至個人雲端
- **線上實測通過**：主辦人初始化與設密碼、雙帳號唯讀/解鎖、個人勾選進度隔離、修改紀錄復原、`piinpyng@gmail.com` 主辦人權限

**Phase 3：COIN 個人記帳（已部署至 Hosting，待線上實測）**
- 串接 `users/{uid}/expenses` 與 `users/{uid}/coin/settings`（個人資料隔離，重設行程不影響記帳）
- 雙幣別（`KRW` / `TWD`）即時換算與可調匯率（預設 `1 TWD = 43 KRW`）、可選填個人總預算血條（>80% 黃色警示、>100% 紅色超支）
- 支援付款方式（現金 / 刷卡 / WOWPASS / T-money）與個人視角分攤/代墊追蹤（純自付 / 多人平分 / 自訂代墊＋對象＋一鍵結清）
- `LEVEL` 任務卡新增 `🪙 記帳` 快捷入口（不受唯讀限制）；`COIN` 分頁支援多維度篩選、可折疊分類佔比與每日小計統計、UTF-8 BOM CSV 匯出

**PWA 與 CI/CD（已合併至 main）**
- `vite-plugin-pwa` 離線快取與 Service Worker（`PWAContext`、`PWAControls`：安裝提示橫幅、iOS 安裝教學視窗、版本更新提示、離線指示 pill）
- GitHub Actions 自動化（`firebase-hosting-pull-request.yml`：PR 自動跑測試並建立 7 天預覽網址；`firebase-hosting-merge.yml`：合併至 `main` 自動部署正式站）

**Phase 4：READY 個人行前待辦與行李打包清單（已於手機 PR Preview 實測通過並合併至 main）**
- 串接 `users/{uid}/ready/main`（個人資料隔離，不受唯讀限制與 `resetTrip` 影響，沿用 `users/{uid}/{document=**}` 規則）
- 首次自動預載 12 月釜山 × 慶州 5 天冬季範本（行前待辦 12 項、行李打包 24 項），支援重設預設清單與清空本區勾選
- 雙子分頁「行前待辦（時程階段＋必做 ★）」與「行李打包（數量＋隨身 🎒／託運 🧳）」，各自具備總覽/分頁進度條、分類折疊、多維度篩選、單行快速新增與 Modal 詳細編輯（含自訂分類）
- `exportJson` / `importData` 同步支援 `ready` 欄位（匯入舊版無 `ready` JSON 時保留現有清單）

## 未驗證
- 換密碼後舊編輯者自動失效（實務流程，規則已寫）
- 斷網離線快取實際行為
- 拖曳排序（Phase 1 遺留，目前只測 ▲▼）
- COIN 個人記帳線上實測（已部署至 https://busan-travel-arcade.web.app，`npm run build` / `npm test` 已通過）

## 待辦（依建議順序）
1. 線上實測 COIN 個人記帳（新增/編輯、預算血條、代墊與結清、LEVEL `🪙 記帳`、CSV 匯出）
2. 補齊其餘韓文搜尋詞（飯店、慶州韓服店等）
3. 實測拖曳排序、斷網離線與換密碼失效
4. 可考慮：程式碼分割（目前 bundle 約 1103 kB，含 Firebase SDK）、PWA 離線字體

## 環境注意
- Windows PowerShell 5.1：勿用 `Get-Content | Set-Content` 改檔（會毀掉 UTF-8）。
- `npm install` 需在沙盒外執行；`npm run dev` 預設跑在 port `3000`。
- 推送 `main` 會自動觸發 GitHub Actions 部署正式站；開 PR 測試 Firebase Hosting Preview 時，需將預覽網域暫時加入 Firebase Auth → Authorized domains 才能使用 Google 登入。
- `.env.local` 含 Firebase 設定且已 `.gitignore`；手動部署前需先 `npm run build` 再 `npx firebase deploy`。
