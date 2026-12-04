# Data Sources 資料來源與核實紀錄

核實日期: 2026-12-03 (每年由 `Data update` workflow 自動更新)

## 結論

| 資料 | 主要來源 | 交叉核實 | 狀態 |
|---|---|---|---|
| 火雞名單 1987-2026 | Wikipedia `National_Thanksgiving_Turkey_Presentation` (revid 1388621933) | NTF 官方名單 2006-2024, 新聞報導 2025-2026 | ✔ `data/curated/turkeys.csv` |
| S&P 500 日收盤 1987- | Yahoo Finance `^GSPC` | FRED `SP500` 2016-12 起重疊 2512 天, 最大差異 0.12%; 2017-2025 報酬率完全一致 | ✔ |
| Nasdaq Composite 1971- | FRED `NASDAQCOM` (官方) | Yahoo `^IXIC` | ✔ |
| Hormel `HRL` (Jennie-O 母公司) | Yahoo Finance, 含息調整 | 無 | ⚠ 單一來源 |
| 道瓊 / 羅素 2000 / 泰森 / 黃金 / 比特幣 | Yahoo `^DJI` `^RUT` `TSN` `GC=F` `BTC-USD` | 道瓊對 FRED `DJIA` 交叉核實 | ✔ (其餘單一來源 ⚠) |
| WTI 原油, VIX, 10Y, 10Y-2Y, CPI, 失業率 | FRED `DCOILWTICO` `VIXCLS` `DGS10` `T10Y2Y` `CPIAUCSL` `UNRATE` | 官方 | ✔ |
| 火雞經濟 | FRED `WPU0142` 屠宰用火雞 PPI (1954-), `WPU02930102` 雞與火雞飼料 PPI | 官方 BLS | ✔ |
| 感恩節晚餐成本 1986-2026 | AFBF Year-Over-Year Price Comparison 2024 PDF + 2025/2026 fb.org 公告 | 新聞轉述一致 | ✔ `data/curated/afbf_dinner.csv` |
| 赦免典禮日期與逐字稿 1989-2025 | American Presidency Project (UCSB), 37 篇 | 日期與 Public Papers / GovInfo 一致 | ✔ `data/curated/ceremonies.csv`; 2026 待上架 |
| 退休去處 | Wikipedia 內文 + 多家媒體 (Mount Vernon, Morven Park, Virginia Tech, Iowa State, NC State) | 2 個以上來源 | ✔ |

## 原始建議來源的問題

### Wikidata SPARQL ✘ 不可用於火雞明細

- `Q3336966` 是錯的 ID (指向法語詞條 "Nationale zéro"), 正確是 **`Q620085`**
- Wikidata **沒有任何個別受赦免火雞的實體**, 也沒有體重、安置機構等屬性; 反查所有連到 `Q620085` 的項目只有各語言維基與一集電視劇
- 只適合用來取得多語言條目連結 (sitelinks), 不適合當結構化資料源

### Wikidata 用途: 總統任期 ✔ (需過濾)

- `turkeys.csv` 的 president 欄位, 在 build 時與 Wikidata 任期 (`P39 = Q11696` 美國總統, 限定 `P580`/`P582`) 逐年比對, 任何不符直接失敗
- ⚠ 資料污染: 不加過濾時, Wikidata 會回傳 *Supergirl* 影集虛構角色 Phil Baker (`Q107054330`) 為 2018 年起的美國總統; 因此查詢必須限定 `P31 = Q5` (人類), 並排除 deprecated rank, 且每個感恩節必須剛好對應一位總統
- ⚠ WDQS 在 2026-12-03 處於 outage 限流 (1 req/min), 腳本會依 `Retry-After` 重試一次, 失敗則使用 `data/raw/wikidata_presidents.json` 快取 (總統任期每 4 年才變一次)
- 依任期彙總的對比表輸出到 `data/by_president.csv`

### MediaWiki Action API ✘ 不再用於每年更新

- `action=parse&prop=wikitext` 可正常取得, 但名單是自由文字 bullet list 不是表格, 寫法不一 ("and backup", "chosen over", "alternate bird"), 自動解析不可靠
- 1987-2026 的歷史資料是人工整理成 CSV (記下 revid); 2027 起的每年更新只用官方來源, 見下方「每年全自動更新」
- 已知缺口:
  - 1989-1992 (G. H. W. Bush) 無名字紀錄; 1990-1992 甚至沒有條目
  - 1993, 1995, 1997, 1998 火雞未命名
  - 1987-1988 Reagan 時期不是正式赦免 (`official_pardon=false`); NTF 與 Wikipedia 都認定正式赦免始於 1989
  - 每年儀式日期不完整, 因此以 **感恩節當天 (11 月第四個星期四)** 作為錨點, 可由公式計算, 不依賴外部資料

## 交叉核實發現的差異

| 年份 | Wikipedia | 其他來源 | 處理 |
|---|---|---|---|
| 2008 | 未列州名 | NTF: Iowa | 採 NTF, 備註 |
| 2016 | Tater and Tot | NTF: Tot and Tater | 採 Wikipedia 順序, 備註 |
| 2026 | 42 / 40 lb | 部分地方台報導 Freedom 21 lb | 採 Wikipedia, 備註體重有衝突 |
| 2025 | Wayne County, NC | 新聞: Nahunta, NC | 一致 (Nahunta 位於 Wayne County) |
| 2026 | Pendleton County, WV | 新聞: Fort Seybert, WV | 一致 (Fort Seybert 位於 Pendleton County) |

## 股價來源評估

| 來源 | 結果 |
|---|---|
| FRED `SP500` / `DJIA` | ✘ 只提供最近 10 年 (S&P Dow Jones Indices 授權限制), 只能當核實用 |
| FRED `NASDAQCOM` | ✔ 1971 起完整, 官方, 免費 |
| Yahoo Finance chart API | ✔ 1987 起完整, 但為非官方端點, 服務條款限個人使用 |
| Stooq CSV | ✘ 已加上 JavaScript proof-of-work 驗證牆, 無法程式下載 (不繞過) |
| Shiller `ie_data.xls` | ✘ 月資料, 最後更新到 2023-09, 已過時 |
| FRED `APU0000706311` 冷凍全雞火雞零售價 | ✘ 2020-02 停止更新 |

Yahoo 與 FRED `NASDAQCOM` 在 10055 個重疊交易日中有 250 天差異 > 0.1% (多在 2003 年初與 1990 年前), 對 3-6 個月報酬影響可忽略, 但 Nasdaq 仍以 FRED 為主

⚠ 若 Pardonomics 要公開上線, Yahoo 資料的授權是風險; 替代方案是只用 FRED `NASDAQCOM`, 或付費授權來源 (Tiingo, Polygon 等, 尚未評估)

## 每年全自動更新 (2026-12-03 起)

只用官方來源, 依優先序取值: 官方數據 > 官方典藏 > 官方新聞; Wikipedia 與媒體報導不再使用

| 優先序 | 來源 | 程式取得方式 (2026-12-03 實測) | 欄位 |
|---|---|---|---|
| 1 | GovInfo Compilation of Presidential Documents (US GPO) | `rss/dcpd.xml` 與 `content/pkg/DCPD-*/html` 免 key ✔; search API 需 key | 逐字稿、典禮日期 |
| 1 | AFBF 自家發布的晚餐調查 (news-release 與 Market Intel) | fb.org sitemap ✔; 調查頁 `/YYYY-thanksgiving-dinner-cost-survey` 是前端渲染且內容曾是前一年, 不使用 | 晚餐總價、16 磅火雞價 |
| 2 | American Presidency Project (Public Papers 鏡像) | 依網址規則探測 ✔ | GovInfo 未收錄時的逐字稿 |
| 3 | White House releases | WordPress API 回 403 ✘; sitemap ✔ | 名字、州、農場、典禮日期; 無體重 |
| 3 | National Turkey Federation 新聞稿 | sitemap ✔, 2017-2025 每年都有; President's Choice 名單頁只更新到 2024 | 名字、產地、生產者、體重 (2025 起)、退休去處 |

- 逐字稿一致性: 2024 年 GovInfo 與 APP 版本計數完全相同 (851 字、16 次笑聲、1 次掌聲、3 次火雞叫、8 次 turkey), 不同年份用不同來源仍可比
- NTF 解析器以 2021-2025 真實新聞稿驗證, 名字全部與人工核實資料一致
- GovInfo RSS 約涵蓋最近 6 週; 收錄更晚的年份由 APP 補上
- 季前預演 (2026-12-04 以真實網頁實測 2026 季): 名字、體重、州、農場、退休去處、典禮日期、晚餐價全部還原且與紀錄一致; 產地 (縣名) 官方來源沒有, 逐字稿當時 GovInfo 與 APP 都尚未收錄
- Wikidata 查詢服務 2026-12 起常回 429 (每分鐘 1 次), 任期改存 `president_terms.csv` 備援
- 合併規則、驗證閘門與失敗處理見 README「每年自動更新」; 每次執行的取值與出處寫在 `data/derived/update_report.md`, 欄位出處記在 CSV 的 `field_sources`
- 名字分類規則 (`naming.py`) 與 1987-2026 人工標註 40/40 一致, 但詞表是參考這些標註寫的, 只代表規則自洽, 不代表能推廣; 新名字不在詞表時歸為 other / none

## 方法

- 錨點: 感恩節前最後一個收盤 (通常是星期三); 感恩節週從星期二收盤到黑色星期五收盤
- 期間以日曆天計: 30 / 91 / 182 / 365 天, 取期滿當天或之前最後一個收盤, 讓 24/7 的比特幣可比
- 對照組: 同一年每個交易日都當起點的報酬池, 每年抽一天, 重複上萬次 (保留每年市場氣候)
- 因子檢定: 排列檢定 (組別差) 與 Spearman 排列檢定; 所有預測型檢定放同一個 Benjamini-Hochberg 池
- 演講指標: 逐字稿的 `[Laughter]` `[Applause]` 與火雞叫聲註記; 字數排除註記
- 尚未走完的期間留空, 每月自動補上

## 重現

```bash
just data
```

管線下載原始資料到 `data/raw/` (快取, 不進版控), 先做 Yahoo vs FRED 交叉核實 (差異 > 0.5% 直接失敗) 與總統任期核對, 再輸出 `data/derived/*.csv` 與網站用的 `web/public/data/*.json`固定亂數種子, 結果可重現上游連線失敗時會重試並退回快取

## 參考連結

- AFBF 2024 PDF: https://www.fb.org/imgz/Year-Over-Year-Price-Comparison-2024.pdf
- AFBF 2025: https://www.fb.org/news-release/cost-of-thanksgiving-dinner-declines
- AFBF 2026: https://www.fb.org/intel/markets/thanksgiving-dinner-cost-ticks-upward-in-2026
- American Presidency Project: https://www.presidency.ucsb.edu/documents/remarks-the-thanksgiving-turkey-presentation-ceremony-28
- 網站色票 Turkey Feathers: https://www.color-meanings.com/thanksgiving-color-palettes
- Wikipedia: https://en.wikipedia.org/wiki/National_Thanksgiving_Turkey_Presentation
- Wikidata: https://www.wikidata.org/wiki/Q620085
- NTF 名單: https://www.eatturkey.org/the-national-thanksgiving-turkey/presidents-choice/
- NTF 歷史: https://www.eatturkey.org/history/
- 2025: https://www.cbsnews.com/news/trump-turkey-pardon-gobble-waddle , https://abc7ny.com/post/nc-turkeys-gobble-waddle-pardoned-white-house-ceremony-year/18201980/
- 2026: https://www.scrippsnews.com/politics/the-president/trump-offers-thanksgiving-pardons-for-turkeys-freedom-and-feathers-at-the-white-house , https://www.wlox.com/2026/11/24/trump-offer-thanksgiving-pardons-turkeys-freedom-feather-white-house/
- FRED: https://fred.stlouisfed.org/series/SP500 , https://fred.stlouisfed.org/series/NASDAQCOM
