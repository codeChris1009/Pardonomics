"use client";

import { useState } from "react";
import { assetName, GRADE_LABEL, HORIZON_LABEL, HORIZONS, pct, plainPct } from "@/lib/format";
import type { L } from "@/lib/i18n";
import type { HorizonKey, Indicator, Meta } from "@/lib/schemas";
import { YearBars } from "./charts/YearBars";
import { useLang } from "./LangProvider";

const T = {
  market: { zh: "市場", en: "Market" },
  horizon: { zh: "持有期間", en: "Holding period" },
  mean: { zh: "感恩節後平均", en: "Mean after Thanksgiving" },
  hit: { zh: "上漲年份比例", en: "Share of up years" },
  grade: { zh: "證據等級", en: "Evidence grade" },
  missing: { zh: "這個組合資料不足 (例如比特幣 2014 年才有報價)", en: "Not enough data for this pair (Bitcoin prices start in 2014, for example)" },
} satisfies Record<string, L>;

export function AlphaExplorer({ indicators, assets }: { indicators: Indicator[]; assets: Meta["assets"] }) {
  const lang = useLang();
  const [asset, setAsset] = useState("spx");
  const [horizon, setHorizon] = useState<HorizonKey>("6m");
  const ind = indicators.find((i) => i.id === `gobblealpha.${asset}.${horizon}`);
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <select value={asset} onChange={(e) => setAsset(e.target.value)} aria-label={T.market[lang]} className="rounded-ctl border border-line bg-card px-3 py-1.5 text-sm">
          {assets.map((a) => (
            <option key={a.key} value={a.key}>
              {assetName(a, lang)}
            </option>
          ))}
        </select>
        <div className="flex overflow-hidden rounded-ctl border border-line" role="group" aria-label={T.horizon[lang]}>
          {HORIZONS.map((h) => (
            <button
              key={h}
              type="button"
              aria-pressed={horizon === h}
              onClick={() => setHorizon(h)}
              className={`px-3 py-1.5 text-xs ${horizon === h ? "bg-ink text-paper" : "bg-card text-ink-2"}`}
            >
              {HORIZON_LABEL[lang][h]}
            </button>
          ))}
        </div>
      </div>
      {ind && ind.chart.type === "bars" ? (
        <div key={`${asset}-${horizon}`} className="fade-in mt-4">
          <YearBars points={ind.chart.points} baseline={ind.chart.baseline} height={320} />
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-ink-3">{T.mean[lang]}</dt>
              <dd className="font-semibold tabular-nums">{pct(ind.extra.mean ?? null)}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">{T.hit[lang]}</dt>
              <dd className="font-semibold tabular-nums">{plainPct(ind.extra.hit ?? null)}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">GobbleAlpha</dt>
              <dd className="font-semibold tabular-nums">{pct(ind.effect)}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">{T.grade[lang]}</dt>
              <dd className="font-semibold">{ind.grade ? GRADE_LABEL[lang][ind.grade] : "-"}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-3">{T.missing[lang]}</p>
      )}
    </div>
  );
}
