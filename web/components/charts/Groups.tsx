"use client";

import { scaleBand, scaleLinear } from "d3";
import { useMemo, useState } from "react";
import { pct, plainPct, turkeyName } from "@/lib/format";
import { useLang } from "../LangProvider";
import type { GroupsChart } from "@/lib/schemas";
import { MARGIN, type TipState, Tooltip, useWidth, YAxis } from "./kit";

/** Dot strip per group (each dot = one year's return) with the group mean as a bar. */
export function Groups({ chart, height = 300, compact = false }: { chart: GroupsChart; height?: number; compact?: boolean }) {
  const lang = useLang();
  const name = (g: GroupsChart["groups"][number]) => (lang === "zh" ? g.label : g.label_en);
  const [ref, width] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<TipState | null>(null);
  const { x, y, jitter } = useMemo(() => {
    const values = chart.groups.flatMap((g) => g.points.map((p) => p.value));
    const lo = Math.min(0, ...values);
    const hi = Math.max(0, ...values);
    const y = scaleLinear().domain([lo, hi]).nice().range([height - MARGIN.bottom, MARGIN.top]);
    const x = scaleBand<string>()
      .domain(chart.groups.map((g) => g.label))
      .range([MARGIN.left, width - MARGIN.right])
      .padding(0.3);
    // Deterministic jitter (by year) keeps dots readable without randomness between renders.
    const jitter = (year: number) => ((((year * 9301 + 49297) % 233280) / 233280) - 0.5) * 0.6;
    return { x, y, jitter };
  }, [chart, width, height]);
  const bw = x.bandwidth();

  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <svg width={width} height={height} role="img" aria-label={chart.groups.map((g) => `${name(g)} ${lang === "zh" ? "平均" : "mean"} ${pct(g.mean)}`).join(", ")}>
        <YAxis ticks={y.ticks(compact ? 3 : 5)} scale={y} format={(v) => pct(v, 0)} width={width} />
        <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(0)} y2={y(0)} stroke="var(--ink-3)" />
        {chart.groups.map((g) => {
          const gx = x(g.label) ?? 0;
          return (
            <g key={g.label}>
              <rect
                x={gx + bw * 0.15}
                width={bw * 0.7}
                y={Math.min(y(0), y(g.mean))}
                height={Math.max(2, Math.abs(y(g.mean) - y(0)))}
                rx={4}
                fill={g.mean >= 0 ? "var(--up)" : "var(--down)"}
                opacity={0.22}
              />
              <line x1={gx + bw * 0.1} x2={gx + bw * 0.9} y1={y(g.mean)} y2={y(g.mean)} stroke="var(--ink)" strokeWidth={2} />
              {g.points.map((p) => {
                const cx = gx + bw / 2 + jitter(p.year) * bw;
                return (
                  <circle
                    className="mark"
                    key={p.year}
                    cx={cx}
                    cy={y(p.value)}
                    r={compact ? 3 : 4.5}
                    fill={p.value >= 0 ? "var(--up)" : "var(--down)"}
                    stroke="var(--card)"
                    strokeWidth={1.5}
                    onPointerEnter={() =>
                      setTip({
                        x: cx,
                        y: y(p.value),
                        content: (
                          <>
                            <div className="font-semibold">
                              {p.year} {turkeyName(p.label, lang)}
                            </div>
                            <div className="text-ink-2">
                              {name(g)}: {pct(p.value)}
                            </div>
                          </>
                        ),
                      })
                    }
                    onPointerLeave={() => setTip(null)}
                  />
                );
              })}
              <text x={gx + bw / 2} y={height - MARGIN.bottom + 16} textAnchor="middle" className="text-[12px] font-medium" fill="var(--ink)">
                {name(g)}
              </text>
              {!compact && (
                <text x={gx + bw / 2} y={height - MARGIN.bottom + 30} textAnchor="middle" className="text-[11px]" fill="var(--ink-2)">
                  {lang === "zh" ? `平均 ${pct(g.mean)} · 上漲 ${plainPct(g.hit)}` : `mean ${pct(g.mean)} · up ${plainPct(g.hit)}`} · n={g.n}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <Tooltip tip={tip} width={width} />
    </div>
  );
}
