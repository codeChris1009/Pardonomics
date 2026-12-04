import type { Metadata } from "next";
import Link from "next/link";
import { Explain, type Layer } from "@/components/Explain";
import { Icon } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";
import { Card, PageHeader, Section } from "@/components/ui";
import { load } from "@/lib/data";
import { GRADE_HINT, GRADE_ICON, GRADE_LABEL, GRADE_ORDER } from "@/lib/format";
import { alternates, type L, type Lang, to } from "@/lib/i18n";
import { SITE } from "@/lib/site";

const T = {
  title: { zh: "Methodology 方法與資料來源", en: "Methodology and data sources" },
  lead: {
    zh: "每個數字都能追溯到公開來源, 資料放在 repo 的 data/curated, 每次建置都會交叉核對, 不一致就失敗",
    en: "Every number traces back to a public source. The data lives in the repo under data/curated and is cross-checked on every build; any mismatch fails the build",
  },
  auto: { zh: "GitHub Actions 每年全自動更新", en: "Fully automatic yearly updates with GitHub Actions" },
  autoLead: { zh: "資料怎麼每年自己長出來, 一層一層往下看", en: "How the data grows by itself every year, one layer at a time" },
  autoTitle: { zh: "自動更新機制", en: "How automatic updates work" },
  step: { zh: "步驟", en: "Step" },
  grades: { zh: "Evidence Grade 證據等級", en: "Evidence grades" },
  glossary: { zh: "Glossary 指標辭典", en: "Glossary" },
  glossaryHint: { zh: "p 值、q 值與證據等級的白話說明", en: "p-values, q-values and evidence grades in plain language" },
  freshness: { zh: "Cross-validation 資料新鮮度與交叉核對", en: "Data freshness and cross-validation" },
  xval: { zh: "Yahoo 與 FRED 重疊期間最大差異", en: "Largest Yahoo vs FRED gap over their overlap" },
  sources: { zh: "Data Sources 資料來源", en: "Data sources" },
  open: { zh: "開啟原始資料來源", en: "Open the original source" },
  code: { zh: "API 與原始碼", en: "API and source code" },
  apiTip: { zh: "API: 互動式 API 文件", en: "API: interactive API docs" },
  repoTip: { zh: "GitHub: 原始碼", en: "GitHub: source code" },
} satisfies Record<string, L>;

const STEPS: L<{ name: string; body: string }[]> = {
  zh: [
    { name: "Turquant 火雞量化", body: "因子萃取: 火雞體重、名字主題、配對詞組、產地州、退休去處、典禮笑聲與字數、晚餐成本、總體環境" },
    { name: "Turketrics 火雞計量", body: "排列檢定 (Permutation Test)、Spearman 等級相關、同年隨機起點的 bootstrap; 所有預測型檢定一起做 Benjamini-Hochberg 校正" },
    { name: "GobbleAlpha 咯咯超額報酬", body: "感恩節後 1 週到 12 個月, 9 種市場相對於同年隨機買進的超額報酬, 與今年火雞的娛樂讀數" },
  ],
  en: [
    { name: "Turquant", body: "Factor extraction: turkey weight, name theme, paired phrases, home state, retirement home, ceremony laughter and word count, dinner cost, the macro backdrop" },
    { name: "Turketrics", body: "Permutation tests, Spearman rank correlation and a same-year random-start bootstrap; every predictive test is corrected together with Benjamini-Hochberg" },
    { name: "GobbleAlpha", body: "Excess return of 9 markets from one week to 12 months after Thanksgiving against buying on a random day of the same year, plus a just-for-fun reading of this year's turkey" },
  ],
};

const AUTOMATION: L<Layer[]> = {
  zh: [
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
  ],
  en: [
    {
      title: "In one line",
      body: (
        <p>
          1987 to 2026 were verified by hand. From then on GitHub Actions collects each season from official sources only, takes the highest-priority value for
          every field, and goes live only after the validation gates and every test pass. If any step fails nothing is written: the site keeps the last version and
          an issue is opened
        </p>
      ),
    },
    {
      title: "Source priority and schedule",
      body: (
        <>
          <ol className="list-decimal space-y-1.5 pl-4">
            <li>Official data: the GovInfo Compilation of Presidential Documents (transcripts, ceremony dates) and AFBF&apos;s own Thanksgiving dinner survey</li>
            <li>Official archive: the American Presidency Project (transcripts GovInfo has not published yet)</li>
            <li>Official news: White House releases and National Turkey Federation releases (name, origin, weight, retirement home)</li>
          </ol>
          <p className="mt-2">
            Market data is refetched on the 1st of every month so unfinished 1 to 12-month returns fill in; from Nov 15 to Dec 31 the season is collected daily. A
            year&apos;s turkey is added only after the ceremony, fields the official sources leave out stay empty rather than guessed, and every turkey page shows
            where each field came from
          </p>
        </>
      ),
    },
    {
      title: "Guarding against errors and silent failure",
      body: (
        <ul className="list-disc space-y-1.5 pl-4">
          <li>
            Sources of equal priority that disagree on a name, weight, state, date or price stop the update; an automatic value changes only for a higher-priority
            source, and hand-verified history is never overwritten
          </li>
          <li>
            Sanity ranges: name format, weight 15 to 70 lb, ceremony within 14 days before Thanksgiving, dinner price within 40% of last year, president matching
            the Wikidata term
          </li>
          <li>Every pytest, the site type check and build, and the API tests must pass before the commit to main and the deploy</li>
          <li>From Dec 10, values the season still lacks are listed in a “Season data incomplete” issue, which closes itself once they are filled</li>
          <li>
            A pre-season rehearsal on Nov 1 deletes last season and rebuilds it from official sources, so a redesigned page or reworded release shows up before the
            ceremony
          </li>
          <li>
            The Cloudflare deploy token is checked monthly and flagged when under 45 days remain; when Wikidata rate-limits, the president terms backup in the repo
            is used
          </li>
        </ul>
      ),
    },
  ],
};

const LINK_ICON = "press inline-flex min-h-7 min-w-7 items-center justify-center gap-1 rounded-ctl text-brand hover:bg-paper";

export function methodMetadata(lang: Lang): Metadata {
  return { title: T.title[lang], alternates: alternates(lang, "/method") };
}

export function MethodPage({ lang }: { lang: Lang }) {
  const meta = load("meta");
  const zh = lang === "zh";
  return (
    <>
      <PageHeader title={T.title[lang]}>{T.lead[lang]}</PageHeader>

      <Section icon="depth" title={T.auto[lang]} lead={T.autoLead[lang]}>
        <Explain title={T.autoTitle[lang]} layers={AUTOMATION[lang]} className="max-w-3xl" />
      </Section>
      <ol className="mt-10 grid gap-4 md:grid-cols-3">
        {STEPS[lang].map((s, i) => (
          <li key={s.name}>
            <Card className="h-full">
              <div className="text-xs text-ink-3">
                {T.step[lang]} {i + 1}
              </div>
              <h2 className="mt-1 font-semibold">{s.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.body}</p>
            </Card>
          </li>
        ))}
      </ol>

      <Section icon="check" title={T.grades[lang]}>
        <Card className="text-sm leading-relaxed text-ink-2">
          <dl className="space-y-2">
            {GRADE_ORDER.map((g) => (
              <div key={g} className="flex items-center gap-3">
                <dt>
                  <Icon name={GRADE_ICON[g]} className="text-base text-ink" tip={`${GRADE_LABEL[lang][g]}: ${GRADE_HINT[lang][g]}`} tipAlign="start" />
                  <span className="icon-label">{GRADE_LABEL[lang][g]}</span>
                </dt>
                <dd>{GRADE_HINT[lang][g]}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex items-start justify-between gap-3">
            <p>
              {zh
                ? `每個檢定 ${meta.n_resamples.toLocaleString("en-US")} 次排列或重抽樣, 固定亂數種子 ${meta.seed}, 結果可重現, 樣本只有約 40 年, 這是一個關於「小樣本 + 多重比較」的教學, 不是投資建議`
                : `Each test runs ${meta.n_resamples.toLocaleString("en-US")} permutations or resamples with the fixed random seed ${meta.seed}, so results reproduce. With only about 40 years of data, this is a lesson in small samples and multiple comparisons, not investment advice`}
            </p>
            <Tip label={`${T.glossary[lang]}: ${T.glossaryHint[lang]}`} align="end">
              <Link href={to(lang, "/glossary#terms")} className={`${LINK_ICON} border border-line`}>
                <Icon name="glossary" className="text-base" />
                <span className="icon-label">{T.glossary[lang]}</span>
              </Link>
            </Tip>
          </div>
        </Card>
      </Section>

      <Section icon="calendar" title={T.freshness[lang]}>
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
            {T.xval[lang]}:{" "}
            {Object.entries(meta.cross_validation_max_diff)
              .map(([k, v]) => `${k} ${(v * 100).toFixed(2)}%`)
              .join(", ")}
          </p>
        </Card>
      </Section>

      <Section icon="external" title={T.sources[lang]}>
        <ul className="grid gap-2 sm:grid-cols-2">
          {meta.sources.map((s) => (
            <li key={s.id} className="min-w-0">
              <a href={s.url} className="lift flex items-start gap-3 rounded-box border border-line bg-card px-4 py-3 text-sm" rel="noopener">
                <span className="min-w-0 flex-1">
                  {s.title}
                  <span className="mt-0.5 block truncate text-xs text-ink-3">{s.url}</span>
                </span>
                <Icon name="external" className="mt-0.5 text-base text-ink-3" tip={T.open[lang]} tipAlign="end" />
              </a>
            </li>
          ))}
        </ul>
      </Section>

      <Section icon="code" title={T.code[lang]}>
        <Card className="text-sm text-ink-2">
          <p className="flex items-center justify-between gap-3">
            {zh ? "公開 JSON API (FastAPI on Cloudflare Workers), 互動文件由 Scalar 產生" : "A public JSON API (FastAPI on Cloudflare Workers) with interactive docs generated by Scalar"}
            <Tip label={T.apiTip[lang]} align="end">
              <a href={SITE.apiDocs} className={`${LINK_ICON} border border-line`}>
                <Icon name="code" className="text-base" />
                <span className="icon-label">{T.apiTip[lang]}</span>
              </a>
            </Tip>
          </p>
          <p className="mt-2 flex items-center justify-between gap-3">
            {zh ? "原始碼與每年自動更新流程" : "Source code and the yearly automatic update workflow"}
            <Tip label={T.repoTip[lang]} align="end">
              <a href={SITE.repo} className={`${LINK_ICON} border border-line`}>
                <Icon name="external" className="text-base" />
                <span className="icon-label">{T.repoTip[lang]}</span>
              </a>
            </Tip>
          </p>
        </Card>
      </Section>
    </>
  );
}
