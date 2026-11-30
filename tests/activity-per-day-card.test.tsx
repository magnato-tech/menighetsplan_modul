// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { StudioData } from "../src/pages/admin/studio";
import { formatLongDayLabel } from "../src/utils/loginCounts";
import { MIN_SIDE_OPENED, addDays, emptyTrafficDay, osloDayAndHour, type TrafficDay } from "../src/utils/siteTraffic";
import { exampleMinSideCounts } from "../src/data/exampleDayCounts";

// The card «Aktivitet per dag» with made-up numbers. The site-traffic service, the planning data and
// the proposals are replaced here, so nothing is read from Firebase.

const { installation } = vi.hoisted(() => ({ installation: { demo: null as null | Record<string, never> } }));
vi.mock("../src/demo", () => ({
  get DEMO() {
    return installation.demo;
  },
}));

// The counts of Min side per day: the test says how many each day had (the day not in it has none)
const { traffic } = vi.hoisted(() => ({ traffic: { minSide: {} as Record<string, number>, fail: false } }));
const { subscribeSiteTraffic } = vi.hoisted(() => ({ subscribeSiteTraffic: vi.fn() }));
vi.mock("../src/services/siteTraffic", () => ({ subscribeSiteTraffic }));

const { firebase } = vi.hoisted(() => ({
  firebase: {
    current: {
      gatherings: [] as unknown[],
      tasks: [] as unknown[],
      assignments: [] as unknown[],
      volunteerRoles: [] as unknown[],
      groupMessages: [] as unknown[],
    },
  },
}));
vi.mock("../src/context/FirebaseDataContext", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFirebase: () => firebase.current,
}));

vi.mock("../src/hooks/useMemberProposals", () => ({
  useAllMemberProposals: () => [],
  usePendingProposalCounts: () => new Map(),
}));
vi.mock("../src/hooks/useMembershipClerkTasks", () => ({ useMembershipClerkTasks: () => [] }));
vi.mock("../src/hooks/useDemoOwner", () => ({ useDemoOwner: () => "locked" }));
vi.mock("../src/hooks/useExternalCalendarQueue", () => ({ useExternalCalendarPending: () => 0 }));
vi.mock("../src/services/stockImages", () => ({ listStockImages: vi.fn().mockResolvedValue([]) }));

const { cms } = vi.hoisted(() => ({
  cms: {
    pages: [],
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

import { ActivityPerDayCard } from "../src/pages/admin/tabs/dashboard/ActivityPerDayCard";
import { DashboardTab } from "../src/pages/admin/tabs/DashboardTab";

const TODAY = osloDayAndHour(new Date()).date;
const dayAgo = (days: number) => addDays(TODAY, -days);

/** The days the service is asked for, each with the openings the test has set (none otherwise). */
const daysBetween = (from: string, to: string): TrafficDay[] => {
  const days: TrafficDay[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const day = emptyTrafficDay(date);
    days.push({ ...day, actions: { [MIN_SIDE_OPENED]: traffic.minSide[date] ?? 0 } });
  }
  return days;
};

const studioCard = { adminPersons: [], adminGroups: [] } as unknown as Pick<StudioData, "adminPersons" | "adminGroups">;
const onTabChange = vi.fn();

const renderCard = () => render(<ActivityPerDayCard studio={studioCard} onTabChange={onTabChange} />);

/** The day slots of both charts, found by their label. */
const slotsFor = (date: string, opened: number, done: number) =>
  screen.getAllByRole("button", { name: `${formatLongDayLabel(date)}: ${opened} åpnet Min side, ${done} ting gjort` });

beforeEach(() => {
  installation.demo = null;
  traffic.minSide = {};
  traffic.fail = false;
  subscribeSiteTraffic.mockReset();
  subscribeSiteTraffic.mockImplementation((from: string, to: string, onChange: (days: TrafficDay[]) => void, onError: (error: Error) => void) => {
    if (traffic.fail) {
      onError(new Error("Ingen tilgang"));
      return () => {};
    }
    onChange(daysBetween(from, to));
    return () => {};
  });
  firebase.current = { gatherings: [], tasks: [], assignments: [], volunteerRoles: [], groupMessages: [] };
  onTabChange.mockClear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Aktivitet per dag", () => {
  test("viser 30 dager som standard, og dagens tall", async () => {
    traffic.minSide = { [TODAY]: 7 };
    renderCard();

    expect(screen.getByRole("heading", { name: "Aktivitet per dag" })).toBeTruthy();
    expect(screen.getByText("I dag: 7 åpnet Min side, 0 ting gjort.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "30 dager" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "14 dager" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("heading", { name: /Gjort i løsningen/ })).toBeTruthy();
    expect(screen.getByText("(spurt, satt opp, svar, meldinger, forslag, endrede programmer)")).toBeTruthy();
    expect(subscribeSiteTraffic).toHaveBeenCalledWith(dayAgo(29), TODAY, expect.any(Function), expect.any(Function));
    // One slot per day in each of the two charts
    expect(screen.getAllByRole("button", { name: /ting gjort$/ })).toHaveLength(60);
    expect(screen.getByText(`Høyeste dag: 7`)).toBeTruthy();
    // The first date is under both charts
    expect(screen.getAllByText(formatLongDayLabel(dayAgo(29)))).toHaveLength(2);
  });

  test("velger en dag: den er markert i begge diagrammene og vises under, og et nytt trykk fjerner valget", () => {
    traffic.minSide = { [dayAgo(3)]: 4 };
    renderCard();
    const sentence = `${formatLongDayLabel(dayAgo(3))}: 4 åpnet Min side, 0 ting gjort`;

    const [first, second] = slotsFor(dayAgo(3), 4, 0);
    expect(first.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(first);
    expect(first.getAttribute("aria-pressed")).toBe("true");
    expect(second.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(sentence)).toBeTruthy();

    fireEvent.click(second);
    expect(screen.queryByText(sentence)).toBeNull();
    expect(first.getAttribute("aria-pressed")).toBe("false");
  });

  test("bytter periode: 14 dager viser 14 dager, og valget nullstilles", () => {
    traffic.minSide = { [dayAgo(3)]: 4 };
    renderCard();
    fireEvent.click(slotsFor(dayAgo(3), 4, 0)[0]);
    expect(screen.getByText(`${formatLongDayLabel(dayAgo(3))}: 4 åpnet Min side, 0 ting gjort`)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "14 dager" }));
    expect(screen.getByRole("button", { name: "14 dager" }).getAttribute("aria-pressed")).toBe("true");
    expect(subscribeSiteTraffic).toHaveBeenLastCalledWith(dayAgo(13), TODAY, expect.any(Function), expect.any(Function));
    expect(screen.getAllByRole("button", { name: /ting gjort$/ })).toHaveLength(28);
    expect(screen.queryByText(`${formatLongDayLabel(dayAgo(3))}: 4 åpnet Min side, 0 ting gjort`)).toBeNull();
  });

  test("det som gjøres mens Oversikt står åpen, telles med", () => {
    vi.useFakeTimers({ now: new Date("2026-11-30T10:00:00.000Z") });
    try {
      const view = renderCard();
      expect(screen.getByText("I dag: 0 åpnet Min side, 0 ting gjort.")).toBeTruthy();

      vi.setSystemTime(new Date("2026-11-30T10:10:00.000Z"));
      firebase.current = {
        ...firebase.current,
        groupMessages: [{ id: "m1", groupId: "g", senderPersonId: "p", senderName: "Ola Eksempel", content: "Hei", createdAt: "2026-11-30T10:09:00.000Z" }],
      };
      view.rerender(<ActivityPerDayCard studio={studioCard} onTabChange={onTabChange} />);
      expect(screen.getByText("I dag: 0 åpnet Min side, 1 ting gjort.")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  test("lenken går til Aktivitet", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Se detaljene i Aktivitet" }));
    expect(onTabChange).toHaveBeenCalledWith("aktivitet");
  });

  test("viser når Min side begynte å telles, og at ingenting er telt", () => {
    traffic.minSide = { [dayAgo(5)]: 2, [TODAY]: 1 };
    const { unmount } = renderCard();
    expect(screen.getByText(`Min side telles fra og med ${formatLongDayLabel(dayAgo(5)).replace(/\.$/, "")}.`)).toBeTruthy();
    unmount();

    traffic.minSide = {};
    renderCard();
    expect(screen.getByText("Ingen åpninger telt i perioden.")).toBeTruthy();
    expect(screen.getByText("I dag: 0 åpnet Min side, 0 ting gjort.")).toBeTruthy();
  });

  test("mens tallene hentes står en strek for dagens åpninger", () => {
    subscribeSiteTraffic.mockImplementation(() => () => {});
    renderCard();
    expect(screen.getByText("Henter tallene …")).toBeTruthy();
    expect(screen.getByText("I dag: – åpnet Min side, 0 ting gjort.")).toBeTruthy();
  });

  test("ved feil står feilteksten, og det andre diagrammet vises", () => {
    traffic.fail = true;
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    renderCard();
    expect(screen.getByText("Tallene kunne ikke hentes akkurat nå.")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /ting gjort$/ })).toHaveLength(30);
    logged.mockRestore();
  });

  test("i demoen brukes eksempeltallene, og ingenting abonneres på", () => {
    installation.demo = {};
    renderCard();

    expect(subscribeSiteTraffic).not.toHaveBeenCalled();
    expect(screen.getByText("Eksempler i demoen: tallene er funnet på.")).toBeTruthy();
    const [example] = exampleMinSideCounts(TODAY, TODAY);
    expect(screen.getByText(`I dag: ${example.minSide} åpnet Min side, 0 ting gjort.`)).toBeTruthy();
  });
});

describe("Kortet på Oversikt", () => {
  const adminStudio = {
    currentUser: { id: "person-1", name: "Kari Nordmann", globalRole: "admin" },
    adminPersons: [],
    adminGroups: [],
    adminGatherings: [],
    adminTasks: [],
    adminVolunteerRoles: [],
  } as unknown as StudioData;

  const renderOverview = (studio: StudioData, area: "planlegging" | "nettside") => {
    render(
      <MemoryRouter>
        <DashboardTab studio={studio} area={area} onTabChange={onTabChange} onAreaChange={() => {}} onCreateIn={() => {}} />
      </MemoryRouter>
    );
  };

  test("en administrator med planleggeren ser kortet etter tallene", () => {
    renderOverview(adminStudio, "planlegging");
    expect(screen.getByRole("heading", { name: "Aktivitet per dag" })).toBeTruthy();
  });

  test("en som ikke er administrator får ikke kortet", () => {
    renderOverview({ ...adminStudio, currentUser: { id: "person-2", name: "Ola Frivillig", globalRole: "member" } } as unknown as StudioData, "planlegging");
    expect(screen.queryByRole("heading", { name: "Aktivitet per dag" })).toBeNull();
  });

  test("nettsiden får ikke kortet", () => {
    renderOverview(adminStudio, "nettside");
    expect(screen.queryByRole("heading", { name: "Aktivitet per dag" })).toBeNull();
    // The website part has its own cards: nothing from the planning is shown there
    expect(within(document.body).queryByRole("group", { name: "Periode" })).toBeNull();
  });
});
