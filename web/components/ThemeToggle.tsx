"use client";

import { useEffect, useState } from "react";
import type { L, Lang } from "@/lib/i18n";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { Icon, type IconName } from "./icon/Icon";
import { Tip } from "./icon/Tip";

export type ThemeChoice = "system" | "light" | "dark";

const NEXT: Record<ThemeChoice, ThemeChoice> = { system: "light", light: "dark", dark: "system" };
const LABEL: L<Record<ThemeChoice, string>> = {
  zh: { system: "跟隨系統", light: "淺色", dark: "深色" },
  en: { system: "system", light: "light", dark: "dark" },
};
const ICON: Record<ThemeChoice, IconName> = { system: "monitor", light: "sun", dark: "moon" };

function readChoice(): ThemeChoice {
  const t = document.documentElement.dataset.theme;
  return t === "light" || t === "dark" ? t : "system";
}

export function ThemeToggle({ lang }: { lang: Lang }) {
  const [choice, setChoice] = useState<ThemeChoice>("system");
  useEffect(() => setChoice(readChoice()), []);

  const cycle = () => {
    const next = NEXT[choice];
    const apply = () => {
      const root = document.documentElement;
      if (next === "system") {
        delete root.dataset.theme;
        localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        root.dataset.theme = next;
        localStorage.setItem(THEME_STORAGE_KEY, next);
      }
      setChoice(next);
    };
    // Cross-fade the whole page where the View Transitions API exists; otherwise switch instantly.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !reduce) document.startViewTransition(apply);
    else apply();
  };

  const names = LABEL[lang];
  const label =
    lang === "zh"
      ? `色彩模式: ${names[choice]}, 點擊切換為${names[NEXT[choice]]}`
      : `Color mode: ${names[choice]}, click for ${names[NEXT[choice]]}`;
  return (
    <Tip label={label} side="bottom" align="end">
      <button
        type="button"
        onClick={cycle}
        className="grid size-9 place-items-center rounded-ctl border border-line text-ink-2 hover:border-feather hover:text-ink"
        aria-label={label}
      >
        <Icon key={choice} name={ICON[choice]} className="icon-swap text-lg" />
      </button>
    </Tip>
  );
}

/** Increments whenever the effective theme changes (toggle or OS), for canvas/WebGL redraws. */
export function useThemeVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", bump);
    const mo = new MutationObserver(bump);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      media.removeEventListener("change", bump);
      mo.disconnect();
    };
  }, []);
  return version;
}
