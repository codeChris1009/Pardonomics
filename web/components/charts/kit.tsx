"use client";

// Shared plumbing for the SVG charts: responsive width, a pointer tooltip, and axes.
// D3 computes scales and ticks; React renders every mark so charts stay declarative.
import { type ReactNode, useEffect, useRef, useState } from "react";

export const MARGIN = { top: 12, right: 16, bottom: 36, left: 52 };

export function useWidth<T extends HTMLElement>(fallback = 300): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(240, Math.floor(entry.contentRect.width)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

export interface TipState {
  x: number;
  y: number;
  content: ReactNode;
}

export function Tooltip({ tip, width }: { tip: TipState | null; width: number }) {
  if (!tip) return null;
  const left = Math.min(Math.max(tip.x + 12, 4), width - 196);
  return (
    <div
      role="status"
      className="fade-in pointer-events-none absolute z-10 w-48 rounded-ctl border border-line bg-card px-3 py-2 text-xs leading-relaxed text-ink shadow-lg"
      style={{ left, top: Math.max(tip.y - 64, 0) }}
    >
      {tip.content}
    </div>
  );
}

interface AxisProps {
  ticks: number[];
  scale: (v: number) => number;
  format: (v: number) => string;
}

export function YAxis({ ticks, scale, format, width }: AxisProps & { width: number }) {
  return (
    <g className="text-[11px]" aria-hidden>
      {ticks.map((t) => (
        <g key={t} transform={`translate(0,${scale(t)})`}>
          <line x1={MARGIN.left} x2={width - MARGIN.right} stroke="var(--grid)" />
          <text x={MARGIN.left - 6} dy="0.32em" textAnchor="end" fill="var(--ink-3)">
            {format(t)}
          </text>
        </g>
      ))}
    </g>
  );
}

export function XAxis({ ticks, scale, format, height }: AxisProps & { height: number }) {
  return (
    <g className="text-[11px]" aria-hidden>
      {ticks.map((t) => (
        <text
          key={t}
          x={scale(t)}
          y={height - MARGIN.bottom + 18}
          textAnchor="middle"
          fill="var(--ink-3)"
        >
          {format(t)}
        </text>
      ))}
    </g>
  );
}

export function signColor(v: number): string {
  return v >= 0 ? "var(--up)" : "var(--down)";
}
