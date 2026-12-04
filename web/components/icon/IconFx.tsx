"use client";

import { useEffect } from "react";

const HOST = "a, button, summary, [data-icon-host]";
/** Longest press animation (ico-press 380ms, ico-redraw 460ms) plus slack. */
const PRESS_MS = 520;

/**
 * One document-level listener gives every icon its press animation, so pages stay server
 * components. A click (mouse, touch or keyboard) on a control stamps data-pressed on the icons
 * inside it and globals.css squashes the glyph and redraws every stroke. A timer then swaps the
 * stamp for data-settled, which holds the hover story still until the pointer leaves or comes
 * back, so the hover animation does not replay right after the press.
 *
 * The empty passive touchstart listener makes iOS Safari apply :active, which is how a touch
 * screen shows an icon's tooltip (press and hold; see globals.css).
 */
export function IconFx() {
  useEffect(() => {
    const timers = new WeakMap<Element, number>();
    const release = (e: PointerEvent) => {
      if (!(e.target instanceof Element)) return;
      e.target.querySelectorAll("svg.ico[data-settled]").forEach((svg) => svg.removeAttribute("data-settled"));
    };
    const press = (e: MouseEvent) => {
      const host = e.target instanceof Element ? e.target.closest(HOST) : null;
      host?.querySelectorAll("svg.ico").forEach((svg) => {
        window.clearTimeout(timers.get(svg));
        svg.removeAttribute("data-pressed");
        svg.removeAttribute("data-settled");
        // Force a style flush so a quick second click restarts the animation.
        void svg.getBoundingClientRect();
        svg.setAttribute("data-pressed", "");
        timers.set(
          svg,
          window.setTimeout(() => {
            svg.setAttribute("data-settled", "");
            svg.removeAttribute("data-pressed");
          }, PRESS_MS),
        );
      });
    };
    const touch = () => {};
    document.addEventListener("touchstart", touch, { passive: true });
    document.addEventListener("click", press, true);
    document.addEventListener("pointerleave", release, true);
    document.addEventListener("pointerenter", release, true);
    return () => {
      document.removeEventListener("touchstart", touch);
      document.removeEventListener("click", press, true);
      document.removeEventListener("pointerleave", release, true);
      document.removeEventListener("pointerenter", release, true);
    };
  }, []);
  return null;
}
