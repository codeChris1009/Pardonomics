"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "./icon/Icon";
import { Tip } from "./icon/Tip";
import { ThemeToggle } from "./ThemeToggle";

const LINKS: { href: string; label: string; hint: string; icon: IconName }[] = [
  { href: "/indicators", label: "指標實驗室", hint: "全部指標, 可篩選與搜尋", icon: "lab" },
  { href: "/glossary", label: "指標辭典", hint: "每個數值與指標代表什麼", icon: "glossary" },
  { href: "/alpha", label: "GobbleAlpha", hint: "感恩節後買進的超額報酬", icon: "alpha" },
  { href: "/turkeys", label: "火雞年鑑", hint: "1987 年起每一隻火雞", icon: "book" },
  { href: "/presidents", label: "總統對照", hint: "各任總統與他們的火雞", icon: "capitol" },
  { href: "/trends", label: "趨勢與怪談", hint: "真的趨勢與假的相關", icon: "trend" },
  { href: "/method", label: "方法與資料", hint: "統計方法、來源與自動更新", icon: "method" },
];

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div aria-hidden className="feather-stripe" />
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3" aria-label="主要導覽">
        <Tip label="回到首頁" side="bottom" align="start">
          <Link href="/" className="press flex items-center gap-2" onClick={() => setOpen(false)}>
            <Icon name="turkey" className="text-2xl text-brand" />
            <span className="font-display text-xl font-semibold tracking-tight">Pardonomics</span>
            <span className="hidden text-sm text-ink-2 sm:inline">火雞經濟學</span>
          </Link>
        </Tip>
        <div className="ml-auto flex items-center gap-1 md:order-last">
          <ThemeToggle />
          <Tip label={open ? "關閉選單" : "開啟選單"} side="bottom" align="end" className="md:hidden">
            <button
              type="button"
              className="grid size-9 place-items-center rounded-md border border-line text-ink-2 hover:border-feather hover:text-ink"
              aria-expanded={open}
              aria-controls="nav-links"
              aria-label={open ? "關閉選單" : "開啟選單"}
              onClick={() => setOpen((v) => !v)}
            >
              <Icon key={open ? "close" : "menu"} name={open ? "close" : "menu"} className="icon-swap text-lg" />
            </button>
          </Tip>
        </div>
        <ul
          id="nav-links"
          className={`${open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"} absolute inset-x-0 top-full flex flex-col gap-1 border-b border-line bg-paper px-4 pb-4 shadow-lg transition-[opacity,transform,visibility] duration-200 ease-out md:visible md:static md:translate-y-0 md:flex-row md:items-center md:gap-0.5 md:border-0 md:bg-transparent md:p-0 md:opacity-100 md:shadow-none`}
        >
          {[...LINKS, { href: "/api/docs", label: "API", hint: "互動式 API 文件", icon: "code" as const }].map((l) => {
            const current = active(l.href);
            const cls = `press flex items-center gap-2 rounded-md px-3 py-2 text-sm md:px-2.5 xl:px-3 ${
              current ? "bg-brand text-brand-ink" : "text-ink-2 hover:bg-card hover:text-ink"
            }`;
            const body = (
              <>
                <Icon name={l.icon} className="text-[17px]" />
                <span className="md:sr-only xl:not-sr-only">{l.label}</span>
              </>
            );
            return (
              <li key={l.href}>
                <Tip label={`${l.label}: ${l.hint}`} side="bottom" className="w-full md:w-auto">
                  {l.href.startsWith("/api") ? (
                    <a href={l.href} className={`${cls} w-full`}>
                      {body}
                    </a>
                  ) : (
                    <Link href={l.href} onClick={() => setOpen(false)} aria-current={current ? "page" : undefined} className={`${cls} w-full`}>
                      {body}
                    </Link>
                  )}
                </Tip>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
