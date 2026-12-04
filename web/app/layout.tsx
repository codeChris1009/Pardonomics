import type { Metadata, Viewport } from "next";
import { Fraunces } from "next/font/google";
import Link from "next/link";
import { Icon } from "@/components/icon/Icon";
import { IconFx } from "@/components/icon/IconFx";
import { Tip } from "@/components/icon/Tip";
import { Nav } from "@/components/Nav";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { load } from "@/lib/data";
import { SITE } from "@/lib/site";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description:
    "白宮赦免火雞 x 感恩節後股市: 用可查證的公開資料, 把 Turquant 火雞量化、Turketrics 火雞計量、GobbleAlpha 咯咯超額報酬做成一套誠實的趣味指標",
  openGraph: { type: "website", siteName: SITE.name },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f1e8" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1410" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const meta = load("meta");
  return (
    <html lang="zh-Hant" className={fraunces.variable} suppressHydrationWarning>
      <head>
        {/* Static, first-party script: applies a stored light/dark choice before first paint */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">
          跳到主要內容
        </a>
        <IconFx />
        <Nav />
        <main id="main" className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:pt-12">
          {children}
        </main>
        <footer className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 text-xs text-ink-3 sm:grid-cols-2">
            <p className="leading-relaxed">
              Pardonomics 是娛樂與統計教育專案, 不是投資建議, 每個指標都附上多重檢定後的證據等級; 多數「規律」是巧合, 這正是重點
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end">
              <span>資料更新 {meta.built_at.slice(0, 10)}</span>
              <Tip label="方法、資料來源與自動更新">
                <Link href="/method" className="inline-flex items-center gap-1 underline-offset-4 hover:text-ink hover:underline">
                  <Icon name="method" className="text-sm" />
                  方法與資料來源
                </Link>
              </Tip>
              <Tip label="互動式 API 文件">
                <a href={SITE.apiDocs} className="inline-flex items-center gap-1 underline-offset-4 hover:text-ink hover:underline">
                  <Icon name="code" className="text-sm" />
                  API 文件
                </a>
              </Tip>
              <Tip label="原始碼 (GitHub, 另開新頁)" align="end">
                <a href={SITE.repo} className="inline-flex items-center gap-1 underline-offset-4 hover:text-ink hover:underline">
                  <Icon name="external" className="text-sm" />
                  GitHub
                </a>
              </Tip>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
