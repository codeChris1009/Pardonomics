import type { Metadata } from "next";
import Link from "next/link";
import { AlphaHeatmap } from "@/components/AlphaHeatmap";
import { GradeBadge } from "@/components/GradeBadge";
import { Icon, type IconName } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";
import { IndicatorCard } from "@/components/IndicatorCard";
import { TerrainLoader } from "@/components/TerrainLoader";
import { Card, Section, Signed, Stat } from "@/components/ui";
import { dataset } from "@/lib/data";
import { GRADE_LABEL, HORIZONS, pct, plainPct } from "@/lib/format";
import { WORD } from "@/lib/words";
import { alternates, type L, type Lang, pick, to } from "@/lib/i18n";

const T = {
  h1a: { zh: "白宮每年赦免一隻火雞,", en: "Every year the White House pardons a turkey." },
  h1b: { zh: "華爾街有沒有跟著被赦免?", en: "Does Wall Street get pardoned too?" },
  lead: {
    zh: "以 Turquant 火雞量化萃取火雞體重、名字、產地與典禮笑聲, 交給 Turketrics 火雞計量做排列檢定與多重檢定校正, 最後輸出 GobbleAlpha 咯咯超額報酬: 感恩節後 1 週到 12 個月, 九種市場的表現",
    en: "Turquant extracts the turkey's weight, name, origin and ceremony laughter; Turketrics runs permutation tests with multiple-testing correction; GobbleAlpha reports the excess return of nine markets from one week to twelve months after Thanksgiving",
  },
  terrain: {
    zh: "3D GobbleAlpha 地形: 9 種市場 x 5 個期間, 高度 = 超額報酬, 可拖曳旋轉",
    en: "3D GobbleAlpha terrain: 9 markets x 5 horizons, height = excess return, drag to rotate",
  },
  yearsLabel: { zh: "受赦免火雞年份", en: "Turkey years" },
  yearsHint: { zh: "資料涵蓋的感恩節年份數", en: "Thanksgivings covered by the data" },
  yearsNote: { zh: "正式赦免始於 1989", en: "official pardons began in 1989" },
  countLabel: { zh: "指標數量", en: "Indicators" },
  countHint: { zh: "檢定過的指標總數 (因子 x 市場 x 期間)", en: "Indicators tested (factor x market x horizon)" },
  countNote: { zh: "次排列/重抽樣", en: "permutations / resamples" },
  sigLabel: { zh: "Significant 統計顯著", en: "Significant" },
  sigHint: { zh: "多重檢定校正後 q < 0.05 的指標數", en: "Indicators with q < 0.05 after multiple-testing correction" },
  sigNote: { zh: "通過 BH-FDR 多重檢定校正", en: "survive BH-FDR correction" },
  alphaLabel: { zh: "標普 6 個月 GobbleAlpha", en: "S&P 500 6-month GobbleAlpha" },
  alphaHint: {
    zh: "感恩節後買進持有 6 個月, 比同年隨機一天多賺多少",
    en: "How much more buying after Thanksgiving and holding 6 months earned than a random day of the same year",
  },
  grade: { zh: "證據等級", en: "Evidence grade" },
  tiltInfo: { zh: "這些數字代表什麼", en: "What these numbers mean" },
  tiltHint: { zh: "偏多、偏空與傾斜怎麼算", en: "how bullish, bearish and tilt are computed" },
  trends: { zh: "Significant Trends 真的有的趨勢", en: "The trends that are real" },
  trendsLead: {
    zh: "通過多重檢定的結果, 全都是赦免典禮本身的變化, 而不是股市, 總統越來越愛講笑話, 火雞名字越來越像菜單",
    en: "Everything that survives multiple testing is about the ceremony itself, not the market: presidents joke more and more, and turkey names read more and more like a menu",
  },
  fragile: { zh: "p-hacking 最像真的巧合", en: "Coincidences that look real" },
  heatmap: { zh: "GobbleAlpha Heatmap 熱度圖", en: "GobbleAlpha heatmap" },
  heatmapLead: {
    zh: "感恩節後買進 vs 同一年隨便挑一天買進, 點任一格看每一年的長條圖",
    en: "Buying after Thanksgiving vs buying on a random day of the same year; open any cell for the year-by-year bars",
  },
  verdict: { zh: "TL;DR 一句話結論", en: "The short version" },
} satisfies Record<string, L>;

const CTAS: { path: string; icon: IconName; word: L; name: L; hint: L; primary?: boolean }[] = [
  { path: "/indicators", icon: "lab", primary: true, word: WORD.indicators, name: { zh: "Indicator Lab 指標實驗室", en: "Indicator Lab" }, hint: { zh: "全部指標, 可篩選與搜尋", en: "every indicator, filterable and searchable" } },
  { path: "/turkeys", icon: "book", word: WORD.almanac, name: { zh: "火雞年鑑", en: "Turkey Almanac" }, hint: { zh: "1987 年起每一隻火雞", en: "every turkey since 1987" } },
  { path: "/glossary", icon: "glossary", word: WORD.glossary, name: { zh: "Glossary 指標辭典", en: "Glossary" }, hint: { zh: "每個數值與指標代表什麼", en: "what every number and indicator means" } },
];

export function homeMetadata(lang: Lang): Metadata {
  return { alternates: alternates(lang, "/") };
}

export function HomePage({ lang }: { lang: Lang }) {
  const { indicators, reading, meta, years } = dataset();
  const graded = indicators.filter((i) => i.grade);
  const significant = graded.filter((i) => i.grade === "significant");
  const fragile = graded.filter((i) => i.grade === "fragile");
  const spx6 = indicators.find((i) => i.id === "gobblealpha.spx.6m");
  const cells = meta.assets.flatMap((a, row) =>
    HORIZONS.flatMap((h, col) => {
      const v = indicators.find((i) => i.id === `gobblealpha.${a.key}.${h}`)?.effect;
      return v == null ? [] : [{ row, col, value: v }];
    }),
  );
  const latest = years[years.length - 1];
  const zh = lang === "zh";

  return (
    <>
      <section className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Turquant → Turketrics → GobbleAlpha</p>
          <h1 className="mt-3 font-display text-[1.7rem] font-semibold leading-[1.2] tracking-tight sm:text-5xl">
            <span className="block">{T.h1a[lang]}</span>
            <span className="block">{T.h1b[lang]}</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-2">{T.lead[lang]}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {CTAS.map((c) => (
              <Tip key={c.path} label={`${c.name[lang]}: ${c.hint[lang]}`}>
                <Link
                  href={to(lang, c.path)}
                  className={`press inline-flex min-h-11 items-center justify-center gap-2 rounded-ctl px-4 text-sm font-semibold ${
                    c.primary ? "bg-brand text-brand-ink shadow-sm hover:shadow-md" : "border border-line bg-card hover:border-feather"
                  }`}
                >
                  <Icon name={c.icon} className="text-xl" word={c.word[lang]} />
                </Link>
              </Tip>
            ))}
          </div>
        </div>
        <div className="relative h-[280px] min-w-0 sm:h-[380px]">
          <TerrainLoader cells={cells} rows={meta.assets.length} cols={HORIZONS.length} />
          <p className="absolute bottom-2 left-3 text-[11px] text-ink-3">{T.terrain[lang]}</p>
        </div>
      </section>

      <section className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="turkey" hint={T.yearsHint[lang]} label={T.yearsLabel[lang]} value={`${years.length}`} note={`${years[0]?.year}-${latest?.year}, ${T.yearsNote[lang]}`} />
        <Stat icon="grid" hint={T.countHint[lang]} label={T.countLabel[lang]} value={`${indicators.length}`} note={`${meta.n_resamples.toLocaleString("en-US")} ${T.countNote[lang]}`} />
        <Stat icon="check" hint={T.sigHint[lang]} label={T.sigLabel[lang]} value={`${significant.length}`} note={T.sigNote[lang]} />
        <Stat
          icon="alpha"
          hint={T.alphaHint[lang]}
          label={T.alphaLabel[lang]}
          value={pct(spx6?.effect)}
          note={spx6?.grade ? `${T.grade[lang]}: ${GRADE_LABEL[lang][spx6.grade]}` : undefined}
        />
      </section>

      <Section
        icon="turkey"
        title={zh ? `${reading.year} Turkey Reading 火雞讀數: ${reading.turkey} & ${reading.alternate}` : `${reading.year} turkey reading: ${reading.turkey} & ${reading.alternate}`}
        lead={
          zh
            ? `把今年的火雞丟進每一個分組因子, 看它落在哪一組、那一組歷史上之後 6 個月的標普 500 平均比全部年份多或少多少, ${reading.bullish} 個偏多、${reading.bearish} 個偏空; 純屬娛樂`
            : `This year's turkey goes through every group factor: which group it lands in, and how that group's S&P 500 return over the next 6 months compares with all years. ${reading.bullish} bullish, ${reading.bearish} bearish; for fun only`
        }
      >
        <Card>
          <ul className="divide-y divide-line">
            {reading.signals.map((s) => {
              const w = Math.min(100, (Math.abs(s.tilt) / 0.06) * 100);
              return (
                <li key={s.id} className="-mx-2 grid grid-cols-[1fr_auto] items-center gap-3 rounded-ctl px-2 py-2.5 transition-colors hover:bg-paper sm:grid-cols-[14rem_1fr_6rem_auto]">
                  <Link href={to(lang, `/indicators/${s.id}`)} className="text-sm font-medium hover:underline">
                    {pick(s, "name", lang)}
                    <span className="ml-2 text-xs font-normal text-ink-3">{zh ? s.group : s.group_en}</span>
                  </Link>
                  <div className="col-span-2 row-start-2 flex h-2 overflow-hidden rounded-ctl bg-paper sm:col-span-1 sm:row-start-auto" aria-hidden>
                    <div className="w-1/2">
                      {s.tilt < 0 && <div className="grow-x ml-auto h-2 origin-right rounded-l-ctl bg-down" style={{ width: `${w}%` }} />}
                    </div>
                    <div className="w-1/2 border-l border-ink-3">
                      {s.tilt >= 0 && <div className="grow-x h-2 origin-left rounded-r-ctl bg-up" style={{ width: `${w}%` }} />}
                    </div>
                  </div>
                  <span className="text-right text-sm">
                    <Signed value={s.tilt} text={pct(s.tilt)} />
                  </span>
                  <span className="hidden sm:block">
                    <GradeBadge grade={s.grade} lang={lang} />
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex items-start justify-between gap-3">
            <p className="text-xs text-ink-3">
              {zh
                ? `全部年份平均 ${pct(reading.overall_mean)}; 平均傾斜 ${pct(reading.mean_tilt)}, 大多數訊號的證據等級是「巧合」, 請當成星座運勢看待`
                : `All-years mean ${pct(reading.overall_mean)}; mean tilt ${pct(reading.mean_tilt)}. Most signals are graded Chance, so read this like a horoscope`}
            </p>
            <Tip label={`${T.tiltInfo[lang]}: ${T.tiltHint[lang]}`} align="end" className="shrink-0">
              <Link
                href={to(lang, "/glossary#term-tilt")}
                className="press inline-flex min-h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-ctl border border-line px-2 text-xs text-brand hover:border-feather"
              >
                <Icon name="info" className="text-base" word={WORD.info[lang]} />
              </Link>
            </Tip>
          </div>
        </Card>
      </Section>

      <Section icon="trend" title={T.trends[lang]} lead={T.trendsLead[lang]}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {significant.map((i) => (
            <IndicatorCard key={i.id} indicator={i} lang={lang} />
          ))}
        </div>
      </Section>

      {fragile.length > 0 && (
        <Section
          icon="alert"
          title={T.fragile[lang]}
          lead={
            zh
              ? `單看 p < 0.05 很誘人, 但同時測了 ${graded.length} 個假設, 校正後就不成立, 這就是 p-hacking 的長相`
              : `p < 0.05 on its own is tempting, but ${graded.length} hypotheses were tested at once and these fail after correction: this is what p-hacking looks like`
          }
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fragile.map((i) => (
              <IndicatorCard key={i.id} indicator={i} lang={lang} />
            ))}
          </div>
        </Section>
      )}

      <Section icon="alpha" title={T.heatmap[lang]} lead={T.heatmapLead[lang]}>
        <Card>
          <AlphaHeatmap indicators={indicators} assets={meta.assets} lang={lang} />
        </Card>
      </Section>

      <Section icon="check" title={T.verdict[lang]}>
        <Card className="text-sm leading-relaxed text-ink-2">
          <p>
            {zh
              ? `感恩節後 6 個月, 標普 500 有 ${plainPct(spx6?.extra.hit ?? null)} 的年份上漲, 但同年隨機挑一天買進也有 ${plainPct(spx6?.extra.baseline_hit ?? null)}, 火雞沒有魔法, 股市長期本來就偏向上漲; 真正隨年份變化的, 是白宮的幽默感與菜單式命名`
              : `Six months after Thanksgiving the S&P 500 was up in ${plainPct(spx6?.extra.hit ?? null)} of years, but buying on a random day of the same year was up ${plainPct(spx6?.extra.baseline_hit ?? null)} of the time too. The turkey has no magic; markets simply tend to rise. What really changes over the years is the White House's sense of humor and its menu-style naming`}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["significant", "fragile", "weak", "noise"] as const).map((g) => (
              <GradeBadge key={g} grade={g} lang={lang} align="start" />
            ))}
          </div>
        </Card>
      </Section>
    </>
  );
}
