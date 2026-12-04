import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";
import { Card, PageHeader, Signed } from "@/components/ui";
import { load } from "@/lib/data";
import { HORIZON_LABEL, HORIZONS, num, pct, turkeyName } from "@/lib/format";

export function generateStaticParams() {
  return load("years").map((y) => ({ year: String(y.year) }));
}

export const dynamicParams = false;

type Params = { params: Promise<{ year: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { year } = await params;
  const y = load("years").find((r) => r.year === Number(year));
  return y ? { title: `${y.year} ${turkeyName(y.pardoned_name)}`, description: `${y.year} 年白宮赦免火雞 ${turkeyName(y.pardoned_name)} 與之後的市場` } : {};
}

const THEME_ZH: Record<string, string> = { food: "食物", patriotic: "愛國", human: "人名", other: "其他", unnamed: "無名" };

const FIELD_ZH: Record<string, string> = {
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
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-ink-3">{label}</dt>
      <dd className="text-right">{children}</dd>
    </>
  );
}

export default async function YearPage({ params }: Params) {
  const years = load("years");
  const meta = load("meta");
  const year = Number((await params).year);
  const idx = years.findIndex((r) => r.year === year);
  const r = years[idx];
  if (!r) notFound();
  const prev = years[idx - 1];
  const next = years[idx + 1];
  return (
    <>
      <nav className="mb-4 flex justify-between text-xs text-ink-3" aria-label="年份導覽">
        <Tip label="回到火雞年鑑" align="start">
          <Link href="/turkeys" className="inline-flex items-center gap-1 hover:text-ink hover:underline">
            <Icon name="book" className="text-sm" />
            火雞年鑑
          </Link>
        </Tip>
        <span className="flex gap-4">
          {prev && (
            <Tip label={`上一年: ${prev.year}`}>
              <Link href={`/turkeys/${prev.year}`} className="press inline-flex items-center gap-1 hover:text-ink hover:underline">
                <Icon name="arrow-left" className="text-sm" />
                {prev.year}
              </Link>
            </Tip>
          )}
          {next && (
            <Tip label={`下一年: ${next.year}`} align="end">
              <Link href={`/turkeys/${next.year}`} className="press inline-flex items-center gap-1 hover:text-ink hover:underline">
                {next.year}
                <Icon name="arrow" className="text-sm" />
              </Link>
            </Tip>
          )}
        </span>
      </nav>
      <PageHeader kicker={`${r.year} · ${r.president}`} title={`${turkeyName(r.pardoned_name)}${r.alternate_name ? ` & ${r.alternate_name}` : ""}`}>
        {r.official_pardon ? "正式赦免" : "非正式「赦免」(雷根時期的玩笑)"} · 感恩節 {r.thanksgiving}
        {r.notes && <span className="mt-2 block text-sm">{r.notes}</span>}
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="turkey" className="text-base text-ink-3" tip="火雞: 名字、體重、產地與出處" tipAlign="start" />
            火雞
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
            <Row label="體重">{r.pardoned_weight_lb ? `${r.pardoned_weight_lb} lb` : "-"}</Row>
            <Row label="候補體重">{r.alternate_weight_lb ? `${r.alternate_weight_lb} lb` : "-"}</Row>
            <Row label="產地">{r.origin || "-"}</Row>
            <Row label="生產者">{r.producer || "-"}</Row>
            <Row label="退休去處">{r.destination || "-"}</Row>
            <Row label="名字主題">{THEME_ZH[r.name_theme] ?? r.name_theme}</Row>
            <Row label="核實來源">{r.verified_by}</Row>
          </dl>
          {Object.keys(r.field_sources).length > 0 && (
            <div className="mt-4 border-t border-line pt-3">
              <h3 className="text-xs font-semibold text-ink-2">自動收錄出處 (官方來源優先)</h3>
              <dl className="mt-2 grid grid-cols-2 gap-y-1 text-xs">
                {Object.entries(r.field_sources).map(([field, id]) => {
                  const src = meta.sources.find((s) => s.id === id);
                  return (
                    <Row key={field} label={FIELD_ZH[field] ?? field}>
                      {src ? (
                        <a href={src.url} className="press underline decoration-line underline-offset-2 hover:decoration-feather" target="_blank" rel="noreferrer">
                          {id}
                        </a>
                      ) : id === "rule" ? (
                        "自動規則"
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
            <Icon name="mic" className="text-base text-ink-3" tip="典禮與演講: 逐字稿量測" tipAlign="start" />
            典禮與演講
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
            <Row label="典禮日期">{r.ceremony_date ?? "-"}</Row>
            <Row label="提前天數">{r.days_before_thanksgiving ?? "-"}</Row>
            <Row label="演講字數">{num(r.speech_words)}</Row>
            <Row label="[Laughter]">{num(r.speech_laughter)}</Row>
            <Row label="[Applause]">{num(r.speech_applause)}</Row>
            <Row label="火雞咯咯叫">{num(r.speech_gobbles)}</Row>
            <Row label="說 turkey">{num(r.speech_turkey_mentions)} 次</Row>
          </dl>
          {r.transcript_url && (
            <Tip label="官方逐字稿 (另開原始來源)" align="start" className="mt-3">
              <a href={r.transcript_url} className="inline-flex items-center gap-1 text-xs text-brand hover:underline" rel="noopener">
                <Icon name="external" className="text-sm" />
                逐字稿 ({r.transcript_url.includes("govinfo.gov") ? "GovInfo" : "American Presidency Project"})
              </a>
            </Tip>
          )}
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="pot" className="text-base text-ink-3" tip="餐桌與總體: 晚餐成本與物價" tipAlign="start" />
            餐桌與總體
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
            <Row label="AFBF 晚餐 (10 人)">{r.dinner_usd ? `$${num(r.dinner_usd, 2)}` : "-"}</Row>
            <Row label="晚餐年增">{pct(r.dinner_yoy)}</Row>
            <Row label="16 磅火雞">{r.turkey_16lb_usd ? `$${num(r.turkey_16lb_usd, 2)}` : "-"}</Row>
            <Row label="本夕比 P/D">{num(r.price_to_dinner, 1)}</Row>
            <Row label="VIX">{num(r.macro.vix ?? null, 1)}</Row>
            <Row label="10 年殖利率">{r.macro.dgs10 != null ? `${num(r.macro.dgs10, 2)}%` : "-"}</Row>
            <Row label="任期第幾年">{r.term_year}{r.lame_duck ? " (卸任前)" : ""}</Row>
          </dl>
        </Card>
      </div>
      <Card className="mt-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="alpha" className="text-base text-ink-3" tip="感恩節後各市場的報酬" tipAlign="start" />
            感恩節後的市場
          </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-left text-xs text-ink-3">
              <tr>
                <th className="py-1.5 font-medium">市場</th>
                {HORIZONS.map((h) => (
                  <th key={h} className="py-1.5 text-right font-medium">{HORIZON_LABEL[h]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {meta.assets.map((a) => (
                <tr key={a.key} className="border-t border-line/60">
                  <td className="py-1.5 text-ink-2">{a.label_zh}</td>
                  {HORIZONS.map((h) => {
                    const v = r.returns[a.key]?.[h] ?? null;
                    return (
                      <td key={h} className="py-1.5 text-right">
                        {v == null ? <span className="text-ink-3">待定</span> : <Signed value={v} text={pct(v)} />}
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
