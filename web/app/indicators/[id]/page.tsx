import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GradeBadge } from "@/components/GradeBadge";
import { IndicatorChart } from "@/components/IndicatorChart";
import { Card, PageHeader } from "@/components/ui";
import { load } from "@/lib/data";
import { FAMILY_LABEL, GRADE_HINT, pct, pValue, signed } from "@/lib/format";
import type { Indicator } from "@/lib/schemas";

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

export default async function IndicatorPage({ params }: Params) {
  const ind = find((await params).id);
  if (!ind) notFound();
  const family = load("indicators").filter((i) => i.id !== ind.id && i.id.split(".")[1] === ind.id.split(".")[1] && i.family === ind.family);
  const isReturn = ind.method === "baseline" || ind.method === "group";
  const effectText = ind.effect == null ? "-" : isReturn ? pct(ind.effect) : signed(ind.effect);
  return (
    <>
      <nav className="mb-4 text-xs text-ink-3">
        <Link href="/indicators" className="hover:underline">
          指標實驗室
        </Link>{" "}
        / {FAMILY_LABEL[ind.family]}
      </nav>
      <PageHeader kicker={ind.name_en} title={ind.name_zh}>
        {ind.question_zh}
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <Card>
          <IndicatorChart indicator={ind} />
          <p className="mt-4 text-sm leading-relaxed text-ink-2">{ind.summary_zh}</p>
        </Card>
        <aside className="space-y-4">
          <Card>
            <GradeBadge grade={ind.grade} />
            {ind.grade && <p className="mt-2 text-xs leading-relaxed text-ink-2">{GRADE_HINT[ind.grade]}</p>}
            <dl className="mt-4 grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-ink-3">{ind.effect_label}</dt>
              <dd className="text-right font-semibold tabular-nums">{effectText}</dd>
              <dt className="text-ink-3">樣本年數 n</dt>
              <dd className="text-right tabular-nums">{ind.n}</dd>
              <dt className="text-ink-3">p 值</dt>
              <dd className="text-right tabular-nums">{pValue(ind.p)}</dd>
              <dt className="text-ink-3">q 值 (FDR)</dt>
              <dd className="text-right tabular-nums">{pValue(ind.q)}</dd>
              {ind.method === "spurious" && (
                <>
                  <dt className="text-ink-3">差分後 r</dt>
                  <dd className="text-right tabular-nums">{signed(ind.extra.diff_r ?? null)}</dd>
                </>
              )}
            </dl>
          </Card>
          {ind.latest && (
            <Card>
              <h2 className="text-sm font-semibold">今年 ({String(ind.latest.year)}) 落在哪?</h2>
              <p className="mt-2 text-sm text-ink-2">
                {"group" in ind.latest
                  ? `屬於「${String(ind.latest.group)}」, 這組歷史平均 ${pct(Number(ind.latest.group_mean))}`
                  : `數值 ${String(ind.latest.value)}, 位於歷史第 ${Math.round(Number(ind.latest.percentile) * 100)} 百分位`}
              </p>
            </Card>
          )}
          <Card>
            <h2 className="text-sm font-semibold">怎麼算的</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-2">{METHOD_TEXT[ind.method]}</p>
            <a href={`/api/v1/indicators/${ind.id}`} className="mt-3 inline-block text-xs text-brand hover:underline">
              原始資料 JSON →
            </a>
          </Card>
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
