"use client";

import { type ReactNode, useId, useState } from "react";
import type { L } from "@/lib/i18n";
import { Icon, type IconName } from "./icon/Icon";
import { Tip } from "./icon/Tip";
import { useLang } from "./LangProvider";

const T = {
  layered: { zh: "漸進說明: 一層一層往下看", en: "Layered explanation: one depth at a time" },
  depth: { zh: "目前深度", en: "Depth" },
  deeper: { zh: "更深一層", en: "Go deeper" },
  collapse: { zh: "收合回第一層", en: "Collapse to the first layer" },
  what: { zh: "什麼是", en: "What is " },
  hide: { zh: "收起說明", en: "Hide explanation" },
  show: { zh: "展開說明", en: "Show explanation" },
  read: { zh: "怎麼讀", en: "How to read it" },
  how: { zh: "怎麼算", en: "How it is computed" },
  hideHow: { zh: "收起算法", en: "Hide the computation" },
  showHow: { zh: "展開最深一層: 怎麼算", en: "Deepest layer: how it is computed" },
} satisfies Record<string, L>;

/** Square icon button; its label is in the tooltip (and visible on touch screens). */
const ICON_BUTTON =
  "press inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-ctl border border-line px-1.5 text-xs text-ink hover:border-feather";

export type Layer = {
  /** Short heading of this depth, e.g. "一句話", "怎麼讀", "怎麼算". */
  title: string;
  body: ReactNode;
};

/**
 * Progressive disclosure in depths: the first layer is always shown, each "更深一層" opens the
 * next one in place, "收合" returns to the first. Closed layers are inert, so keyboard and
 * screen-reader users meet only what is open; motion is a grid-row unfold (globals.css .unfold).
 */
export function Explain({ title, layers, className = "" }: { title: string; layers: Layer[]; className?: string }) {
  const lang = useLang();
  const [depth, setDepth] = useState(1);
  const id = useId();
  const next = layers[depth];
  return (
    <section className={`rounded-box border border-line bg-card p-4 sm:p-5 ${className}`} aria-labelledby={`${id}-t`}>
      <header className="flex items-center justify-between gap-3">
        <h2 id={`${id}-t`} className="flex items-center gap-2 text-sm font-semibold">
          <Tip label={T.layered[lang]}>
            <Icon name="depth" className="text-base text-brand" />
          </Tip>
          {title}
        </h2>
        <ol className="flex items-center gap-1" aria-label={`${T.depth[lang]} ${depth} / ${layers.length}`}>
          {layers.map((l, i) => (
            <li key={l.title} title={l.title} className={`depth-pip h-1.5 rounded-ctl ${i < depth ? "w-5 bg-brand" : "w-1.5 bg-line"}`} />
          ))}
        </ol>
      </header>

      {layers.map((l, i) => {
        const open = i < depth;
        return (
          <div key={l.title} className="unfold" data-open={open} inert={!open} id={`${id}-${i}`}>
            <div className="unfold-inner">
              <div className="pt-3">
                <h3 className="text-xs font-semibold text-ink-3">{l.title}</h3>
                <div className="mt-1 text-sm leading-relaxed text-ink-2">{l.body}</div>
              </div>
            </div>
          </div>
        );
      })}

      <div className="mt-4 flex flex-wrap gap-2">
        {next && (
          <Tip label={`${T.deeper[lang]}: ${next.title}`} align="start">
            <button
              type="button"
              onClick={() => setDepth((d) => d + 1)}
              aria-controls={`${id}-${depth}`}
              className={ICON_BUTTON}
            >
              <Icon name="chevron-down" className="text-base" />
              <span className="icon-label">{`${T.deeper[lang]}: ${next.title}`}</span>
            </button>
          </Tip>
        )}
        {depth > 1 && (
          <Tip label={T.collapse[lang]}>
            <button type="button" onClick={() => setDepth(1)} className={`${ICON_BUTTON} border-transparent text-ink-3`}>
              <Icon name="collapse" className="text-base" />
              <span className="icon-label">{T.collapse[lang]}</span>
            </button>
          </Tip>
        )}
      </div>
    </section>
  );
}

export type TermItem = { key: string; term: string; value: ReactNode; define: ReactNode };

/** A definition list whose terms open their own short explanation underneath, one at a time. */
export function TermList({ items, className = "" }: { items: TermItem[]; className?: string }) {
  const lang = useLang();
  const [open, setOpen] = useState<string | null>(null);
  const id = useId();
  return (
    <dl className={`grid grid-cols-[1fr_auto] gap-y-1 text-sm ${className}`}>
      {items.map((it) => {
        const isOpen = open === it.key;
        const panel = `${id}-${it.key}`;
        return (
          <div key={it.key} className="col-span-2 grid grid-cols-subgrid items-center">
            <dt className="flex min-w-0 items-center gap-1 text-ink-3">
              <span className="truncate">{it.term}</span>
              <Tip label={isOpen ? T.hide[lang] : `${T.what[lang]}${it.term}`}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panel}
                  aria-label={`${T.what[lang]}${it.term}`}
                  onClick={() => setOpen(isOpen ? null : it.key)}
                  className={`press -m-1 grid size-7 place-items-center rounded-ctl ${isOpen ? "text-brand" : "text-ink-3 hover:text-ink"}`}
                >
                  <Icon name="info" className="text-[15px]" />
                </button>
              </Tip>
            </dt>
            <dd className="text-right font-medium tabular-nums">{it.value}</dd>
            <dd id={panel} className="unfold col-span-2" data-open={isOpen} inert={!isOpen}>
              <div className="unfold-inner">
                <p className="mb-2 mt-1 rounded-ctl bg-paper px-3 py-2 text-xs leading-relaxed text-ink-2">{it.define}</p>
              </div>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/**
 * One glossary row in three depths: the header line is always visible, opening it shows how to
 * read the value, and a second step shows how it is computed.
 */
export function Entry({
  id,
  icon,
  title,
  one,
  read,
  how,
  children,
}: {
  id: string;
  icon?: IconName;
  title: string;
  one: string;
  read: ReactNode;
  how: ReactNode;
  children?: ReactNode;
}) {
  const lang = useLang();
  const [depth, setDepth] = useState(0);
  const panel = useId();
  return (
    <li id={id} className="scroll-mt-24 border-b border-line last:border-0">
      <button
        type="button"
        aria-expanded={depth > 0}
        aria-controls={panel}
        onClick={() => setDepth(depth > 0 ? 0 : 1)}
        className="-mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-ctl px-2 py-3 text-left hover:bg-paper"
      >
        {icon && <Icon name={icon} className="mt-0.5 text-lg text-ink-3" tip={title} tipAlign="start" />}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink">{title}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-ink-2">{one}</span>
        </span>
        <Icon
          name="chevron-down"
          className="accordion-icon mt-1 text-base text-ink-3"
          tip={depth > 0 ? T.hide[lang] : T.show[lang]}
          tipAlign="end"
        />
      </button>
      <div id={panel} className="unfold" data-open={depth > 0} inert={depth === 0}>
        <div className="unfold-inner">
          <div className="pb-4 pl-0 text-sm leading-relaxed text-ink-2 sm:pl-8">
            <h4 className="text-xs font-semibold text-ink-3">{T.read[lang]}</h4>
            <div className="mt-1">{read}</div>
            {children && <div className="mt-3">{children}</div>}
            <div className="unfold mt-1" data-open={depth > 1} inert={depth < 2}>
              <div className="unfold-inner">
                <h4 className="pt-2 text-xs font-semibold text-ink-3">{T.how[lang]}</h4>
                <div className="mt-1">{how}</div>
              </div>
            </div>
            <Tip label={depth > 1 ? T.hideHow[lang] : T.showHow[lang]} align="start" className="mt-3">
              <button type="button" onClick={() => setDepth(depth > 1 ? 1 : 2)} aria-expanded={depth > 1} className={ICON_BUTTON}>
                <Icon key={depth > 1 ? "collapse" : "depth"} name={depth > 1 ? "collapse" : "depth"} className="icon-swap text-base" />
                <span className="icon-label">{depth > 1 ? T.hideHow[lang] : T.showHow[lang]}</span>
              </button>
            </Tip>
          </div>
        </div>
      </div>
    </li>
  );
}
