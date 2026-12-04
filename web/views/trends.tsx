import type { Metadata } from "next";
import { LineChart } from "@/components/charts/LineChart";
import { IndicatorCard } from "@/components/IndicatorCard";
import { Card, PageHeader, Section } from "@/components/ui";
import { load } from "@/lib/data";
import { num, pct, turkeyName } from "@/lib/format";
import { alternates, type L, type Lang } from "@/lib/i18n";

const T = {
  title: { zh: "趨勢與怪談", en: "Trends & Oddities" },
  lead: {
    zh: "真正在變的是這個傳統本身, 下面先看通過檢定的長期趨勢, 再逛偽相關博物館, 最後是感恩節晚餐帳單與紀錄榜",
    en: "What really changes is the tradition itself. First the long-run trends that pass the tests, then the museum of spurious correlations, and finally the Thanksgiving dinner bill and the record boards",
  },
  trends: { zh: "Long-run Trends 長期趨勢", en: "Long-run trends" },
  trendsLead: {
    zh: "每一項都對年份做等級相關; 證據等級在同一個趨勢池裡做多重檢定校正",
    en: "Each one is rank-correlated with the year; evidence grades are corrected for multiple testing within the trend pool",
  },
  spurious: { zh: "Spurious Correlation 偽相關博物館", en: "Museum of spurious correlations" },
  spuriousLead: {
    zh: "兩個都隨時間長大的東西, 畫在一起就會很像, 看水準值相關有多高, 再看逐年變化的相關剩多少",
    en: "Two things that both grow over time look alike when plotted together; see how high the level correlation is, then how little is left in the year-over-year changes",
  },
  dinner: { zh: "AFBF 感恩節晚餐帳單", en: "The AFBF Thanksgiving dinner bill" },
  nominal: { zh: "名目", en: "Nominal" },
  real: { zh: "實質", en: "Real" },
  records: { zh: "紀錄榜", en: "Record boards" },
} satisfies Record<string, L>;

function fmtRecord(value: number, unit: string): string {
  if (unit === "%") return pct(value);
  if (unit === "USD") return `$${num(value, 2)}`;
  return `${num(value, value % 1 ? 1 : 0)} ${unit}`;
}

export function trendsMetadata(lang: Lang): Metadata {
  return { title: T.title[lang], alternates: alternates(lang, "/trends") };
}

export function TrendsPage({ lang }: { lang: Lang }) {
  const indicators = load("indicators");
  const dinner = load("dinner");
  const records = load("records");
  const meta = load("meta");
  const zh = lang === "zh";
  const trends = indicators.filter((i) => i.family === "trend").sort((a, b) => (a.p ?? 1) - (b.p ?? 1));
  const spurious = indicators.filter((i) => i.family === "spurious");
  return (
    <>
      <PageHeader kicker={zh ? "Trends & Oddities" : undefined} title={T.title[lang]}>
        {T.lead[lang]}
      </PageHeader>

      <Section icon="trend" title={T.trends[lang]} lead={T.trendsLead[lang]}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trends.map((i) => (
            <IndicatorCard key={i.id} indicator={i} lang={lang} />
          ))}
        </div>
      </Section>

      <Section icon="unlink" title={T.spurious[lang]} lead={T.spuriousLead[lang]}>
        <div className="grid gap-4 sm:grid-cols-2">
          {spurious.map((i) => (
            <IndicatorCard key={i.id} indicator={i} lang={lang} />
          ))}
        </div>
      </Section>

      <Section
        icon="pot"
        title={T.dinner[lang]}
        lead={
          zh
            ? `AFBF 每年調查 10 人份經典感恩節晚餐的成本 (1986 起), 實質值以 10 月 CPI 換算成 ${meta.latest_year} 年美元`
            : `AFBF surveys the cost of a classic Thanksgiving dinner for 10 every year (since 1986); real values use October CPI to convert into ${meta.latest_year} dollars`
        }
      >
        <Card>
          <LineChart
            unit="usd"
            series={[
              { key: "nominal", label: T.nominal[lang], color: "var(--up)", points: dinner.map((d) => ({ x: d.year, y: d.nominal })) },
              {
                key: "real",
                label: T.real[lang],
                color: "var(--series-2)",
                dashed: true,
                points: dinner.flatMap((d) => (d.real == null ? [] : [{ x: d.year, y: d.real }])),
              },
            ]}
          />
        </Card>
      </Section>

      <Section icon="grid" title={T.records[lang]}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {records.map((b) => (
            <Card key={b.id}>
              <h3 className="text-sm font-semibold">{zh ? b.title_zh : b.title_en}</h3>
              <ol className="mt-3 space-y-1.5 text-sm">
                {b.entries.map((e, i) => (
                  <li key={`${e.year}-${i}`} className="flex items-baseline justify-between gap-2">
                    <span>
                      <span className="mr-2 text-ink-3">{i + 1}</span>
                      {e.year} {turkeyName(e.label, lang)}
                    </span>
                    <span className="tabular-nums text-ink-2">{fmtRecord(e.value, zh ? b.unit : b.unit_en)}</span>
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}
