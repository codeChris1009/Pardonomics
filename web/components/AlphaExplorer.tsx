"use client";

import { useState } from "react";
import { GRADE_LABEL, HORIZON_LABEL, HORIZONS, pct, plainPct } from "@/lib/format";
import type { HorizonKey, Indicator, Meta } from "@/lib/schemas";
import { YearBars } from "./charts/YearBars";

export function AlphaExplorer({ indicators, assets }: { indicators: Indicator[]; assets: Meta["assets"] }) {
  const [asset, setAsset] = useState("spx");
  const [horizon, setHorizon] = useState<HorizonKey>("6m");
  const ind = indicators.find((i) => i.id === `gobblealpha.${asset}.${horizon}`);
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <select value={asset} onChange={(e) => setAsset(e.target.value)} aria-label="市場" className="rounded-md border border-line bg-card px-3 py-1.5 text-sm">
          {assets.map((a) => (
            <option key={a.key} value={a.key}>
              {a.label_zh}
            </option>
          ))}
        </select>
        <div className="flex overflow-hidden rounded-md border border-line" role="group" aria-label="持有期間">
          {HORIZONS.map((h) => (
            <button
              key={h}
              type="button"
              aria-pressed={horizon === h}
              onClick={() => setHorizon(h)}
              className={`px-3 py-1.5 text-xs ${horizon === h ? "bg-ink text-paper" : "bg-card text-ink-2"}`}
            >
              {HORIZON_LABEL[h]}
            </button>
          ))}
        </div>
      </div>
      {ind && ind.chart.type === "bars" ? (
        <div key={`${asset}-${horizon}`} className="fade-in mt-4">
          <YearBars points={ind.chart.points} baseline={ind.chart.baseline} height={320} />
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-ink-3">感恩節後平均</dt>
              <dd className="font-semibold tabular-nums">{pct(ind.extra.mean ?? null)}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">上漲年份比例</dt>
              <dd className="font-semibold tabular-nums">{plainPct(ind.extra.hit ?? null)}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">GobbleAlpha</dt>
              <dd className="font-semibold tabular-nums">{pct(ind.effect)}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">證據等級</dt>
              <dd className="font-semibold">{ind.grade ? GRADE_LABEL[ind.grade] : "-"}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-3">這個組合資料不足 (例如比特幣 2014 年才有報價)</p>
      )}
    </div>
  );
}
