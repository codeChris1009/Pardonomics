"use client";

import { useMemo, useState } from "react";
import { FAMILY_LABEL, GRADE_HINT, GRADE_ICON, GRADE_LABEL, GRADE_ORDER } from "@/lib/format";
import type { Family, Grade, Indicator } from "@/lib/schemas";
import { FAMILY_INFO } from "@/lib/glossary";
import { Icon } from "./icon/Icon";
import { Tip } from "./icon/Tip";
import { IndicatorCard } from "./IndicatorCard";

const FAMILIES: Family[] = ["turquant", "turketrics", "politics", "calendar", "kitchen", "macro", "gobblealpha", "trend", "spurious"];

function Chip({ on, onClick, tip, children }: { on: boolean; onClick: () => void; tip: string; children: React.ReactNode }) {
  return (
    <Tip label={tip} side="bottom" align="start">
      <button
        type="button"
        aria-pressed={on}
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs ${
          on ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink-2 hover:border-ink-3"
        }`}
      >
        {children}
      </button>
    </Tip>
  );
}

export function IndicatorExplorer({ indicators }: { indicators: Indicator[] }) {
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
      .filter((i) => !q || `${i.name_zh} ${i.name_en} ${i.question_zh}`.toLowerCase().includes(q))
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
          <Chip on={family === null} onClick={() => setFamily(null)} tip="顯示全部指標家族">
            全部
          </Chip>
          {FAMILIES.map((f) => (
            <Chip
              key={f}
              on={family === f}
              onClick={() => setFamily(family === f ? null : f)}
              tip={`只看${FAMILY_LABEL[f]}: ${FAMILY_INFO[f].one}`}
            >
              <Icon name={FAMILY_INFO[f].icon} className="text-sm" />
              {FAMILY_LABEL[f]}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {GRADE_ORDER.map((g) => (
            <Chip key={g} on={grades.has(g)} onClick={() => toggleGrade(g)} tip={`篩選${GRADE_LABEL[g]}: ${GRADE_HINT[g]}`}>
              <Icon name={GRADE_ICON[g]} className="text-sm" />
              {GRADE_LABEL[g]}
            </Chip>
          ))}
          <label className="ml-auto flex items-center gap-2 text-xs text-ink-2">
            因子目標
            <select
              value={horizon}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "3m" || v === "6m" || v === "all") setHorizon(v);
              }}
              className="rounded-md border border-line bg-card px-2 py-1 text-xs"
            >
              <option value="6m">6 個月</option>
              <option value="3m">3 個月</option>
              <option value="all">全部</option>
            </select>
          </label>
          <Tip label="搜尋指標名稱或問題" className="w-full sm:w-56">
            <label className="relative w-full">
              <Icon name="search" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-ink-3" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜尋指標, 例如 笑聲"
                aria-label="搜尋指標"
                className="w-full rounded-md border border-line bg-card py-1.5 pl-8 pr-3 text-sm"
              />
            </label>
          </Tip>
        </div>
      </div>
      <p className="mt-4 text-xs text-ink-3" aria-live="polite">
        {shown.length} 個指標, 依 p 值由小到大排序
      </p>
      <div key={`${family}-${[...grades].join()}-${horizon}-${query}`} className="fade-in mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((i) => (
          <IndicatorCard key={i.id} indicator={i} />
        ))}
      </div>
    </div>
  );
}
