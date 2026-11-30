// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { AccountListAnswer, AccountRow } from "../src/utils/accountOverview";
import type { Assignment, Gathering, Group, Person, Task } from "../src/types";
import type { StudioData } from "../src/pages/admin/studio";
import { activityFeedOf } from "../src/utils/activityFeed";
import { combineDateAndTimeToIso, formatNorwegianDateTime } from "../src/utils/dates";

// The Aktivitet page with made-up people, groups and events. The server call and the data of Firebase are replaced here.

// The settings the app was built with: the demo is switched on per test
const { installation } = vi.hoisted(() => ({ installation: { demo: null as null | Record<string, never> } }));
vi.mock("../src/demo", () => ({
  get DEMO() {
    return installation.demo;
  },
}));

const { requestAccountList } = vi.hoisted(() => ({ requestAccountList: vi.fn<() => Promise<AccountListAnswer>>() }));
vi.mock("../src/services/accountList", () => ({ requestAccountList }));

// The planning data and the messages of the groups, as the page reads them from the context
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

// The proposals for the groups, read by an administrator; here none are waiting
const { proposals } = vi.hoisted(() => ({ proposals: { current: [] as unknown[] } }));
vi.mock("../src/hooks/useMemberProposals", () => ({ useAllMemberProposals: () => proposals.current }));

import { ActivityTab } from "../src/pages/admin/tabs/ActivityTab";

const person = (id: string, name: string, email?: string): Person => ({ id, name, email, globalRole: "member" });
const persons = [person("ada", "Ada Admin", "ada@example.org"), person("bjorn", "Bjørn Leder", "bjorn@example.org"), person("kari", "Kari Deltaker")];
const groups: Group[] = [{ id: "lyd", name: "Lyd", leaderIds: ["bjorn"], memberIds: [] }];
const gatherings: Gathering[] = [
  { id: "g1", groupId: "lyd", title: "Gudstjeneste", startsAt: "2026-12-06T11:00:00.000Z", visibility: "intern" },
];
const tasks: Task[] = [{ id: "t1", gatheringId: "g1", groupId: "lyd", title: "Lyd", status: "open", neededCount: 2 }];
const assignments: Assignment[] = [
  { id: "a1", taskId: "t1", personId: "kari", personName: "Kari Deltaker", response: "confirmed", assignedAt: "2026-11-24T08:00:00.000Z", respondedAt: "2026-11-25T09:00:00.000Z" },
  { id: "a2", taskId: "t1", personId: "ada", personName: "Ada Admin", response: "pending", assignedAt: "2026-11-10T08:00:00.000Z" },
];

const studio = {
  adminPersons: persons.map((row) => ({ person: row })),
  adminGroups: groups.map((row) => ({ group: row })),
} as unknown as Pick<StudioData, "adminPersons" | "adminGroups">;

const bjornAccount: AccountRow = {
  email: "bjorn@example.org",
  emailVerified: true,
  disabled: false,
  provider: "google",
  createdAt: null,
  lastLoginAt: "2026-11-20T08:00:00.000Z",
  lastUsedAt: "2026-11-23T08:00:00.000Z",
};
const ok = (accounts: AccountRow[]): AccountListAnswer => ({ ok: true, accounts, fetchedAt: "2026-11-30T10:00:00.000Z" });

/** The events the page shows, built by the real feed from the same made-up data. */
const feedOf = (since: string | null) =>
  activityFeedOf({
    persons,
    groups,
    gatherings,
    tasks,
    assignments,
    volunteerRoles: [],
    messages: [],
    proposals: [],
    since,
    now: Date.now(),
  });

const eventItems = (): HTMLElement[] => {
  const section = screen.getByRole("heading", { name: "Siste hendelser" }).closest("section") as HTMLElement;
  return within(section).queryAllByRole("listitem");
};

afterEach(() => {
  cleanup();
  installation.demo = null;
  requestAccountList.mockReset();
  firebase.current = { gatherings: [], tasks: [], assignments: [], volunteerRoles: [], groupMessages: [] };
  proposals.current = [];
});

describe("Aktivitet-fanen", () => {
  test("datofeltet står tomt i starten, og viser gruppene og hendelsene", async () => {
    requestAccountList.mockResolvedValue(ok([bjornAccount]));
    firebase.current = { gatherings, tasks, assignments, volunteerRoles: [], groupMessages: [] };
    render(<ActivityTab studio={studio} />);

    expect((screen.getByLabelText("Vis siden") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("Klokkeslett (valgfritt)") as HTMLInputElement).value).toBe("");
    expect(screen.queryByRole("button", { name: "Tøm" })).toBeNull();

    expect(await screen.findByText("Bjørn Leder")).toBeTruthy();
    expect(screen.getByText("Lyd")).toBeTruthy();
    expect(screen.getByText("1 gruppeleder.")).toBeTruthy();

    const expected = feedOf(null);
    expect(expected.length).toBeGreaterThan(0);
    expect(eventItems().map((item) => item.textContent)).toEqual(expected.slice(0, 50).map((event) => expect.stringContaining(event.text)));
  });

  test("med en valgt dato står «har vært inne etter», hendelsene filtreres, og «Tøm» viser alt igjen", async () => {
    requestAccountList.mockResolvedValue(ok([bjornAccount]));
    firebase.current = { gatherings, tasks, assignments, volunteerRoles: [], groupMessages: [] };
    render(<ActivityTab studio={studio} />);
    await screen.findByText("Bjørn Leder");

    fireEvent.change(screen.getByLabelText("Vis siden"), { target: { value: "2026-11-20" } });
    expect(screen.getByText(/gruppeleder har vært inne etter/)).toBeTruthy();
    expect(screen.getByText("Nytt siden datoen")).toBeTruthy();

    const since = combineDateAndTimeToIso("2026-11-20", "00:00");
    const expected = feedOf(since);
    expect(expected.length).toBeLessThan(feedOf(null).length);
    expect(eventItems().length).toBe(expected.length);
    expect(screen.getByText(`Hendelser siden ${formatNorwegianDateTime(since)}`)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Tøm" }));
    expect((screen.getByLabelText("Vis siden") as HTMLInputElement).value).toBe("");
    expect(eventItems().length).toBe(feedOf(null).slice(0, 50).length);
  });

  test("når kontoene ikke kan hentes, står meldingen rolig, og ingen sier «aldri logget inn»", async () => {
    requestAccountList.mockResolvedValue({ ok: false, reason: "network", message: "Ingen forbindelse. Sjekk nettet, og prøv igjen." });
    firebase.current = { gatherings, tasks, assignments, volunteerRoles: [], groupMessages: [] };
    render(<ActivityTab studio={studio} />);

    expect(await screen.findByText("Ingen forbindelse. Sjekk nettet, og prøv igjen.")).toBeTruthy();
    expect(screen.queryByText(/aldri logget inn/)).toBeNull();
    expect(screen.queryByText(/kan ikke logge inn/)).toBeNull();
    expect(screen.queryByText("Har vært inne")).toBeNull();
    expect(screen.getByText("sist brukt ikke tilgjengelig")).toBeTruthy();
    // The staffing numbers still show
    expect(screen.getByText("Gruppenes oppgaver de neste 8 ukene")).toBeTruthy();
  });

  test("i demoen står eksempelmerknaden, og det gjøres ingen forespørsel om kontoer", async () => {
    installation.demo = {};
    firebase.current = { gatherings, tasks, assignments, volunteerRoles: [], groupMessages: [] };
    render(<ActivityTab studio={studio} />);

    expect(await screen.findByText("Eksempler i demoen: tidspunktene for innlogging og for oppgavene er funnet på.")).toBeTruthy();
    expect(requestAccountList).not.toHaveBeenCalled();
  });

  test("«Vis flere» legger til 50 hendelser, og det går tilbake til 50 når datoen endres", async () => {
    requestAccountList.mockResolvedValue(ok([]));
    const manyPersons = [...persons, ...Array.from({ length: 60 }, (_, index) => person(`p${index}`, `Person ${index}`))];
    const manyAssignments: Assignment[] = manyPersons.map((row, index) => ({
      id: `m${index}`,
      taskId: "t1",
      personId: row.id,
      personName: row.name,
      response: "pending",
      assignedAt: `2026-11-${String(10 + (index % 15)).padStart(2, "0")}T08:00:00.000Z`,
    }));
    const manyStudio = {
      adminPersons: manyPersons.map((row) => ({ person: row })),
      adminGroups: groups.map((row) => ({ group: row })),
    } as unknown as Pick<StudioData, "adminPersons" | "adminGroups">;
    firebase.current = { gatherings, tasks, assignments: manyAssignments, volunteerRoles: [], groupMessages: [] };
    render(<ActivityTab studio={manyStudio} />);
    await screen.findByText("1 gruppeleder.");

    const total = activityFeedOf({
      persons: manyPersons,
      groups,
      gatherings,
      tasks,
      assignments: manyAssignments,
      volunteerRoles: [],
      messages: [],
      proposals: [],
      since: null,
      now: Date.now(),
    }).length;
    expect(total).toBeGreaterThan(50);
    expect(eventItems().length).toBe(50);

    fireEvent.click(screen.getByRole("button", { name: "Vis flere" }));
    expect(eventItems().length).toBe(Math.min(100, total));

    // A new date starts again with the first 50
    fireEvent.change(screen.getByLabelText("Vis siden"), { target: { value: "2026-11-01" } });
    const fromNovember = activityFeedOf({
      persons: manyPersons,
      groups,
      gatherings,
      tasks,
      assignments: manyAssignments,
      volunteerRoles: [],
      messages: [],
      proposals: [],
      since: combineDateAndTimeToIso("2026-11-01", "00:00"),
      now: Date.now(),
    }).length;
    expect(eventItems().length).toBe(Math.min(50, fromNovember));
  });
});

describe("Aktivitet-fanen: ledere og seksjoner", () => {
  test("standard er sortering på gruppe, uten inndeling, og haken betyr innlogging", async () => {
    requestAccountList.mockResolvedValue(ok([bjornAccount]));
    firebase.current = { gatherings, tasks, assignments, volunteerRoles: [], groupMessages: [] };
    render(<ActivityTab studio={studio} />);
    await screen.findByText("Bjørn Leder");

    expect(screen.getByRole("button", { name: "Gruppe" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Leder" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: "Ingen" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("img", { name: "Har logget inn" })).toBeTruthy();
    expect(screen.getByText("Haken betyr at personen har logget inn minst én gang.")).toBeTruthy();
    expect(screen.queryByText(/Uten nestleder/)).toBeNull();
    expect(screen.queryByText("Har vært inne")).toBeNull();
    expect(screen.queryByText("Ikke etter datoen")).toBeNull();
  });

  test("«Leder» blir valgt, og «Hvem har vært inne» viser overskrifter for seksjonene", async () => {
    requestAccountList.mockResolvedValue(ok([bjornAccount]));
    firebase.current = { gatherings, tasks, assignments, volunteerRoles: [], groupMessages: [] };
    render(<ActivityTab studio={studio} />);
    await screen.findByText("Bjørn Leder");

    fireEvent.click(screen.getByRole("button", { name: "Leder" }));
    expect(screen.getByRole("button", { name: "Leder" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Gruppe" }).getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Hvem har vært inne" }));
    // Lyd has a leader but no deputy
    expect(screen.getByText("Uten nestleder (1)")).toBeTruthy();
    expect(screen.queryByText(/Både leder og nestleder/)).toBeNull();
  });

  test("med en valgt dato får lederen haken for å ha vært inne etter datoen", async () => {
    requestAccountList.mockResolvedValue(ok([bjornAccount]));
    firebase.current = { gatherings, tasks, assignments, volunteerRoles: [], groupMessages: [] };
    render(<ActivityTab studio={studio} />);
    await screen.findByText("Bjørn Leder");

    fireEvent.change(screen.getByLabelText("Vis siden"), { target: { value: "2026-11-20" } });
    expect(screen.getByRole("img", { name: "Har vært inne etter datoen" })).toBeTruthy();
    expect(screen.getByText("Haken betyr at personen har vært inne etter datoen.")).toBeTruthy();
  });

  test("uten kontoer er «Hvem har vært inne» avslått, og det vises ingen haker", async () => {
    requestAccountList.mockResolvedValue({ ok: false, reason: "network", message: "Ingen forbindelse. Sjekk nettet, og prøv igjen." });
    firebase.current = { gatherings, tasks, assignments, volunteerRoles: [], groupMessages: [] };
    render(<ActivityTab studio={studio} />);
    await screen.findByText("Ingen forbindelse. Sjekk nettet, og prøv igjen.");

    expect((screen.getByRole("button", { name: "Hvem har vært inne" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByText(/Haken betyr/)).toBeNull();
    expect(screen.queryByText(/Uten nestleder/)).toBeNull();
  });
});
