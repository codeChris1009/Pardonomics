# Pardonomics 火雞經濟學

[![CI](https://github.com/codeChris1009/Pardonomics/actions/workflows/ci.yml/badge.svg)](https://github.com/codeChris1009/Pardonomics/actions/workflows/ci.yml)
[![Deploy](https://github.com/codeChris1009/Pardonomics/actions/workflows/deploy.yml/badge.svg)](https://github.com/codeChris1009/Pardonomics/actions/workflows/deploy.yml)
[![Data update](https://github.com/codeChris1009/Pardonomics/actions/workflows/data-update.yml/badge.svg)](https://github.com/codeChris1009/Pardonomics/actions/workflows/data-update.yml)

白宮赦免火雞 x 感恩節後股市: 用可查證的公開資料, 把 **Turquant 火雞量化** → **Turketrics 火雞計量** → **GobbleAlpha 咯咯超額報酬** 做成一套誠實的趣味指標, 娛樂與統計教育用途, 不是投資建議

## Actions 按鈕

| 動作 | 按鈕 | 說明 |
|---|---|---|
| 重新部署 | [Run Deploy →](https://github.com/codeChris1009/Pardonomics/actions/workflows/deploy.yml) | 建置 Next.js 靜態站並部署 Cloudflare Worker |
| 立即更新資料 | [Run Data update →](https://github.com/codeChris1009/Pardonomics/actions/workflows/data-update.yml) | 從官方來源收錄當年資料、重算指標, 通過檢查後直接上線 |
| 重跑檢查 | [Run CI →](https://github.com/codeChris1009/Pardonomics/actions/workflows/ci.yml) | ruff, mypy, pytest, tsc, vitest, next build |

點進去後按右上角 **Run workflow**

## 架構

```text
data/curated/*.csv ──┐   (人工核實的火雞、典禮、AFBF 晚餐、總統政黨)
FRED / Yahoo / APP / ├─> pipeline (src/pardonomics, uv) ─> web/public/data/*.json
Wikidata / Wikipedia ┘          Turquant → Turketrics → GobbleAlpha
                                                │
                    ┌───────────────────────────┴───────────────────────────┐
             web/ Next.js static export                         api/ FastAPI (vertical slices)
             Tailwind, D3 charts, Three.js hero                 Scalar docs at /api/docs
                    └──────────────> one Cloudflare Worker <────────────────┘
                                    static assets  +  /api/* (Python Workers)
```

| 層 | 技術 | 為什麼 |
|---|---|---|
| 資料管線 | Python 3.13, uv, 零執行期依賴 | 小樣本統計 (排列檢定、BH-FDR) 純 Python 即可, 可重現 |
| API | FastAPI on Cloudflare Python Workers, vertical slice | 7 個 slice 各自 router/schemas/service; Pydantic 契約自動產生 OpenAPI |
| API 文件 | Scalar (`/api/docs`) | 互動式 OpenAPI 文件 |
| 網站 | Next.js 16 static export, React 19, TypeScript 7 | 繁體中文 (`/`) 與英文 (`/en`) 共 329 頁預先算繪 (每個指標、每一年一頁), 兩種語言共用 `web/views/` 的頁面程式, 可分享、可索引 |
| 樣式 | Tailwind CSS 4, Turkey Feathers 色票, 深淺色模式 | 資料色另外以 dataviz validator 驗證色盲安全 |
| 圖表 | D3 (scale/shape/delaunay) + React SVG | 宣告式渲染, 每張圖都有 hover/tap tooltip |
| 3D | Three.js (延遲載入) | 首頁 GobbleAlpha 地形; 無 WebGL 時退回 2D |
| 測試 | pytest, Vitest (Vite) | Vitest 另驗證 pipeline JSON 符合網站 Zod schema |
| 部署 | Cloudflare Workers Static Assets | 靜態頁直接由邊緣送出, 只有 `/api/*` 執行 Python |

## 本機開發

```bash
just setup      # uv sync (pipeline, api) + pnpm install (web)
just check      # 全部 lint / type / test / build
just data       # 重抓資料、重算 115 個指標 (10000 次重抽樣)
just dev        # 本機跑正式 Worker: http://localhost:8787 , API 文件 /api/docs
```

## 每年自動更新 (全自動, 無人工審核)

`Data update` workflow 每月 1 日重抓市場資料 (讓尚未走完的 1 到 12 個月報酬補上), 並在 11/15 到 12/31 每天從官方來源收錄當年資料:

| 優先序 | 來源 | 取得方式 | 提供 |
|---|---|---|---|
| 1 官方數據 | GovInfo 總統文件彙編 (US GPO) | RSS + HTML, 免 API key | 典禮逐字稿、日期 |
| 1 官方數據 | AFBF 自家發布的感恩節晚餐調查 | fb.org sitemap, 以「第 N 屆」推算年份 | 晚餐總價、16 磅火雞價 |
| 2 官方典藏 | American Presidency Project | 依網址規則探測 | GovInfo 尚未收錄時的逐字稿 |
| 3 官方新聞 | White House releases | whitehouse.gov sitemap | 名字、州、農場、典禮日期 |
| 3 官方新聞 | National Turkey Federation 新聞稿 | eatturkey.org sitemap | 名字、產地、生產者、體重、退休去處 |

- 每個欄位取優先序最高的值, 並在 CSV 的 `field_sources` 記下出處, 網站年份頁會顯示
- 空白欄位才填; 自動填過的值遇到更高優先序來源時才更新; 人工核實的舊資料永不覆寫, 不一致只記在報告
- 驗證閘門取代人工審核: 同優先序來源對名字、體重、州、日期、價格有分歧就停止; 名字格式、體重 15 到 70 磅、典禮在感恩節前 14 天內、晚餐價年變動 40% 內、總統與 Wikidata 任期一致, 再加上 pytest、網站與 API 的完整檢查
- 全部通過才直接 commit 到 main 並部署; 任一失敗什麼都不寫, 網站維持上一版, 並開 issue 通知
- 典禮舉行後才新增當年火雞; 官方來源沒寫的欄位留空, 不猜
- 名字分類 (食物、愛國、人名…) 對新年份改用 `src/pardonomics/naming.py` 規則, 舊年份保留人工標註
- 新總統的政黨從 Wikidata 自動取得; 總統任期另存一份在 `data/curated/president_terms.csv`, Wikidata 限流或停機時改用這份
- 12/10 起當季還缺的值 (逐字稿、體重、州、晚餐價…) 列在「Season data incomplete」issue; 已有的照常上線, 補齊後 issue 自動關閉

`Health check` workflow 防止上述流程無聲失效:

- 每月 1 日檢查 Cloudflare token: 剩不到 45 天就開 issue 提醒換新
- 每年 11/1 季前預演: 複製資料、刪掉上一季, 用官方來源重建再和紀錄比對; 名字、典禮日期、晚餐價對不上就開 issue, 在典禮前就發現網頁改版或新聞稿換寫法

本機試跑: `just update` (結果寫在 `data/derived/update_report.md`), `just rehearse` (季前預演)

## 部署設定 (一次性)

1. Cloudflare 建立 API Token (範本 *Edit Cloudflare Workers*)
2. GitHub repo → Settings → Secrets and variables → Actions:
   - Secret `CLOUDFLARE_API_TOKEN`, Secret `CLOUDFLARE_ACCOUNT_ID`
   - Variable `SITE_URL` (例如 `https://pardonomics.susx.workers.dev`)

## 資料來源與核實

見 [SOURCES.md](SOURCES.md)
