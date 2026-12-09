"use client";

import { scaleBand, scaleLinear } from "d3";
import { Fragment, useMemo, useState } from "react";
import { pct, plainPct, turkeyName } from "@/lib/format";
import type { L } from "@/lib/i18n";
import { useLang } from "../LangProvider";
import type { GroupsChart } from "@/lib/schemas";
import { MARGIN, type TipState, Tooltip, useWidth, YAxis } from "./kit";

const T = {
  mean: { zh: "平均", en: "mean" },
  up: { zh: "上漲", en: "up" },
} satisfies Record<string, L>;

/** Room the svg keeps under the plot: the lowest dot (r 4.5 plus half its stroke) and the lower half of the bottom tick label. */
const PLOT_PAD = 6;
/** One line of group names: 12px text on a 16px line. */
const NAME_LINE = 16;

/** Dot strip per group (each dot = one year's return) with the group mean as a bar. */
export function Groups({ chart, height = 300, compact = false }: { chart: GroupsChart; height?: number; compact?: boolean }) {
  const lang = useLang();
  const name = (g: GroupsChart["groups"][number]) => (lang === "zh" ? g.label : g.label_en);
  const [ref, width] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<TipState | null>(null);
  // Group names (and, in full charts, stats) are HTML under the svg, where they can wrap. Their
  // strip takes the height the svg gives up, so the plot ends where it did and the chart keeps its
  // height: compact cards keep MARGIN.bottom under the plot, like the other compact charts.
  const strip = compact ? MARGIN.bottom - PLOT_PAD : NAME_LINE;
  const svgHeight = height - strip;
  const { x, y, jitter } = useMemo(() => {
    const values = chart.groups.flatMap((g) => g.points.map((p) => p.value));
    const lo = Math.min(0, ...values);
    const hi = Math.max(0, ...values);
    const y = scaleLinear().domain([lo, hi]).nice().range([svgHeight - PLOT_PAD, MARGIN.top]);
    const x = scaleBand<string>()
      .domain(chart.groups.map((g) => g.label))
      .range([MARGIN.left, width - MARGIN.right])
      .padding(0.3);
    // Deterministic jitter (by year) keeps dots readable without randomness between renders.
    const jitter = (year: number) => ((((year * 9301 + 49297) % 233280) / 233280) - 0.5) * 0.6;
    return { x, y, jitter };
  }, [chart, width, svgHeight]);
  const bw = x.bandwidth();
  // Each group's label slot is its band widened by half the inner padding on both sides: one step
  // wide and centred on the band, so neighbouring slots touch but never overlap.
  const step = x.step();
  const first = chart.groups[0];
  const slotLeft = first ? (x(first.label) ?? 0) - (step - bw) / 2 : 0;

  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <svg width={width} height={svgHeight} role="img" aria-label={chart.groups.map((g) => `${name(g)} ${T.mean[lang]} ${pct(g.mean)}`).join(", ")}>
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
            </g>
          );
        })}
      </svg>
      {/* Row 1 holds the names, row 2 the stats; DOM order stays name, stats per group for screen
          readers. Text wraps inside its slot instead of running into the next group, and the slot
          padding keeps groups 16px apart. */}
      <div
        className="grid leading-4"
        style={{ paddingLeft: slotLeft, gridTemplateColumns: `repeat(${chart.groups.length}, ${step}px)`, gridTemplateRows: `minmax(${strip}px, auto)` }}
      >
        {chart.groups.map((g, i) => (
          <Fragment key={g.label}>
            <p className="row-start-1 px-2 text-center text-[12px] font-medium text-ink" style={{ gridColumnStart: i + 1 }}>
              {name(g)}
            </p>
            {!compact && (
              // Segments wrap whole and rows stay centred. Spacing replaces "·" so no row ends on a
              // dot, and segments (8px apart) stay closer together than groups.
              <p className="row-start-2 flex flex-wrap justify-center gap-x-2 px-2 text-[11px] text-ink-2" style={{ gridColumnStart: i + 1 }}>
                <span className="whitespace-nowrap">
                  {T.mean[lang]} {pct(g.mean)}
                </span>
                <span className="whitespace-nowrap">
                  {T.up[lang]} {plainPct(g.hit)}
                </span>
                <span className="whitespace-nowrap">n={g.n}</span>
              </p>
            )}
          </Fragment>
        ))}
      </div>
      <Tooltip tip={tip} width={width} />
    </div>
  );
}
