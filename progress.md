# Progress — 交接

更新：2026-12-13　架構請看 [architecture.md](architecture.md)

## 目前狀態
- `npm run build` ✅　`npm test` ✅（6/6，重寫 seed.ts 後已重跑）
- 開發伺服器沒在跑（要看請 `npm run dev`，http://127.0.0.1:5173）
- 專案**尚未 git init**，沒有版本控制，建議先做。

## 已完成
**Phase 1**
- 街機風外殼（天空藍/奶油黃、黑粗框、硬陰影、像素字、視窗標題列、拍立得卡片）、底部導覽 LEVEL / WISH（COIN、READY 為 SOON 占位）
- LEVEL：行程資訊卡可編輯、LV.01–05 分頁、任務勾選/新增/編輯/刪除、▲▼ 與拖曳排序、關卡與整趟進度條、CLEAR 印章
- WISH：24 筆預載、分類篩選、自訂分類、CRUD、已預約/已入手、一鍵排入某天（顯示「已排入 LV.0X」）
- localStorage 自動存檔、匯出/匯入 JSON、重設

**Phase 1.1**
- 地圖改 Naver Map 連結（`ko` 韓文搜尋詞欄位 + seed 預填 + 舊存檔自動補）
- 回到頂端懸浮按鈕 TOP
- LEVEL/WISH 切換保留各自捲動位置與所選 LV

瀏覽器實測（390px / 1280px）：勾選與進度、持久化、排序、增刪、排入行程、捲動還原、NAVER 韓文連結、TOP 不遮 nav — 皆通過。

## 未驗證
- 拖曳排序（只實測 ▲▼）
- 匯出/匯入 JSON 實際檔案流程（只確認按鈕存在）
- 匯入後舊資料是否經 `fillKo`（目前只在載入 localStorage 時補，匯入不補）

## 待辦（依建議順序）
1. `git init` + `.gitignore`（node_modules、dist）並首次 commit
2. 驗證上述「未驗證」項目
3. **自動完成（GPS）— 使用者決定暫不做**：交通/住宿類在表定時間 ±90 分鐘內抵達即自動標完成。卡點：缺經緯度；網頁僅前景可定位，背景追蹤需 PWA。若重啟需先決定座標來源（手動「記錄座標」按鈕為建議方案）
4. COIN（記帳）、READY（行李/準備清單）分頁：目前 SOON 占位
5. 韓文搜尋詞多數 seed 項目已補，其餘（如飯店、慶州韓服店）需使用者自填
6. 可考慮：PWA/離線（字體目前依賴 Google Fonts）、行程資料版本遷移機制（`version` 目前固定 1）、reducer 以外的元件測試
7. 視覺：關卡 hero 目前為 CSS 像素天際線，未用實拍照片（避免授權問題）；可再加像素插畫

## 決策紀錄
- 技術：Vite + React + TS；排序：按鈕 + dnd-kit；願望排入後保留並標記
- Phase 1 只做 LEVEL / WISH；天氣模組不做
- 「參謐」視為「參拜」筆誤；複合分類取第一個

## 環境注意
- Windows PowerShell 5.1：勿用 `Get-Content | Set-Content` 改檔（會毀掉 UTF-8，曾清空 seed.ts）
- `npm install` 需在沙盒外執行
- 修改 seed 後，已存檔的瀏覽器需「⋯ → 重設資料」才會看到新資料
