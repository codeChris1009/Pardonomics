"use client";

import { scaleBand, scaleLinear } from "d3";
import { useMemo, useState } from "react";
import { pct, plainPct, turkeyName } from "@/lib/format";
import type { L } from "@/lib/i18n";
import { useLang } from "../LangProvider";
import type { GroupsChart } from "@/lib/schemas";
import { MARGIN, type TipState, Tooltip, useWidth, YAxis } from "./kit";

const T = {
  mean: { zh: "平均", en: "mean" },
  up: { zh: "上漲", en: "up" },
} satisfies Record<string, L>;

/** Baseline of the group names below the plot. */
const NAME_BASELINE = 16;
/** Bottom margin when the svg holds only the group names (baseline plus descenders). */
const NAMES_ONLY_BOTTOM = NAME_BASELINE + 6;

/** Dot strip per group (each dot = one year's return) with the group mean as a bar. */
export function Groups({ chart, height = 300, compact = false }: { chart: GroupsChart; height?: number; compact?: boolean }) {
  const lang = useLang();
  const name = (g: GroupsChart["groups"][number]) => (lang === "zh" ? g.label : g.label_en);
  const [ref, width] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<TipState | null>(null);
  // Full charts print each group's stats as HTML under the svg, where they can wrap on narrow
  // screens, so the svg only needs room for the names.
  const bottom = compact ? MARGIN.bottom : NAMES_ONLY_BOTTOM;
  const { x, y, jitter } = useMemo(() => {
    const values = chart.groups.flatMap((g) => g.points.map((p) => p.value));
    const lo = Math.min(0, ...values);
    const hi = Math.max(0, ...values);
    const y = scaleLinear().domain([lo, hi]).nice().range([height - bottom, MARGIN.top]);
    const x = scaleBand<string>()
      .domain(chart.groups.map((g) => g.label))
      .range([MARGIN.left, width - MARGIN.right])
      .padding(0.3);
    // Deterministic jitter (by year) keeps dots readable without randomness between renders.
    const jitter = (year: number) => ((((year * 9301 + 49297) % 233280) / 233280) - 0.5) * 0.6;
    return { x, y, jitter };
  }, [chart, width, height, bottom]);
  const bw = x.bandwidth();
  // Each group's stats slot is its band widened by half the inner padding on both sides: one
  // step wide and centred on the band, so neighbouring slots touch but never overlap.
  const step = x.step();
  const first = chart.groups[0];
  const slotLeft = first ? (x(first.label) ?? 0) - (step - bw) / 2 : 0;

  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <svg width={width} height={height} role="img" aria-label={chart.groups.map((g) => `${name(g)} ${T.mean[lang]} ${pct(g.mean)}`).join(", ")}>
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
              <text x={gx + bw / 2} y={height - bottom + NAME_BASELINE} textAnchor="middle" className="text-[12px] font-medium" fill="var(--ink)">
                {name(g)}
              </text>
            </g>
          );
        })}
      </svg>
      {!compact && (
        <div className="flex text-[11px] leading-4 text-ink-2" style={{ paddingLeft: slotLeft }}>
          {chart.groups.map((g) => (
            // Segments wrap whole and rows stay centred, so a narrow slot stacks its text instead of
            // spilling into the next one. Spacing replaces "·" so no row ends on a dot, and the slot
            // padding keeps groups (16px apart) further apart than segments (8px).
            <p key={g.label} className="flex flex-wrap justify-center gap-x-2 px-2" style={{ width: step }}>
              <span className="sr-only">{name(g)}: </span>
              <span className="whitespace-nowrap">
                {T.mean[lang]} {pct(g.mean)}
              </span>
              <span className="whitespace-nowrap">
                {T.up[lang]} {plainPct(g.hit)}
              </span>
              <span className="whitespace-nowrap">n={g.n}</span>
            </p>
          ))}
        </div>
      )}
      <Tooltip tip={tip} width={width} />
    </div>
  );
}
