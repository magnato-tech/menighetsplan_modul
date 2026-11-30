// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// The database is a small fake here: documents by path, with a merge like the real one, and
// listeners that hear about each change. It counts the listeners, to show that they are gone
// when the screen that uses them is.
const { fs } = vi.hoisted(() => ({
  fs: {
    docs: {} as Record<string, Record<string, unknown> | undefined>,
    writes: [] as { place: string; data: Record<string, unknown>; options: unknown }[],
    listeners: new Map<string, Set<() => void>>(),
    listenOptions: [] as { place: string; options: unknown }[],
    active: 0,
    refuse: false,
    failWrites: false,
  },
}));

vi.mock("../src/firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => {
  const notify = (place: string) => fs.listeners.get(place)?.forEach((listener) => listener());
  return {
    doc: (_db: unknown, collection: string, id: string) => ({ place: `${collection}/${id}` }),
    // Called with or without options before the two functions, as the database allows
    onSnapshot: (reference: { place: string }, ...args: unknown[]) => {
      if (typeof args[0] !== "function") fs.listenOptions.push({ place: reference.place, options: args.shift() });
      const [onNext, onError] = args as [(snapshot: unknown) => void, (error: Error) => void];
      if (fs.refuse) {
        onError(Object.assign(new Error("Missing or insufficient permissions."), { code: "permission-denied" }));
        return () => {};
      }
      const listener = () => {
        const data = fs.docs[reference.place];
        onNext({ exists: () => data !== undefined, data: () => data, metadata: { fromCache: false } });
      };
      fs.active++;
      const set = fs.listeners.get(reference.place) ?? new Set<() => void>();
      set.add(listener);
      fs.listeners.set(reference.place, set);
      listener();
      return () => {
        fs.active--;
        set.delete(listener);
      };
    },
    setDoc: async (reference: { place: string }, data: Record<string, unknown>, options: unknown) => {
      if (fs.failWrites) throw new Error("Ingen tilgang til databasen.");
      fs.writes.push({ place: reference.place, data, options });
      const before = fs.docs[reference.place] ?? {};
      // As the database does with a merge: the fields already there stand, and so do the choices inside adminMenu
      fs.docs[reference.place] = {
        ...before,
        ...data,
        adminMenu: { ...(before.adminMenu as object | undefined), ...(data.adminMenu as object | undefined) },
      };
      notify(reference.place);
    },
  };
});

const { cms } = vi.hoisted(() => ({
  cms: {
    pages: [{ id: "p1" }, { id: "p2" }],
    news: [],
    sermons: [],
    staff: [],
    media: [],
    settings: { churchName: "Fjordvik menighet" },
    addons: {} as Record<string, boolean>,
    surfaces: { minSide: true, ownWebsite: true, externalSiteUrl: "", externalCalendarUrl: "", dismissedUids: [] as string[], keptUids: [] as string[] },
    surfacesState: "ready" as const,
  },
}));
vi.mock("../src/context/CmsContext", () => ({ useCms: () => cms }));
vi.mock("../src/hooks/useExternalCalendarQueue", () => ({ useExternalCalendarPending: () => 0 }));
vi.mock("../src/hooks/useMemberProposals", () => ({ usePendingProposalCounts: () => new Map(), useAllMemberProposals: () => [] }));
// The overview's card «Aktivitet per dag» reads the planning data and the site counts: none here
vi.mock("../src/context/FirebaseDataContext", () => ({
  useFirebase: () => ({ gatherings: [], tasks: [], assignments: [], volunteerRoles: [], groupMessages: [] }),
}));
vi.mock("../src/services/siteTraffic", () => ({ subscribeSiteTraffic: () => () => {} }));
vi.mock("../src/hooks/useMembershipApplications", () => ({ useMembershipApplications: () => [] }));
vi.mock("../src/hooks/useMembershipClerkTasks", () => ({ useMembershipClerkTasks: () => [] }));
vi.mock("../src/services/stockImages", () => ({ listStockImages: vi.fn().mockResolvedValue([]) }));
vi.mock("../src/services/writeErrors", () => ({ reportWriteError: vi.fn() }));

// A congregation's own installation until a test says demo, and nobody is the owner of a demo until a test says so
const { installation } = vi.hoisted(() => ({
  installation: { demo: null as null | object, owner: "locked" as "checking" | "locked" | "owner" },
}));
vi.mock("../src/demo", () => ({
  get DEMO() {
    return installation.demo;
  },
}));
vi.mock("../src/hooks/useDemoOwner", () => ({ useDemoOwner: () => installation.owner }));
vi.mock("../src/services/demoOwner", () => ({
  isDemoOwnerSetUp: () => true,
  lockDemoOwner: vi.fn(),
  unlockDemoOwner: vi.fn(async () => true),
}));
vi.mock("../src/services/demoSiteList", () => ({
  listDemoSetStatuses: async () => [],
  saveSiteListing: vi.fn(),
}));

import { StudioSidebar } from "../src/pages/admin/StudioSidebar";
import { DashboardTab } from "../src/pages/admin/tabs/DashboardTab";
import { DemoSetupTab } from "../src/pages/admin/tabs/DemoSetupTab";
import { AdminMenuChoices } from "../src/pages/admin/tabs/addons/AdminMenuChoices";
import { MENU_CHOICE_TEXT } from "../src/pages/admin/menuChoices";
import { HIDEABLE_MENU_TABS } from "../src/utils/adminMenu";
import { reportWriteError } from "../src/services/writeErrors";
import type { StudioData } from "../src/pages/admin/studio";
import type { StudioArea } from "../src/pages/admin/studioAreas";
import { StudioAppearanceProvider } from "../src/pages/admin/studioAppearance";
import { subscribeDemoAdminMenu } from "../src/services/demoAdminMenu";
import { subscribeAdminMenu } from "../src/services/addons";

const studio = {
  currentUser: { id: "person-1", name: "Kari Nordmann", globalRole: "admin" },
  adminPersons: [{ id: "a" }],
  adminGroups: [],
  adminGatherings: [],
  adminTasks: [],
  adminVolunteerRoles: [{ id: "r" }],
  signOut: vi.fn(),
} as unknown as StudioData;

const onTabChange = vi.fn();
const onAreaChange = vi.fn();
const showFeedback = vi.fn();

/** The side menu as the studio shows it, for one part. Returns the menu only. */
const renderSidebar = (props: { area?: StudioArea; webEditor?: boolean; membershipClerkOnly?: boolean } = {}) => {
  const { container } = render(
    <MemoryRouter>
      <StudioAppearanceProvider>
        <StudioSidebar
          studio={studio}
          activeTab="dashboard"
          onTabChange={onTabChange}
          area={props.area ?? "nettside"}
          onAreaChange={onAreaChange}
          webEditor={props.webEditor}
          membershipClerkOnly={props.membershipClerkOnly}
          sidebarOpen
          onToggleSidebar={() => {}}
        />
      </StudioAppearanceProvider>
    </MemoryRouter>
  );
  return within(container.querySelector("aside") as HTMLElement);
};

/** The start page on a phone, with its menu. */
const renderStartPage = (props: { area?: StudioArea; webEditor?: boolean; membershipClerkOnly?: boolean } = {}) => {
  const { container } = render(
    <MemoryRouter>
      <DashboardTab
        studio={studio}
        area={props.area ?? "planlegging"}
        webEditor={props.webEditor}
        onTabChange={onTabChange}
        onAreaChange={onAreaChange}
        onCreateIn={() => {}}
      />
    </MemoryRouter>
  );
  return within(container.querySelector('nav[aria-label="Admin-menyen"]') as HTMLElement);
};

/** A stored choice in the congregation's add-ons document, or in the demo's owner document. */
const storeMenu = (place: "cms_settings/addons" | "cms_settings/demo-setup", adminMenu: Record<string, boolean>) => {
  const recordType = place === "cms_settings/addons" ? "addons" : "demoSetup";
  fs.docs[place] = { recordType, adminMenu };
};

/** The labels of the entries the side menu of the part shows. */
const sidebarNames = (menu: ReturnType<typeof renderSidebar>) =>
  menu
    .queryAllByRole("button")
    .map((button) => button.getAttribute("title") ?? "")
    .filter(Boolean);

beforeEach(() => {
  fs.docs = {};
  fs.writes = [];
  fs.listeners = new Map();
  fs.active = 0;
  fs.refuse = false;
  fs.failWrites = false;
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  cms.addons = {};
  installation.demo = null;
  installation.owner = "locked";
});

describe("Menyen før noe er valgt", () => {
  test("ingenting er skjult: alle punktene står i menyen til venstre og på startsiden", () => {
    const side = renderSidebar({ area: "nettside" });
    for (const tab of ["cms-sider", "cms-nyheter", "cms-stab", "cms-papirkurv", "cms-design"] as const) {
      expect(sidebarNames(side)).toContain(MENU_CHOICE_TEXT[tab].label);
    }
    cleanup();

    const start = renderStartPage({ area: "planlegging" });
    for (const name of [/^Kalender/, /^Trenger oppfølging/, /^Personer/, /^Maler/, /^Årshjul/, /^Send e-post/, /^Roller/]) {
      expect(start.getByRole("button", { name })).toBeTruthy();
    }
  });

  test("en tom database skjuler ingenting", () => {
    const side = renderSidebar({ area: "planlegging" });
    expect(sidebarNames(side)).toContain("Send e-post");
    expect(fs.active).toBeGreaterThan(0);
  });
});

describe("Det som er skjult, står ikke i menyen", () => {
  test("en skjult fane mangler i menyen til venstre og på startsiden, og de andre står", () => {
    storeMenu("cms_settings/addons", { epost: false, "cms-papirkurv": false });

    const side = renderSidebar({ area: "planlegging" });
    expect(sidebarNames(side)).not.toContain("Send e-post");
    expect(sidebarNames(side)).toContain("Årshjul");
    cleanup();

    const start = renderStartPage({ area: "planlegging" });
    expect(start.queryByRole("button", { name: /^Send e-post/ })).toBeNull();
    expect(start.getByRole("button", { name: /^Årshjul/ })).toBeTruthy();
    cleanup();

    const website = renderSidebar({ area: "nettside" });
    expect(sidebarNames(website)).not.toContain("Papirkurv");
    expect(sidebarNames(website)).toContain("Sider & Innhold");
  });

  test("en nettredaktør får samme skjuling, og Lederskap & Stab er borte for henne uansett", () => {
    storeMenu("cms_settings/addons", { "cms-sider": false });

    const editor = renderSidebar({ area: "nettside", webEditor: true });
    expect(sidebarNames(editor)).not.toContain("Sider & Innhold");
    expect(sidebarNames(editor)).toContain("Aktuelt & Nyheter");
    cleanup();

    const start = renderStartPage({ area: "nettside", webEditor: true });
    expect(start.queryByRole("button", { name: /Sider & Innhold/ })).toBeNull();
    expect(start.getByRole("button", { name: /^Aktuelt & Nyheter/ })).toBeTruthy();
  });

  test("protokollansvarlig får skjuling av Personer og Oppgaver i den lille menyen", () => {
    storeMenu("cms_settings/addons", { "planlegger-personer": false, "planlegger-medlemskap": false });

    const clerk = renderSidebar({ area: "planlegging", membershipClerkOnly: true });
    expect(sidebarNames(clerk)).toContain("Oversikt");
    expect(sidebarNames(clerk)).not.toContain("Personer");
    expect(sidebarNames(clerk)).not.toContain("Oppgaver for protokollansvarlig og administrator");
  });

  test("punkter som ikke kan skjules, vises alltid, selv om de står i valget", () => {
    storeMenu("cms_settings/addons", {
      dashboard: false,
      moduler: false,
      "database-admin": false,
      "cms-hjelp": false,
      "demo-oppsett": false,
    } as Record<string, boolean>);

    const side = renderSidebar({ area: "planlegging" });
    const names = sidebarNames(side);
    expect(names).toContain("Oversikt");
    expect(names).toContain("Hjelp");
    expect(names).toContain("Moduler");
    expect(names).toContain("Database og Testdata");
  });
});

describe("Valget i menyen Moduler", () => {
  test("bryteren skjuler en fane og lagrer i dokumentet til menigheten, uten å slette det andre", async () => {
    storeMenu("cms_settings/addons", { arshjul: false });
    render(<AdminMenuChoices showFeedback={showFeedback} />);

    const planning = within(screen.getByRole("region", { name: "Planlegging" }));
    expect(planning.getByRole("switch", { name: "Send e-post" }).getAttribute("aria-checked")).toBe("true");
    const toggle = planning.getByRole("switch", { name: "Send e-post" }) as HTMLButtonElement;

    fireEvent.click(toggle);
    await waitFor(() => expect(showFeedback).toHaveBeenCalledWith("«Send e-post» er skjult i menyen. Ingenting er slettet."));
    expect(fs.writes.at(-1)).toEqual({
      place: "cms_settings/addons",
      data: { recordType: "addons", adminMenu: { epost: false } },
      options: { merge: true },
    });
    // The choice before stands
    expect(fs.docs["cms_settings/addons"]?.adminMenu).toEqual({ arshjul: false, epost: false });
    expect(planning.getByRole("switch", { name: "Send e-post" }).getAttribute("aria-checked")).toBe("false");

    fireEvent.click(planning.getByRole("switch", { name: "Send e-post" }));
    await waitFor(() => expect(showFeedback).toHaveBeenCalledWith("«Send e-post» vises i menyen."));
    expect(fs.writes.at(-1)?.data).toEqual({ recordType: "addons", adminMenu: { epost: true } });
  });

  test("to valg etter hverandre utsletter ikke hverandre", async () => {
    render(<AdminMenuChoices showFeedback={showFeedback} />);
    fireEvent.click(within(screen.getByRole("region", { name: "Planlegging" })).getByRole("switch", { name: "Årshjul" }));
    await waitFor(() => expect(showFeedback).toHaveBeenCalledTimes(1));
    fireEvent.click(within(screen.getByRole("region", { name: "Nettside" })).getByRole("switch", { name: "Papirkurv" }));
    await waitFor(() => expect(showFeedback).toHaveBeenCalledTimes(2));

    expect(fs.docs["cms_settings/addons"]?.adminMenu).toEqual({ arshjul: false, "cms-papirkurv": false });
  });

  test("hver fane har sitt navn fra menyen, og bare de to delene vises", () => {
    render(<AdminMenuChoices showFeedback={showFeedback} />);
    expect(screen.getByRole("region", { name: "Menyen i admin" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Menyen i admin" })).toBeTruthy();
    expect(screen.getByText(/Oversikt, Moduler, Database og Hjelp vises alltid/)).toBeTruthy();

    const planning = within(screen.getByRole("region", { name: "Planlegging" }));
    const nettside = within(screen.getByRole("region", { name: "Nettside" }));
    expect(planning.getAllByRole("switch").length + nettside.getAllByRole("switch").length).toBe(HIDEABLE_MENU_TABS.length);
    expect(nettside.getByRole("switch", { name: "Sider & Innhold" })).toBeTruthy();
  });

  test("en feil i lagringen meldes, og valget står", async () => {
    fs.failWrites = true;
    render(<AdminMenuChoices showFeedback={showFeedback} />);
    fireEvent.click(within(screen.getByRole("region", { name: "Planlegging" })).getByRole("switch", { name: "Maler" }));

    await waitFor(() => expect(reportWriteError).toHaveBeenCalledWith("lagre menyvalget", expect.any(Error)));
    expect(showFeedback).not.toHaveBeenCalled();
    expect(within(screen.getByRole("region", { name: "Planlegging" })).getByRole("switch", { name: "Maler" }).getAttribute("aria-checked")).toBe("true");
  });

  test("en nektet lesing skjuler ingenting, og det skrives i konsollen", () => {
    fs.refuse = true;
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const side = renderSidebar({ area: "planlegging" });
    expect(sidebarNames(side)).toContain("Send e-post");
    expect(logged).toHaveBeenCalledWith("Menyvalget i admin kunne ikke leses:", expect.any(Error));
  });

  test("lytteren stopper når skjermen som bruker den forsvinner", () => {
    const side = renderSidebar({ area: "planlegging" });
    expect(sidebarNames(side).length).toBeGreaterThan(0);
    expect(fs.active).toBeGreaterThan(0);
    cleanup();
    expect(fs.active).toBe(0);
  });
});

describe("Demoen", () => {
  test("i demoen skrives valget i eierens oppsett, og dokumentet til menigheten står urørt", async () => {
    installation.demo = {};
    fs.docs["cms_settings/demo-setup"] = { recordType: "demoSetup", listed: { sogne: true }, adminMenu: {} };
    fs.docs["cms_settings/addons"] = { recordType: "addons", adminMenu: { "cms-papirkurv": false } };

    render(<AdminMenuChoices showFeedback={showFeedback} />);
    // The demo reads its own document, not the add-ons' one
    expect(within(screen.getByRole("region", { name: "Nettside" })).getByRole("switch", { name: "Papirkurv" }).getAttribute("aria-checked")).toBe("true");

    fireEvent.click(within(screen.getByRole("region", { name: "Planlegging" })).getByRole("switch", { name: "Send e-post" }));
    await waitFor(() => expect(showFeedback).toHaveBeenCalled());
    expect(fs.writes.at(-1)).toEqual({
      place: "cms_settings/demo-setup",
      data: { recordType: "demoSetup", adminMenu: { epost: false } },
      options: { merge: true },
    });
    expect(fs.docs["cms_settings/demo-setup"]?.listed).toEqual({ sogne: true });
  });

  test("i en menighet skrives valget i tilleggenes dokument, og demoens oppsett røres ikke", async () => {
    render(<AdminMenuChoices showFeedback={showFeedback} />);
    fireEvent.click(within(screen.getByRole("region", { name: "Planlegging" })).getByRole("switch", { name: "Maler" }));
    await waitFor(() => expect(showFeedback).toHaveBeenCalled());
    expect(fs.writes.map((write) => write.place)).toEqual(["cms_settings/addons"]);
  });

  test("valget i demoen skjuler punktet for alle som besøker den", () => {
    installation.demo = {};
    storeMenu("cms_settings/demo-setup", { epost: false });
    const side = renderSidebar({ area: "planlegging" });
    expect(sidebarNames(side)).not.toContain("Send e-post");
  });

  test("Demo-oppsett viser menyvalget bare for eieren, med linja om at valget blir stående", () => {
    installation.demo = {};
    installation.owner = "owner";
    const { unmount } = render(<DemoSetupTab showFeedback={showFeedback} />);
    expect(screen.getByRole("region", { name: "Menyen i admin" })).toBeTruthy();
    expect(screen.getByText("Valget gjelder alle som besøker demoen, og blir stående etter nattens nullstilling.")).toBeTruthy();
    unmount();

    installation.owner = "locked";
    render(<DemoSetupTab showFeedback={showFeedback} />);
    expect(screen.queryByRole("region", { name: "Menyen i admin" })).toBeNull();
    expect(screen.getByText("For eieren av demoen")).toBeTruthy();
  });
});

describe("Lytteren på menyvalget", () => {
  test("ber om bekreftelsen fra serveren, så et dokument som ikke finnes, ikke låser bryterne", () => {
    const stop = subscribeDemoAdminMenu(() => {}, () => {});
    const stopOwn = subscribeAdminMenu(() => {}, () => {});
    const asked = fs.listenOptions.slice(-2).map((entry) => entry.options);
    expect(asked).toEqual([{ includeMetadataChanges: true }, { includeMetadataChanges: true }]);
    stop();
    stopOwn();
  });
});
