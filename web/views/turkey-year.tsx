import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";
import { Card, PageHeader, Signed } from "@/components/ui";
import { load } from "@/lib/data";
import { assetName, HORIZON_LABEL, HORIZONS, num, pct, turkeyName } from "@/lib/format";
import { alternates, type L, type Lang, to } from "@/lib/i18n";

export type YearParams = { params: Promise<{ year: string }> };

export function yearParams() {
  return load("years").map((y) => ({ year: String(y.year) }));
}

export async function yearMetadata({ params }: YearParams, lang: Lang): Promise<Metadata> {
  const { year } = await params;
  const y = load("years").find((r) => r.year === Number(year));
  if (!y) return {};
  const name = turkeyName(y.pardoned_name, lang);
  return {
    title: `${y.year} ${name}`,
    description:
      lang === "zh" ? `${y.year} 年白宮赦免火雞 ${name} 與之後的市場` : `${name}, the ${y.year} White House turkey, and the markets afterwards`,
    alternates: alternates(lang, `/turkeys/${y.year}`),
  };
}

const THEME: L<Record<string, string>> = {
  zh: { food: "食物", patriotic: "愛國", human: "人名", other: "其他", unnamed: "無名" },
  en: { food: "Food", patriotic: "Patriotic", human: "Human name", other: "Other", unnamed: "Unnamed" },
};

const FIELD: L<Record<string, string>> = {
  zh: {
    pardoned_name: "名字",
    alternate_name: "候補名字",
    pardoned_weight_lb: "體重",
    alternate_weight_lb: "候補體重",
    origin: "產地",
    state: "州",
    producer: "生產者",
    destination: "退休去處",
    name_theme: "名字主題",
    pair_style: "配對方式",
  },
  en: {
    pardoned_name: "Name",
    alternate_name: "Alternate",
    pardoned_weight_lb: "Weight",
    alternate_weight_lb: "Alternate weight",
    origin: "Origin",
    state: "State",
    producer: "Producer",
    destination: "Retired to",
    name_theme: "Name theme",
    pair_style: "Pairing",
  },
};

const T = {
  nav: { zh: "年份導覽", en: "Year navigation" },
  almanac: { zh: "回到火雞年鑑", en: "Back to the Turkey Almanac" },
  prev: { zh: "上一年", en: "Previous year" },
  next: { zh: "下一年", en: "Next year" },
  official: { zh: "正式赦免", en: "Official pardon" },
  joke: { zh: "非正式「赦免」(雷根時期的玩笑)", en: "Informal “pardon” (a Reagan-era joke)" },
  thanksgiving: { zh: "感恩節", en: "Thanksgiving" },
  turkey: { zh: "火雞", en: "Turkey" },
  turkeyTip: { zh: "火雞: 名字、體重、產地與出處", en: "Turkey: name, weight, origin and sources" },
  weight: { zh: "體重", en: "Weight" },
  altWeight: { zh: "候補體重", en: "Alternate weight" },
  origin: { zh: "產地", en: "Origin" },
  producer: { zh: "生產者", en: "Producer" },
  destination: { zh: "退休去處", en: "Retired to" },
  theme: { zh: "名字主題", en: "Name theme" },
  verified: { zh: "核實來源", en: "Verified by" },
  sources: { zh: "自動收錄出處 (官方來源優先)", en: "Automatic sources (official first)" },
  rule: { zh: "自動規則", en: "automatic rule" },
  ceremony: { zh: "典禮與演講", en: "Ceremony and speech" },
  ceremonyTip: { zh: "典禮與演講: 逐字稿量測", en: "Ceremony and speech: measured from the transcript" },
  date: { zh: "典禮日期", en: "Ceremony date" },
  lead: { zh: "提前天數", en: "Days early" },
  words: { zh: "演講字數", en: "Words" },
  gobbles: { zh: "火雞咯咯叫", en: "Gobbles" },
  says: { zh: "說 turkey", en: "Says turkey" },
  times: { zh: "次", en: "times" },
  transcript: { zh: "官方逐字稿 (另開原始來源)", en: "Official transcript (opens the source)" },
  table: { zh: "餐桌與總體", en: "Table and macro" },
  tableTip: { zh: "餐桌與總體: 晚餐成本與物價", en: "Table and macro: dinner cost and prices" },
  dinner: { zh: "AFBF 晚餐 (10 人)", en: "AFBF dinner (10 people)" },
  dinnerYoy: { zh: "晚餐年增", en: "Dinner YoY" },
  bird: { zh: "16 磅火雞", en: "16 lb turkey" },
  pd: { zh: "本夕比 P/D", en: "Price-to-Dinner P/D" },
  yield: { zh: "10 年殖利率", en: "10Y yield" },
  termYear: { zh: "任期第幾年", en: "Year of term" },
  lameDuck: { zh: " (卸任前)", en: " (outgoing)" },
  markets: { zh: "感恩節後的市場", en: "Markets after Thanksgiving" },
  marketsTip: { zh: "感恩節後各市場的報酬", en: "Returns of each market after Thanksgiving" },
  market: { zh: "市場", en: "Market" },
  pending: { zh: "待定", en: "pending" },
} satisfies Record<string, L>;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-ink-3">{label}</dt>
      <dd className="text-right">{children}</dd>
    </>
  );
}

const STEP = "press inline-flex min-h-7 min-w-7 items-center justify-center gap-1 rounded-ctl hover:bg-card hover:text-ink";

export async function TurkeyYearPage({ params, lang }: YearParams & { lang: Lang }) {
  const years = load("years");
  const meta = load("meta");
  const year = Number((await params).year);
  const idx = years.findIndex((r) => r.year === year);
  const r = years[idx];
  if (!r) notFound();
  const prev = years[idx - 1];
  const next = years[idx + 1];
  const zh = lang === "zh";
  return (
    <>
      <nav className="mb-4 flex justify-between text-xs text-ink-3" aria-label={T.nav[lang]}>
        <Tip label={T.almanac[lang]} align="start">
          <Link href={to(lang, "/turkeys")} className={STEP}>
            <Icon name="book" className="text-base" />
            <span className="icon-label">{T.almanac[lang]}</span>
          </Link>
        </Tip>
        <span className="flex gap-2">
          {prev && (
            <Tip label={`${T.prev[lang]}: ${prev.year}`}>
              <Link href={to(lang, `/turkeys/${prev.year}`)} className={STEP}>
                <Icon name="arrow-left" className="text-base" />
                <span className="icon-label">{`${T.prev[lang]}: ${prev.year}`}</span>
              </Link>
            </Tip>
          )}
          {next && (
            <Tip label={`${T.next[lang]}: ${next.year}`} align="end">
              <Link href={to(lang, `/turkeys/${next.year}`)} className={STEP}>
                <Icon name="arrow" className="text-base" />
                <span className="icon-label">{`${T.next[lang]}: ${next.year}`}</span>
              </Link>
            </Tip>
          )}
        </span>
      </nav>
      <PageHeader
        kicker={`${r.year} · ${r.president}`}
        title={`${turkeyName(r.pardoned_name, lang)}${r.alternate_name ? ` & ${r.alternate_name}` : ""}`}
      >
        {r.official_pardon ? T.official[lang] : T.joke[lang]} · {T.thanksgiving[lang]} {r.thanksgiving}
        {/* Curated notes are written in Chinese; they appear only on the Chinese page */}
        {zh && r.notes && <span className="mt-2 block text-sm">{r.notes}</span>}
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="turkey" className="text-base text-ink-3" tip={T.turkeyTip[lang]} tipAlign="start" />
            {T.turkey[lang]}
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
            <Row label={T.weight[lang]}>{r.pardoned_weight_lb ? `${r.pardoned_weight_lb} lb` : "-"}</Row>
            <Row label={T.altWeight[lang]}>{r.alternate_weight_lb ? `${r.alternate_weight_lb} lb` : "-"}</Row>
            <Row label={T.origin[lang]}>{r.origin || "-"}</Row>
            <Row label={T.producer[lang]}>{r.producer || "-"}</Row>
            <Row label={T.destination[lang]}>{r.destination || "-"}</Row>
            <Row label={T.theme[lang]}>{THEME[lang][r.name_theme] ?? r.name_theme}</Row>
            <Row label={T.verified[lang]}>{r.verified_by}</Row>
          </dl>
          {Object.keys(r.field_sources).length > 0 && (
            <div className="mt-4 border-t border-line pt-3">
              <h3 className="text-xs font-semibold text-ink-2">{T.sources[lang]}</h3>
              <dl className="mt-2 grid grid-cols-2 gap-y-1 text-xs">
                {Object.entries(r.field_sources).map(([field, id]) => {
                  const src = meta.sources.find((s) => s.id === id);
                  return (
                    <Row key={field} label={FIELD[lang][field] ?? field}>
                      {src ? (
                        <a href={src.url} className="press underline decoration-line underline-offset-2 hover:decoration-feather" target="_blank" rel="noreferrer">
                          {id}
                        </a>
                      ) : id === "rule" ? (
                        T.rule[lang]
                      ) : (
                        id
                      )}
                    </Row>
                  );
                })}
              </dl>
            </div>
          )}
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="mic" className="text-base text-ink-3" tip={T.ceremonyTip[lang]} tipAlign="start" />
            {T.ceremony[lang]}
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
            <Row label={T.date[lang]}>{r.ceremony_date ?? "-"}</Row>
            <Row label={T.lead[lang]}>{r.days_before_thanksgiving ?? "-"}</Row>
            <Row label={T.words[lang]}>{num(r.speech_words)}</Row>
            <Row label="[Laughter]">{num(r.speech_laughter)}</Row>
            <Row label="[Applause]">{num(r.speech_applause)}</Row>
            <Row label={T.gobbles[lang]}>{num(r.speech_gobbles)}</Row>
            <Row label={T.says[lang]}>
              {num(r.speech_turkey_mentions)} {T.times[lang]}
            </Row>
          </dl>
          {r.transcript_url && (
            <Tip label={`${T.transcript[lang]}: ${r.transcript_url.includes("govinfo.gov") ? "GovInfo" : "American Presidency Project"}`} align="start" className="mt-3">
              <a
                href={r.transcript_url}
                className="press inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-ctl border border-line px-1.5 text-xs text-brand hover:border-feather"
                rel="noopener"
              >
                <Icon name="external" className="text-base" />
                <span className="icon-label">{T.transcript[lang]}</span>
              </a>
            </Tip>
          )}
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="pot" className="text-base text-ink-3" tip={T.tableTip[lang]} tipAlign="start" />
            {T.table[lang]}
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
            <Row label={T.dinner[lang]}>{r.dinner_usd ? `$${num(r.dinner_usd, 2)}` : "-"}</Row>
            <Row label={T.dinnerYoy[lang]}>{pct(r.dinner_yoy)}</Row>
            <Row label={T.bird[lang]}>{r.turkey_16lb_usd ? `$${num(r.turkey_16lb_usd, 2)}` : "-"}</Row>
            <Row label={T.pd[lang]}>{num(r.price_to_dinner, 1)}</Row>
            <Row label="VIX">{num(r.macro.vix ?? null, 1)}</Row>
            <Row label={T.yield[lang]}>{r.macro.dgs10 != null ? `${num(r.macro.dgs10, 2)}%` : "-"}</Row>
            <Row label={T.termYear[lang]}>
              {r.term_year}
              {r.lame_duck ? T.lameDuck[lang] : ""}
            </Row>
          </dl>
        </Card>
      </div>
      <Card className="mt-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="alpha" className="text-base text-ink-3" tip={T.marketsTip[lang]} tipAlign="start" />
          {T.markets[lang]}
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-left text-xs text-ink-3">
              <tr>
                <th className="py-1.5 font-medium">{T.market[lang]}</th>
                {HORIZONS.map((h) => (
                  <th key={h} className="py-1.5 text-right font-medium">
                    {HORIZON_LABEL[lang][h]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {meta.assets.map((a) => (
                <tr key={a.key} className="border-t border-line/60">
                  <td className="py-1.5 text-ink-2">{assetName(a, lang)}</td>
                  {HORIZONS.map((h) => {
                    const v = r.returns[a.key]?.[h] ?? null;
                    return (
                      <td key={h} className="py-1.5 text-right">
                        {v == null ? <span className="text-ink-3">{T.pending[lang]}</span> : <Signed value={v} text={pct(v)} />}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
