// Site languages. Traditional Chinese lives at the root URLs, English under /en, and both are
// pre-rendered from the same page code (views/) with the language passed in.

export const LANGS = ["zh", "en"] as const;
export type Lang = (typeof LANGS)[number];

/** One value per language; `satisfies L<...>` makes a missing translation a type error. */
export type L<T = string> = Record<Lang, T>;

export const HTML_LANG: L = { zh: "zh-Hant", en: "en" };

const EN_PREFIX = "/en";

/** Site path in the given language: "/method" → "/en/method" for English. */
export function to(lang: Lang, path: string): string {
  if (lang === "zh") return path;
  return path === "/" ? EN_PREFIX : `${EN_PREFIX}${path}`;
}

/** Language of a site path. */
export function langOf(path: string): Lang {
  return path === EN_PREFIX || path.startsWith(`${EN_PREFIX}/`) ? "en" : "zh";
}

/** The same page in the other language. */
export function switchTo(path: string, lang: Lang): string {
  const bare = langOf(path) === "en" ? path.slice(EN_PREFIX.length) || "/" : path;
  return to(lang, bare);
}

/** Pick the field of a bilingual record: pick(ind, "name", "en") → ind.name_en. */
export function pick<K extends string>(obj: Record<`${K}_zh` | `${K}_en`, string>, key: K, lang: Lang): string {
  return lang === "zh" ? obj[`${key}_zh`] : obj[`${key}_en`];
}

/** Language alternates for a page's <head>, so search engines pair the two versions. */
export function alternates(lang: Lang, path: string) {
  return { canonical: to(lang, path), languages: { "zh-Hant": to("zh", path), en: to("en", path) } };
}
