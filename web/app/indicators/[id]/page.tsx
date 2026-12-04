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
import { FAMILY_LABEL, GRADE_HINT, GRADE_LABEL, pct, pValue, signed } from "@/lib/format";
import { effectTerm, FAMILY_INFO, factorInfo, GRADE_TERM, TERMS } from "@/lib/glossary";
import type { Chart, Indicator } from "@/lib/schemas";

export function generateStaticParams() {
  return load("indicators").map((i) => ({ id: i.id }));
}

export const dynamicParams = false;

type Params = { params: Promise<{ id: string }> };

function find(id: string): Indicator | undefined {
  return load("indicators").find((i) => i.id === decodeURIComponent(id));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const ind = find((await params).id);
  return ind ? { title: ind.name_zh, description: ind.summary_zh } : {};
}

const METHOD_TEXT: Record<Indicator["method"], string> = {
  baseline:
    "對每一個有資料的年份, 取感恩節前最後一個收盤價為起點計算報酬; 對照組是「同一年每一個交易日都當起點」的報酬池, 每年隨機抽一天, 重複上萬次形成虛無分配, 這樣保留了每一年的市場氣候, 只把「感恩節」這個日期打亂",
  group:
    "把年份依條件分成兩組, 比較之後報酬的平均差; p 值來自排列檢定: 把組別標籤隨機打亂上萬次, 看差距至少這麼大的比例",
  rank:
    "用 Spearman 等級相關衡量「越大越好/越差」的單調關係, 不受極端值主導; p 值來自隨機打亂配對的排列檢定",
  trend: "把指標對年份做 Spearman 等級相關, 檢驗這個傳統本身是否隨時間漂移",
  spurious:
    "兩個都隨時間上升的數列, 水準值會高度相關; 改看逐年變化 (差分) 後相關幾乎消失, 這不是檢定, 而是教學展示",
};

function chartReading(chart: Chart): string {
  switch (chart.type) {
    case "bars":
      return "每根長條是一年感恩節後的報酬, 虛線是同一年隨機挑一天買進的平均; 長條多數高過虛線, 才代表感恩節真的特別";
    case "groups":
      return "每一欄是一組年份: 每個點是一年的報酬, 色塊與粗橫線是該組平均, 下方標出平均、上漲比例與年數; 兩組色塊差距就是平均報酬差";
    case "scatter":
      return `每個點是一年: 橫軸是${chart.x_label}, 縱軸是${chart.y_label}; 點如果由左下往右上排, 相關為正`;
  }
}

function layers(ind: Indicator): Layer[] {
  const info = factorInfo(ind.id);
  const term = TERMS[effectTerm(ind)];
  const verdict = ind.grade ? `${GRADE_LABEL[ind.grade]}: ${GRADE_TERM[ind.grade]}` : TERMS.diff_r.read;
  return [
    {
      title: "一句話",
      body: (
        <>
          <p>{info?.one ?? ind.question_zh}</p>
          <p className="mt-2 font-medium text-ink">{verdict}</p>
        </>
      ),
    },
    {
      title: "怎麼讀這些數字",
      reveal: "看怎麼讀",
      body: (
        <ul className="list-disc space-y-1.5 pl-4">
          <li>
            <span className="font-medium text-ink">{ind.effect_label}</span>: {term.read}
          </li>
          {info && <li>{info.read}</li>}
          <li>{chartReading(ind.chart)}</li>
        </ul>
      ),
    },
    {
      title: "怎麼算的",
      reveal: "看完整算法",
      body: (
        <>
          {info && <p>{info.how}</p>}
          <p className="mt-2">{METHOD_TEXT[ind.method]}</p>
          <p className="mt-2">{ind.method === "spurious" ? TERMS.level_r.how : TERMS.q.how}</p>
          <Tip label="這個指標的原始 JSON (另開 API)" align="start" className="mt-3">
            <a href={`/api/v1/indicators/${ind.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline">
              <Icon name="code" className="text-sm" />
              原始資料 JSON
            </a>
          </Tip>
        </>
      ),
    },
  ];
}

function stats(ind: Indicator, effectText: string): TermItem[] {
  const items: TermItem[] = [
    { key: "effect", term: ind.effect_label, value: effectText, define: TERMS[effectTerm(ind)].one },
    { key: "n", term: "樣本年數 n", value: ind.n, define: TERMS.n.read },
    { key: "p", term: "p 值", value: pValue(ind.p), define: `${TERMS.p.one}; ${TERMS.p.read}` },
    { key: "q", term: "q 值 (FDR)", value: pValue(ind.q), define: TERMS.q.read },
  ];
  if (ind.method === "spurious") {
    items.push({ key: "diff", term: "差分後 r", value: signed(ind.extra.diff_r ?? null), define: TERMS.diff_r.read });
  }
  return items;
}

export default async function IndicatorPage({ params }: Params) {
  const ind = find((await params).id);
  if (!ind) notFound();
  const family = load("indicators").filter((i) => i.id !== ind.id && i.id.split(".")[1] === ind.id.split(".")[1] && i.family === ind.family);
  const isReturn = ind.method === "baseline" || ind.method === "group";
  const effectText = ind.effect == null ? "-" : isReturn ? pct(ind.effect) : signed(ind.effect);
  return (
    <>
      <nav className="mb-4 flex items-center gap-1 text-xs text-ink-3" aria-label="麵包屑">
        <Tip label="回到指標實驗室" align="start">
          <Link href="/indicators" className="inline-flex items-center gap-1 hover:text-ink hover:underline">
            <Icon name="lab" className="text-sm" />
            指標實驗室
          </Link>
        </Tip>
        <Icon name="chevron" className="text-xs" tip="下一層: 指標家族" />
        <Tip label={`在指標辭典看「${FAMILY_LABEL[ind.family]}」家族`}>
          <Link href={`/glossary#${ind.family}`} className="inline-flex items-center gap-1 hover:text-ink hover:underline">
            <Icon name={FAMILY_INFO[ind.family].icon} className="text-sm" />
            {FAMILY_LABEL[ind.family]}
          </Link>
        </Tip>
      </nav>
      <PageHeader kicker={ind.name_en} title={ind.name_zh}>
        {ind.question_zh}
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-6">
          <Card>
            <IndicatorChart indicator={ind} />
            <p className="mt-4 text-sm leading-relaxed text-ink-2">{ind.summary_zh}</p>
          </Card>
          <Explain title="這個指標在說什麼" layers={layers(ind)} />
        </div>
        <aside className="space-y-4">
          <Card>
            <GradeBadge grade={ind.grade} align="start" />
            {ind.grade && <p className="mt-2 text-xs leading-relaxed text-ink-2">{GRADE_HINT[ind.grade]}</p>}
            <TermList className="mt-4" items={stats(ind, effectText)} />
          </Card>
          {ind.latest && (
            <Card>
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Icon name="calendar" className="text-base text-ink-3" tip="今年的數值在歷史中的位置" tipAlign="start" />
                今年 ({String(ind.latest.year)}) 落在哪?
              </h2>
              <p className="mt-2 text-sm text-ink-2">
                {"group" in ind.latest
                  ? `屬於「${String(ind.latest.group)}」, 這組歷史平均 ${pct(Number(ind.latest.group_mean))}`
                  : `數值 ${String(ind.latest.value)}, 位於歷史第 ${Math.round(Number(ind.latest.percentile) * 100)} 百分位`}
              </p>
            </Card>
          )}
        </aside>
      </div>
      {family.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-semibold text-ink-2">同一個因子的其他期間</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {family.map((f) => (
              <li key={f.id}>
                <Link href={`/indicators/${f.id}`} className="lift press inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-xs">
                  {f.target ?? f.name_zh} <GradeBadge grade={f.grade} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
