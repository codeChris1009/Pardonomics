"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { type L, type Lang, switchTo, to } from "@/lib/i18n";
import { WORD } from "@/lib/words";
import { Icon, type IconName } from "./icon/Icon";
import { Tip } from "./icon/Tip";
import { ThemeToggle } from "./ThemeToggle";

type NavLink = { path: string; icon: IconName; word: L; label: L; hint: L };

const LINKS: NavLink[] = [
  { path: "/indicators", icon: "lab", word: WORD.indicators, label: { zh: "Indicator Lab 指標實驗室", en: "Indicator Lab" }, hint: { zh: "全部指標, 可篩選與搜尋", en: "Every indicator, filterable and searchable" } },
  { path: "/glossary", icon: "glossary", word: WORD.glossary, label: { zh: "Glossary 指標辭典", en: "Glossary" }, hint: { zh: "每個數值與指標代表什麼", en: "What every number and indicator means" } },
  { path: "/alpha", icon: "alpha", word: WORD.alpha, label: { zh: "GobbleAlpha", en: "GobbleAlpha" }, hint: { zh: "感恩節後買進的超額報酬", en: "Excess return of buying after Thanksgiving" } },
  { path: "/turkeys", icon: "book", word: WORD.almanac, label: { zh: "火雞年鑑", en: "Turkey Almanac" }, hint: { zh: "1987 年起每一隻火雞", en: "Every turkey since 1987" } },
  { path: "/presidents", icon: "capitol", word: WORD.presidents, label: { zh: "總統對照", en: "Presidents" }, hint: { zh: "各任總統與他們的火雞", en: "Each president and their turkeys" } },
  { path: "/trends", icon: "trend", word: WORD.trends, label: { zh: "趨勢與怪談", en: "Trends & Oddities" }, hint: { zh: "真的趨勢與假的相關", en: "Real trends and fake correlations" } },
  { path: "/method", icon: "method", word: WORD.method, label: { zh: "Methodology 方法與資料", en: "Methodology" }, hint: { zh: "統計方法、來源與自動更新", en: "Statistics, sources and automatic updates" } },
];

const T = {
  home: { zh: "Pardonomics 首頁", en: "Pardonomics home" },
  nav: { zh: "主要導覽", en: "Main navigation" },
  open: { zh: "開啟選單", en: "Open menu" },
  close: { zh: "關閉選單", en: "Close menu" },
  api: { zh: "API: 互動式 API 文件", en: "API: interactive API docs" },
  lang: { zh: "Switch to English", en: "切換為繁體中文" },
} satisfies Record<string, L>;

/** The brand, the links and the menu button are an icon and its one word; the language switch and
 * the color mode are bare icons named by their aria-label and tooltip. The links sit in the bar
 * from xl up; below that they, the language switch and the color mode fold into the menu, which
 * keeps a phone's bar to the brand and the menu button. */
export function Nav({ lang }: { lang: Lang }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  const other: Lang = lang === "zh" ? "en" : "zh";
  const close = () => setOpen(false);
  const item = "press inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-ctl px-2.5 text-sm xl:px-2";
  const idle = "text-ink-2 hover:bg-card hover:text-ink";
  const control =
    "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-ctl border border-line px-2.5 text-sm text-ink-2 hover:border-feather hover:text-ink";
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div aria-hidden className="feather-stripe" />
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3" aria-label={T.nav[lang]}>
        <Tip label={T.home[lang]} side="bottom" align="start">
          <Link
            href={to(lang, "/")}
            className="press inline-flex h-10 items-center gap-2 rounded-ctl pr-2 font-display text-lg font-semibold tracking-tight hover:bg-card"
            onClick={close}
          >
            <Icon name="turkey" className="text-[28px] text-brand" word={WORD.brand[lang]} />
          </Link>
        </Tip>
        <Tip label={open ? T.close[lang] : T.open[lang]} side="bottom" align="end" className="xl:hidden">
          <button
            type="button"
            className={control}
            aria-expanded={open}
            aria-controls="nav-links"
            aria-label={open ? T.close[lang] : T.open[lang]}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon key={open ? "close" : "menu"} name={open ? "close" : "menu"} className="icon-swap text-lg" word={open ? WORD.close[lang] : WORD.menu[lang]} />
          </button>
        </Tip>
        <div
          id="nav-links"
          className={`${open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"} absolute inset-x-0 top-full border-b border-line bg-paper px-4 py-3 shadow-lg transition-[opacity,transform,visibility] duration-200 ease-out xl:visible xl:static xl:flex xl:translate-y-0 xl:items-center xl:gap-3 xl:border-0 xl:bg-transparent xl:p-0 xl:opacity-100 xl:shadow-none`}
        >
          <ul className="flex flex-wrap gap-1 xl:flex-nowrap xl:gap-0.5">
            {LINKS.map((l) => {
              const href = to(lang, l.path);
              const current = active(href);
              return (
                <li key={l.path}>
                  <Tip label={`${l.label[lang]}: ${l.hint[lang]}`} side="bottom">
                    <Link
                      href={href}
                      onClick={close}
                      aria-current={current ? "page" : undefined}
                      className={`${item} ${current ? "bg-brand text-brand-ink" : idle}`}
                    >
                      <Icon name={l.icon} className="text-[18px]" word={l.word[lang]} />
                    </Link>
                  </Tip>
                </li>
              );
            })}
            <li>
              <Tip label={T.api[lang]} side="bottom" align="end">
                <a href="/api/docs" className={`${item} ${idle}`}>
                  <Icon name="code" className="text-[18px]" word={WORD.api[lang]} />
                </a>
              </Tip>
            </li>
          </ul>
          <div className="mt-3 flex items-center justify-end gap-2 border-t border-line pt-3 xl:mt-0 xl:border-0 xl:pt-0">
            <Tip label={T.lang[lang]} side="bottom" align="end">
              <Link
                href={switchTo(path, other)}
                hrefLang={other === "zh" ? "zh-Hant" : "en"}
                aria-label={T.lang[lang]}
                className="grid size-9 place-items-center rounded-ctl border border-line text-ink-2 hover:border-feather hover:text-ink"
                onClick={close}
              >
                <Icon name="globe" className="text-lg" />
              </Link>
            </Tip>
            <ThemeToggle lang={lang} />
          </div>
        </div>
      </nav>
    </header>
  );
}
