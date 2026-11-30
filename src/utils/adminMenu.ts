// The entries of the admin menu a congregation can hide. Everything is shown until someone hides
// it. Hiding only takes the entry out of the menus: it is not access control, and the page can
// still be opened by its address or a shortcut.
//
// The choice is stored with the add-ons (services/addons.ts) in the congregation's installation,
// and with the owner's demo setup in the demo (services/demoSiteList.ts). Both keep it under the
// field adminMenu, as { [tab]: boolean }, where false means hidden.
//
// Not in the list, and so never hidden: Oversikt, Moduler, Database og Testdata, Hjelp and
// Demo-oppsett. The add-ons (Analyse, Besøk på nettsiden, Givere, Gaveformål, Gaveinnstillinger)
// are not part of this choice either: their own module switch decides them.

export const HIDEABLE_MENU_TABS = [
  "planlegger-samlinger",
  "planlegger-oppgaver",
  "planlegger-grupper",
  "planlegger-personer",
  "innlogging",
  "aktivitet",
  "planlegger-medlemskap",
  "planlegger-maler",
  "arshjul",
  "epost",
  "planlegger-roller",
  "cms-sider",
  "cms-nyheter",
  "cms-taler",
  "cms-stab",
  "cms-medier",
  "cms-design",
  "cms-innstillinger",
  "cms-overstyringer",
  "cms-papirkurv",
] as const;

export type HideableMenuTab = (typeof HIDEABLE_MENU_TABS)[number];

/**
 * The entries a stored document hides. Only a document with the given record mark, and with an
 * adminMenu object, hides anything; a known tab is hidden when its value is exactly false, and
 * anything else leaves it shown.
 */
export function parseHiddenMenu(data: unknown, recordType: string): HideableMenuTab[] {
  const stored = data as { recordType?: unknown; adminMenu?: unknown } | null | undefined;
  if (typeof stored !== "object" || stored === null || stored.recordType !== recordType) return [];
  if (typeof stored.adminMenu !== "object" || stored.adminMenu === null) return [];
  const menu = stored.adminMenu as Record<string, unknown>;
  return HIDEABLE_MENU_TABS.filter((tab) => menu[tab] === false);
}

/** Whether an entry is in the menu. A tab that cannot be hidden is always in it. */
export function isInMenu(hidden: readonly HideableMenuTab[], tab: string): boolean {
  if (!(HIDEABLE_MENU_TABS as readonly string[]).includes(tab)) return true;
  return !hidden.includes(tab as HideableMenuTab);
}
