// What every number on the site means, in three depths (progressive disclosure):
// one line → how to read it → how it is computed. Written from src/pardonomics/indicators.py
// and stats.py; lib/glossary.test.ts fails when an indicator ships without an entry in either
// language. The text lives in glossary-zh.ts and glossary-en.ts; this module is the lookup.
import type { IconName } from "@/components/icon/Icon";
import { EN } from "./glossary-en";
import { ZH } from "./glossary-zh";
import type { L, Lang } from "./i18n";
import type { Family, Grade, Indicator } from "./schemas";

export type Depths = { one: string; read: string; how: string };
export type Term = { label: string } & Depths;

export const TERM_KEYS = [
  "excess",
  "group_diff",
  "rho",
  "trend_rho",
  "level_r",
  "diff_r",
  "n",
  "p",
  "q",
  "grade",
  "horizon",
  "percentile",
  "tilt",
] as const;
export type TermKey = (typeof TERM_KEYS)[number];

export type Glossary = {
  terms: Record<TermKey, Term>;
  gradeTerm: Record<Grade, string>;
  families: Record<Family, Pick<Depths, "one" | "read">>;
  /** One line per GobbleAlpha market, keyed by asset key. */
  assetNote: Record<string, string>;
  alphaOne: (note: string) => string;
  /** Keyed by factor key, e.g. "turquant.weight". */
  factors: Record<string, Depths>;
};

const GLOSSARY: L<Glossary> = { zh: ZH, en: EN };

export function glossary(lang: Lang): Glossary {
  return GLOSSARY[lang];
}

export function effectTerm(ind: Pick<Indicator, "method">): TermKey {
  switch (ind.method) {
    case "baseline":
      return "excess";
    case "group":
      return "group_diff";
    case "rank":
      return "rho";
    case "trend":
      return "trend_rho";
    case "spurious":
      return "level_r";
  }
}

export const FAMILY_ICON: Record<Family, IconName> = {
  gobblealpha: "alpha",
  turquant: "feather",
  turketrics: "mic",
  politics: "capitol",
  calendar: "calendar",
  kitchen: "pot",
  macro: "gauge",
  trend: "trend",
  spurious: "unlink",
};

/** "turquant.weight.spx.6m" → "turquant.weight" */
export function factorKey(id: string): string {
  return id.split(".").slice(0, 2).join(".");
}

export function factorInfo(id: string, lang: Lang): Depths | undefined {
  const g = GLOSSARY[lang];
  const key = factorKey(id);
  if (key.startsWith("gobblealpha.")) {
    const note = g.assetNote[key.split(".")[1] ?? ""];
    if (!note) return undefined;
    return { one: g.alphaOne(note), read: g.terms.excess.read, how: g.terms.excess.how };
  }
  return g.factors[key];
}
