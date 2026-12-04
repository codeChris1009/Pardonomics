import type { Metadata } from "next";
import Link from "next/link";
import { Entry } from "@/components/Explain";
import { GradeBadge } from "@/components/GradeBadge";
import { Icon } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";
import { PageHeader } from "@/components/ui";
import { load } from "@/lib/data";
import { assetLabel, FAMILY_LABEL, HORIZON_LABEL, splitTarget } from "@/lib/format";
import { FAMILY_INFO, factorInfo, factorKey, TERMS, type TermKey } from "@/lib/glossary";
import { type Family, HorizonSchema, type Indicator } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "指標辭典",
  description: "Pardonomics 每一個數值與指標代表什麼: 一句話、怎麼讀、怎麼算",
};

const ORDER: Family[] = ["gobblealpha", "turquant", "turketrics", "politics", "calendar", "kitchen", "macro", "trend", "spurious"];
const TERM_ORDER: TermKey[] = ["excess", "group_diff", "rho", "trend_rho", "level_r", "diff_r", "n", "p", "q", "grade", "horizon", "percentile", "tilt"];

function variantLabel(ind: Indicator): string {
  const horizon = ind.family === "gobblealpha" ? ind.id.split(".")[2] : splitTarget(ind.target)?.horizon;
  const h = HorizonSchema.safeParse(horizon);
  return h.success ? HORIZON_LABEL[h.data] : "看指標";
}

export default function GlossaryPage() {
  const indicators = load("indicators");
  const { assets } = load("meta");
  const factors = new Map<string, Indicator[]>();
  for (const ind of indicators) {
    const key = factorKey(ind.id);
    factors.set(key, [...(factors.get(key) ?? []), ind]);
  }
  return (
    <>
      <PageHeader title="指標辭典">
        網站上每一個數字代表什麼: 每一項先給一句話, 點開看怎麼讀, 再往下一層看怎麼算; 共 {factors.size} 個因子、{indicators.length} 個指標
      </PageHeader>

      <nav aria-label="辭典目錄" className="mb-10 flex flex-wrap gap-2">
        <Tip label="統計名詞: 超額報酬、p 值、q 值…" align="start">
          <a href="#terms" className="press inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-xs hover:border-feather">
            <Icon name="info" className="text-sm" />
            先看懂這幾個數字
          </a>
        </Tip>
        {ORDER.map((f) => (
          <Tip key={f} label={FAMILY_INFO[f].one}>
            <a href={`#${f}`} className="press inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-xs hover:border-feather">
              <Icon name={FAMILY_INFO[f].icon} className="text-sm" />
              {FAMILY_LABEL[f]}
            </a>
          </Tip>
        ))}
      </nav>

      <section id="terms" className="scroll-mt-24">
        <h2 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <Icon name="info" className="text-xl text-brand" tip="統計名詞解釋" tipAlign="start" />
          先看懂這幾個數字
        </h2>
        <ul className="mt-4 max-w-3xl">
          {TERM_ORDER.map((k) => {
            const t = TERMS[k];
            return <Entry key={k} id={`term-${k}`} title={t.label} one={t.one} read={t.read} how={t.how} />;
          })}
        </ul>
      </section>

      {ORDER.map((family) => {
        const info = FAMILY_INFO[family];
        const keys = [...factors.keys()].filter((k) => factors.get(k)?.[0]?.family === family);
        return (
          <section key={family} id={family} className="mt-14 scroll-mt-24">
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
              <Icon name={info.icon} className="text-xl text-brand" tip={info.one} tipAlign="start" />
              {FAMILY_LABEL[family]}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">
              {info.one}; {info.read}
            </p>
            <ul className="mt-4 max-w-3xl">
              {keys.map((key) => {
                const variants = factors.get(key) ?? [];
                const first = variants[0];
                const depths = factorInfo(key);
                if (!first || !depths) return null;
                const name = family === "gobblealpha" ? `GobbleAlpha: ${assetLabel(key.split(".")[1] ?? "", assets)}` : first.name_zh;
                return (
                  <Entry key={key} id={key} title={name} one={depths.one} read={depths.read} how={depths.how}>
                    <ul className="flex flex-wrap gap-2" aria-label={`${name} 的指標`}>
                      {variants.map((v) => (
                        <li key={v.id}>
                          <Link
                            href={`/indicators/${v.id}`}
                            className="lift press inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs"
                          >
                            <Icon name="arrow" className="text-sm" tip={`看「${variantLabel(v)}」指標的圖表與統計`} tipAlign="start" />
                            {variantLabel(v)}
                            <GradeBadge grade={v.grade} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Entry>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
