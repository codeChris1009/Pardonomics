import Link from "next/link";
import { assetName, GRADE_HINT, GRADE_ICON, GRADE_LABEL, HORIZON_LABEL, HORIZONS, pct } from "@/lib/format";
import { type L, type Lang, pick, to } from "@/lib/i18n";
import type { Indicator, Meta } from "@/lib/schemas";
import { Icon } from "./icon/Icon";
import { Tip } from "./icon/Tip";

const T = {
  caption: { zh: "GobbleAlpha 超額報酬, 列為市場, 欄為持有期間", en: "GobbleAlpha excess return, markets by holding period" },
  market: { zh: "市場", en: "Market" },
  grade: { zh: "證據等級", en: "Evidence grade" },
  win: { zh: "藍色 (+) = 感恩節後買進贏過同年隨機一天; 橘色 (-) = 輸; ", en: "Blue (+) = buying after Thanksgiving beat a random day of the same year; orange (-) = it lost; " },
  marks: { zh: "沒標記代表跟隨機沒差, 有標記的是證據等級:", en: "no mark means no different from chance; marks are evidence grades:" },
} satisfies Record<string, L>;

/** Assets x horizons grid of GobbleAlpha (excess vs same-year random start). An HTML table, so
 * it is readable by screen readers, scrolls on phones, and every cell links to its detail. */
export function AlphaHeatmap({ indicators, assets, lang }: { indicators: Indicator[]; assets: Meta["assets"]; lang: Lang }) {
  const byId = new Map(indicators.map((i) => [i.id, i]));
  const max = Math.max(0.01, ...indicators.filter((i) => i.family === "gobblealpha").map((i) => Math.abs(i.effect ?? 0)));
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[560px] border-separate border-spacing-[3px] text-sm">
        <caption className="sr-only">{T.caption[lang]}</caption>
        <thead>
          <tr>
            <th className="w-32 text-left text-xs font-medium text-ink-3">{T.market[lang]}</th>
            {HORIZONS.map((h) => (
              <th key={h} className="text-center text-xs font-medium text-ink-3">
                {HORIZON_LABEL[lang][h]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {assets.map((a) => (
            <tr key={a.key}>
              <th className="pr-2 text-left text-xs font-medium text-ink-2">{assetName(a, lang)}</th>
              {HORIZONS.map((h) => {
                const ind = byId.get(`gobblealpha.${a.key}.${h}`);
                if (!ind || ind.effect === null) {
                  return <td key={h} className="rounded-ctl bg-card text-center text-xs text-ink-3">-</td>;
                }
                const v = ind.effect;
                const strength = Math.min(1, Math.abs(v) / max);
                const bg = `color-mix(in oklab, ${v >= 0 ? "var(--up)" : "var(--down)"} ${Math.round(12 + strength * 70)}%, var(--card))`;
                const dark = strength > 0.55;
                return (
                  <td key={h} className="p-0">
                    <Link
                      href={to(lang, `/indicators/${ind.id}`)}
                      className="press flex h-12 flex-col items-center justify-center rounded-ctl text-xs hover:z-10 hover:scale-[1.06] hover:shadow-md"
                      style={{ background: bg, color: dark ? "#fff" : "var(--ink)" }}
                      title={`${pick(ind, "summary", lang)} (p=${ind.p?.toFixed(3)})`}
                    >
                      <span className="font-semibold tabular-nums">{pct(v)}</span>
                      {ind.grade && ind.grade !== "noise" && (
                        <Icon
                          name={GRADE_ICON[ind.grade]}
                          className="mt-0.5 text-[11px] opacity-90"
                          title={GRADE_LABEL[lang][ind.grade]}
                          tip={`${T.grade[lang]} ${GRADE_LABEL[lang][ind.grade]}: ${GRADE_HINT[lang][ind.grade]}`}
                        />
                      )}
                    </Link>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-ink-3">
        {T.win[lang]}
        {T.marks[lang]}
        <span className="ml-1 inline-flex flex-wrap items-center gap-x-3 gap-y-1 align-middle">
          {(["significant", "fragile", "weak"] as const).map((g) => (
            <Tip key={g} label={`${GRADE_LABEL[lang][g]}: ${GRADE_HINT[lang][g]}`}>
              <span className="inline-flex items-center gap-1">
                <Icon name={GRADE_ICON[g]} className="text-[13px]" word={GRADE_LABEL[lang][g]} />
              </span>
            </Tip>
          ))}
        </span>
      </p>
    </div>
  );
}
