"use client";

import { Delaunay, extent, scaleLinear } from "d3";
import { useMemo, useState } from "react";
import { turkeyName } from "@/lib/format";
import type { ScatterChart } from "@/lib/schemas";
import { useLang } from "../LangProvider";
import { MARGIN, type TipState, Tooltip, useWidth, XAxis, YAxis } from "./kit";

interface Props {
  chart: ScatterChart;
  height?: number;
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
  /** Color dots by the sign of y (returns) instead of a single series color. */
  signed?: boolean;
  /** Draw a least-squares line on ranks-free raw values, for visual guidance only. */
  trendLine?: boolean;
  compact?: boolean;
}

const fmtDefault = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${+v.toFixed(2)}`);

export function Scatter({
  chart,
  height = 300,
  formatX = fmtDefault,
  formatY = fmtDefault,
  signed = false,
  trendLine = true,
  compact = false,
}: Props) {
  const lang = useLang();
  const xLabel = lang === "zh" ? chart.x_label : chart.x_label_en;
  const yLabel = lang === "zh" ? chart.y_label : chart.y_label_en;
  const [ref, width] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<TipState | null>(null);
  const pts = chart.points;
  const { x, y, delaunay, line } = useMemo(() => {
    const [x0 = 0, x1 = 1] = extent(pts, (p) => p.x);
    const [y0 = 0, y1 = 1] = extent(pts, (p) => p.y);
    const padX = (x1 - x0 || 1) * 0.05;
    const padY = (y1 - y0 || 1) * 0.08;
    const x = scaleLinear().domain([x0 - padX, x1 + padX]).range([MARGIN.left, width - MARGIN.right]);
    const yDomain: [number, number] = signed ? [Math.min(y0 - padY, 0), Math.max(y1 + padY, 0)] : [y0 - padY, y1 + padY];
    const y = scaleLinear().domain(yDomain).nice().range([height - MARGIN.bottom, MARGIN.top]);
    const delaunay = Delaunay.from(pts, (p) => x(p.x), (p) => y(p.y));
    const n = pts.length;
    const mx = pts.reduce((s, p) => s + p.x, 0) / n;
    const my = pts.reduce((s, p) => s + p.y, 0) / n;
    const sxx = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0);
    const slope = sxx ? pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / sxx : 0;
    const [dx0, dx1] = x.domain() as [number, number];
    const line = { x1: x(dx0), y1: y(my + slope * (dx0 - mx)), x2: x(dx1), y2: y(my + slope * (dx1 - mx)) };
    return { x, y, delaunay, line };
  }, [pts, width, height, signed]);

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - box.left + MARGIN.left;
    const py = e.clientY - box.top + MARGIN.top;
    const p = pts[delaunay.find(px, py)];
    if (!p) return;
    setTip({
      x: x(p.x),
      y: y(p.y),
      content: (
        <>
          <div className="font-semibold">
            {p.year} {turkeyName(p.label, lang)}
          </div>
          <div className="text-ink-2">
            {xLabel}: {formatX(p.x)}
          </div>
          <div className="text-ink-2">
            {yLabel}: {formatY(p.y)}
          </div>
        </>
      ),
    });
  };

  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <svg width={width} height={height} role="img" aria-label={lang === "zh" ? `${xLabel} 對 ${yLabel} 散布圖, ${pts.length} 個年份` : `Scatter of ${xLabel} against ${yLabel}, ${pts.length} years`}>
        <YAxis ticks={y.ticks(compact ? 3 : 5)} scale={y} format={formatY} width={width} />
        <XAxis ticks={x.ticks(compact ? 3 : 6)} scale={x} format={formatX} height={height} />
        {signed && <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(0)} y2={y(0)} stroke="var(--ink-3)" />}
        {trendLine && pts.length > 2 && (
          <line {...line} stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 4" />
        )}
        {pts.map((p) => (
          <circle
            className="mark"
            key={p.year}
            cx={x(p.x)}
            cy={y(p.y)}
            r={compact ? 3.5 : 5}
            fill={signed ? (p.y >= 0 ? "var(--up)" : "var(--down)") : "var(--up)"}
            stroke="var(--card)"
            strokeWidth={1.5}
            opacity={0.9}
          />
        ))}
        {!compact && (
          <text x={width - MARGIN.right} y={height - 4} textAnchor="end" className="text-[11px]" fill="var(--ink-2)">
            {xLabel} →
          </text>
        )}
        <rect
          x={MARGIN.left}
          y={MARGIN.top}
          width={Math.max(0, width - MARGIN.left - MARGIN.right)}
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
