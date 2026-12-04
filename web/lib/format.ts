import type { IconName } from "@/components/icon/Icon";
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

export const GRADE_LABEL: Record<Grade, string> = {
  significant: "統計顯著",
  fragile: "可能是巧合",
  weak: "微弱",
  noise: "純屬巧合",
};

export const GRADE_HINT: Record<Grade, string> = {
  significant: "通過全目錄多重檢定校正 (BH-FDR q < 0.05)",
  fragile: "單看 p < 0.05, 但多重檢定校正後不成立",
  weak: "p 介於 0.05 與 0.10",
  noise: "p >= 0.10, 跟隨機分組沒有差別",
};

export const FAMILY_LABEL: Record<Family, string> = {
  gobblealpha: "GobbleAlpha 季節性",
  turquant: "Turquant 火雞特徵",
  turketrics: "Turketrics 典禮與演講",
  politics: "政治",
  calendar: "日曆",
  kitchen: "火雞廚房經濟",
  macro: "總體環境",
  trend: "長期趨勢",
  spurious: "偽相關",
};

export const HORIZON_LABEL: Record<HorizonKey, string> = {
  tw: "感恩節週",
  "1m": "1 個月",
  "3m": "3 個月",
  "6m": "6 個月",
  "12m": "12 個月",
};

export const HORIZONS: HorizonKey[] = ["tw", "1m", "3m", "6m", "12m"];

export function turkeyName(name: string): string {
  return name || "(無名)";
}

export const GRADE_ICON: Record<Grade, IconName> = {
  significant: "check",
  fragile: "alert",
  weak: "signal",
  noise: "dice",
};

export const GRADE_ORDER: Grade[] = ["significant", "fragile", "weak", "noise"];

export function assetLabel(key: string, assets: { key: string; label_zh: string }[]): string {
  return assets.find((a) => a.key === key)?.label_zh ?? key;
}

export function splitTarget(target: string | null): { asset: string; horizon: HorizonKey } | null {
  if (!target) return null;
  const [asset, horizon] = target.split(":");
  const h = HorizonSchema.safeParse(horizon);
  return asset && h.success ? { asset, horizon: h.data } : null;
}
