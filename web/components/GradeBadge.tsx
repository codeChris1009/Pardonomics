import { GRADE_HINT, GRADE_ICON, GRADE_LABEL } from "@/lib/format";
import type { L, Lang } from "@/lib/i18n";
import type { Grade } from "@/lib/schemas";
import { WORD } from "@/lib/words";
import { Icon } from "./icon/Icon";
import { Tip } from "./icon/Tip";

const STYLE: Record<Grade, string> = {
  significant: "bg-ink text-paper",
  fragile: "border border-ink text-ink",
  weak: "border border-line text-ink-2",
  noise: "border border-dashed border-line text-ink-3",
};

const T = {
  spuriousHint: { zh: "偽相關展示, 教學用, 不做檢定也不分等級", en: "Spurious exhibit, for teaching, not tested or graded" },
  grade: { zh: "證據等級", en: "Evidence grade" },
} satisfies Record<string, L>;

const BADGE = "inline-flex min-h-6 items-center justify-center gap-1 whitespace-nowrap rounded-ctl text-xs";

/**
 * Evidence grade as its icon and one word; what the grade means is in the tooltip. `iconOnly`
 * drops the word on a chart card, where the icon names the grade to screen readers instead.
 */
export function GradeBadge({
  grade,
  lang,
  align = "end",
  iconOnly = false,
}: {
  grade: Grade | null;
  lang: Lang;
  align?: "start" | "center" | "end";
  iconOnly?: boolean;
}) {
  const word = grade ? GRADE_LABEL[lang][grade] : WORD.untested[lang];
  const tip = grade ? `${T.grade[lang]} ${word}: ${GRADE_HINT[lang][grade]}` : T.spuriousHint[lang];
  const look = grade ? `font-medium ${STYLE[grade]}` : "border border-dashed border-line text-ink-3";
  return (
    <Tip label={tip} align={align}>
      <span className={`${BADGE} ${iconOnly ? "min-w-6 px-1" : "px-1.5"} ${look}`}>
        <Icon
          name={grade ? GRADE_ICON[grade] : "unlink"}
          className="text-[13px]"
          word={iconOnly ? undefined : word}
          title={iconOnly ? `${T.grade[lang]} ${word}` : undefined}
        />
      </span>
    </Tip>
  );
}
