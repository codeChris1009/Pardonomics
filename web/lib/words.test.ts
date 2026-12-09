import { describe, expect, it } from "vitest";
import { FAMILY_WORD, GRADE_LABEL } from "./format";
import { LANGS } from "./i18n";
import { LANG_NAME, THEME_WORD, WORD } from "./words";

/** Letters and digits only: no spaces or punctuation, so a label cannot join several words. */
const ONE_WORD = /^[\p{L}\p{N}]+$/u;
const HAN = /\p{Script=Han}/u;
/** A Chinese word longer than this is a phrase. */
const MAX_HAN = 3;

function iconWords(): [string, string][] {
  const out: [string, string][] = [];
  for (const lang of LANGS) {
    for (const [key, word] of Object.entries(WORD)) out.push([`WORD.${key}.${lang}`, word[lang]]);
    for (const [key, word] of Object.entries(FAMILY_WORD[lang])) out.push([`FAMILY_WORD.${lang}.${key}`, word]);
    for (const [key, word] of Object.entries(GRADE_LABEL[lang])) out.push([`GRADE_LABEL.${lang}.${key}`, word]);
    for (const [key, word] of Object.entries(THEME_WORD[lang])) out.push([`THEME_WORD.${lang}.${key}`, word]);
    out.push([`LANG_NAME.${lang}`, LANG_NAME[lang]]);
  }
  return out;
}

describe("the word beside each icon", () => {
  it("is a single word", () => {
    for (const [where, word] of iconWords()) {
      expect(word, where).toMatch(ONE_WORD);
      if (HAN.test(word)) expect(word.length, where).toBeLessThanOrEqual(MAX_HAN);
    }
  });

  it("names every family in both languages", () => {
    for (const lang of LANGS) expect(Object.keys(FAMILY_WORD[lang])).toEqual(Object.keys(FAMILY_WORD.zh));
  });
});
