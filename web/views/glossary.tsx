import type { Metadata } from "next";
import Link from "next/link";
import { Entry } from "@/components/Explain";
import { GradeBadge } from "@/components/GradeBadge";
import { Icon } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";
import { PageHeader } from "@/components/ui";
import { load } from "@/lib/data";
import { assetLabel, FAMILY_LABEL, HORIZON_LABEL, splitTarget } from "@/lib/format";
import { FAMILY_ICON, factorInfo, factorKey, glossary, TERM_KEYS } from "@/lib/glossary";
import { alternates, type L, type Lang, pick, to } from "@/lib/i18n";
import { type Family, HorizonSchema, type Indicator } from "@/lib/schemas";

const ORDER: Family[] = ["gobblealpha", "turquant", "turketrics", "politics", "calendar", "kitchen", "macro", "trend", "spurious"];

const T = {
  title: { zh: "Glossary 指標辭典", en: "Glossary" },
  description: {
    zh: "Pardonomics 每一個數值與指標代表什麼: 一句話、怎麼讀、怎麼算",
    en: "What every Pardonomics number and indicator means: in one line, how to read it, how it is computed",
  },
  toc: { zh: "辭典目錄", en: "Glossary contents" },
  terms: { zh: "Key Statistics 先看懂這幾個數字", en: "Start with these numbers" },
  termsTip: { zh: "統計名詞: 超額報酬、p 值、q 值…", en: "Statistics: excess return, p-value, q-value…" },
  indicator: { zh: "看指標", en: "Open" },
  of: { zh: "的指標", en: "indicators" },
} satisfies Record<string, L>;

function variantLabel(ind: Indicator, lang: Lang): string {
  const horizon = ind.family === "gobblealpha" ? ind.id.split(".")[2] : splitTarget(ind.target)?.horizon;
  const h = HorizonSchema.safeParse(horizon);
  return h.success ? HORIZON_LABEL[lang][h.data] : T.indicator[lang];
}

const CHIP = "press inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-ctl border border-line bg-card px-1.5 text-xs hover:border-feather";

export function glossaryMetadata(lang: Lang): Metadata {
  return { title: T.title[lang], description: T.description[lang], alternates: alternates(lang, "/glossary") };
}

export function GlossaryPage({ lang }: { lang: Lang }) {
  const g = glossary(lang);
  const indicators = load("indicators");
  const { assets } = load("meta");
  const factors = new Map<string, Indicator[]>();
  for (const ind of indicators) {
    const key = factorKey(ind.id);
    factors.set(key, [...(factors.get(key) ?? []), ind]);
  }
  return (
    <>
      <PageHeader title={T.title[lang]}>
        {lang === "zh"
          ? `網站上每一個數字代表什麼: 每一項先給一句話, 點開看怎麼讀, 再往下一層看怎麼算; 共 ${factors.size} 個因子、${indicators.length} 個指標`
          : `What every number on the site means: each entry starts with one line, opens to show how to read it, and goes one layer deeper for how it is computed. ${factors.size} factors, ${indicators.length} indicators`}
      </PageHeader>

      <nav aria-label={T.toc[lang]} className="mb-10 flex flex-wrap gap-2">
        <Tip label={`${T.terms[lang]}: ${T.termsTip[lang]}`} align="start">
          <a href="#terms" className={CHIP}>
            <Icon name="info" className="text-base" />
            <span className="icon-label">{T.terms[lang]}</span>
          </a>
        </Tip>
        {ORDER.map((f) => (
          <Tip key={f} label={`${FAMILY_LABEL[lang][f]}: ${g.families[f].one}`}>
            <a href={`#${f}`} className={CHIP}>
              <Icon name={FAMILY_ICON[f]} className="text-base" />
              <span className="icon-label">{FAMILY_LABEL[lang][f]}</span>
            </a>
          </Tip>
        ))}
      </nav>

      <section id="terms" className="scroll-mt-24">
        <h2 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <Icon name="info" className="text-xl text-brand" tip={T.termsTip[lang]} tipAlign="start" />
          {T.terms[lang]}
        </h2>
        <ul className="mt-4 max-w-3xl">
          {TERM_KEYS.map((k) => {
            const t = g.terms[k];
            return <Entry key={k} id={`term-${k}`} title={t.label} one={t.one} read={t.read} how={t.how} />;
          })}
        </ul>
      </section>

      {ORDER.map((family) => {
        const info = g.families[family];
        const keys = [...factors.keys()].filter((k) => factors.get(k)?.[0]?.family === family);
        return (
          <section key={family} id={family} className="mt-14 scroll-mt-24">
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
              <Icon name={FAMILY_ICON[family]} className="text-xl text-brand" tip={info.one} tipAlign="start" />
              {FAMILY_LABEL[lang][family]}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">
              {info.one}; {info.read}
            </p>
            <ul className="mt-4 max-w-3xl">
              {keys.map((key) => {
                const variants = factors.get(key) ?? [];
                const first = variants[0];
                const depths = factorInfo(key, lang);
                if (!first || !depths) return null;
                const name = family === "gobblealpha" ? `GobbleAlpha: ${assetLabel(key.split(".")[1] ?? "", assets, lang)}` : pick(first, "name", lang);
                return (
                  <Entry key={key} id={key} title={name} one={depths.one} read={depths.read} how={depths.how}>
                    <ul className="flex flex-wrap gap-2" aria-label={`${name} ${T.of[lang]}`}>
                      {variants.map((v) => (
                        <li key={v.id}>
                          <Link
                            href={to(lang, `/indicators/${v.id}`)}
                            className="lift press inline-flex items-center gap-2 rounded-ctl border border-line bg-card py-1 pl-3 pr-1 text-xs"
                          >
                            {variantLabel(v, lang)}
                            <GradeBadge grade={v.grade} lang={lang} />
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
