import { GRADE_HINT, GRADE_ICON, GRADE_LABEL } from "@/lib/format";
import type { Grade } from "@/lib/schemas";

const STYLE: Record<Grade, string> = {
  significant: "bg-ink text-paper",
  fragile: "border border-ink text-ink",
  weak: "border border-line text-ink-2",
  noise: "border border-dashed border-line text-ink-3",
};

export function GradeBadge({ grade }: { grade: Grade | null }) {
  if (!grade) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-line px-2 py-0.5 text-xs text-ink-3">
        ⦸ 偽相關展示
      </span>
    );
  }
  return (
    <span
      title={GRADE_HINT[grade]}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STYLE[grade]}`}
    >
      <span aria-hidden>{GRADE_ICON[grade]}</span>
      {GRADE_LABEL[grade]}
    </span>
  );
}
