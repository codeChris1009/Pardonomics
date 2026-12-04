import { describe, expect, it } from "vitest";
import { dataset } from "./data";
import { factorInfo, factorKey, glossary } from "./glossary";
import { LANGS } from "./i18n";

// Every indicator the pipeline ships must be explained in the glossary in both languages, so
// adding a factor to src/pardonomics/indicators.py without writing what it means fails the check.
describe("glossary coverage", () => {
  it.each(LANGS)("explains every factor in the committed data (%s)", (lang) => {
    const missing = [...new Set(dataset().indicators.map((i) => factorKey(i.id)))].filter((k) => !factorInfo(k, lang));
    expect(missing).toEqual([]);
  });

  it("has the same entries in both languages", () => {
    const [zh, en] = [glossary("zh"), glossary("en")];
    expect(Object.keys(en.factors).sort()).toEqual(Object.keys(zh.factors).sort());
    expect(Object.keys(en.assetNote).sort()).toEqual(Object.keys(zh.assetNote).sort());
  });

  it("keys factors by family and name", () => {
    expect(factorKey("turquant.weight.spx.6m")).toBe("turquant.weight");
    expect(factorKey("spurious.dinner_spx")).toBe("spurious.dinner_spx");
  });
});
