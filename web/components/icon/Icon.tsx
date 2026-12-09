// Authored icon set: 24px grid, 1.75 stroke, round caps. Server-safe (no hooks).
//
// Motion lives in globals.css ("Icon motion"):
// - hover: each icon names one `fx`, a small story told by its own parts (.fx-a/.fx-b/.fx-c):
//   an arrow nudges, bars rise, a needle swings, steam lifts, a die rolls
// - press: IconFx stamps data-pressed and every stroke redraws itself (pathLength=1 dash trick)
import type { CSSProperties, ReactNode } from "react";
import { Tip, type TipAlign, type TipSide } from "./Tip";

export type Fx =
  | "nudge"
  | "nudge-down"
  | "nudge-diag"
  | "rise"
  | "bob"
  | "flip"
  | "swing"
  | "spin"
  | "quarter"
  | "draw"
  | "spread"
  | "shake"
  | "roll"
  | "steam"
  | "ping"
  | "stretch"
  | "lift";

type Part = "fx-a" | "fx-b" | "fx-c";

// Each primitive carries pathLength=1 so the press redraw works on any shape.
function P({ d, part, origin }: { d: string; part?: Part; origin?: string }) {
  const style: CSSProperties | undefined = origin ? { transformOrigin: origin } : undefined;
  return <path d={d} pathLength={1} className={part} style={style} />;
}
function C({ x, y, r, part, fill }: { x: number; y: number; r: number; part?: Part; fill?: boolean }) {
  return <circle cx={x} cy={y} r={r} pathLength={1} className={part} fill={fill ? "currentColor" : undefined} />;
}

const ICONS = {
  lab: {
    fx: "bob",
    body: (
      <>
        <P d="M9 3h6M10 3v6.2L4.6 18.4A1.7 1.7 0 0 0 6.1 21h11.8a1.7 1.7 0 0 0 1.5-2.6L14 9.2V3" />
        <P d="M7.2 15h9.6" />
        <C x={10.5} y={18} r={0.9} part="fx-a" fill />
        <C x={13.6} y={17.2} r={0.6} part="fx-b" fill />
      </>
    ),
  },
  alpha: {
    fx: "rise",
    body: (
      <>
        <P d="M3 21h18" />
        <P d="M6.5 17v-4" part="fx-a" origin="50% 100%" />
        <P d="M12 17V8" part="fx-b" origin="50% 100%" />
        <P d="M17.5 17V4" part="fx-c" origin="50% 100%" />
      </>
    ),
  },
  book: {
    fx: "flip",
    body: (
      <>
        <P d="M12 6.5C10.3 5 7.8 4.5 4 4.5v13c3.8 0 6.3.5 8 2" />
        <P d="M12 6.5c1.7-1.5 4.2-2 8-2v13c-3.8 0-6.3.5-8 2v-13z" part="fx-a" origin="0% 50%" />
      </>
    ),
  },
  glossary: {
    fx: "bob",
    body: (
      <>
        <P d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5v-15z" />
        <P d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19" />
        <P d="M14 3v7l-1.8-1.3L10.4 10V3" part="fx-a" />
      </>
    ),
  },
  capitol: {
    fx: "swing",
    body: (
      <>
        <P d="M3 21h18M5 21v-6M9 21v-6M15 21v-6M19 21v-6M4 15h16" />
        <P d="M6.5 12.5a5.5 5.5 0 0 1 11 0v2.5h-11z" />
        <P d="M12 7V3.2l3 1.2-3 1.2" part="fx-a" origin="0% 100%" />
      </>
    ),
  },
  trend: {
    fx: "draw",
    body: (
      <>
        <P d="M3 3v18h18" />
        <P d="M6.5 15.5l4-4.5 3 2.8L19.5 7" part="fx-a" />
        <P d="M15.8 7h3.7v3.7" part="fx-b" />
      </>
    ),
  },
  method: {
    fx: "draw",
    body: (
      <>
        <P d="M6 3h8.5L19 7.5V21H6z" />
        <P d="M14 3v5h5" />
        <P d="M9 12.5h6.5" part="fx-a" />
        <P d="M9 16h4.5" part="fx-b" />
      </>
    ),
  },
  code: {
    fx: "spread",
    body: (
      <>
        <P d="M8.5 5.5C6 5.5 6 7.2 6 9s-.8 3-2.5 3C5.2 12 6 13.2 6 15s0 3.5 2.5 3.5" part="fx-a" />
        <P d="M15.5 5.5C18 5.5 18 7.2 18 9s.8 3 2.5 3c-1.7 0-2.5 1.2-2.5 3s0 3.5-2.5 3.5" part="fx-b" />
      </>
    ),
  },
  sun: {
    fx: "spin",
    body: (
      <>
        <C x={12} y={12} r={4} />
        <P
          d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"
          part="fx-a"
          origin="50% 50%"
        />
      </>
    ),
  },
  moon: {
    fx: "swing",
    body: (
      <>
        <P d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" part="fx-a" origin="50% 50%" />
        <P d="M17 3.5v3M15.5 5h3" part="fx-b" origin="50% 50%" />
      </>
    ),
  },
  monitor: {
    fx: "lift",
    body: (
      <>
        <P d="M3.5 4.5h17v11h-17z" part="fx-a" />
        <P d="M9 20h6M12 15.5V20" />
      </>
    ),
  },
  menu: {
    fx: "stretch",
    body: (
      <>
        <P d="M4 6.5h16" part="fx-a" origin="0% 50%" />
        <P d="M4 12h16" part="fx-b" origin="0% 50%" />
        <P d="M4 17.5h16" part="fx-c" origin="0% 50%" />
      </>
    ),
  },
  close: {
    fx: "quarter",
    body: <P d="M6 6l12 12M18 6L6 18" part="fx-a" origin="50% 50%" />,
  },
  arrow: {
    fx: "nudge",
    body: <P d="M4.5 12h15M13.5 6l6 6-6 6" part="fx-a" />,
  },
  "arrow-left": {
    fx: "nudge",
    body: <P d="M19.5 12h-15M10.5 6l-6 6 6 6" part="fx-a" />,
  },
  external: {
    fx: "nudge-diag",
    body: (
      <>
        <P d="M18 13.5V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V7.5A1.5 1.5 0 0 1 5.5 6H11" />
        <P d="M14.5 3.5h6v6M20.5 3.5L11 13" part="fx-a" />
      </>
    ),
  },
  chevron: {
    fx: "nudge",
    body: <P d="M9.5 5.5L16 12l-6.5 6.5" part="fx-a" />,
  },
  "chevron-down": {
    fx: "nudge-down",
    body: <P d="M5.5 9.5L12 16l6.5-6.5" part="fx-a" />,
  },
  info: {
    fx: "bob",
    body: (
      <>
        <C x={12} y={12} r={9} />
        <P d="M12 11v5.5" />
        <C x={12} y={7.8} r={0.4} part="fx-a" fill />
      </>
    ),
  },
  depth: {
    fx: "lift",
    body: (
      <>
        <P d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z" part="fx-a" />
        <P d="M3.5 12l8.5 4.5 8.5-4.5" part="fx-b" />
        <P d="M3.5 16l8.5 4.5 8.5-4.5" />
      </>
    ),
  },
  collapse: {
    fx: "nudge-down",
    body: <P d="M6 15l6-6 6 6" part="fx-a" />,
  },
  check: {
    fx: "draw",
    body: (
      <>
        <C x={12} y={12} r={9} />
        <P d="M8 12.3l2.7 2.7L16.2 9.3" part="fx-a" />
      </>
    ),
  },
  alert: {
    fx: "shake",
    body: (
      <>
        <P d="M10.3 4.2L2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" part="fx-a" />
        <P d="M12 9.5v4.5" />
        <C x={12} y={17} r={0.4} fill />
      </>
    ),
  },
  signal: {
    fx: "rise",
    body: (
      <>
        <P d="M5 19v-3" part="fx-a" origin="50% 100%" />
        <P d="M10 19v-6" part="fx-b" origin="50% 100%" />
        <P d="M15 19v-9" part="fx-c" origin="50% 100%" />
        <P d="M20 19V7" />
      </>
    ),
  },
  dice: {
    fx: "roll",
    body: (
      <>
        <P d="M6 3.5h12A2.5 2.5 0 0 1 20.5 6v12a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5z" part="fx-a" origin="50% 50%" />
        <C x={8.5} y={8.5} r={0.6} fill />
        <C x={12} y={12} r={0.6} fill />
        <C x={15.5} y={15.5} r={0.6} fill />
      </>
    ),
  },
  unlink: {
    fx: "spread",
    body: (
      <>
        <P d="M9.5 14.5L8 16a3.5 3.5 0 0 1-5-5l2.5-2.5a3.5 3.5 0 0 1 4.6-.3" part="fx-a" />
        <P d="M14.5 9.5L16 8a3.5 3.5 0 0 1 5 5l-2.5 2.5a3.5 3.5 0 0 1-4.6.3" part="fx-b" />
        <P d="M8 3.5v2M3.5 8h2M16 20.5v-2M20.5 16h-2" />
      </>
    ),
  },
  search: {
    fx: "swing",
    body: (
      <>
        <C x={10.5} y={10.5} r={6} part="fx-a" />
        <P d="M15 15l5.5 5.5" />
      </>
    ),
  },
  feather: {
    fx: "swing",
    body: (
      <>
        <P d="M20 4c-6.5 0-12 4.5-12 11v5" part="fx-a" origin="0% 100%" />
        <P d="M20 4c0 7-4 11.5-12 11.5M8 20h-.5M13 10.5H9" part="fx-b" origin="0% 100%" />
      </>
    ),
  },
  mic: {
    fx: "ping",
    body: (
      <>
        <P d="M9 5.5a3 3 0 0 1 6 0V11a3 3 0 0 1-6 0z" />
        <P d="M12 17v3.5M9 20.5h6M6 11a6 6 0 0 0 12 0" />
        <P d="M2.8 8.5v4M21.2 8.5v4" part="fx-a" origin="50% 50%" />
      </>
    ),
  },
  calendar: {
    fx: "flip",
    body: (
      <>
        <P d="M4 6.5h16V20H4z" />
        <P d="M8 3.5v4M16 3.5v4" />
        <P d="M4 10.5h16" />
        <P d="M8.5 14.5h2M13.5 14.5h2M8.5 17h2" part="fx-a" origin="50% 0%" />
      </>
    ),
  },
  pot: {
    fx: "steam",
    body: (
      <>
        <P d="M4 11.5h16v5A3.5 3.5 0 0 1 16.5 20h-9A3.5 3.5 0 0 1 4 16.5z" />
        <P d="M2.5 11.5h19" />
        <P d="M9 8c-.8-.9-.8-1.8 0-2.7s.8-1.8 0-2.7" part="fx-a" />
        <P d="M15 8c-.8-.9-.8-1.8 0-2.7s.8-1.8 0-2.7" part="fx-b" />
      </>
    ),
  },
  gauge: {
    fx: "swing",
    body: (
      <>
        <P d="M3.5 16a8.5 8.5 0 0 1 17 0" />
        <P d="M12 16l4-5" part="fx-a" origin="0% 100%" />
        <C x={12} y={16} r={1.2} />
        <P d="M3.5 20h17" />
      </>
    ),
  },
  turkey: {
    fx: "spread",
    body: (
      <>
        <P d="M12 20.5a5 5 0 0 0 5-5c0-2.2-1.4-4-3.3-4.7M12 20.5a5 5 0 0 1-5-5c0-2.2 1.4-4 3.3-4.7" />
        <P d="M10.3 10.8A2.4 2.4 0 1 1 14 9" />
        <P d="M8.5 9.5L5 5.5M7.5 12L3 10.5" part="fx-a" origin="100% 100%" />
        <P d="M15.5 9.5L19 5.5M16.5 12L21 10.5" part="fx-b" origin="0% 100%" />
      </>
    ),
  },
  grid: {
    fx: "lift",
    body: (
      <>
        <P d="M4 4h6.5v6.5H4z" part="fx-a" />
        <P d="M13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z" />
      </>
    ),
  },
  globe: {
    fx: "flip",
    body: (
      <>
        <C x={12} y={12} r={8.5} />
        <P d="M3.5 12h17" />
        <P
          d="M12 3.5c2.3 2.3 3.5 5.1 3.5 8.5s-1.2 6.2-3.5 8.5c-2.3-2.3-3.5-5.1-3.5-8.5S9.7 5.8 12 3.5z"
          part="fx-a"
          origin="50% 50%"
        />
      </>
    ),
  },
} satisfies Record<string, { fx: Fx; body: ReactNode }>;

export type IconName = keyof typeof ICONS;

/** Every icon with its hover story, for the coverage test. */
export const ICON_FX: Record<IconName, Fx> = Object.fromEntries(
  Object.entries(ICONS).map(([name, icon]) => [name, icon.fx]),
) as Record<IconName, Fx>;

/**
 * Decorative by default (aria-hidden): the host control carries the accessible name.
 * Pass `title` only for a standalone meaningful icon with no text next to it.
 * Pass `tip` to give an icon that is not inside a tooltipped control its own hover tooltip.
 */
/**
 * `word` is the one word shown to the right of the icon (lib/words.ts), so a glance tells what it
 * is or does; the control around it lays the two out (inline-flex with a gap). Icons on a chart or
 * a chart card, the home hero links, the language switch and the color mode go without one, as do
 * icons beside a heading or link text that already names them.
 */
export function Icon({
  name,
  className = "",
  title,
  tip,
  tipAlign = "center",
  tipSide = "top",
  word,
}: {
  name: IconName;
  className?: string;
  title?: string;
  tip?: string;
  tipAlign?: TipAlign;
  tipSide?: TipSide;
  word?: string;
}) {
  const icon = ICONS[name];
  const svg = (
    <svg
      viewBox="0 0 24 24"
      className={`ico ${className}`}
      data-icon={name}
      data-fx={icon.fx}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
      focusable="false"
    >
      {icon.body}
    </svg>
  );
  const body = word ? (
    <>
      {svg}
      <span data-icon-word className="whitespace-nowrap">
        {word}
      </span>
    </>
  ) : (
    svg
  );
  return tip ? (
    <Tip label={tip} align={tipAlign} side={tipSide}>
      {body}
    </Tip>
  ) : (
    body
  );
}
