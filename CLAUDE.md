# Pardonomics 專案規則

## 測試

- 測試不得依賴 `data/curated/` 的當下內容: 需要的資料狀態 (某格為空、某年存在或不存在) 由測試自己在副本裡建立, 年份從副本最後一年推算, 不寫死
  - 原因: `Data update` workflow 每年會自動改寫 curated CSV, 再跑 pytest; 依賴當下內容的測試會在第一次真實更新後失敗 (2026-12-03 曾因 2026 年生產者被自動填入而擋下更新)
  - 做法: 參考 `tests/test_autoupdate.py` 的 `season` fixture, 複製 curated 到 `tmp_path` 後再設定狀態

## 資料

- 要發布重建後的資料, 一律觸發 GitHub 的 `Data update` workflow (`gh workflow run data-update.yml --ref main`), 由它重建、提交並部署; 不提交本機 `just data` 的輸出
  - 原因: 本機抓 FRED 可能被限流, `pardonomics.http.fetch` 失敗 3 次後改用舊快取, 只記一行 WARNING, 建置看起來成功, 資料卻倒退 (2026-12-09 本機重建時 nasdaq, vix, t10y2y, dgs10, unrate 的 `series_through` 都比線上舊)
  - 做法: 真的要提交本機重建時, 先確認建置 log 沒有 `using cache`, 且 `web/public/data/meta.json` 每個 `series_through` 都不早於 HEAD
