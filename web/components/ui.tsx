import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon/Icon";
import { Tip } from "./icon/Tip";

export function PageHeader({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-8 max-w-3xl">
      {kicker && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand">{kicker}</p>}
      <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h1>
      {children && <div className="mt-3 text-base leading-relaxed text-ink-2">{children}</div>}
    </header>
  );
}

export function Section({
  title,
  lead,
  children,
  id,
  icon,
}: {
  title: string;
  lead?: ReactNode;
  children: ReactNode;
  id?: string;
  icon?: IconName;
}) {
  return (
    <section id={id} className="mt-14 scroll-mt-20">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
        {icon && <Icon name={icon} className="shrink-0 text-xl text-brand" tip={title} tipAlign="start" />}
        {title}
      </h2>
      {lead && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">{lead}</p>}
      <div className="reveal mt-5">{children}</div>
    </section>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`min-w-0 rounded-box border border-line bg-card p-4 sm:p-5 ${className}`}>{children}</div>;
}

export function Stat({ label, value, note, icon, hint }: { label: string; value: string; note?: string; icon?: IconName; hint?: string }) {
  return (
    <div className="reveal rounded-box border border-line bg-card p-4">
      <div className="flex items-center justify-between gap-2 text-xs text-ink-3">
        {label}
        {icon && (
          <Tip label={hint ?? label} align="end">
            <Icon name={icon} className="text-base" />
          </Tip>
        )}
      </div>
      <div className="mt-1 font-display text-3xl font-semibold tabular-nums">{value}</div>
      {note && <div className="mt-1 text-xs text-ink-2">{note}</div>}
    </div>
  );
}

export function Signed({ value, text }: { value: number | null | undefined; text: string }) {
  if (value == null) return <span className="text-ink-3">-</span>;
  return <span className={`tabular-nums font-medium ${value >= 0 ? "text-up" : "text-down"}`}>{text}</span>;
}
