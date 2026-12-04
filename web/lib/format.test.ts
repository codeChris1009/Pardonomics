import { describe, expect, it } from "vitest";
import { LANGS } from "./i18n";
import { FAMILY_LABEL, GRADE_HINT, GRADE_LABEL, HORIZON_LABEL, num, pct, plainPct, pValue, signed, turkeyName } from "./format";

describe("format", () => {
  it("signs percentages", () => {
    expect(pct(0.0618)).toBe("+6.2%");
    expect(pct(-0.1369)).toBe("-13.7%");
    expect(pct(0)).toBe("0.0%");
  });

  it("renders missing values as a dash", () => {
    expect(pct(null)).toBe("-");
    expect(num(undefined)).toBe("-");
    expect(pValue(Number.NaN)).toBe("-");
  });

  it("formats p-values and plain values", () => {
    expect(pValue(0.0004)).toBe("< 0.001");
    expect(pValue(0.054)).toBe("0.054");
    expect(plainPct(0.77)).toBe("77%");
    expect(signed(0.2)).toBe("+0.20");
    expect(num(7401.26, 1)).toBe("7,401.3");
  });
});

describe("bilingual labels", () => {
  it("names an unnamed turkey in the reader's language", () => {
    expect(turkeyName("", "zh")).toBe("(無名)");
    expect(turkeyName("", "en")).toBe("(unnamed)");
    expect(turkeyName("Gobble", "en")).toBe("Gobble");
  });

  it("has every grade, family and horizon label in both languages", () => {
    for (const lang of LANGS) {
      for (const table of [GRADE_LABEL, GRADE_HINT, FAMILY_LABEL, HORIZON_LABEL]) {
        for (const label of Object.values(table[lang])) expect(label.trim()).not.toBe("");
      }
      expect(Object.keys(FAMILY_LABEL[lang])).toEqual(Object.keys(FAMILY_LABEL.zh));
    }
  });
});
