import { describe, expect, test } from "vitest";
import { HIDEABLE_MENU_TABS, isInMenu, parseHiddenMenu, type HideableMenuTab } from "../src/utils/adminMenu";
import { STUDIO_TABS } from "../src/pages/admin/studio";
import { MENU_CHOICE_TEXT } from "../src/pages/admin/menuChoices";
import { areaOfTab } from "../src/pages/admin/studioAreas";
import { ADDONS_RECORD } from "../src/utils/addons";

// The entries of the admin menu a congregation can hide. Everything not in the list is always shown.

/** The tabs of admin that are never in the choice: the overview, Hjelp, the system tabs, Demo-oppsett, the add-ons and the semester plan. */
const NEVER_HIDDEN = [
  "dashboard",
  "cms-hjelp",
  "database-admin",
  "moduler",
  "demo-oppsett",
  "analyse",
  "nettsidebesok",
  "gaveformal",
  "giver-givere",
  "giver-innstillinger",
  "utleie",
  "planlegger-semesterplan",
];

describe("Menyvalget", () => {
  test("hver fane i admin er enten med i valget, eller er en av dem som alltid vises", () => {
    const tabs = STUDIO_TABS.filter((tab) => !(HIDEABLE_MENU_TABS as readonly string[]).includes(tab));
    expect([...tabs].sort()).toEqual(
      [...NEVER_HIDDEN].sort()
    );
  });

  test("bare faner som finnes i admin kan skjules, og ingen låst fane er med", () => {
    for (const tab of HIDEABLE_MENU_TABS) expect(STUDIO_TABS).toContain(tab);
    for (const tab of NEVER_HIDDEN) expect(HIDEABLE_MENU_TABS).not.toContain(tab);
    expect(new Set(HIDEABLE_MENU_TABS).size).toBe(HIDEABLE_MENU_TABS.length);
  });

  test("hver fane som kan skjules har navn og del, og navnet er ikke en tom tekst", () => {
    expect(Object.keys(MENU_CHOICE_TEXT).sort()).toEqual([...HIDEABLE_MENU_TABS].sort());
    for (const tab of HIDEABLE_MENU_TABS) {
      expect(MENU_CHOICE_TEXT[tab].label.trim().length).toBeGreaterThan(0);
      expect(MENU_CHOICE_TEXT[tab].part).toBe(areaOfTab(tab));
    }
  });

  test("Kalender, Oppgaver og Roller er med, og Oversikt, Moduler og Hjelp er ikke", () => {
    const labels = Object.values(MENU_CHOICE_TEXT).map((text) => text.label);
    expect(labels).toEqual(expect.arrayContaining(["Kalender", "Oppgaver", "Roller", "Sider & Innhold", "Papirkurv"]));
    expect(labels).not.toContain("Oversikt");
    expect(labels).not.toContain("Moduler");
    expect(labels).not.toContain("Hjelp");
  });
});

describe("Lesing av valget", () => {
  test("ingenting er skjult før noe er lagret", () => {
    expect(parseHiddenMenu(undefined, ADDONS_RECORD)).toEqual([]);
    expect(parseHiddenMenu({ recordType: ADDONS_RECORD }, ADDONS_RECORD)).toEqual([]);
    expect(parseHiddenMenu({ recordType: ADDONS_RECORD, adminMenu: {} }, ADDONS_RECORD)).toEqual([]);
  });

  test("en fane er skjult bare når verdien er nøyaktig false", () => {
    const data = {
      recordType: ADDONS_RECORD,
      adminMenu: { epost: false, arshjul: true, maler: "false", "cms-sider": 0, "cms-nyheter": undefined, innlogging: null },
    };
    expect(parseHiddenMenu(data, ADDONS_RECORD)).toEqual(["epost"]);
  });

  test("et dokument med annen merking, eller en adminMenu som ikke er et objekt, skjuler ingenting", () => {
    expect(parseHiddenMenu({ recordType: "demoSetup", adminMenu: { epost: false } }, ADDONS_RECORD)).toEqual([]);
    expect(parseHiddenMenu({ recordType: ADDONS_RECORD, adminMenu: false }, ADDONS_RECORD)).toEqual([]);
    expect(parseHiddenMenu({ recordType: ADDONS_RECORD, adminMenu: null }, ADDONS_RECORD)).toEqual([]);
    expect(parseHiddenMenu(null, ADDONS_RECORD)).toEqual([]);
    expect(parseHiddenMenu("tekst", ADDONS_RECORD)).toEqual([]);
  });

  test("en nøkkel som ikke er en fane i listen, gir ingenting", () => {
    const data = { recordType: ADDONS_RECORD, adminMenu: { dashboard: false, moduler: false, "finnes-ikke": false } };
    expect(parseHiddenMenu(data, ADDONS_RECORD)).toEqual([]);
  });

  test("isInMenu: en skjult fane er borte, og en fane som ikke kan skjules er alltid med", () => {
    const hidden: HideableMenuTab[] = ["epost"];
    expect(isInMenu(hidden, "epost")).toBe(false);
    expect(isInMenu(hidden, "arshjul")).toBe(true);
    expect(isInMenu(hidden, "moduler")).toBe(true);
    expect(isInMenu(hidden, "dashboard")).toBe(true);
    expect(isInMenu(hidden, "analyse")).toBe(true);
  });
});
