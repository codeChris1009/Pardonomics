import { describe, expect, it } from "vitest";
import { num, pct, plainPct, pValue, signed } from "./format";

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
