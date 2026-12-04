"use client";

import { scaleBand, scaleLinear } from "d3";
import { useMemo, useState } from "react";
import { pct, turkeyName } from "@/lib/format";
import type { L } from "@/lib/i18n";
import { useLang } from "../LangProvider";
import type { ValuePoint } from "@/lib/schemas";
import { MARGIN, type TipState, Tooltip, useWidth, YAxis } from "./kit";

const T = {
  baseline: { zh: "同年隨機一天", en: "Random day, same year" },
  ret: { zh: "報酬", en: "Return" },
} satisfies Record<string, L>;

/** One bar per year (return after that Thanksgiving) with an optional baseline rule. */
export function YearBars({
  points,
  baseline,
  height = 280,
  compact = false,
}: {
  points: ValuePoint[];
  baseline?: number;
  height?: number;
  compact?: boolean;
}) {
  const lang = useLang();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<TipState | null>(null);
  const { x, y } = useMemo(() => {
    const vals = points.map((p) => p.value).concat(baseline ?? 0, 0);
    const y = scaleLinear().domain([Math.min(...vals), Math.max(...vals)]).nice().range([height - MARGIN.bottom, MARGIN.top]);
    const x = scaleBand<number>()
      .domain(points.map((p) => p.year))
      .range([MARGIN.left, width - MARGIN.right])
      .paddingInner(0.18);
    return { x, y };
  }, [points, baseline, width, height]);
  const bw = x.bandwidth();
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(4, Math.floor((width - 80) / 46))));

  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <svg width={width} height={height} role="img" aria-label={lang === "zh" ? `${points.length} 個年份的報酬長條圖` : `Returns for ${points.length} years, one bar each`}>
        <YAxis ticks={y.ticks(compact ? 3 : 5)} scale={y} format={(v) => pct(v, 0)} width={width} />
        {points.map((p, i) => {
          const bx = x(p.year) ?? 0;
          const top = Math.min(y(0), y(p.value));
          const h = Math.max(1, Math.abs(y(p.value) - y(0)));
          return (
            <g key={p.year} className="bar-group">
              <rect
                className="bar"
                x={bx}
                y={top}
                width={bw}
                height={h}
                rx={Math.min(3, bw / 3)}
                fill={p.value >= 0 ? "var(--up)" : "var(--down)"}
              />
              <rect
                x={bx - 1}
                y={MARGIN.top}
                width={bw + 2}
                height={height - MARGIN.top - MARGIN.bottom}
                fill="transparent"
                onPointerEnter={() =>
                  setTip({
                    x: bx,
                    y: y(p.value),
                    content: (
                      <>
                        <div className="font-semibold">
                          {p.year} {turkeyName(p.label, lang)}
                        </div>
                        <div className="text-ink-2">
                          {T.ret[lang]} {pct(p.value)}
                        </div>
                      </>
                    ),
                  })
                }
                onPointerDown={() => setTip({ x: bx, y: y(p.value), content: `${p.year} ${turkeyName(p.label, lang)}: ${pct(p.value)}` })}
                onPointerLeave={() => setTip(null)}
              />
              {!compact && i % labelEvery === 0 && (
                <text x={bx + bw / 2} y={height - MARGIN.bottom + 16} textAnchor="middle" className="text-[11px]" fill="var(--ink-3)">
                  {p.year}
                </text>
              )}
            </g>
          );
        })}
        <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(0)} y2={y(0)} stroke="var(--ink-3)" />
        {baseline !== undefined && (
          <g>
            <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(baseline)} y2={y(baseline)} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" />
            <text x={width - MARGIN.right} y={y(baseline) - 6} textAnchor="end" className="text-[11px]" fill="var(--ink)">
              {T.baseline[lang]} {pct(baseline)}
            </text>
          </g>
        )}
      </svg>
      <Tooltip tip={tip} width={width} />
    </div>
  );
}
