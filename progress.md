# Progress — 交接

更新：2026-12-13　架構請看 [architecture.md](architecture.md)

## 目前狀態
- `npm run build` ✅　`npm test` ✅（7/7）
- 線上網址：https://busan-travel-arcade.web.app（Firebase 專案 `busan-travel-arcade`，Spark 免費方案）
- 已部署 `firestore.rules`、`firestore.indexes.json` 與 Hosting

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

## 未驗證
- 換密碼後舊編輯者自動失效（實務流程，規則已寫）
- 斷網離線快取實際行為
- 拖曳排序（Phase 1 遺留，目前只測 ▲▼）

## 待辦（依建議順序）
1. COIN（個人記帳）分頁：串接 `users/{uid}/expenses`
2. READY（行李/準備清單）分頁
3. 補齊其餘韓文搜尋詞（飯店、慶州韓服店等）
4. 實測拖曳排序、斷網離線與換密碼失效
5. 可考慮：程式碼分割（目前 bundle 約 1056 kB，含 Firebase SDK）、PWA 離線字體

## 環境注意
- Windows PowerShell 5.1：勿用 `Get-Content | Set-Content` 改檔（會毀掉 UTF-8）。
- `npm install` 需在沙盒外執行。
- `.env.local` 含 Firebase 設定且已 `.gitignore`；重新部署前需先 `npm run build` 再 `npx firebase deploy`。
