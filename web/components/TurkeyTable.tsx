"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { num, pct, turkeyName } from "@/lib/format";
import { type L, type Lang, to } from "@/lib/i18n";
import type { YearRow } from "@/lib/schemas";
import { Icon } from "./icon/Icon";
import { useLang } from "./LangProvider";

type SortKey = "year" | "weight" | "laughter" | "dinner" | "spx3m" | "spx6m";

const SORTS: { key: SortKey; get: (r: YearRow) => number | null }[] = [
  { key: "year", get: (r) => r.year },
  { key: "weight", get: (r) => r.pardoned_weight_lb },
  { key: "laughter", get: (r) => r.speech_laughter },
  { key: "dinner", get: (r) => r.dinner_usd },
  { key: "spx3m", get: (r) => r.returns.spx?.["3m"] ?? null },
  { key: "spx6m", get: (r) => r.returns.spx?.["6m"] ?? null },
];

const T = {
  year: { zh: "年份", en: "Year" },
  turkey: { zh: "火雞 (候補)", en: "Turkey (alternate)" },
  president: { zh: "總統", en: "President" },
  weight: { zh: "體重 lb", en: "Weight lb" },
  origin: { zh: "產地", en: "From" },
  retired: { zh: "退休", en: "Retired to" },
  route: { zh: "從產地到退休地點", en: "From the farm to the retirement home" },
  to: { zh: "退休到", en: "retired to" },
  laughter: { zh: "笑聲", en: "Laughs" },
  dinner: { zh: "晚餐 USD", en: "Dinner USD" },
  spx3m: { zh: "標普 3 月", en: "S&P 3m" },
  spx6m: { zh: "標普 6 月", en: "S&P 6m" },
  m6: { zh: "6 月", en: "6m" },
  pending: { zh: "待定", en: "pending" },
  noWeight: { zh: "體重不詳", en: "weight unknown" },
  search: { zh: "搜尋火雞、總統、產地", en: "Search turkeys, presidents, farms" },
  searchLabel: { zh: "搜尋火雞年鑑", en: "Search the turkey almanac" },
} satisfies Record<string, L>;

function Ret({ v, lang }: { v: number | null | undefined; lang: Lang }) {
  if (v == null) return <span className="text-ink-3">{T.pending[lang]}</span>;
  return <span className={`tabular-nums ${v >= 0 ? "text-up" : "text-down"}`}>{pct(v)}</span>;
}

export function TurkeyTable({ rows }: { rows: YearRow[] }) {
  const lang = useLang();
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
        placeholder={T.search[lang]}
        aria-label={T.searchLabel[lang]}
        className="mb-4 w-full rounded-ctl border border-line bg-card px-3 py-2 text-sm sm:w-72"
      />
      {/* Phones: cards */}
      <ul key={`${sort}-${desc}-${q}`} className="fade-in grid gap-3 md:hidden">
        {shown.map((r) => (
          <li key={r.year}>
            <Link href={to(lang, `/turkeys/${r.year}`)} className="lift block rounded-box border border-line bg-card p-4">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-2xl font-semibold">{r.year}</span>
                <span className="text-xs text-ink-3">{r.president}</span>
              </div>
              <div className="mt-1 font-medium">
                {turkeyName(r.pardoned_name, lang)}
                {r.alternate_name && <span className="text-ink-2"> & {r.alternate_name}</span>}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-ink-2">
                <span>{r.pardoned_weight_lb ? `${r.pardoned_weight_lb} lb` : T.noWeight[lang]}</span>
                <span>
                  {T.spx3m[lang]} <Ret v={r.returns.spx?.["3m"]} lang={lang} />
                </span>
                <span>
                  {T.m6[lang]} <Ret v={r.returns.spx?.["6m"]} lang={lang} />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {/* Tablet and up: sortable table */}
      <div className="hidden overflow-x-auto rounded-box border border-line bg-card md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-xs text-ink-3">
            <tr>
              {header("year", T.year[lang])}
              <th className="px-2 py-2 font-medium">{T.turkey[lang]}</th>
              <th className="px-2 py-2 font-medium">{T.president[lang]}</th>
              {header("weight", T.weight[lang], "text-right")}
              <th className="hidden px-2 py-2 font-medium lg:table-cell">
                <span className="inline-flex items-center gap-1">
                  {T.origin[lang]} <Icon name="arrow" className="text-xs" title={T.to[lang]} tip={T.route[lang]} /> {T.retired[lang]}
                </span>
              </th>
              {header("laughter", T.laughter[lang], "text-right")}
              {header("dinner", T.dinner[lang], "text-right")}
              {header("spx3m", T.spx3m[lang], "text-right")}
              {header("spx6m", T.spx6m[lang], "text-right")}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.year} className="border-b border-line/60 transition-colors duration-200 last:border-0 hover:bg-paper">
                <td className="px-2 py-2 font-semibold tabular-nums">
                  <Link href={to(lang, `/turkeys/${r.year}`)} className="hover:underline">
                    {r.year}
                  </Link>
                </td>
                <td className="px-2 py-2">
                  {turkeyName(r.pardoned_name, lang)}
                  {r.alternate_name && <span className="text-ink-3"> ({r.alternate_name})</span>}
                </td>
                <td className="px-2 py-2 text-ink-2">{r.president}</td>
                <td className="px-2 py-2 text-right tabular-nums">{num(r.pardoned_weight_lb, r.pardoned_weight_lb && r.pardoned_weight_lb % 1 ? 1 : 0)}</td>
                <td className="hidden px-2 py-2 text-xs text-ink-2 lg:table-cell">
                  <span className="inline-flex items-center gap-1">
                    {r.origin || "-"} <Icon name="arrow" className="text-xs text-ink-3" title={T.to[lang]} tip={T.to[lang]} /> {r.destination || "-"}
                  </span>
                </td>
                <td className="px-2 py-2 text-right tabular-nums">{num(r.speech_laughter)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{num(r.dinner_usd, 2)}</td>
                <td className="px-2 py-2 text-right">
                  <Ret v={r.returns.spx?.["3m"]} lang={lang} />
                </td>
                <td className="px-2 py-2 text-right">
                  <Ret v={r.returns.spx?.["6m"]} lang={lang} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
