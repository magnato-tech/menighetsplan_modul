// Givertjeneste in the admin has three pages: Givere, Gaveformål and Innstillinger. They sit under one entry, «Gaver», in the
// menu, and the page itself shows the three as sub-tabs (see pages/admin/tabs/giving/GivingPagesHeader.tsx). Each keeps its own
// address, so the tab ids below are the ones the addresses already use. Pure rules, with no React and no Firebase.

export const GIVING_PAGES = ["giver-givere", "gaveformal", "giver-innstillinger"] as const;

export type GivingPage = (typeof GIVING_PAGES)[number];

/** The names of the pages as the sub-tabs show them. The heading of the page is «Gaver» for all three. */
export const GIVING_PAGE_NAMES: Record<GivingPage, string> = {
  "giver-givere": "Givere",
  gaveformal: "Gaveformål",
  "giver-innstillinger": "Innstillinger",
};

/** Who looks at the pages. Right names are those of utils/giving/access.ts. */
export interface GivingPageViewer {
  /** An administrator, whether or not holding a giving right. */
  isAdministrator: boolean;
  /** Holds the right «Givere». */
  individual: boolean;
  /** Holds at least one right in givertjeneste. */
  giving: boolean;
}

/**
 * Whether a person sees one of the pages as a sub-tab and in the menu. Givere needs the right «Givere», Gaveformål is for
 * administrators alone, and Innstillinger is for administrators and for anyone with a giving right.
 *
 * This is not what decides whether an address may be opened (see mayOpenTab in pages/admin/tabAccess.ts): a page opened by
 * its address still shows its own explanation to someone who may not see it.
 */
export function mayUseGivingPage(page: GivingPage, viewer: GivingPageViewer): boolean {
  if (page === "giver-givere") return viewer.individual;
  if (page === "gaveformal") return viewer.isAdministrator;
  return viewer.isAdministrator || viewer.giving;
}

/** The pages the person sees, in the order they are shown. The first one is what the menu entry «Gaver» opens. */
export function givingPagesOf(viewer: GivingPageViewer): GivingPage[] {
  return GIVING_PAGES.filter((page) => mayUseGivingPage(page, viewer));
}
