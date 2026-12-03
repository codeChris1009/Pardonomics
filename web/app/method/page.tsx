import type { Metadata } from "next";
import { Card, PageHeader, Section } from "@/components/ui";
import { load } from "@/lib/data";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "方法與資料" };

const STEPS = [
  { name: "Turquant 火雞量化", body: "因子萃取: 火雞體重、名字主題、配對詞組、產地州、退休去處、典禮笑聲與字數、晚餐成本、總體環境" },
  { name: "Turketrics 火雞計量", body: "排列檢定、Spearman 等級相關、同年隨機起點的 bootstrap; 所有預測型檢定一起做 Benjamini-Hochberg 校正" },
  { name: "GobbleAlpha 咯咯超額報酬", body: "感恩節後 1 週到 12 個月, 9 種市場相對於同年隨機買進的超額報酬, 與今年火雞的娛樂讀數" },
];

export default function MethodPage() {
  const meta = load("meta");
  return (
    <>
      <PageHeader kicker="Methodology" title="方法與資料來源">
        每個數字都能追溯到公開來源, 資料放在 repo 的 data/curated, 每次建置都會交叉核對, 不一致就失敗
      </PageHeader>

      <Section title="每年全自動更新" lead="1987 到 2026 年是人工核實; 之後每年只從官方來源自動收錄, 依優先序取值, 通過驗證閘門才上線">
        <Card className="text-sm leading-relaxed text-ink-2">
          <ol className="space-y-2">
            <li>1 官方數據: GovInfo 總統文件彙編 (逐字稿、典禮日期), AFBF 自家發布的感恩節晚餐調查</li>
            <li>2 官方典藏: American Presidency Project (GovInfo 尚未收錄時的逐字稿)</li>
            <li>3 官方新聞: White House 新聞稿, National Turkey Federation 新聞稿 (名字、產地、體重、退休去處)</li>
          </ol>
          <p className="mt-3">
            同優先序來源分歧、數值超出合理範圍或任何檢查失敗時, 這次什麼都不寫, 網站維持上一版; 官方來源沒寫的欄位留空, 不猜; 每年火雞頁會標出每個欄位的出處
          </p>
        </Card>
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

      <Section title="證據等級">
        <Card className="text-sm leading-relaxed text-ink-2">
          <ul className="space-y-2">
            <li>✔ 統計顯著: 多重檢定校正後 q &lt; 0.05</li>
            <li>⚠ 可能是巧合: 單一 p &lt; 0.05, 但校正後不成立</li>
            <li>ℹ 微弱: p 介於 0.05 與 0.10</li>
            <li>⦸ 純屬巧合: p ≥ 0.10</li>
          </ul>
          <p className="mt-3">
            每個檢定 {meta.n_resamples.toLocaleString()} 次排列或重抽樣, 固定亂數種子 {meta.seed}, 結果可重現, 樣本只有約 40 年,
            這是一個關於「小樣本 + 多重比較」的教學, 不是投資建議
          </p>
        </Card>
      </Section>

      <Section title="資料新鮮度與交叉核對">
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

      <Section title="資料來源">
        <ul className="grid gap-2 sm:grid-cols-2">
          {meta.sources.map((s) => (
            <li key={s.id} className="min-w-0">
              <a href={s.url} className="lift block rounded-xl border border-line bg-card px-4 py-3 text-sm" rel="noopener">
                {s.title}
                <span className="mt-0.5 block truncate text-xs text-ink-3">{s.url}</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="API 與原始碼">
        <Card className="break-words text-sm text-ink-2">
          <p>
            公開 JSON API (FastAPI on Cloudflare Workers), 互動文件由 Scalar 產生:{" "}
            <a href={SITE.apiDocs} className="text-brand underline">
              {SITE.apiDocs}
            </a>
          </p>
          <p className="mt-2">
            原始碼與每年自動更新流程:{" "}
            <a href={SITE.repo} className="text-brand underline">
              {SITE.repo}
            </a>
          </p>
        </Card>
      </Section>
    </>
  );
}
