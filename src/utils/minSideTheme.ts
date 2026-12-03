// Light or dark on Min side, for everyone who signs in. The choice is the person's own and is kept in
// their browser: it is not content, and nothing about it is stored in the database. Admin has its own
// switch (pages/admin/studioAppearance.ts) and the public website follows the theme chosen in admin.

export type MinSideTheme = "light" | "dark";

export const MIN_SIDE_THEME_KEY = "menighetsplan_minside_theme";

/** The attribute on the page that the dark styles hang on (src/minside-dark.css). */
export const MIN_SIDE_THEME_ATTR = "data-minside-theme";

export function parseMinSideTheme(value: string | null | undefined): MinSideTheme {
  return value === "dark" ? "dark" : "light";
}
