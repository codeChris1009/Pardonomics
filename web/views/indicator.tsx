import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Explain, type Layer, TermList, type TermItem } from "@/components/Explain";
import { GradeBadge } from "@/components/GradeBadge";
import { Icon } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";
import { IndicatorChart } from "@/components/IndicatorChart";
import { Card, PageHeader } from "@/components/ui";
import { load } from "@/lib/data";
import { FAMILY_LABEL, GRADE_HINT, GRADE_LABEL, HORIZON_LABEL, pct, pValue, signed, splitTarget } from "@/lib/format";
import { effectTerm, FAMILY_ICON, factorInfo, glossary } from "@/lib/glossary";
import { alternates, type L, type Lang, pick, to } from "@/lib/i18n";
import type { Chart, Indicator } from "@/lib/schemas";

export type IdParams = { params: Promise<{ id: string }> };

export function indicatorParams() {
  return load("indicators").map((i) => ({ id: i.id }));
}

function find(id: string): Indicator | undefined {
  return load("indicators").find((i) => i.id === decodeURIComponent(id));
}

export async function indicatorMetadata({ params }: IdParams, lang: Lang): Promise<Metadata> {
  const ind = find((await params).id);
  if (!ind) return {};
  return {
    title: pick(ind, "name", lang),
    description: pick(ind, "summary", lang),
    alternates: alternates(lang, `/indicators/${ind.id}`),
  };
}

const T = {
  crumbs: { zh: "麵包屑", en: "Breadcrumb" },
  lab: { zh: "回到 Indicator Lab 指標實驗室", en: "Back to the Indicator Lab" },
  next: { zh: "下一層: 指標家族", en: "Next level: indicator family" },
  family: { zh: "在指標辭典看這個家族", en: "This family in the glossary" },
  explain: { zh: "這個指標在說什麼", en: "What this indicator says" },
  one: { zh: "一句話", en: "In one line" },
  read: { zh: "怎麼讀這些數字", en: "How to read the numbers" },
  how: { zh: "怎麼算的", en: "How it is computed" },
  json: { zh: "原始資料 JSON: 這個指標的 API 回應", en: "Raw JSON: this indicator from the API" },
  diff: { zh: "Differenced r 差分後相關", en: "Differenced r" },
  latestTip: { zh: "今年的數值在歷史中的位置", en: "Where this year's value sits in history" },
  others: { zh: "同一個因子的其他期間", en: "The same factor at other horizons" },
} satisfies Record<string, L>;

const METHOD_TEXT: L<Record<Indicator["method"], string>> = {
  zh: {
    baseline:
      "對每一個有資料的年份, 取感恩節前最後一個收盤價為起點計算報酬; 對照組是「同一年每一個交易日都當起點」的報酬池, 每年隨機抽一天, 重複上萬次形成虛無分配, 這樣保留了每一年的市場氣候, 只把「感恩節」這個日期打亂",
    group: "把年份依條件分成兩組, 比較之後報酬的平均差; p 值來自排列檢定: 把組別標籤隨機打亂上萬次, 看差距至少這麼大的比例",
    rank: "用 Spearman 等級相關衡量「越大越好/越差」的單調關係, 不受極端值主導; p 值來自隨機打亂配對的排列檢定",
    trend: "把指標對年份做 Spearman 等級相關, 檢驗這個傳統本身是否隨時間漂移",
    spurious: "兩個都隨時間上升的數列, 水準值會高度相關; 改看逐年變化 (差分) 後相關幾乎消失, 這不是檢定, 而是教學展示",
  },
  en: {
    baseline:
      "For every year with data, the return starts at the last close before Thanksgiving. The control is a pool of returns starting on every trading day of the same year; one day is drawn per year and the draw is repeated thousands of times to form the null distribution. That keeps each year's market climate and only shuffles the Thanksgiving date",
    group: "Years are split into two groups by the condition and the average later returns are compared; the p-value comes from a permutation test: group labels are shuffled thousands of times to see how often a gap at least this large appears",
    rank: "Spearman rank correlation measures a monotonic bigger-is-better (or worse) relationship without letting extreme years dominate; the p-value comes from a permutation test that shuffles the pairs",
    trend: "Spearman rank correlation of the measure against the year, testing whether the tradition itself drifts over time",
    spurious:
      "Two series that both rise over time correlate strongly in levels; in year-over-year changes (differences) the correlation nearly vanishes. This is a teaching exhibit, not a test",
  },
};

function chartReading(chart: Chart, lang: Lang): string {
  switch (chart.type) {
    case "bars":
      return lang === "zh"
        ? "每根長條是一年感恩節後的報酬, 虛線是同一年隨機挑一天買進的平均; 長條多數高過虛線, 才代表感恩節真的特別"
        : "Each bar is one year's return after Thanksgiving and the dashed line is the average of buying on a random day of the same year; only if most bars clear the line is Thanksgiving really special";
    case "groups":
      return lang === "zh"
        ? "每一欄是一組年份: 每個點是一年的報酬, 色塊與粗橫線是該組平均, 下方標出平均、上漲比例與年數; 兩組色塊差距就是平均報酬差"
        : "Each column is a group of years: every dot is one year's return, the shaded block and thick line mark the group mean, with the mean, share of up years and count underneath; the gap between the blocks is the mean difference";
    case "scatter":
      return lang === "zh"
        ? `每個點是一年: 橫軸是${chart.x_label}, 縱軸是${chart.y_label}; 點如果由左下往右上排, 相關為正`
        : `Each dot is one year: ${chart.x_label_en} across, ${chart.y_label_en} up; dots rising from bottom left to top right mean a positive correlation`;
  }
}

function layers(ind: Indicator, lang: Lang): Layer[] {
  const g = glossary(lang);
  const info = factorInfo(ind.id, lang);
  const term = g.terms[effectTerm(ind)];
  const verdict = ind.grade ? `${GRADE_LABEL[lang][ind.grade]}: ${g.gradeTerm[ind.grade]}` : g.terms.diff_r.read;
  return [
    {
      title: T.one[lang],
      body: (
        <>
          <p>{info?.one ?? pick(ind, "question", lang)}</p>
          <p className="mt-2 font-medium text-ink">{verdict}</p>
        </>
      ),
    },
    {
      title: T.read[lang],
      body: (
        <ul className="list-disc space-y-1.5 pl-4">
          <li>
            <span className="font-medium text-ink">{term.label}</span>: {term.read}
          </li>
          {info && <li>{info.read}</li>}
          <li>{chartReading(ind.chart, lang)}</li>
        </ul>
      ),
    },
    {
      title: T.how[lang],
      body: (
        <>
          {info && <p>{info.how}</p>}
          <p className="mt-2">{METHOD_TEXT[lang][ind.method]}</p>
          <p className="mt-2">{ind.method === "spurious" ? g.terms.level_r.how : g.terms.q.how}</p>
          <Tip label={T.json[lang]} align="start" className="mt-3">
            <a
              href={`/api/v1/indicators/${ind.id}`}
              className="press inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-ctl border border-line px-1.5 text-xs text-brand hover:border-feather"
            >
              <Icon name="code" className="text-base" />
              <span className="icon-label">{T.json[lang]}</span>
            </a>
          </Tip>
        </>
      ),
    },
  ];
}

function stats(ind: Indicator, effectText: string, lang: Lang): TermItem[] {
  const g = glossary(lang);
  const effect = g.terms[effectTerm(ind)];
  const items: TermItem[] = [
    { key: "effect", term: effect.label, value: effectText, define: effect.one },
    { key: "n", term: g.terms.n.label, value: ind.n, define: g.terms.n.read },
    { key: "p", term: g.terms.p.label, value: pValue(ind.p), define: `${g.terms.p.one}; ${g.terms.p.read}` },
    { key: "q", term: g.terms.q.label, value: pValue(ind.q), define: g.terms.q.read },
  ];
  if (ind.method === "spurious") {
    items.push({ key: "diff", term: T.diff[lang], value: signed(ind.extra.diff_r ?? null), define: g.terms.diff_r.read });
  }
  return items;
}

function latestText(latest: NonNullable<Indicator["latest"]>, lang: Lang): string {
  if ("group" in latest) {
    const group = String(lang === "zh" ? latest.group : latest.group_en);
    const mean = pct(Number(latest.group_mean));
    return lang === "zh" ? `屬於「${group}」, 這組歷史平均 ${mean}` : `In “${group}”; this group's historical mean is ${mean}`;
  }
  const rank = Math.round(Number(latest.percentile) * 100);
  return lang === "zh" ? `數值 ${String(latest.value)}, 位於歷史第 ${rank} 百分位` : `Value ${String(latest.value)}, at the ${rank}th percentile of history`;
}

function variantLabel(ind: Indicator, lang: Lang): string {
  const target = splitTarget(ind.target);
  return target ? HORIZON_LABEL[lang][target.horizon] : pick(ind, "name", lang);
}

const CRUMB = "press inline-flex min-h-7 min-w-7 items-center justify-center gap-1 rounded-ctl hover:bg-card hover:text-ink";

export async function IndicatorPage({ params, lang }: IdParams & { lang: Lang }) {
  const ind = find((await params).id);
  if (!ind) notFound();
  const family = load("indicators").filter(
    (i) => i.id !== ind.id && i.id.split(".")[1] === ind.id.split(".")[1] && i.family === ind.family,
  );
  const isReturn = ind.method === "baseline" || ind.method === "group";
  const effectText = ind.effect == null ? "-" : isReturn ? pct(ind.effect) : signed(ind.effect);
  const familyLabel = FAMILY_LABEL[lang][ind.family];
  return (
    <>
      <nav className="mb-4 flex items-center gap-1 text-xs text-ink-3" aria-label={T.crumbs[lang]}>
        <Tip label={T.lab[lang]} align="start">
          <Link href={to(lang, "/indicators")} className={CRUMB}>
            <Icon name="lab" className="text-base" />
            <span className="icon-label">{T.lab[lang]}</span>
          </Link>
        </Tip>
        <Icon name="chevron" className="text-xs" tip={T.next[lang]} />
        <Tip label={`${T.family[lang]}: ${familyLabel}`}>
          <Link href={to(lang, `/glossary#${ind.family}`)} className={CRUMB}>
            <Icon name={FAMILY_ICON[ind.family]} className="text-base" />
            <span className="icon-label">{familyLabel}</span>
          </Link>
        </Tip>
      </nav>
      <PageHeader kicker={lang === "zh" ? ind.name_en : familyLabel} title={pick(ind, "name", lang)}>
        {pick(ind, "question", lang)}
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-6">
          <Card>
            <IndicatorChart indicator={ind} />
            <p className="mt-4 text-sm leading-relaxed text-ink-2">{pick(ind, "summary", lang)}</p>
          </Card>
          <Explain title={T.explain[lang]} layers={layers(ind, lang)} />
        </div>
        <aside className="space-y-4">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs leading-relaxed text-ink-2">
                {ind.grade ? GRADE_HINT[lang][ind.grade] : glossary(lang).families.spurious.read}
              </p>
              <GradeBadge grade={ind.grade} lang={lang} align="end" />
            </div>
            <TermList className="mt-4" items={stats(ind, effectText, lang)} />
          </Card>
          {ind.latest && (
            <Card>
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                {lang === "zh" ? `今年 (${String(ind.latest.year)}) 落在哪?` : `Where does ${String(ind.latest.year)} sit?`}
                <Icon name="calendar" className="text-base text-ink-3" tip={T.latestTip[lang]} tipAlign="end" />
              </h2>
              <p className="mt-2 text-sm text-ink-2">{latestText(ind.latest, lang)}</p>
            </Card>
          )}
        </aside>
      </div>
      {family.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-semibold text-ink-2">{T.others[lang]}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {family.map((f) => (
              <li key={f.id}>
                <Link
                  href={to(lang, `/indicators/${f.id}`)}
                  className="lift press inline-flex items-center gap-2 rounded-ctl border border-line bg-card py-1 pl-3 pr-1 text-xs"
                >
                  {variantLabel(f, lang)} <GradeBadge grade={f.grade} lang={lang} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
