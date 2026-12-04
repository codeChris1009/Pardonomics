import type { ReactNode } from "react";

export type TipSide = "top" | "bottom";
export type TipAlign = "center" | "start" | "end";

/**
 * Hover / keyboard-focus tooltip naming what the wrapped control does. Pure CSS (globals.css
 * "Tooltip"), so it works inside server components. The bubble is aria-hidden: the wrapped
 * control must carry the same name itself (visible text or aria-label).
 */
export function Tip({
  label,
  side = "top",
  align = "center",
  className = "",
  children,
}: {
  label: string;
  side?: TipSide;
  align?: TipAlign;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span data-icon-host className={`tip ${className}`} data-side={side} data-align={align}>
      {children}
      <span aria-hidden className="tip-bubble">
        {label}
      </span>
    </span>
  );
}
