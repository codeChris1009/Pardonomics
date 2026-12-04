"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { type L, type Lang, switchTo, to } from "@/lib/i18n";
import { Icon, type IconName } from "./icon/Icon";
import { Tip } from "./icon/Tip";
import { ThemeToggle } from "./ThemeToggle";

type NavLink = { path: string; icon: IconName; label: L; hint: L };

const LINKS: NavLink[] = [
  { path: "/indicators", icon: "lab", label: { zh: "Indicator Lab 指標實驗室", en: "Indicator Lab" }, hint: { zh: "全部指標, 可篩選與搜尋", en: "Every indicator, filterable and searchable" } },
  { path: "/glossary", icon: "glossary", label: { zh: "Glossary 指標辭典", en: "Glossary" }, hint: { zh: "每個數值與指標代表什麼", en: "What every number and indicator means" } },
  { path: "/alpha", icon: "alpha", label: { zh: "GobbleAlpha", en: "GobbleAlpha" }, hint: { zh: "感恩節後買進的超額報酬", en: "Excess return of buying after Thanksgiving" } },
  { path: "/turkeys", icon: "book", label: { zh: "火雞年鑑", en: "Turkey Almanac" }, hint: { zh: "1987 年起每一隻火雞", en: "Every turkey since 1987" } },
  { path: "/presidents", icon: "capitol", label: { zh: "總統對照", en: "Presidents" }, hint: { zh: "各任總統與他們的火雞", en: "Each president and their turkeys" } },
  { path: "/trends", icon: "trend", label: { zh: "趨勢與怪談", en: "Trends & Oddities" }, hint: { zh: "真的趨勢與假的相關", en: "Real trends and fake correlations" } },
  { path: "/method", icon: "method", label: { zh: "Methodology 方法與資料", en: "Methodology" }, hint: { zh: "統計方法、來源與自動更新", en: "Statistics, sources and automatic updates" } },
];

const T = {
  home: { zh: "Pardonomics 首頁", en: "Pardonomics home" },
  nav: { zh: "主要導覽", en: "Main navigation" },
  open: { zh: "開啟選單", en: "Open menu" },
  close: { zh: "關閉選單", en: "Close menu" },
  api: { zh: "API: 互動式 API 文件", en: "API: interactive API docs" },
  lang: { zh: "Switch to English", en: "切換為繁體中文" },
} satisfies Record<string, L>;

export function Nav({ lang }: { lang: Lang }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  const other: Lang = lang === "zh" ? "en" : "zh";
  const item = "press flex items-center gap-3 rounded-ctl px-3 py-2 text-sm md:px-2.5";
  const idle = "text-ink-2 hover:bg-card hover:text-ink";
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div aria-hidden className="feather-stripe" />
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3" aria-label={T.nav[lang]}>
        <Tip label={T.home[lang]} side="bottom" align="start">
          <Link href={to(lang, "/")} className="press flex items-center gap-2" onClick={() => setOpen(false)}>
            <Icon name="turkey" className="text-2xl text-brand" />
            <span className="font-display text-xl font-semibold tracking-tight">Pardonomics</span>
          </Link>
        </Tip>
        <div className="ml-auto flex items-center gap-1 md:order-last">
          <Tip label={T.lang[lang]} side="bottom" align="end">
            <Link
              href={switchTo(path, other)}
              hrefLang={other === "zh" ? "zh-Hant" : "en"}
              aria-label={T.lang[lang]}
              className="grid size-9 place-items-center rounded-ctl border border-line text-ink-2 hover:border-feather hover:text-ink"
            >
              <Icon name="globe" className="text-lg" />
            </Link>
          </Tip>
          <ThemeToggle lang={lang} />
          <Tip label={open ? T.close[lang] : T.open[lang]} side="bottom" align="end" className="md:hidden">
            <button
              type="button"
              className="grid size-9 place-items-center rounded-ctl border border-line text-ink-2 hover:border-feather hover:text-ink"
              aria-expanded={open}
              aria-controls="nav-links"
              aria-label={open ? T.close[lang] : T.open[lang]}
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
          {LINKS.map((l) => {
            const href = to(lang, l.path);
            const current = active(href);
            return (
              <li key={l.path}>
                <Tip label={`${l.label[lang]}: ${l.hint[lang]}`} side="bottom" className="w-full md:w-auto">
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={current ? "page" : undefined}
                    className={`${item} w-full ${current ? "bg-brand text-brand-ink" : idle}`}
                  >
                    <Icon name={l.icon} className="text-[18px]" />
                    <span className="icon-label">{l.label[lang]}</span>
                  </Link>
                </Tip>
              </li>
            );
          })}
          <li>
            <Tip label={T.api[lang]} side="bottom" align="end" className="w-full md:w-auto">
              <a href="/api/docs" className={`${item} w-full ${idle}`}>
                <Icon name="code" className="text-[18px]" />
                <span className="icon-label">API</span>
              </a>
            </Tip>
          </li>
        </ul>
      </nav>
    </header>
  );
}
