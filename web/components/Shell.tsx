import type { Metadata, Viewport } from "next";
import { Fraunces } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { load } from "@/lib/data";
import { HTML_LANG, type L, type Lang, to } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { Icon } from "./icon/Icon";
import { IconFx } from "./icon/IconFx";
import { Tip } from "./icon/Tip";
import { LangProvider } from "./LangProvider";
import { Nav } from "./Nav";
import "@/app/globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });

const T = {
  description: {
    zh: "白宮赦免火雞 x 感恩節後股市: 用可查證的公開資料, 把 Turquant 火雞量化、Turketrics 火雞計量、GobbleAlpha 咯咯超額報酬做成一套誠實的趣味指標",
    en: "White House turkey pardons x the stock market after Thanksgiving: Turquant, Turketrics and GobbleAlpha, a set of honest, playful indicators built from verifiable public data",
  },
  skip: { zh: "跳到主要內容", en: "Skip to main content" },
  disclaimer: {
    zh: "Pardonomics 是娛樂與統計教育專案, 不是投資建議, 每個指標都附上多重檢定後的證據等級; 多數「規律」是巧合, 這正是重點",
    en: "Pardonomics is entertainment and statistics education, not investment advice. Every indicator carries an evidence grade after multiple-testing correction; most patterns are coincidence, and that is the point",
  },
  updated: { zh: "資料更新", en: "Data updated" },
  method: { zh: "Methodology 方法與資料", en: "Methodology" },
  methodHint: { zh: "方法、資料來源與自動更新", en: "statistics, sources and automatic updates" },
  api: { zh: "API", en: "API" },
  apiHint: { zh: "互動式 API 文件", en: "interactive API docs" },
  repo: { zh: "GitHub", en: "GitHub" },
  repoHint: { zh: "原始碼 (另開新頁)", en: "source code (opens the repository)" },
} satisfies Record<string, L>;

export function shellMetadata(lang: Lang): Metadata {
  return {
    metadataBase: new URL(SITE.url),
    title: { default: SITE.name[lang], template: `%s | ${SITE.name[lang]}` },
    description: T.description[lang],
    openGraph: { type: "website", siteName: SITE.name[lang], locale: lang === "zh" ? "zh_TW" : "en_US" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f1e8" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1410" },
  ],
};

const footLink = "press inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-ctl px-1.5 hover:bg-card hover:text-ink";

/** The document for one language: <html lang>, nav, footer and the client-side language. */
export function Shell({ lang, children }: { lang: Lang; children: ReactNode }) {
  const meta = load("meta");
  return (
    <html lang={HTML_LANG[lang]} className={fraunces.variable} suppressHydrationWarning>
      <head>
        {/* Static, first-party script: applies a stored light/dark choice before first paint */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <LangProvider lang={lang}>
          {/* Clips anything (a hidden tooltip near the edge) that would widen the page. Not on body:
              body overflow propagates to the viewport, which only hides the scrollbar. clip makes no
              scroll container, so the sticky nav still sticks. */}
          <div className="overflow-x-clip">
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-ctl focus:bg-card focus:px-3 focus:py-2">
            {T.skip[lang]}
          </a>
          <IconFx />
          <Nav lang={lang} />
          <main id="main" className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:pt-12">
            {children}
          </main>
          <footer className="border-t border-line">
            <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 text-xs text-ink-3 sm:grid-cols-2">
              <p className="leading-relaxed">{T.disclaimer[lang]}</p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-2 sm:justify-end">
                <span className="mr-2">
                  {T.updated[lang]} {meta.built_at.slice(0, 10)}
                </span>
                <Tip label={`${T.method[lang]}: ${T.methodHint[lang]}`}>
                  <Link href={to(lang, "/method")} className={footLink}>
                    <Icon name="method" className="text-base" />
                    <span className="icon-label">{T.method[lang]}</span>
                  </Link>
                </Tip>
                <Tip label={`${T.api[lang]}: ${T.apiHint[lang]}`}>
                  <a href={SITE.apiDocs} className={footLink}>
                    <Icon name="code" className="text-base" />
                    <span className="icon-label">{T.api[lang]}</span>
                  </a>
                </Tip>
                <Tip label={`${T.repo[lang]}: ${T.repoHint[lang]}`} align="end">
                  <a href={SITE.repo} className={footLink}>
                    <Icon name="external" className="text-base" />
                    <span className="icon-label">{T.repo[lang]}</span>
                  </a>
                </Tip>
              </div>
            </div>
          </footer>
          </div>
        </LangProvider>
      </body>
    </html>
  );
}
