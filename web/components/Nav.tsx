"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { href: "/indicators", label: "指標實驗室" },
  { href: "/alpha", label: "GobbleAlpha" },
  { href: "/turkeys", label: "火雞年鑑" },
  { href: "/presidents", label: "總統對照" },
  { href: "/trends", label: "趨勢與怪談" },
  { href: "/method", label: "方法與資料" },
];

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div aria-hidden className="feather-stripe" />
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3" aria-label="主要導覽">
        <Link href="/" className="press flex items-baseline gap-2" onClick={() => setOpen(false)}>
          <span className="font-display text-xl font-semibold tracking-tight">Pardonomics</span>
          <span className="text-sm text-ink-2">火雞經濟學</span>
        </Link>
        <div className="ml-auto md:order-last">
          <ThemeToggle />
        </div>
        <button
          type="button"
          className="rounded-md border border-line px-3 py-1.5 text-sm md:hidden"
          aria-expanded={open}
          aria-controls="nav-links"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "關閉" : "選單"}
        </button>
        <ul
          id="nav-links"
          className={`${open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"} absolute inset-x-0 top-full flex flex-col gap-1 border-b border-line bg-paper px-4 pb-4 shadow-lg transition-[opacity,transform,visibility] duration-200 ease-out md:visible md:static md:translate-y-0 md:flex-row md:items-center md:gap-1 md:border-0 md:bg-transparent md:p-0 md:opacity-100 md:shadow-none`}
        >
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={active(l.href) ? "page" : undefined}
                className={`press block rounded-md px-3 py-2 text-sm ${
                  active(l.href) ? "bg-brand text-brand-ink" : "text-ink-2 hover:bg-card hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <a href="/api/docs" className="press block rounded-md px-3 py-2 text-sm text-ink-2 hover:bg-card hover:text-ink">
              API
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
