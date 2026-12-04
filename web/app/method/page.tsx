import type { Metadata } from "next";
import Link from "next/link";
import { Explain, type Layer } from "@/components/Explain";
import { Icon } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";
import { Card, PageHeader, Section } from "@/components/ui";
import { load } from "@/lib/data";
import { GRADE_HINT, GRADE_ICON, GRADE_LABEL, GRADE_ORDER } from "@/lib/format";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "方法與資料" };

const STEPS = [
  { name: "Turquant 火雞量化", body: "因子萃取: 火雞體重、名字主題、配對詞組、產地州、退休去處、典禮笑聲與字數、晚餐成本、總體環境" },
  { name: "Turketrics 火雞計量", body: "排列檢定、Spearman 等級相關、同年隨機起點的 bootstrap; 所有預測型檢定一起做 Benjamini-Hochberg 校正" },
  { name: "GobbleAlpha 咯咯超額報酬", body: "感恩節後 1 週到 12 個月, 9 種市場相對於同年隨機買進的超額報酬, 與今年火雞的娛樂讀數" },
];

const AUTOMATION: Layer[] = [
  {
    title: "一句話",
    body: (
      <p>
        1987 到 2026 年是人工核實; 之後每年由 GitHub Actions 只從官方來源自動收錄, 每格取優先序最高的值, 通過驗證閘門與全部測試才直接上線,
        任何一步失敗就什麼都不寫, 網站維持上一版並開 issue 通知
      </p>
    ),
  },
  {
    title: "來源優先序與排程",
    reveal: "看來源與排程",
    body: (
      <>
        <ol className="list-decimal space-y-1.5 pl-4">
          <li>官方數據: GovInfo 總統文件彙編 (逐字稿、典禮日期), AFBF 自家發布的感恩節晚餐調查</li>
          <li>官方典藏: American Presidency Project (GovInfo 尚未收錄時的逐字稿)</li>
          <li>官方新聞: White House 新聞稿, National Turkey Federation 新聞稿 (名字、產地、體重、退休去處)</li>
        </ol>
        <p className="mt-2">
          每月 1 日重抓市場資料, 讓尚未走完的 1 到 12 個月報酬補上; 11/15 到 12/31 每天收錄當季資料; 典禮舉行後才新增當年火雞, 官方沒寫的欄位留空不猜,
          每年火雞頁標出每個欄位的出處
        </p>
      </>
    ),
  },
  {
    title: "怎麼防止出錯與無聲失效",
    reveal: "看驗證閘門與健康檢查",
    body: (
      <ul className="list-disc space-y-1.5 pl-4">
        <li>同優先序來源對名字、體重、州、日期、價格有分歧就停止; 自動填過的值遇到更高優先序來源才更新, 人工核實的舊資料永不覆寫</li>
        <li>合理範圍: 名字格式、體重 15 到 70 磅、典禮在感恩節前 14 天內、晚餐價年變動 40% 內、總統與 Wikidata 任期一致</li>
        <li>全部 pytest、網站型別檢查與建置、API 測試都要通過才 commit 到 main 並部署</li>
        <li>12/10 起當季還缺的值列進「Season data incomplete」issue, 補齊後自動關閉</li>
        <li>每年 11/1 季前預演: 刪掉上一季後用官方來源重建再比對, 網頁改版或新聞稿換寫法在典禮前就會發現</li>
        <li>每月檢查部署用的 Cloudflare token, 剩不到 45 天就提醒換新; Wikidata 限流時改用 repo 內的總統任期備份</li>
      </ul>
    ),
  },
];

export default function MethodPage() {
  const meta = load("meta");
  return (
    <>
      <PageHeader kicker="Methodology" title="方法與資料來源">
        每個數字都能追溯到公開來源, 資料放在 repo 的 data/curated, 每次建置都會交叉核對, 不一致就失敗
      </PageHeader>

      <Section icon="depth" title="每年全自動更新" lead="資料怎麼每年自己長出來, 一層一層往下看">
        <Explain title="自動更新機制" layers={AUTOMATION} className="max-w-3xl" />
      </Section>
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.name}>
            <Card className="h-full">
              <div className="text-xs text-ink-3">步驟 {i + 1}</div>
              <h2 className="mt-1 font-semibold">{s.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.body}</p>
            </Card>
          </li>
        ))}
      </ol>

      <Section icon="check" title="證據等級">
        <Card className="text-sm leading-relaxed text-ink-2">
          <ul className="space-y-2">
            {GRADE_ORDER.map((g) => (
              <li key={g} className="flex items-center gap-2">
                <Icon name={GRADE_ICON[g]} className="text-base text-ink" tip={`${GRADE_LABEL[g]}: ${GRADE_HINT[g]}`} tipAlign="start" />
                <span className="font-medium text-ink">{GRADE_LABEL[g]}</span>
                <span>{GRADE_HINT[g]}</span>
              </li>
            ))}
          </ul>
          <Tip label="每個數值的白話說明" align="start" className="mt-3">
            <Link href="/glossary#terms" className="inline-flex items-center gap-1 text-brand hover:underline">
              <Icon name="glossary" className="text-sm" />
              在指標辭典看 p 值、q 值與證據等級
            </Link>
          </Tip>
          <p className="mt-3">
            每個檢定 {meta.n_resamples.toLocaleString()} 次排列或重抽樣, 固定亂數種子 {meta.seed}, 結果可重現, 樣本只有約 40 年,
            這是一個關於「小樣本 + 多重比較」的教學, 不是投資建議
          </p>
        </Card>
      </Section>

      <Section icon="calendar" title="資料新鮮度與交叉核對">
        <Card>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
            {Object.entries(meta.series_through).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2">
                <dt className="text-ink-3">{k}</dt>
                <dd className="tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 break-words text-xs text-ink-3">
            Yahoo 與 FRED 重疊期間最大差異:{" "}
            {Object.entries(meta.cross_validation_max_diff)
              .map(([k, v]) => `${k} ${(v * 100).toFixed(2)}%`)
              .join(", ")}
          </p>
        </Card>
      </Section>

      <Section icon="external" title="資料來源">
        <ul className="grid gap-2 sm:grid-cols-2">
          {meta.sources.map((s) => (
            <li key={s.id} className="min-w-0">
              <a href={s.url} className="lift flex items-start gap-3 rounded-xl border border-line bg-card px-4 py-3 text-sm" rel="noopener">
                <Icon name="external" className="mt-0.5 text-base text-ink-3" tip="開啟原始資料來源" tipAlign="start" />
                <span className="min-w-0">
                  {s.title}
                  <span className="mt-0.5 block truncate text-xs text-ink-3">{s.url}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </Section>

      <Section icon="code" title="API 與原始碼">
        <Card className="break-words text-sm text-ink-2">
          <p>
            公開 JSON API (FastAPI on Cloudflare Workers), 互動文件由 Scalar 產生:{" "}
            <a href={SITE.apiDocs} className="inline-flex items-center gap-1 text-brand underline">
              <Icon name="code" className="text-sm" tip="互動式 API 文件" tipAlign="start" />
              {SITE.apiDocs}
            </a>
          </p>
          <p className="mt-2">
            原始碼與每年自動更新流程:{" "}
            <a href={SITE.repo} className="inline-flex items-center gap-1 text-brand underline">
              <Icon name="external" className="text-sm" tip="原始碼 (GitHub)" tipAlign="start" />
              {SITE.repo}
            </a>
          </p>
        </Card>
      </Section>
    </>
  );
}
