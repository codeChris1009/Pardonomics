import { describe, expect, it } from "vitest";
import { dataset } from "./data";

// Contract test: the committed pipeline output must satisfy the site's schemas.
describe("pipeline output", () => {
  const d = dataset();

  it("covers contiguous years from 1987", () => {
    const years = d.years.map((y) => y.year);
    expect(years[0]).toBe(1987);
    expect(years).toEqual(Array.from({ length: years.length }, (_, i) => 1987 + i));
  });

  it("has unique indicator ids and graded predictive tests", () => {
    const ids = d.indicators.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const i of d.indicators) {
      if (i.method !== "spurious") expect(i.grade).not.toBeNull();
    }
  });

  it("reading points at the latest year", () => {
    expect(d.reading.year).toBe(d.meta.latest_year);
  });
});
