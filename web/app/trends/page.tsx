import type { Metadata } from "next";
import { LineChart } from "@/components/charts/LineChart";
import { IndicatorCard } from "@/components/IndicatorCard";
import { Card, PageHeader, Section } from "@/components/ui";
import { load } from "@/lib/data";
import { num, pct } from "@/lib/format";

export const metadata: Metadata = { title: "趨勢與怪談" };

function fmtRecord(value: number, unit: string): string {
  if (unit === "%") return pct(value);
  if (unit === "USD") return `$${num(value, 2)}`;
  return `${num(value, value % 1 ? 1 : 0)} ${unit}`;
}

export default function TrendsPage() {
  const indicators = load("indicators");
  const dinner = load("dinner");
  const records = load("records");
  const meta = load("meta");
  const trends = indicators.filter((i) => i.family === "trend").sort((a, b) => (a.p ?? 1) - (b.p ?? 1));
  const spurious = indicators.filter((i) => i.family === "spurious");
  return (
    <>
      <PageHeader kicker="Trends & Oddities" title="趨勢與怪談">
        真正在變的是這個傳統本身, 下面先看通過檢定的長期趨勢, 再逛偽相關博物館, 最後是感恩節晚餐帳單與紀錄榜
      </PageHeader>

      <Section icon="trend" title="長期趨勢" lead="每一項都對年份做等級相關; 證據等級在同一個趨勢池裡做多重檢定校正">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trends.map((i) => (
            <IndicatorCard key={i.id} indicator={i} />
          ))}
        </div>
      </Section>

      <Section
        icon="unlink"
        title="偽相關博物館"
        lead="兩個都隨時間長大的東西, 畫在一起就會很像, 看水準值相關有多高, 再看逐年變化的相關剩多少"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {spurious.map((i) => (
            <IndicatorCard key={i.id} indicator={i} />
          ))}
        </div>
      </Section>

      <Section
        icon="pot"
        title="感恩節晚餐帳單"
        lead={`AFBF 每年調查 10 人份經典感恩節晚餐的成本 (1986 起), 實質值以 10 月 CPI 換算成 ${meta.latest_year} 年美元`}
      >
        <Card>
          <LineChart
            unit="usd"
            series={[
              { key: "nominal", label: "名目", color: "var(--up)", points: dinner.map((d) => ({ x: d.year, y: d.nominal })) },
              {
                key: "real",
                label: "實質",
                color: "var(--series-2)",
                dashed: true,
                points: dinner.flatMap((d) => (d.real == null ? [] : [{ x: d.year, y: d.real }])),
              },
            ]}
          />
        </Card>
      </Section>

      <Section icon="grid" title="紀錄榜">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {records.map((b) => (
            <Card key={b.id}>
              <h3 className="text-sm font-semibold">{b.title_zh}</h3>
              <ol className="mt-3 space-y-1.5 text-sm">
                {b.entries.map((e, i) => (
                  <li key={`${e.year}-${i}`} className="flex items-baseline justify-between gap-2">
                    <span>
                      <span className="mr-2 text-ink-3">{i + 1}</span>
                      {e.year} {e.label}
                    </span>
                    <span className="tabular-nums text-ink-2">{fmtRecord(e.value, b.unit)}</span>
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
