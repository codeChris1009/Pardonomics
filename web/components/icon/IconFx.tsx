"use client";

import { useEffect } from "react";

const HOST = "a, button, summary, [data-icon-host]";
/** Longest press animation (ico-press 380ms, ico-redraw 460ms) plus slack. */
const PRESS_MS = 520;

/**
 * One document-level listener gives every icon its press animation, so pages stay server
 * components: a click (mouse, touch or keyboard) on a control re-stamps data-pressed on the
 * icons inside it and globals.css plays the redraw. A timer clears the stamp, since some icons
 * (the accordion chevron) skip the squash and would never fire animationend.
 */
export function IconFx() {
  useEffect(() => {
    const timers = new WeakMap<Element, number>();
    const press = (e: MouseEvent) => {
      const host = e.target instanceof Element ? e.target.closest(HOST) : null;
      host?.querySelectorAll("svg.ico").forEach((svg) => {
        window.clearTimeout(timers.get(svg));
        svg.removeAttribute("data-pressed");
        // Force a style flush so a quick second click restarts the animation.
        void svg.getBoundingClientRect();
        svg.setAttribute("data-pressed", "");
        timers.set(svg, window.setTimeout(() => svg.removeAttribute("data-pressed"), PRESS_MS));
      });
    };
    document.addEventListener("click", press, true);
    return () => document.removeEventListener("click", press, true);
  }, []);
  return null;
}
