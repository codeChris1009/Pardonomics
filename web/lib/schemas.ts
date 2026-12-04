// Runtime-validated contract for the JSON written by `pardonomics build` into public/data/.
// Types are inferred from the schemas so the two cannot drift.
import { z } from "zod";

const num = z.number();
const optNum = z.number().nullable();

export const GradeSchema = z.enum(["significant", "fragile", "weak", "noise"]);
export const FamilySchema = z.enum([
  "gobblealpha",
  "turquant",
  "turketrics",
  "politics",
  "calendar",
  "kitchen",
  "macro",
  "trend",
  "spurious",
]);
export const HorizonSchema = z.enum(["tw", "1m", "3m", "6m", "12m"]);

const PointBase = { year: z.number().int(), label: z.string() };
const ValuePoint = z.object({ ...PointBase, value: num });
const XYPoint = z.object({ ...PointBase, x: num, y: num });

const ChartSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("bars"), baseline: num, points: z.array(ValuePoint) }),
  z.object({
    type: z.literal("groups"),
    groups: z.array(
      z.object({ label: z.string(), label_en: z.string(), mean: num, hit: num, n: num, points: z.array(ValuePoint) }),
    ),
  }),
  z.object({
    type: z.literal("scatter"),
    x_label: z.string(),
    x_label_en: z.string(),
    y_label: z.string(),
    y_label_en: z.string(),
    points: z.array(XYPoint),
  }),
]);

export const IndicatorSchema = z.object({
  id: z.string(),
  family: FamilySchema,
  method: z.enum(["baseline", "group", "rank", "trend", "spurious"]),
  name_zh: z.string(),
  name_en: z.string(),
  question_zh: z.string(),
  question_en: z.string(),
  target: z.string().nullable(),
  n: num,
  effect: optNum,
  effect_label: z.string(),
  p: optNum,
  q: optNum,
  grade: GradeSchema.nullable(),
  summary_zh: z.string(),
  summary_en: z.string(),
  chart: ChartSchema,
  latest: z.record(z.string(), z.union([num, z.string()])).nullable(),
  extra: z.record(z.string(), optNum),
});

const ReturnsByHorizon = z.record(HorizonSchema, optNum);

export const YearRowSchema = z.object({
  year: z.number().int(),
  thanksgiving: z.string(),
  president: z.string(),
  president_qid: z.string(),
  term: z.string(),
  party: z.enum(["R", "D"]),
  term_year: z.number().int(),
  lame_duck: z.boolean(),
  election_year: z.boolean(),
  late_thanksgiving: z.boolean(),
  official_pardon: z.boolean(),
  pardoned_name: z.string(),
  alternate_name: z.string(),
  pardoned_weight_lb: optNum,
  alternate_weight_lb: optNum,
  origin: z.string(),
  state: z.string(),
  producer: z.string(),
  destination: z.string(),
  name_theme: z.string(),
  pair_style: z.string(),
  verified_by: z.string(),
  notes: z.string(),
  field_sources: z.record(z.string(), z.string()),
  ceremony_date: z.string().nullable(),
  ceremony_type: z.string().nullable(),
  transcript_url: z.string().nullable(),
  days_before_thanksgiving: optNum,
  speech_words: optNum,
  speech_laughter: optNum,
  speech_applause: optNum,
  speech_gobbles: optNum,
  speech_turkey_mentions: optNum,
  laughs_per_100_words: optNum,
  dinner_usd: optNum,
  dinner_yoy: optNum,
  turkey_16lb_usd: optNum,
  price_to_dinner: optNum,
  macro: z.record(z.string(), optNum),
  levels: z.record(z.string(), optNum),
  returns: z.record(z.string(), ReturnsByHorizon),
});

export const TermRowSchema = z.object({
  term: z.string(),
  president: z.string(),
  president_qid: z.string(),
  party: z.enum(["R", "D"]),
  years: z.array(z.number().int()),
  turkeys: z.array(z.string()),
  mean_weight_lb: optNum,
  mean_laughter: optNum,
  mean_words: optNum,
  returns: z.record(z.string(), z.object({ n: num, mean: optNum, hit: optNum })),
});

export const RecordBoardSchema = z.object({
  id: z.string(),
  title_zh: z.string(),
  title_en: z.string(),
  unit: z.string(),
  unit_en: z.string(),
  entries: z.array(z.object({ year: z.number().int(), label: z.string(), president: z.string(), value: num })),
});

export const ReadingSchema = z.object({
  year: z.number().int(),
  turkey: z.string(),
  alternate: z.string(),
  president: z.string(),
  horizon: z.string(),
  asset: z.string(),
  overall_mean: optNum,
  bullish: num,
  bearish: num,
  mean_tilt: optNum,
  signals: z.array(
    z.object({
      id: z.string(),
      name_zh: z.string(),
      name_en: z.string(),
      group: z.string(),
      group_en: z.string(),
      group_mean: num,
      tilt: num,
      grade: GradeSchema,
    }),
  ),
});

export const DinnerRowSchema = z.object({ year: z.number().int(), nominal: num, real: optNum, turkey_16lb: optNum });

export const MetaSchema = z.object({
  built_at: z.string(),
  latest_year: z.number().int(),
  n_resamples: num,
  seed: num,
  series_through: z.record(z.string(), z.string()),
  cross_validation_max_diff: z.record(z.string(), num),
  grades: z.record(z.string(), num),
  assets: z.array(z.object({ key: z.string(), label: z.string(), label_zh: z.string() })),
  sources: z.array(z.object({ id: z.string(), title: z.string(), url: z.string() })),
});

export const DatasetSchemas = {
  years: z.array(YearRowSchema),
  indicators: z.array(IndicatorSchema),
  terms: z.array(TermRowSchema),
  records: z.array(RecordBoardSchema),
  reading: ReadingSchema,
  dinner: z.array(DinnerRowSchema),
  meta: MetaSchema,
} as const;

export type Grade = z.infer<typeof GradeSchema>;
export type Family = z.infer<typeof FamilySchema>;
export type HorizonKey = z.infer<typeof HorizonSchema>;
export type Indicator = z.infer<typeof IndicatorSchema>;
export type Chart = Indicator["chart"];
export type YearRow = z.infer<typeof YearRowSchema>;
export type TermRow = z.infer<typeof TermRowSchema>;
export type RecordBoard = z.infer<typeof RecordBoardSchema>;
export type Reading = z.infer<typeof ReadingSchema>;
export type DinnerRow = z.infer<typeof DinnerRowSchema>;
export type Meta = z.infer<typeof MetaSchema>;
export type Dataset = { [K in keyof typeof DatasetSchemas]: z.infer<(typeof DatasetSchemas)[K]> };
export type ValuePoint = z.infer<typeof ValuePoint>;
export type XYPoint = z.infer<typeof XYPoint>;
export type BarsChart = Extract<Chart, { type: "bars" }>;
export type GroupsChart = Extract<Chart, { type: "groups" }>;
export type ScatterChart = Extract<Chart, { type: "scatter" }>;
