import { describe, expect, it } from "vitest";
import { langOf, pick, switchTo, to } from "./i18n";

describe("i18n paths", () => {
  it("keeps Chinese at the root and prefixes English", () => {
    expect(to("zh", "/method")).toBe("/method");
    expect(to("en", "/method")).toBe("/en/method");
    expect(to("en", "/")).toBe("/en");
  });

  it("reads the language from a path without matching look-alike prefixes", () => {
    expect(langOf("/en")).toBe("en");
    expect(langOf("/en/indicators/x")).toBe("en");
    expect(langOf("/entries")).toBe("zh");
    expect(langOf("/")).toBe("zh");
  });

  it("switches the same page between languages", () => {
    expect(switchTo("/turkeys/2026", "en")).toBe("/en/turkeys/2026");
    expect(switchTo("/en/turkeys/2026", "zh")).toBe("/turkeys/2026");
    expect(switchTo("/en", "zh")).toBe("/");
    expect(switchTo("/", "en")).toBe("/en");
  });

  it("picks the field of the requested language", () => {
    const row = { name_zh: "笑聲指數", name_en: "Laughter Index" };
    expect(pick(row, "name", "zh")).toBe("笑聲指數");
    expect(pick(row, "name", "en")).toBe("Laughter Index");
  });
});
