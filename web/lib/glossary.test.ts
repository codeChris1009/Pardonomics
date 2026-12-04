import { describe, expect, it } from "vitest";
import { dataset } from "./data";
import { factorInfo, factorKey } from "./glossary";

// Every indicator the pipeline ships must be explained in the glossary, so adding a factor
// to src/pardonomics/indicators.py without writing what it means fails the site check.
describe("glossary coverage", () => {
  it("explains every factor in the committed data", () => {
    const missing = [...new Set(dataset().indicators.map((i) => factorKey(i.id)))].filter((k) => !factorInfo(k));
    expect(missing).toEqual([]);
  });

  it("keys factors by family and name", () => {
    expect(factorKey("turquant.weight.spx.6m")).toBe("turquant.weight");
    expect(factorKey("spurious.dinner_spx")).toBe("spurious.dinner_spx");
  });
});
