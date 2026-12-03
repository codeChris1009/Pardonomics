import type { Metadata } from "next";
import { Card, PageHeader, Signed } from "@/components/ui";
import { load } from "@/lib/data";
import { num, pct, plainPct } from "@/lib/format";

export const metadata: Metadata = { title: "總統對照" };

export default function PresidentsPage() {
  const terms = load("terms");
  const max = Math.max(0.01, ...terms.map((t) => Math.abs(t.returns["6m"]?.mean ?? 0)));
  return (
    <>
      <PageHeader kicker="President x Turkey" title="總統與火雞對照">
        每一任 (川普兩任分開) 赦免了哪些火雞、平均多重、演講多好笑, 以及之後 3 個月與 6 個月標普 500 的平均與上漲比例
        總統逐年核對過 Wikidata 任期資料
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-2">
        {terms.map((t) => {
          const r6 = t.returns["6m"];
          const r3 = t.returns["3m"];
          const w = Math.min(100, (Math.abs(r6?.mean ?? 0) / max) * 100);
          return (
            <Card key={t.term} className="reveal">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-semibold">{t.president}</h2>
                <span className="text-xs text-ink-3">
                  {t.party === "R" ? "共和黨" : "民主黨"} · {t.years[0]}-{t.years[t.years.length - 1]}
                </span>
              </div>
              <p className="mt-2 text-sm text-ink-2">{t.turkeys.join(" · ")}</p>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-ink-3">平均體重</dt>
                  <dd className="tabular-nums">{t.mean_weight_lb ? `${num(t.mean_weight_lb, 1)} lb` : "-"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-3">平均笑聲</dt>
                  <dd className="tabular-nums">{num(t.mean_laughter, 1)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-3">平均字數</dt>
                  <dd className="tabular-nums">{num(t.mean_words)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-3">標普 3 月</dt>
                  <dd><Signed value={r3?.mean} text={pct(r3?.mean)} /> <span className="text-xs text-ink-3">漲 {plainPct(r3?.hit)}</span></dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-ink-3">標普 6 月 (n={r6?.n ?? 0})</dt>
                  <dd className="flex items-center gap-2">
                    <Signed value={r6?.mean} text={pct(r6?.mean)} />
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper" aria-hidden>
                      <span
                        className={`block h-2 rounded-full ${(r6?.mean ?? 0) >= 0 ? "bg-up" : "bg-down"}`}
                        style={{ width: `${w}%` }}
                      />
                    </span>
                  </dd>
                </div>
              </dl>
            </Card>
          );
        })}
      </div>
      <p className="mt-6 text-xs text-ink-3">
        每任只有 2 到 8 個年份, 差距大多落在隨機誤差內; 政黨因子的排列檢定請見指標實驗室
      </p>
    </>
  );
}
