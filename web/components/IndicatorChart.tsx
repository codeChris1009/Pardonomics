"use client";

import { pct } from "@/lib/format";
import type { Indicator } from "@/lib/schemas";
import { Groups } from "./charts/Groups";
import { Scatter } from "./charts/Scatter";
import { YearBars } from "./charts/YearBars";

const plain = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${+v.toFixed(2)}`);
const year = (v: number) => `${Math.round(v)}`;

export function IndicatorChart({ indicator, compact = false }: { indicator: Indicator; compact?: boolean }) {
  const height = compact ? 170 : 340;
  const { chart } = indicator;
  switch (chart.type) {
    case "bars":
      return <YearBars points={chart.points} baseline={chart.baseline} height={height} compact={compact} />;
    case "groups":
      return <Groups chart={chart} height={height} compact={compact} />;
    case "scatter":
      switch (indicator.method) {
        case "rank":
          return <Scatter chart={chart} height={height} compact={compact} signed formatY={(v) => pct(v, 0)} formatX={plain} />;
        case "trend":
          return <Scatter chart={chart} height={height} compact={compact} formatX={year} formatY={plain} />;
        default:
          return <Scatter chart={chart} height={height} compact={compact} formatX={plain} formatY={plain} />;
      }
    default: {
      const exhaustive: never = chart;
      return exhaustive;
    }
  }
}
