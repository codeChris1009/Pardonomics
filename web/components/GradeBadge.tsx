import { GRADE_HINT, GRADE_ICON, GRADE_LABEL } from "@/lib/format";
import type { L, Lang } from "@/lib/i18n";
import type { Grade } from "@/lib/schemas";
import { Icon } from "./icon/Icon";
import { Tip } from "./icon/Tip";

const STYLE: Record<Grade, string> = {
  significant: "bg-ink text-paper",
  fragile: "border border-ink text-ink",
  weak: "border border-line text-ink-2",
  noise: "border border-dashed border-line text-ink-3",
};

const T = {
  spurious: { zh: "偽相關展示", en: "Spurious exhibit" },
  spuriousHint: { zh: "教學用, 不做檢定也不分等級", en: "for teaching, not tested or graded" },
  grade: { zh: "證據等級", en: "Evidence grade" },
} satisfies Record<string, L>;

const BADGE = "inline-flex min-h-6 min-w-6 items-center justify-center gap-1 whitespace-nowrap rounded-ctl px-1 text-xs";

/** Evidence grade as an icon; its name and meaning are in the tooltip (and visible on touch). */
export function GradeBadge({ grade, lang, align = "end" }: { grade: Grade | null; lang: Lang; align?: "start" | "center" | "end" }) {
  if (!grade) {
    return (
      <Tip label={`${T.spurious[lang]}: ${T.spuriousHint[lang]}`} align={align}>
        <span className={`${BADGE} border border-dashed border-line text-ink-3`}>
          <Icon name="unlink" className="text-[13px]" />
          <span className="icon-label">{T.spurious[lang]}</span>
        </span>
      </Tip>
    );
  }
  const label = GRADE_LABEL[lang][grade];
  return (
    <Tip label={`${T.grade[lang]} ${label}: ${GRADE_HINT[lang][grade]}`} align={align}>
      <span className={`${BADGE} font-medium ${STYLE[grade]}`}>
        <Icon name={GRADE_ICON[grade]} className="text-[13px]" />
        <span className="icon-label">{label}</span>
      </span>
    </Tip>
  );
}
