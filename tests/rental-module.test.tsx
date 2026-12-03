// @vitest-environment jsdom
import React, { useEffect } from "react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// Utleie, delivery 1: the add-on, its menu entry, the gate, the demo, the access, the empty page and the three collections.
// Nothing of the module has a function yet, so there is nothing to store.

const { cms } = vi.hoisted(() => ({
  cms: {
    addons: {} as { utleie?: boolean },
    addonsState: "ready" as "loading" | "ready" | "failed",
  },
}));
vi.mock("../src/context/CmsContext", () => ({ useCms: () => cms }));

import { AddonGate } from "../src/pages/admin/AddonGate";
import { RentalTab } from "../src/pages/admin/tabs/RentalTab";
import { STUDIO_ADDONS, addonMenuSections, addonOfTab, addonTabs } from "../src/pages/admin/addons";
import { NOT_IN_DEMO, isTabInDemo } from "../src/pages/admin/demoTabs";
import { areaOfTab } from "../src/pages/admin/studioAreas";
import { STUDIO_TABS } from "../src/pages/admin/studio";
import { mayOpenTab, type TabWho } from "../src/pages/admin/tabAccess";
import { ADDON_IDS, DEMO_ADDON_IDS, addonsAsShown, isAddonOn, parseAddonChoices, ADDONS_RECORD } from "../src/utils/addons";
import {
  ALL_COLLECTIONS,
  PLAIN_COLLECTIONS,
  RENTAL_BOOKINGS_COLLECTION,
  RENTAL_OBJECTS_COLLECTION,
  RENTAL_PLAIN_COLLECTIONS,
  RENTAL_TENANTS_COLLECTION,
} from "../src/data/collections";

const started = vi.fn();
const Board: React.FC = () => {
  useEffect(() => {
    started();
  }, []);
  return <p>Innholdet på fanen</p>;
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  cms.addons = {};
  cms.addonsState = "ready";
});

describe("Tillegget Utleie", () => {
  test("er av til det er valgt, og et lagret valg leses forsiktig", () => {
    expect(ADDON_IDS).toContain("utleie");
    expect(isAddonOn(undefined, "utleie")).toBe(false);
    expect(isAddonOn({}, "utleie")).toBe(false);
    expect(isAddonOn({ utleie: false }, "utleie")).toBe(false);
    expect(isAddonOn({ utleie: true }, "utleie")).toBe(true);
    expect(isAddonOn({ givertjeneste: true, analysebord: true }, "utleie")).toBe(false);
    expect(parseAddonChoices({ recordType: ADDONS_RECORD, on: { utleie: true } })).toEqual({ utleie: true });
    expect(parseAddonChoices({ recordType: ADDONS_RECORD, on: { utleie: "ja" } })).toEqual({});
  });

  test("hører til modulen Utleie, og har én fane, én menyknapp og en beskrivelse", () => {
    const addon = STUDIO_ADDONS.find((entry) => entry.id === "utleie");
    expect(addon?.module).toBe("utleie");
    expect(addon?.name).toBe("Utleie");
    expect(addon?.summary).not.toBe("");
    expect(addon?.whenOff).not.toBe("");
    expect(addonTabs(addon!)).toEqual(["utleie"]);
    expect(STUDIO_TABS).toContain("utleie");
    expect(addonOfTab("utleie")?.id).toBe("utleie");
    expect(areaOfTab("utleie")).toBe("planlegging");
  });

  test("menyen har ingenting av Utleie når den er av, og ett punkt når den er på", () => {
    expect(addonMenuSections({}).flatMap((section) => section.entries.map((entry) => entry.tab))).not.toContain("utleie");
    expect(addonMenuSections({ givertjeneste: true, analysebord: true, nettsidebesok: true }).map((section) => section.heading)).not.toContain("Utleie");
    expect(addonMenuSections({ utleie: true }).map((section) => [section.heading, section.entries.map((entry) => entry.label)])).toEqual([
      ["Utleie", ["Utleie"]],
    ]);
  });

  test("bare en administrator kan åpne fanen", () => {
    const who = (patch: Partial<TabWho>): TabWho => ({ isAdmin: false, webEditor: false, clerk: false, giving: false, individual: false, ...patch });
    expect(mayOpenTab("utleie", who({ isAdmin: true }))).toBe(true);
    expect(mayOpenTab("utleie", who({ webEditor: true }))).toBe(false);
    expect(mayOpenTab("utleie", who({ clerk: true }))).toBe(false);
    expect(mayOpenTab("utleie", who({ giving: true, individual: true }))).toBe(false);
    expect(mayOpenTab("utleie", who({}))).toBe(false);
  });
});

describe("Sperren foran Utleie", () => {
  const gate = (
    <MemoryRouter>
      <AddonGate tab="utleie">
        <Board />
      </AddonGate>
    </MemoryRouter>
  );

  test("mens Utleie er av, tegnes ikke fanen, og ingenting leses", () => {
    render(gate);
    expect(screen.queryByText("Innholdet på fanen")).toBeNull();
    expect(started).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Utleie er ikke slått på" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Åpne Moduler" }).getAttribute("href")).toBe("/admin?tab=moduler");
  });

  test("når Utleie er på, tegnes fanen", () => {
    cms.addons = { utleie: true };
    render(gate);
    expect(screen.getByText("Innholdet på fanen")).toBeTruthy();
  });
});

describe("Utleie i demoen", () => {
  test("er på i demoen uten at noe er lagret, og fanen er med i demoen", () => {
    expect(DEMO_ADDON_IDS).toContain("utleie");
    expect(addonsAsShown({}, true).utleie).toBe(true);
    expect(addonsAsShown({}, false).utleie).toBeUndefined();
    expect(NOT_IN_DEMO).not.toContain("utleie");
    expect(isTabInDemo("utleie")).toBe(true);
  });
});

describe("Siden Utleie", () => {
  test("forklarer hva modulen er og hva som kommer, uten skjema og uten knapper", () => {
    render(<RentalTab />);
    expect(screen.getByRole("heading", { name: "Utleie" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Dette kommer" })).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(screen.queryAllByRole("textbox")).toEqual([]);
  });
});

describe("Samlingene til Utleie", () => {
  const rules = readFileSync(path.resolve(__dirname, "../firestore.rules"), "utf8");
  const resetScript = readFileSync(path.resolve(__dirname, "../scripts/reset-demo.ts"), "utf8");

  test("har egne navn, og er ikke innhold: ikke med i datasett, testdata eller samlingene som fylles", () => {
    expect(RENTAL_PLAIN_COLLECTIONS).toEqual({ OBJECTS: "rentalObjects", TENANTS: "rentalTenants", BOOKINGS: "rentalBookings" });
    for (const name of [RENTAL_OBJECTS_COLLECTION, RENTAL_TENANTS_COLLECTION, RENTAL_BOOKINGS_COLLECTION, ...Object.values(RENTAL_PLAIN_COLLECTIONS)]) {
      expect(ALL_COLLECTIONS).not.toContain(name);
      expect(PLAIN_COLLECTIONS).not.toContain(name);
    }
  });

  test("hver samling har en regel i firestore.rules som bare administrator åpner", () => {
    for (const name of Object.values(RENTAL_PLAIN_COLLECTIONS)) {
      const start = rules.indexOf(`match /${name}/{`);
      expect(start, name).toBeGreaterThan(-1);
      const block = rules.slice(start, rules.indexOf("\n    }", start));
      expect(block).toContain("allow read: if isAdmin();");
      expect(block).not.toMatch(/if true/);
      expect(block).not.toMatch(/isMember\(\)|isWebEditor\(\)/);
    }
  });

  test("nullstillingen av demoen kjenner samlingene, så den tømmer dem", () => {
    expect(resetScript).toContain("RENTAL_PLAIN_COLLECTIONS");
  });
});
