"use client";

import { scaleBand, scaleLinear } from "d3";
import { useMemo, useState } from "react";
import { pct } from "@/lib/format";
import type { ValuePoint } from "@/lib/schemas";
import { MARGIN, type TipState, Tooltip, useWidth, YAxis } from "./kit";

/** One bar per year (return after that Thanksgiving) with an optional baseline rule. */
export function YearBars({
  points,
  baseline,
  baselineLabel = "同年隨機一天",
  height = 280,
  compact = false,
}: {
  points: ValuePoint[];
  baseline?: number;
  baselineLabel?: string;
  height?: number;
  compact?: boolean;
}) {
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
      <svg width={width} height={height} role="img" aria-label={`${points.length} 個年份的報酬長條圖`}>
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
                          {p.year} {p.label}
                        </div>
                        <div className="text-ink-2">報酬 {pct(p.value)}</div>
                      </>
                    ),
                  })
                }
                onPointerDown={() => setTip({ x: bx, y: y(p.value), content: `${p.year} ${p.label}: ${pct(p.value)}` })}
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
              {baselineLabel} {pct(baseline)}
            </text>
          </g>
        )}
      </svg>
      <Tooltip tip={tip} width={width} />
    </div>
  );
}
