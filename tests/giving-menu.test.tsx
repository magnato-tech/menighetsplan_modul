// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// The menu of the admin for the people who have a right in givertjeneste. Everything here is made up.
// The three pages of givertjeneste (Givere, Gaveformål and Innstillinger) are one entry in the menu, «Gaver».

const { cms } = vi.hoisted(() => ({
  cms: {
    pages: [],
    news: [],
    sermons: [],
    staff: [],
    media: [],
    settings: { churchName: "Lillesand Misjonskirke" },
    addons: {} as Record<string, boolean>,
    surfaces: { minSide: true, ownWebsite: true, externalSiteUrl: "", externalCalendarUrl: "", dismissedUids: [] as string[], keptUids: [] as string[] },
    surfacesState: "ready" as const,
  },
}));
vi.mock("../src/hooks/useExternalCalendarQueue", () => ({ useExternalCalendarPending: () => 0 }));
vi.mock("../src/context/CmsContext", () => ({ useCms: () => cms }));
const { installation } = vi.hoisted(() => ({
  installation: { demo: null as null | object },
}));
vi.mock("../src/demo", () => ({
  get DEMO() {
    return installation.demo;
  },
}));
vi.mock("../src/hooks/useDemoOwner", () => ({ useDemoOwner: () => "locked" }));
vi.mock("../src/services/stockImages", () => ({ listStockImages: vi.fn(async () => []) }));

import { StudioSidebar } from "../src/pages/admin/StudioSidebar";
import type { StudioData, StudioTab } from "../src/pages/admin/studio";
import type { StudioArea } from "../src/pages/admin/studioAreas";
import { StudioAppearanceProvider } from "../src/pages/admin/studioAppearance";

interface Who {
  globalRole: "admin" | "nettredaktor" | "member";
  membershipClerk?: boolean;
  /** Holds a right in givertjeneste */
  giving?: boolean;
  /** Holds the right «Givere» */
  individual?: boolean;
  /** Which part of the admin the menu shows */
  area?: StudioArea;
  givingOnly?: boolean;
  webEditor?: boolean;
  membershipClerkOnly?: boolean;
  /** The tab that is open */
  active?: StudioTab;
}

const onTabChange = vi.fn();

const renderMenu = (who: Who) => {
  const studio = {
    currentUser: { id: "kari", name: "Kari Nordmann", globalRole: who.globalRole, membershipClerk: who.membershipClerk === true },
    adminPersons: [],
    adminGroups: [],
    adminGatherings: [],
    adminTasks: [],
    adminVolunteerRoles: [],
  } as unknown as StudioData;
  const { container } = render(
    <MemoryRouter>
      <StudioAppearanceProvider>
        <StudioSidebar
          studio={studio}
          activeTab={who.active ?? ("dashboard" as StudioTab)}
          onTabChange={onTabChange}
          area={who.area ?? "planlegging"}
          onAreaChange={() => {}}
          sidebarOpen
          onToggleSidebar={() => {}}
          webEditor={who.webEditor === true}
          membershipClerkOnly={who.membershipClerkOnly === true}
          givingOnly={who.givingOnly === true}
          givingRight={who.giving === true}
          givingIndividual={who.individual === true}
        />
      </StudioAppearanceProvider>
    </MemoryRouter>
  );
  return within(container.querySelector("aside") as HTMLElement);
};

// The old entries of the three pages, which the menu no longer has
const OLD_ENTRIES = ["Givere", "Gaveformål", "Gaveinnstillinger"];

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  cms.addons = {};
  installation.demo = null;
});

describe("Den som bare har en rettighet i givertjeneste", () => {
  test("har bare Gaver og Hjelp i menyen, ingen andre faner", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "member", giving: true, givingOnly: true });

    const buttons = menu.getAllByRole("button").map((button) => button.textContent?.trim());
    expect(buttons).toContain("Gaver");
    expect(buttons).toContain("Hjelp");
    for (const gone of ["Oversikt", "Sider & Innhold", "Planlegging", "Personer", "Database og Testdata", "Moduler", "Papirkurv", ...OLD_ENTRIES]) {
      expect(menu.queryByRole("button", { name: new RegExp(gone) }), gone).toBeNull();
    }
    expect(menu.queryByRole("tablist")).toBeNull();
    expect(menu.queryByRole("link", { name: /Gå til Min Side/ })).toBeNull();
  });

  test("Gaver åpner Givere først, når den har rettigheten «Givere»", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "member", giving: true, individual: true, givingOnly: true });

    fireEvent.click(menu.getByRole("button", { name: "Gaver" }));
    expect(onTabChange).toHaveBeenCalledWith("giver-givere");
  });

  test("Gaver åpner Innstillinger, når den ikke har «Givere»", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "member", giving: true, individual: false, givingOnly: true });

    fireEvent.click(menu.getByRole("button", { name: "Gaver" }));
    expect(onTabChange).toHaveBeenCalledWith("giver-innstillinger");
  });
});

describe("Gaver i menyen for administrator", () => {
  test("administrator med «Givere» har én oppføring, Gaver, i Planlegging, og ingen av de gamle", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "admin", giving: true, individual: true });

    expect(menu.getByRole("button", { name: "Gaver" })).toBeTruthy();
    for (const old of OLD_ENTRIES) expect(menu.queryByRole("button", { name: old }), old).toBeNull();
    // In the planning list, above the help at the bottom
    const titles = menu.getAllByRole("button").map((button) => button.getAttribute("title"));
    expect(titles.indexOf("Gaver")).toBeGreaterThanOrEqual(0);
    expect(titles.indexOf("Gaver")).toBeLessThan(titles.indexOf("Hjelp"));
  });

  test("administrator uten «Givere» har også Gaver, og den åpner Gaveformål", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "admin", giving: true, individual: false });

    fireEvent.click(menu.getByRole("button", { name: "Gaver" }));
    expect(onTabChange).toHaveBeenCalledWith("gaveformal");
  });

  test("administrator uten noen rettighet har Gaver, og den åpner Gaveformål", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "admin", giving: false, individual: false });

    fireEvent.click(menu.getByRole("button", { name: "Gaver" }));
    expect(onTabChange).toHaveBeenCalledWith("gaveformal");
  });

  test("administrator med «Givere» åpner Givere når Gaver trykkes", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "admin", giving: true, individual: true });

    fireEvent.click(menu.getByRole("button", { name: "Gaver" }));
    expect(onTabChange).toHaveBeenCalledWith("giver-givere");
  });

  test("Gaver står bare i Planlegging: ikke når nettsiden vises", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "admin", giving: true, individual: true, area: "nettside" });

    expect(menu.queryByRole("button", { name: "Gaver" })).toBeNull();
  });

  test("med rettighet, men modulen er av: ingen Gaver", () => {
    cms.addons = {};
    const menu = renderMenu({ globalRole: "admin", giving: true, individual: true });

    expect(menu.queryByRole("button", { name: "Gaver" })).toBeNull();
    for (const old of OLD_ENTRIES) expect(menu.queryByRole("button", { name: old }), old).toBeNull();
  });
});

describe("Gaver i menyen for andre", () => {
  test("nettredaktør med rettighet, men uten «Givere», får Gaver under nettsiden, og den åpner Innstillinger", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "nettredaktor", giving: true, webEditor: true, area: "nettside" });

    expect(menu.getByRole("button", { name: "Gaver" })).toBeTruthy();
    fireEvent.click(menu.getByRole("button", { name: "Gaver" }));
    expect(onTabChange).toHaveBeenCalledWith("giver-innstillinger");
  });

  test("nettredaktør med «Givere» får Gaver, og den åpner Givere", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "nettredaktor", giving: true, individual: true, webEditor: true, area: "nettside" });

    fireEvent.click(menu.getByRole("button", { name: "Gaver" }));
    expect(onTabChange).toHaveBeenCalledWith("giver-givere");
    for (const old of OLD_ENTRIES) expect(menu.queryByRole("button", { name: old }), old).toBeNull();
  });

  test("nettredaktør uten rettighet har ingen Gaver", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "nettredaktor", giving: false, webEditor: true, area: "nettside" });

    expect(menu.queryByRole("button", { name: "Gaver" })).toBeNull();
  });

  test("protokollansvarlig med «Givere» får Gaver i den lille menyen, og den åpner Givere", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "member", membershipClerk: true, membershipClerkOnly: true, giving: true, individual: true });

    fireEvent.click(menu.getByRole("button", { name: "Gaver" }));
    expect(onTabChange).toHaveBeenCalledWith("giver-givere");
  });

  test("protokollansvarlig med rettighet, men uten «Givere», får Gaver, og den åpner Innstillinger", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "member", membershipClerk: true, membershipClerkOnly: true, giving: true, individual: false });

    fireEvent.click(menu.getByRole("button", { name: "Gaver" }));
    expect(onTabChange).toHaveBeenCalledWith("giver-innstillinger");
    expect(menu.queryByRole("button", { name: "Gaveformål" })).toBeNull();
  });

  test("protokollansvarlig uten rettighet har ingen Gaver", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "member", membershipClerk: true, membershipClerkOnly: true, giving: false });

    expect(menu.queryByRole("button", { name: "Gaver" })).toBeNull();
  });

  test("den som ikke har noe i givertjeneste, har ingen Gaver", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "member", giving: false, individual: false });

    expect(menu.queryByRole("button", { name: "Gaver" })).toBeNull();
  });

  test("den som har rettighet, men modulen er av, har ingen Gaver", () => {
    cms.addons = {};
    const menu = renderMenu({ globalRole: "member", giving: true, individual: true, givingOnly: true });

    expect(menu.queryByRole("button", { name: "Gaver" })).toBeNull();
  });
});

describe("Gaver er merket på alle tre sidene", () => {
  test.each(["giver-givere", "gaveformal", "giver-innstillinger"] as const)("Gaver er merket når %s er åpen", (active) => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "admin", giving: true, individual: true, active });

    expect(menu.getByRole("button", { name: "Gaver" }).className).toContain("bg-indigo-600");
  });

  test("Gaver er ikke merket når en annen fane er åpen", () => {
    cms.addons = { givertjeneste: true };
    const menu = renderMenu({ globalRole: "admin", giving: true, individual: true, active: "dashboard" });

    expect(menu.getByRole("button", { name: "Gaver" }).className).not.toContain("bg-indigo-600");
  });
});

describe("Demoen", () => {
  test("administrator med «Givere» i demoen ser Gaver, og ingen av tilleggene som demoen ikke har", () => {
    installation.demo = {};
    cms.addons = { givertjeneste: true, analysebord: true, nettsidebesok: true };
    const menu = renderMenu({ globalRole: "admin", giving: true, individual: true });

    expect(menu.getByRole("button", { name: "Gaver" })).toBeTruthy();
    expect(menu.queryByRole("button", { name: "Analysebord" })).toBeNull();
    expect(menu.queryByRole("button", { name: "Besøk på nettsiden" })).toBeNull();
    expect(menu.queryByRole("button", { name: "Moduler" })).toBeNull();
    expect(menu.queryByRole("button", { name: "Database og Testdata" })).toBeNull();
  });
});
