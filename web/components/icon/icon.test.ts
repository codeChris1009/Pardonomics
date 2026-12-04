import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ICON_FX, Icon, type IconName } from "./Icon";

// "Every icon animates on hover and on click" as a checkable rule: each icon has a moving
// part, its hover story has a CSS rule, and every stroke can take the press redraw.
const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
const names = Object.keys(ICON_FX) as IconName[];

describe("icon motion coverage", () => {
  it.each(names)("%s has a moving part and redrawable strokes", (name) => {
    const svg = renderToStaticMarkup(createElement(Icon, { name }));
    expect(svg).toMatch(/class="fx-[abc]"/);
    const shapes = svg.match(/<(path|circle)\b[^>]*>/g) ?? [];
    expect(shapes.length).toBeGreaterThan(0);
    for (const shape of shapes) expect(shape).toContain('pathLength="1"');
  });

  it.each([...new Set(Object.values(ICON_FX))])("hover story %s has a rule", (fx) => {
    expect(css).toContain(`:hover .ico[data-fx="${fx}"]`);
  });

  it("press squashes the glyph and redraws every stroke, story parts included", () => {
    expect(css).toMatch(/\.ico\[data-pressed\] \{\s*animation: ico-press/);
    expect(css).toMatch(/\.ico\[data-pressed\] :is\(path, circle\) \{[^}]*ico-redraw/);
    expect(css).toMatch(/\.ico\[data-pressed\] :is\(\.fx-a, \.fx-b, \.fx-c\) \{[^}]*animation-name: ico-redraw !important/);
  });
});
