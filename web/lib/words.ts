import type { L } from "./i18n";

/**
 * The one word shown to the right of an icon, so a glance tells what it is or does; the longer
 * explanation stays in its tooltip. One word each, no spaces or punctuation (words.test.ts).
 * Family words are FAMILY_WORD and grade words GRADE_LABEL, both in format.ts.
 */
export const WORD = {
  brand: { zh: "Pardonomics", en: "Pardonomics" },
  home: { zh: "首頁", en: "Home" },
  indicators: { zh: "指標", en: "Indicators" },
  glossary: { zh: "辭典", en: "Glossary" },
  alpha: { zh: "Alpha", en: "Alpha" },
  almanac: { zh: "年鑑", en: "Almanac" },
  presidents: { zh: "總統", en: "Presidents" },
  trends: { zh: "趨勢", en: "Trends" },
  method: { zh: "方法", en: "Method" },
  api: { zh: "API", en: "API" },
  github: { zh: "GitHub", en: "GitHub" },
  json: { zh: "JSON", en: "JSON" },
  menu: { zh: "選單", en: "Menu" },
  close: { zh: "關閉", en: "Close" },
  all: { zh: "全部", en: "All" },
  details: { zh: "細節", en: "Details" },
  info: { zh: "說明", en: "Info" },
  deeper: { zh: "深入", en: "Deeper" },
  collapse: { zh: "收合", en: "Collapse" },
  math: { zh: "算法", en: "Math" },
  transcript: { zh: "逐字稿", en: "Transcript" },
  terms: { zh: "名詞", en: "Terms" },
  untested: { zh: "未檢定", en: "Untested" },
} satisfies Record<string, L>;

/** The language a switch leads to, written in that language. */
export const LANG_NAME: L = { zh: "中文", en: "English" };

/** The color mode the theme toggle is in. */
export const THEME_WORD: L<Record<"system" | "light" | "dark", string>> = {
  zh: { system: "系統", light: "淺色", dark: "深色" },
  en: { system: "System", light: "Light", dark: "Dark" },
};
