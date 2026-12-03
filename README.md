# Pardonomics 火雞經濟學

[![CI](https://github.com/codeChris1009/Pardonomics/actions/workflows/ci.yml/badge.svg)](https://github.com/codeChris1009/Pardonomics/actions/workflows/ci.yml)
[![Deploy](https://github.com/codeChris1009/Pardonomics/actions/workflows/deploy.yml/badge.svg)](https://github.com/codeChris1009/Pardonomics/actions/workflows/deploy.yml)
[![Data update](https://github.com/codeChris1009/Pardonomics/actions/workflows/data-update.yml/badge.svg)](https://github.com/codeChris1009/Pardonomics/actions/workflows/data-update.yml)

白宮赦免火雞 x 感恩節後股市: 用可查證的公開資料, 把 **Turquant 火雞量化** → **Turketrics 火雞計量** → **GobbleAlpha 咯咯超額報酬** 做成一套誠實的趣味指標, 娛樂與統計教育用途, 不是投資建議

## Actions 按鈕

| 動作 | 按鈕 | 說明 |
|---|---|---|
| 重新部署 | [Run Deploy →](https://github.com/codeChris1009/Pardonomics/actions/workflows/deploy.yml) | 建置 Next.js 靜態站並部署 Cloudflare Worker |
| 立即更新資料 | [Run Data update →](https://github.com/codeChris1009/Pardonomics/actions/workflows/data-update.yml) | 重抓市場資料、重算指標、偵測新火雞, 開 PR 等審核 |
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
| 網站 | Next.js 16 static export, React 19, TypeScript 7 | 164 頁預先算繪 (每個指標、每一年一頁), 可分享、可索引 |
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

## 每年自動更新

`Data update` workflow 每月 1 日重抓市場資料 (讓尚未走完的 1 到 12 個月報酬補上), 並在 11/15 到 12/31 每天偵測:

- Wikipedia 名單出現新的一年 → 解析出名字、體重、產地候選值
- American Presidency Project 出現新的赦免典禮逐字稿
- AFBF 感恩節晚餐調查尚未登錄

結果以 PR 送出 (`data/derived/update_report.md` 為內文), 由人核對第二來源後把新的一列加進 `data/curated/*.csv`; 合併後 `Deploy` 自動上線

> 由 `GITHUB_TOKEN` 開的 PR 不會自動觸發 CI; 在 PR 分支上按 **Run CI** 即可

## 部署設定 (一次性)

1. Cloudflare 建立 API Token (範本 *Edit Cloudflare Workers*)
2. GitHub repo → Settings → Secrets and variables → Actions:
   - Secret `CLOUDFLARE_API_TOKEN`, Secret `CLOUDFLARE_ACCOUNT_ID`
   - Variable `SITE_URL` (例如 `https://pardonomics.susx.workers.dev`)
3. Settings → Actions → General → 勾選 *Allow GitHub Actions to create and approve pull requests* (讓機器人直接開資料更新 PR; 未勾選時仍會推送 `bot/data-update` 分支並開 issue 附上建立 PR 的連結, 更新不會遺失)

## 資料來源與核實

見 [SOURCES.md](SOURCES.md)
