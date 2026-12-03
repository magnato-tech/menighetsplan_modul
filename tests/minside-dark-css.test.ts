import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { minSideColourTokens, minSideDarkCss } from "../scripts/minside-dark-css";

// The dark colours of Min side are written by scripts/minside-dark-css.ts from the classes Min side
// uses. A colour class added later without running the script leaves a light patch in dark mode.

const css = readFileSync(path.join(__dirname, "..", "src/minside-dark.css"), "utf8");

describe("Min side i mørk modus", () => {
  test("filen er den skriptet gir: kjør «npx tsx scripts/minside-dark-css.ts» når en fargeklasse er lagt til", () => {
    expect(css).toBe(minSideDarkCss());
  });

  test("alt hviler på attributtet som bare Min side setter, og ingenting trykkes i mørkt", () => {
    expect(css).toContain('[data-minside-theme="dark"]');
    expect(css.startsWith("/*")).toBe(true);
    expect(css).toContain("@media screen {");
    // Every rule is inside the dark attribute
    const outside = css.replace(/\/\*[\s\S]*?\*\//g, "").split(/\[data-minside-theme="dark"\]/)[0];
    expect(outside.replace("@media screen {", "").trim()).toBe("");
  });

  test("de vanligste lyse flatene og tekstfargene er gjort mørke", () => {
    const names = new Set(minSideColourTokens().map((token) => token.name));
    for (const name of ["bg-white", "bg-slate-50", "text-slate-900", "border-slate-200"]) expect(names.has(name)).toBe(true);
    expect(css).toMatch(/\.bg-white \{ background-color: #1a2338; \}/);
    expect(css).toMatch(/\.text-slate-900 \{ color: #f1f5f9; \}/);
    expect(css).toMatch(/\.border-slate-200 \{ border-color: #2d3a55; \}/);
  });

  test("hvite knapper på fargede knapper og dunklingen bak dialoger røres ikke", () => {
    expect(css).not.toMatch(/\.text-white \{/);
    // The class has a slash in it, written with a backslash in the stylesheet
    expect(css).not.toContain(".bg-slate-900\\/40 {");
    expect(css).toContain(".bg-white {");
    expect(css).not.toMatch(/\.bg-indigo-600 \{/);
  });
});
