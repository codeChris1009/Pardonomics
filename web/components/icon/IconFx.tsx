"use client";

import { useEffect } from "react";

const HOST = "a, button, summary, [data-icon-host]";
/** Longest press animation (ico-press 380ms, ico-redraw 460ms) plus slack. */
const PRESS_MS = 520;
/** How long a touch tooltip stays after the finger lifts, so it can be read. */
const TOUCH_TIP_MS = 1200;

/**
 * One document-level listener gives every icon its press animation, so pages stay server
 * components. A click (mouse, touch or keyboard) on a control stamps data-pressed on the icons
 * inside it and globals.css squashes the glyph and redraws every stroke. A timer then swaps the
 * stamp for data-settled, which holds the hover story still until the pointer leaves or comes
 * back, so the hover animation does not replay right after the press.
 *
 * Touch screens have no hover, so a finger on an icon opens its tooltip (data-touch-open) and it
 * stays for TOUCH_TIP_MS after the finger lifts; touching anything else closes it.
 */
export function IconFx() {
  useEffect(() => {
    const timers = new WeakMap<Element, number>();
    let openTip: Element | null = null;
    let closeTimer = 0;

    const closeTouchTip = () => {
      openTip?.removeAttribute("data-touch-open");
      openTip = null;
    };
    const touchDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      window.clearTimeout(closeTimer);
      const tip = e.target instanceof Element ? e.target.closest(".tip") : null;
      if (tip !== openTip) closeTouchTip();
      if (!tip) return;
      tip.setAttribute("data-touch-open", "");
      openTip = tip;
    };
    const touchUp = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || !openTip) return;
      closeTimer = window.setTimeout(closeTouchTip, TOUCH_TIP_MS);
    };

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
    document.addEventListener("pointerdown", touchDown, true);
    document.addEventListener("pointerup", touchUp, true);
    document.addEventListener("pointercancel", touchUp, true);
    document.addEventListener("click", press, true);
    document.addEventListener("pointerleave", release, true);
    document.addEventListener("pointerenter", release, true);
    return () => {
      window.clearTimeout(closeTimer);
      document.removeEventListener("pointerdown", touchDown, true);
      document.removeEventListener("pointerup", touchUp, true);
      document.removeEventListener("pointercancel", touchUp, true);
      document.removeEventListener("click", press, true);
      document.removeEventListener("pointerleave", release, true);
      document.removeEventListener("pointerenter", release, true);
    };
  }, []);
  return null;
}
