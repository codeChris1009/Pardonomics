"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { num, pct, turkeyName } from "@/lib/format";
import type { YearRow } from "@/lib/schemas";
import { Icon } from "./icon/Icon";

type SortKey = "year" | "weight" | "laughter" | "dinner" | "spx3m" | "spx6m";

const SORTS: { key: SortKey; label: string; get: (r: YearRow) => number | null }[] = [
  { key: "year", label: "年份", get: (r) => r.year },
  { key: "weight", label: "體重", get: (r) => r.pardoned_weight_lb },
  { key: "laughter", label: "笑聲", get: (r) => r.speech_laughter },
  { key: "dinner", label: "晚餐", get: (r) => r.dinner_usd },
  { key: "spx3m", label: "標普 3 月", get: (r) => r.returns.spx?.["3m"] ?? null },
  { key: "spx6m", label: "標普 6 月", get: (r) => r.returns.spx?.["6m"] ?? null },
];

function Ret({ v }: { v: number | null | undefined }) {
  if (v == null) return <span className="text-ink-3">待定</span>;
  return <span className={`tabular-nums ${v >= 0 ? "text-up" : "text-down"}`}>{pct(v)}</span>;
}

export function TurkeyTable({ rows }: { rows: YearRow[] }) {
  const [sort, setSort] = useState<SortKey>("year");
  const [desc, setDesc] = useState(true);
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const get = SORTS.find((s) => s.key === sort)?.get ?? ((r: YearRow) => r.year);
    const needle = q.trim().toLowerCase();
    return rows
      .filter((r) =>
        !needle ||
        `${r.year} ${r.pardoned_name} ${r.alternate_name} ${r.president} ${r.origin} ${r.destination}`.toLowerCase().includes(needle),
      )
      .sort((a, b) => {
        const va = get(a);
        const vb = get(b);
        if (va == null) return 1;
        if (vb == null) return -1;
        return desc ? vb - va : va - vb;
      });
  }, [rows, sort, desc, q]);

  const header = (key: SortKey, label: string, className = "") => (
    <th className={`px-2 py-2 font-medium ${className}`} aria-sort={sort === key ? (desc ? "descending" : "ascending") : "none"}>
      <button
        type="button"
        className="inline-flex items-center gap-1 hover:text-ink"
        onClick={() => (sort === key ? setDesc(!desc) : (setSort(key), setDesc(true)))}
      >
        {label}
        <span aria-hidden className="text-[10px]">{sort === key ? (desc ? "↓" : "↑") : ""}</span>
      </button>
    </th>
  );

  return (
    <div>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="搜尋火雞、總統、產地"
        aria-label="搜尋火雞年鑑"
        className="mb-4 w-full rounded-md border border-line bg-card px-3 py-2 text-sm sm:w-72"
      />
      {/* Phones: cards */}
      <ul key={`${sort}-${desc}-${q}`} className="fade-in grid gap-3 md:hidden">
        {shown.map((r) => (
          <li key={r.year}>
            <Link href={`/turkeys/${r.year}`} className="lift block rounded-2xl border border-line bg-card p-4">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-2xl font-semibold">{r.year}</span>
                <span className="text-xs text-ink-3">{r.president}</span>
              </div>
              <div className="mt-1 font-medium">
                {turkeyName(r.pardoned_name)}
                {r.alternate_name && <span className="text-ink-2"> & {r.alternate_name}</span>}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-ink-2">
                <span>{r.pardoned_weight_lb ? `${r.pardoned_weight_lb} lb` : "體重不詳"}</span>
                <span>標普 3 月 <Ret v={r.returns.spx?.["3m"]} /></span>
                <span>6 月 <Ret v={r.returns.spx?.["6m"]} /></span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {/* Tablet and up: sortable table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-card md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-xs text-ink-3">
            <tr>
              {header("year", "年份")}
              <th className="px-2 py-2 font-medium">火雞 (候補)</th>
              <th className="px-2 py-2 font-medium">總統</th>
              {header("weight", "體重 lb", "text-right")}
              <th className="hidden px-2 py-2 font-medium lg:table-cell">
                <span className="inline-flex items-center gap-1">產地 <Icon name="arrow" className="text-xs" title="到" tip="從產地到退休地點" /> 退休</span>
              </th>
              {header("laughter", "笑聲", "text-right")}
              {header("dinner", "晚餐 USD", "text-right")}
              {header("spx3m", "標普 3 月", "text-right")}
              {header("spx6m", "標普 6 月", "text-right")}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.year} className="border-b border-line/60 transition-colors duration-200 last:border-0 hover:bg-paper">
                <td className="px-2 py-2 font-semibold tabular-nums">
                  <Link href={`/turkeys/${r.year}`} className="hover:underline">
                    {r.year}
                  </Link>
                </td>
                <td className="px-2 py-2">
                  {turkeyName(r.pardoned_name)}
                  {r.alternate_name && <span className="text-ink-3"> ({r.alternate_name})</span>}
                </td>
                <td className="px-2 py-2 text-ink-2">{r.president}</td>
                <td className="px-2 py-2 text-right tabular-nums">{num(r.pardoned_weight_lb, r.pardoned_weight_lb && r.pardoned_weight_lb % 1 ? 1 : 0)}</td>
                <td className="hidden px-2 py-2 text-xs text-ink-2 lg:table-cell">
                  <span className="inline-flex items-center gap-1">
                    {r.origin || "-"} <Icon name="arrow" className="text-xs text-ink-3" title="退休到" tip="退休到" /> {r.destination || "-"}
                  </span>
                </td>
                <td className="px-2 py-2 text-right tabular-nums">{num(r.speech_laughter)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{num(r.dinner_usd, 2)}</td>
                <td className="px-2 py-2 text-right"><Ret v={r.returns.spx?.["3m"]} /></td>
                <td className="px-2 py-2 text-right"><Ret v={r.returns.spx?.["6m"]} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
