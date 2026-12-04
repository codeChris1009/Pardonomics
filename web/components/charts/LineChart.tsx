"use client";

import { extent, line, scaleLinear } from "d3";
import { useMemo, useState } from "react";
import { useLang } from "../LangProvider";
import { MARGIN, type TipState, Tooltip, useWidth, XAxis, YAxis } from "./kit";

export interface Series {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
  points: { x: number; y: number }[];
}

const FORMATS = {
  usd: (v: number) => `$${v.toFixed(0)}`,
  pct: (v: number) => `${(v * 100).toFixed(0)}%`,
  plain: (v: number) => `${+v.toFixed(2)}`,
} as const;

/** Multi-series line chart with direct end labels, a legend, and a crosshair tooltip.
 * `unit` is a key rather than a function so server components can render this client chart. */
export function LineChart({
  series,
  height = 300,
  unit = "plain",
}: {
  series: Series[];
  height?: number;
  unit?: keyof typeof FORMATS;
}) {
  const lang = useLang();
  const formatY = FORMATS[unit];
  const [ref, width] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<TipState | null>(null);
  const right = MARGIN.right + 64;
  const { x, y, years } = useMemo(() => {
    const all = series.flatMap((s) => s.points);
    const [x0 = 0, x1 = 1] = extent(all, (p) => p.x);
    const [, y1 = 1] = extent(all, (p) => p.y);
    return {
      x: scaleLinear().domain([x0, x1]).range([MARGIN.left, width - right]),
      y: scaleLinear().domain([0, y1]).nice().range([height - MARGIN.bottom, MARGIN.top]),
      years: Array.from(new Set(all.map((p) => p.x))).sort((a, b) => a - b),
    };
  }, [series, width, height, right]);
  const path = line<{ x: number; y: number }>()
    .x((p) => x(p.x))
    .y((p) => y(p.y));

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const xv = x.invert(e.clientX - box.left + MARGIN.left);
    const yr = years.reduce((best, v) => (Math.abs(v - xv) < Math.abs(best - xv) ? v : best), years[0] ?? 0);
    setTip({
      x: x(yr),
      y: MARGIN.top + 40,
      content: (
        <>
          <div className="font-semibold">{yr}</div>
          {series.map((s) => {
            const p = s.points.find((q) => q.x === yr);
            return (
              <div key={s.key} className="flex items-center gap-2 text-ink-2">
                <span className="inline-block h-0.5 w-3" style={{ background: s.color }} />
                {s.label}: {p ? formatY(p.y) : "-"}
              </div>
            );
          })}
        </>
      ),
    });
  };

  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <div className="mb-2 flex flex-wrap gap-4 text-xs text-ink-2" aria-hidden>
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <svg width="18" height="6">
              <line x1="0" x2="18" y1="3" y2="3" stroke={s.color} strokeWidth="2" strokeDasharray={s.dashed ? "4 3" : undefined} />
            </svg>
            {s.label}
          </span>
        ))}
      </div>
      <svg width={width} height={height} role="img" aria-label={series.map((s) => s.label).join(lang === "zh" ? " 與 " : " and ")}>
        <YAxis ticks={y.ticks(5)} scale={y} format={formatY} width={width - 64} />
        <XAxis ticks={x.ticks(6)} scale={x} format={(v) => `${v}`} height={height} />
        {series.map((s) => {
          const last = s.points[s.points.length - 1];
          return (
            <g key={s.key}>
              <path d={path(s.points) ?? ""} fill="none" stroke={s.color} strokeWidth={2} strokeDasharray={s.dashed ? "6 4" : undefined} />
              {last && (
                <text x={x(last.x) + 6} y={y(last.y)} dy="0.32em" className="text-[11px]" fill="var(--ink-2)">
                  {s.label}
                </text>
              )}
            </g>
          );
        })}
        {tip && <line x1={tip.x} x2={tip.x} y1={MARGIN.top} y2={height - MARGIN.bottom} stroke="var(--ink-3)" />}
        <rect
          x={MARGIN.left}
          y={MARGIN.top}
          width={Math.max(0, width - MARGIN.left - right)}
          height={Math.max(0, height - MARGIN.top - MARGIN.bottom)}
          fill="transparent"
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setTip(null)}
        />
      </svg>
      <Tooltip tip={tip} width={width} />
    </div>
  );
}
