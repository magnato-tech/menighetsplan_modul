/**
 * Writes src/minside-dark.css: the colours Min side is written in (light Tailwind classes), turned dark
 * for those who choose it. The classes are found by reading the source of Min side, so none is left
 * out; tests/minside-dark-css.test.ts fails while the file is not what this gives. Run it again when a
 * colour class is added to Min side:
 *
 *     npx tsx scripts/minside-dark-css.ts
 *
 * Nothing here touches the admin (it has its own dark mode) or the public website (it follows the theme
 * chosen in admin): the rules hang on [data-minside-theme="dark"], which only Min side sets.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Where Min side is written. The admin and the public pages are left out. */
const SCAN = ["src/pages", "src/components", "src/utils", "src/hooks", "src/App.tsx"];
const SKIP = ["src/pages/admin", "src/pages/public", "src/components/admin", "src/components/public", "src/components/cms"];

function files(dir: string): string[] {
  const full = path.join(root, dir);
  const info = statSync(full);
  if (info.isFile()) return [dir];
  return readdirSync(full).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (SKIP.includes(rel)) return [];
    return statSync(path.join(root, rel)).isDirectory() ? files(rel) : /\.tsx?$/.test(name) ? [rel] : [];
  });
}

const FAMILIES = ["slate", "indigo", "emerald", "amber", "red", "rose", "sky", "blue", "purple", "teal", "orange", "yellow", "green"] as const;
const TOKEN = new RegExp(
  `(?<![\\w-])((?:(?:hover|focus|focus-visible|placeholder|sm|md|lg|xl|2xl):)*)(bg|text|border|ring|divide|from|via|to)-(white|${FAMILIES.join("|")})(?:-(\\d{2,3}))?(?:/(\\d+))?(?![\\w-])`,
  "g"
);

interface Token {
  /** The class as written in the source, e.g. `hover:bg-slate-50`. */
  name: string;
  variants: string[];
  kind: "bg" | "text" | "border" | "ring" | "divide" | "from" | "via" | "to";
  family: string;
  shade: number | null;
  opacity: number | null;
}

/** Every colour class Min side uses, once, in a fixed order. */
export function minSideColourTokens(): Token[] {
  const seen = new Map<string, Token>();
  for (const dir of SCAN) {
    for (const file of files(dir).sort()) {
      const source = readFileSync(path.join(root, file), "utf8");
      for (const match of source.matchAll(TOKEN)) {
        const [name, variantText, kind, family, shade, opacity] = match;
        if (seen.has(name)) continue;
        seen.set(name, {
          name,
          variants: variantText.split(":").filter(Boolean),
          kind: kind as Token["kind"],
          family,
          shade: shade ? Number(shade) : null,
          opacity: opacity ? Number(opacity) / 100 : null,
        });
      }
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// The dark colours. A surface is a little lighter than the page, a chip lighter again.
const SURFACE = "#1a2338";
const SLATE_BG: Record<number, string> = { 50: "#131b2e", 100: "#222d45", 200: "#2d3a55", 300: "#3d4b68", 700: "#475569", 800: "#334155", 900: "#3b4a68" };
const SLATE_LINE: Record<number, string> = { 100: "#222d45", 200: "#2d3a55", 300: "#3d4b68" };
const SLATE_TEXT: Record<number, string> = { 400: "#8190ab", 500: "#94a3b8", 600: "#cbd5e1", 700: "#e2e8f0", 800: "#f1f5f9", 900: "#f1f5f9" };

const RGB: Record<string, string> = {
  indigo: "99 102 241",
  emerald: "16 185 129",
  amber: "245 158 11",
  red: "239 68 68",
  rose: "244 63 94",
  sky: "14 165 233",
  blue: "59 130 246",
  purple: "168 85 247",
  teal: "20 184 166",
  orange: "249 115 22",
  yellow: "234 179 8",
  green: "34 197 94",
};
const LIGHT_TEXT: Record<string, string> = {
  indigo: "#a5b4fc",
  emerald: "#6ee7b7",
  amber: "#fcd34d",
  red: "#fca5a5",
  rose: "#fda4af",
  sky: "#7dd3fc",
  blue: "#93c5fd",
  purple: "#d8b4fe",
  teal: "#5eead4",
  orange: "#fdba74",
  yellow: "#fde047",
  green: "#86efac",
};

/** An opacity written without the noise of floating point («0.224», not «0.22400000000000003»). */
const alphaOf = (value: number) => Number(value.toFixed(3));

const withAlpha = (hex: string, alpha: number | null): string => {
  if (alpha === null) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${alpha})`;
};

/** The dark value for a class, or null when the class is fine as it is (a solid button, text on one, …). */
function darkValue(token: Token): { property: string; value: string } | null {
  const { kind: written, family, shade, opacity } = token;
  // A gradient stop (from-amber-50) is a background colour, set on the stop and not on the element
  const stop = written === "from" || written === "via" || written === "to";
  const kind = stop ? "bg" : written;
  if (kind === "bg") {
    const property = stop ? `--tw-gradient-${written}` : "background-color";
    // A faint white (bg-white/10) is a highlight on something dark: it stays
    if (family === "white") return opacity !== null && opacity <= 0.2 ? null : { property, value: withAlpha(SURFACE, opacity) };
    if (shade === null) return null;
    if (family === "slate") {
      // A dim over the page (bg-slate-900/40) is dark already; only the solid ones are lifted
      if (opacity !== null && shade >= 700) return null;
      const hex = SLATE_BG[shade];
      return hex ? { property, value: withAlpha(hex, opacity) } : null;
    }
    if (shade === 50 || shade === 100) return { property, value: `rgb(${RGB[family]} / ${alphaOf((shade === 50 ? 0.14 : 0.2) * (opacity ?? 1))})` };
    if (shade === 200) return { property, value: `rgb(${RGB[family]} / ${alphaOf(0.28 * (opacity ?? 1))})` };
    return null;
  }
  if (kind === "text") {
    if (family === "white" || shade === null) return null;
    if (family === "slate") {
      const hex = SLATE_TEXT[shade];
      return hex ? { property: "color", value: withAlpha(hex, opacity) } : null;
    }
    return shade >= 500 && shade <= 900 ? { property: "color", value: withAlpha(LIGHT_TEXT[family], opacity) } : null;
  }
  // border, ring and divide: the line colours
  if (family === "white" || shade === null) return null;
  const property = kind === "border" ? "border-color" : kind === "divide" ? "border-color" : "--tw-ring-color";
  if (family === "slate") {
    const hex = SLATE_LINE[shade];
    return hex ? { property, value: withAlpha(hex, opacity) } : null;
  }
  if (shade >= 100 && shade <= 400) return { property, value: `rgb(${RGB[family]} / ${alphaOf((shade <= 100 ? 0.22 : shade === 200 ? 0.34 : 0.45) * (opacity ?? 1))})` };
  return null;
}

/** Tailwind's widths: a class like `lg:bg-white` only applies from there up, so its dark rule must too. */
const BREAKPOINTS: Record<string, string> = { sm: "40rem", md: "48rem", lg: "64rem", xl: "80rem", "2xl": "96rem" };
const breakpointOf = (token: Token): string | null => token.variants.find((variant) => variant in BREAKPOINTS) ?? null;

const escapeClass = (name: string) => name.replace(/[:/]/g, (char) => `\\${char}`);

function selectorOf(token: Token): string {
  let selector = `.${escapeClass(token.name)}`;
  if (token.variants.includes("hover")) selector += ":hover";
  if (token.variants.includes("focus")) selector += ":focus";
  if (token.variants.includes("focus-visible")) selector += ":focus-visible";
  if (token.variants.includes("placeholder")) selector += "::placeholder";
  // A divide- class colours the lines between children
  return token.kind === "divide" ? `${selector} > :not(:last-child)` : selector;
}

export function minSideDarkCss(): string {
  const tokens = minSideColourTokens();
  const ruleOf = (token: Token): string[] => {
    const dark = darkValue(token);
    if (!dark) return [];
    // `.text-…` on a placeholder is the text colour of the placeholder: `color` is right for ::placeholder too
    const property = token.kind === "divide" ? "border-color" : dark.property;
    return [`${selectorOf(token)} { ${property}: ${dark.value}; }`];
  };
  // The classes for every width first, then those from each breakpoint up, narrowest first, so a wider rule wins
  const everywhere = tokens.filter((token) => !breakpointOf(token)).flatMap(ruleOf).map((rule) => `  ${rule}`);
  const fromWidth = Object.keys(BREAKPOINTS).flatMap((name) => {
    const inner = tokens.filter((token) => breakpointOf(token) === name).flatMap(ruleOf);
    return inner.length === 0 ? [] : [`  @media (min-width: ${BREAKPOINTS[name]}) {`, ...inner.map((rule) => `    ${rule}`), "  }"];
  });
  const rules = [...everywhere, ...fromWidth];
  return [
    "/* Min side, dark («Mørk modus», chosen by the person): the light colours Min side is written in, turned dark.",
    "   Written by scripts/minside-dark-css.ts: run it again when a colour class is added to Min side.",
    "   Not printed: paper stays light. The admin and the public website are not touched; only Min side sets the attribute. */",
    "@media screen {",
    '  [data-minside-theme="dark"] {',
    "    color-scheme: dark;",
    "  }",
    '  [data-minside-theme="dark"] body {',
    "    background-color: #0b1120;",
    "  }",
    '  [data-minside-theme="dark"] {',
    ...rules.map((rule) => `  ${rule}`),
    "    /* The page itself, set after the rules above so the page is darker than the cards on it */",
    "    .minside-page { background-color: #0b1120; color: #e2e8f0; }",
    "  }",
    "}",
    "",
  ].join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeFileSync(path.join(root, "src/minside-dark.css"), minSideDarkCss());
  console.log(`src/minside-dark.css skrevet (${minSideColourTokens().length} fargeklasser lest).`);
}
