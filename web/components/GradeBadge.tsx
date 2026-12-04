import { GRADE_HINT, GRADE_ICON, GRADE_LABEL } from "@/lib/format";
import type { Grade } from "@/lib/schemas";
import { Icon } from "./icon/Icon";
import { Tip } from "./icon/Tip";

const STYLE: Record<Grade, string> = {
  significant: "bg-ink text-paper",
  fragile: "border border-ink text-ink",
  weak: "border border-line text-ink-2",
  noise: "border border-dashed border-line text-ink-3",
};

export function GradeBadge({ grade, align = "end" }: { grade: Grade | null; align?: "start" | "center" | "end" }) {
  if (!grade) {
    return (
      <Tip label="偽相關展示: 教學用, 不做檢定也不分等級" align={align}>
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-dashed border-line px-2 py-0.5 text-xs text-ink-3">
          <Icon name="unlink" className="text-[13px]" />
          偽相關展示
        </span>
      </Tip>
    );
  }
  return (
    <Tip label={`證據等級: ${GRADE_HINT[grade]}`} align={align}>
      <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STYLE[grade]}`}>
        <Icon name={GRADE_ICON[grade]} className="text-[13px]" />
        {GRADE_LABEL[grade]}
      </span>
    </Tip>
  );
}
