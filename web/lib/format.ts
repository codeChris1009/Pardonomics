import type { IconName } from "@/components/icon/Icon";
import type { L, Lang } from "./i18n";
import { type Family, type Grade, type HorizonKey, HorizonSchema } from "./schemas";

export function pct(v: number | null | undefined, digits = 1): string {
  if (v == null || Number.isNaN(v)) return "-";
  const s = (v * 100).toFixed(digits);
  return `${v > 0 ? "+" : ""}${s}%`;
}

export function plainPct(v: number | null | undefined, digits = 0): string {
  if (v == null || Number.isNaN(v)) return "-";
  return `${(v * 100).toFixed(digits)}%`;
}

export function num(v: number | null | undefined, digits = 0): string {
  if (v == null || Number.isNaN(v)) return "-";
  return v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function signed(v: number | null | undefined, digits = 2): string {
  if (v == null || Number.isNaN(v)) return "-";
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}`;
}

export function pValue(p: number | null | undefined): string {
  if (p == null || Number.isNaN(p)) return "-";
  return p < 0.001 ? "< 0.001" : p.toFixed(3);
}

/** Grade names, one word each since they sit beside the grade icons (words.test.ts). */
export const GRADE_LABEL: L<Record<Grade, string>> = {
  zh: { significant: "顯著", fragile: "存疑", weak: "微弱", noise: "巧合" },
  en: { significant: "Significant", fragile: "Fragile", weak: "Weak", noise: "Chance" },
};

export const GRADE_HINT: L<Record<Grade, string>> = {
  zh: {
    significant: "通過全目錄多重檢定校正 (BH-FDR q < 0.05)",
    fragile: "單看 p < 0.05, 但多重檢定校正後不成立",
    weak: "p 介於 0.05 與 0.10",
    noise: "p >= 0.10, 跟隨機分組沒有差別",
  },
  en: {
    significant: "Survives multiple-testing correction across the whole catalogue (BH-FDR q < 0.05)",
    fragile: "p < 0.05 on its own, but not after multiple-testing correction",
    weak: "p between 0.05 and 0.10",
    noise: "p >= 0.10, no different from a random split",
  },
};

export const FAMILY_LABEL: L<Record<Family, string>> = {
  zh: {
    gobblealpha: "GobbleAlpha 季節性",
    turquant: "Turquant 火雞特徵",
    turketrics: "Turketrics 典禮與演講",
    politics: "政治",
    calendar: "日曆",
    kitchen: "火雞廚房經濟",
    macro: "Macro 總體環境",
    trend: "Trend 長期趨勢",
    spurious: "Spurious 偽相關",
  },
  en: {
    gobblealpha: "GobbleAlpha seasonality",
    turquant: "Turquant turkey traits",
    turketrics: "Turketrics ceremony and speech",
    politics: "Politics",
    calendar: "Calendar",
    kitchen: "Turkey kitchen economics",
    macro: "Macro backdrop",
    trend: "Long-run trends",
    spurious: "Spurious correlations",
  },
};

/** The word beside a family icon; FAMILY_LABEL stays the full name for headings and tooltips. */
export const FAMILY_WORD: L<Record<Family, string>> = {
  zh: {
    gobblealpha: "Alpha",
    turquant: "火雞",
    turketrics: "演講",
    politics: "政治",
    calendar: "日曆",
    kitchen: "廚房",
    macro: "總經",
    trend: "趨勢",
    spurious: "偽相關",
  },
  en: {
    gobblealpha: "Alpha",
    turquant: "Turkey",
    turketrics: "Speech",
    politics: "Politics",
    calendar: "Calendar",
    kitchen: "Kitchen",
    macro: "Macro",
    trend: "Trend",
    spurious: "Spurious",
  },
};

export const HORIZON_LABEL: L<Record<HorizonKey, string>> = {
  zh: { tw: "感恩節週", "1m": "1 個月", "3m": "3 個月", "6m": "6 個月", "12m": "12 個月" },
  en: { tw: "Thanksgiving week", "1m": "1 month", "3m": "3 months", "6m": "6 months", "12m": "12 months" },
};

export const HORIZONS: HorizonKey[] = ["tw", "1m", "3m", "6m", "12m"];

const UNNAMED: L = { zh: "(無名)", en: "(unnamed)" };

/** Turkey names come from the data in English; an unnamed turkey is an empty string. */
export function turkeyName(name: string, lang: Lang): string {
  return name || UNNAMED[lang];
}

export const GRADE_ICON: Record<Grade, IconName> = {
  significant: "check",
  fragile: "alert",
  weak: "signal",
  noise: "dice",
};

export const GRADE_ORDER: Grade[] = ["significant", "fragile", "weak", "noise"];

type Asset = { key: string; label: string; label_zh: string };

export function assetName(a: Asset, lang: Lang): string {
  return lang === "zh" ? a.label_zh : a.label;
}

export function assetLabel(key: string, assets: Asset[], lang: Lang): string {
  const a = assets.find((x) => x.key === key);
  return a ? assetName(a, lang) : key;
}

export function splitTarget(target: string | null): { asset: string; horizon: HorizonKey } | null {
  if (!target) return null;
  const [asset, horizon] = target.split(":");
  const h = HorizonSchema.safeParse(horizon);
  return asset && h.success ? { asset, horizon: h.data } : null;
}
