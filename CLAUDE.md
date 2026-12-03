# Pardonomics 專案規則

## 測試

- 測試不得依賴 `data/curated/` 的當下內容: 需要的資料狀態 (某格為空、某年存在或不存在) 由測試自己在副本裡建立, 年份從副本最後一年推算, 不寫死
  - 原因: `Data update` workflow 每年會自動改寫 curated CSV, 再跑 pytest; 依賴當下內容的測試會在第一次真實更新後失敗 (2026-12-03 曾因 2026 年生產者被自動填入而擋下更新)
  - 做法: 參考 `tests/test_autoupdate.py` 的 `season` fixture, 複製 curated 到 `tmp_path` 後再設定狀態
