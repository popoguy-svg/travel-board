# Architecture — Busan × Gyeongju Travel Arcade

Y2K 街機風旅遊 App。純前端、無後端，資料存在瀏覽器 `localStorage`。

## 技術棧
- Vite 5 + React 18 + TypeScript（`strict`）
- `@dnd-kit/*`（任務拖曳排序）
- Vitest（只測 reducer 純函式）
- 字體：Google Fonts（Press Start 2P / DotGothic16 / Noto Sans TC），需連網
- 指令：`npm run dev`（5173）、`npm run build`（`tsc -b && vite build`）、`npm test`

## 目錄
```
index.html                 字體載入、#root
vite.config.ts             base './'，vitest environment node
src/
  main.tsx                 StoreProvider + App
  App.tsx                  外殼、頂欄、選單(匯出/匯入/重設)、底部導覽、分頁切換與捲動位置還原
  types.ts                 Task / Level / TripInfo / Wish / AppState
  styles.css               全部樣式（tokens、.win、.btn、.task、.nav、.top-btn…）
  data/seed.ts             初始資料（5 天行程、24 筆願望）+ KO 韓文搜尋詞對照表
  store/
    reducer.ts             純函式 reducer、進度計算、mapUrl/searchQuery、isValidState
    reducer.test.ts        單元測試（6 個）
    store.tsx              Context + localStorage 持久化、fillKo 舊存檔補韓文、exportJson
  components/
    ui.tsx                 WinCard / Modal / ProgressBar / Field
    ScrollTopButton.tsx    回到頂端懸浮按鈕（scrollY>300 顯示）
    level/                 LevelPage(LV 分頁) · TripInfoCard · LevelDetail(任務列表+dnd) · TaskEditor
    wish/WishPage.tsx      願望清單、WishEditor、ScheduleDialog（排入某天）
```

## 資料與狀態
- `AppState = { version:1, trip, levels[5], wishes[], categories[] }`，localStorage key：`busan-arcade-v1`。
- 所有變更走 `reducer`（`Action` union），`useEffect` 自動寫回 localStorage。
- 願望↔行程：`scheduleWish` 在該天新增 Task 並寫入 `wishId`；願望本身保留，`scheduledDays()` 算出「已排入 LV.0X」。
- `ko?: string`（Task、Wish）：Naver 搜尋韓文關鍵字。搜尋順序 `searchQuery()`：`ko` → `place`/`mapQuery` → `title`/`name`。
- 地圖：`mapUrl(q)` = `https://map.naver.com/p/search/<q>`（連結，無 SDK、無金鑰）。
- 匯入檔只檢查 `version===1` 與陣列/trip 存在（`isValidState`）。
- 進度：`levelProgress` / `tripProgress`，由 `done` 勾選計算。

## UI 行為重點
- 分頁（LEVEL / WISH）兩頁同時掛載，用 `hidden` 切換，故子元件狀態（選中的 LV、對話框）保留；`App` 以 `scrollPos` ref 記各分頁 `scrollY` 並在切換後還原。
- COIN / READY 為 disabled 的 SOON 占位。
- 桌機 ≥900px 外殼成置中掌機外框；`.top-btn` 右緣對齊外框（`right:max(14px, calc(50% - 250px))`）。

## 注意事項 / 地雷
- 已有 `localStorage` 的瀏覽器不會載入新的 seed；種子資料變更需「⋯ → 重設資料」，或像 `fillKo` 寫遷移。
- **Windows PowerShell 5.1 的 `Get-Content | Set-Content` 會破壞 UTF-8 中文/符號（曾清空 seed.ts、弄壞 `styles.css` 的 ★）**。改檔請用編輯工具，不要用管線覆寫。CSS 的 ★ 用 `'\2605'` 跳脫。
- `npm install` 在沙盒會 403，需在沙盒外執行。
