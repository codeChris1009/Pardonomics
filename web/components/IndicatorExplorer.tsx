"use client";

import { useMemo, useState } from "react";
import { FAMILY_LABEL, GRADE_HINT, GRADE_ICON, GRADE_LABEL, GRADE_ORDER } from "@/lib/format";
import type { L } from "@/lib/i18n";
import type { Family, Grade, Indicator } from "@/lib/schemas";
import { FAMILY_ICON, glossary } from "@/lib/glossary";
import { Icon } from "./icon/Icon";
import { Tip } from "./icon/Tip";
import { IndicatorCard } from "./IndicatorCard";
import { useLang } from "./LangProvider";

const T = {
  all: { zh: "全部家族: 顯示所有指標", en: "All families: show every indicator" },
  only: { zh: "只看", en: "Only " },
  filter: { zh: "篩選", en: "Filter: " },
  target: { zh: "因子目標", en: "Factor target" },
  grades: { zh: "證據等級篩選", en: "Evidence grade filter" },
  m6: { zh: "6 個月", en: "6 months" },
  m3: { zh: "3 個月", en: "3 months" },
  any: { zh: "全部", en: "All" },
  search: { zh: "搜尋指標名稱或問題", en: "Search indicator names and questions" },
  placeholder: { zh: "搜尋指標, 例如 笑聲", en: "Search, e.g. laughter" },
  count: { zh: "個指標, 依 p 值由小到大排序", en: "indicators, sorted by p-value, smallest first" },
} satisfies Record<string, L>;

const FAMILIES: Family[] = ["turquant", "turketrics", "politics", "calendar", "kitchen", "macro", "gobblealpha", "trend", "spurious"];

/** An icon toggle chip; the tooltip names it, and the label stays for screen readers and touch. */
function Chip({
  on,
  onClick,
  tip,
  align = "start",
  children,
}: {
  on: boolean;
  onClick: () => void;
  tip: string;
  align?: "start" | "end";
  children: React.ReactNode;
}) {
  return (
    <Tip label={tip} side="bottom" align={align}>
      <button
        type="button"
        aria-pressed={on}
        onClick={onClick}
        className={`press inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-ctl border px-1.5 text-xs ${
          on ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink-2 hover:border-ink-3"
        }`}
      >
        {children}
      </button>
    </Tip>
  );
}

export function IndicatorExplorer({ indicators }: { indicators: Indicator[] }) {
  const lang = useLang();
  const [family, setFamily] = useState<Family | null>(null);
  const [grades, setGrades] = useState<Set<Grade>>(new Set());
  const [query, setQuery] = useState("");
  const [horizon, setHorizon] = useState<"3m" | "6m" | "all">("6m");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return indicators
      .filter((i) => !family || i.family === family)
      .filter((i) => grades.size === 0 || (i.grade !== null && grades.has(i.grade)))
      .filter((i) => horizon === "all" || i.family === "gobblealpha" || !i.target || i.target.endsWith(`:${horizon}`))
      .filter((i) => !q || `${i.name_zh} ${i.name_en} ${i.question_zh} ${i.question_en}`.toLowerCase().includes(q))
      .sort((a, b) => (a.p ?? 1) - (b.p ?? 1));
  }, [indicators, family, grades, query, horizon]);

  const toggleGrade = (g: Grade) =>
    setGrades((prev) => {
      const next = new Set(prev);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });

  return (
    <div>
      <div className="sticky top-[57px] z-20 -mx-4 space-y-2 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur">
        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          <Chip on={family === null} onClick={() => setFamily(null)} tip={T.all[lang]}>
            <Icon name="grid" className="text-base" />
            <span className="icon-label">{T.all[lang]}</span>
          </Chip>
          {FAMILIES.map((f) => (
            <Chip
              key={f}
              on={family === f}
              onClick={() => setFamily(family === f ? null : f)}
              tip={`${T.only[lang]}${FAMILY_LABEL[lang][f]}: ${glossary(lang).families[f].one}`}
            >
              <Icon name={FAMILY_ICON[f]} className="text-base" />
              <span className="icon-label">{FAMILY_LABEL[lang][f]}</span>
            </Chip>
          ))}
        </div>
        {/* Text controls first and the icon-only grade toggles last, so no text follows an icon */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-ink-2">
            {T.target[lang]}
            <select
              value={horizon}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "3m" || v === "6m" || v === "all") setHorizon(v);
              }}
              className="rounded-ctl border border-line bg-card px-2 py-1 text-xs"
            >
              <option value="6m">{T.m6[lang]}</option>
              <option value="3m">{T.m3[lang]}</option>
              <option value="all">{T.any[lang]}</option>
            </select>
          </label>
          <Tip label={T.search[lang]} className="w-full sm:w-56">
            <label className="relative w-full">
              <Icon name="search" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-ink-3" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={T.placeholder[lang]}
                aria-label={T.search[lang]}
                className="w-full rounded-ctl border border-line bg-card py-1.5 pl-8 pr-3 text-sm"
              />
            </label>
          </Tip>
          <div className="flex items-center gap-2 sm:ml-auto" role="group" aria-label={T.grades[lang]}>
            {GRADE_ORDER.map((g) => (
              <Chip
                key={g}
                on={grades.has(g)}
                onClick={() => toggleGrade(g)}
                tip={`${T.filter[lang]}${GRADE_LABEL[lang][g]}: ${GRADE_HINT[lang][g]}`}
              >
                <Icon name={GRADE_ICON[g]} className="text-base" />
                <span className="icon-label">{GRADE_LABEL[lang][g]}</span>
              </Chip>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-4 text-xs text-ink-3" aria-live="polite">
        {shown.length} {T.count[lang]}
      </p>
      <div key={`${family}-${[...grades].join()}-${horizon}-${query}`} className="fade-in mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((i) => (
          <IndicatorCard key={i.id} indicator={i} lang={lang} />
        ))}
      </div>
    </div>
  );
}
