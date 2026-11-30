import { assert } from "./assert";
import { describe, expect, test } from "vitest";
import { categoryOf, groupsOfCategory, isActiveLeader, leaderOverviewOf, sectionOf, sectionsOf, sortGroupRows, type LeaderGroupRow, type LeaderOverviewInput, type LeaderRow } from "../src/utils/leaderOverview";
import type { Assignment, Gathering, Group, Person, Task } from "../src/types";
import type { AccountRow } from "../src/utils/accountOverview";

// Every person, group, gathering and address here is made up.

const NOW = Date.parse("2026-11-30T12:00:00.000Z");
const SINCE = "2026-11-25T00:00:00.000Z";

const person = (id: string, name: string, email?: string): Person => ({ id, name, email, globalRole: "member" });
const account = (email: string, lastLoginAt: string | null, lastUsedAt: string | null = null): AccountRow => ({
  email,
  emailVerified: true,
  disabled: false,
  provider: "google",
  createdAt: "2026-01-01T10:00:00.000Z",
  lastLoginAt,
  lastUsedAt,
});
const gathering = (id: string, groupId: string, startsAt: string, cancelled = false): Gathering => ({
  id,
  groupId,
  title: id,
  startsAt,
  visibility: "intern",
  cancelled,
});
const task = (id: string, gatheringId: string, groupId: string, neededCount: number, status: Task["status"] = "open"): Task => ({
  id,
  gatheringId,
  groupId,
  title: id,
  status,
  neededCount,
});
const assignment = (id: string, taskId: string, personId: string, response: Assignment["response"], assignedAt: string, respondedAt?: string): Assignment => ({
  id,
  taskId,
  personId,
  response,
  assignedAt,
  respondedAt,
});

const persons: Person[] = [
  person("lars", "Lars", "lars@example.org"),
  person("kari", "Kari", "kari@example.org"),
  person("mia", "Mia", "mia@example.org"),
  person("uten", "Uten"),
  person("nils", "Nils", "nils@example.org"),
];

const groups: Group[] = [
  { id: "lyd", name: "Lyd", memberIds: [], leaderIds: ["lars", "kari"], deputyLeaderIds: ["mia", "lars", "ghost"] },
  { id: "kjokken", name: "Kjøkken", memberIds: [], leaderIds: ["kari"], deputyLeaderIds: ["ghost", "uten"] },
  { id: "ole", name: "Ole", memberIds: [], leaderIds: ["nobody"] },
];

const gatherings: Gathering[] = [
  gathering("g1", "lyd", "2026-12-03T12:00:00.000Z"), // in the window
  gathering("g2", "lyd", "2026-12-05T12:00:00.000Z", true), // cancelled gathering
  gathering("g3", "lyd", "2026-12-14T12:00:00.000Z"), // exactly two weeks ahead: outside the window
  gathering("g4", "kjokken", "2026-11-27T12:00:00.000Z"), // before now
  gathering("g5", "kjokken", "2026-12-10T12:00:00.000Z"), // in the window
];

const tasks: Task[] = [
  task("t1", "g1", "lyd", 2),
  task("t2", "g2", "lyd", 1), // gathering cancelled
  task("t3", "g3", "lyd", 1), // outside the window, but news counts
  task("t4", "g1", "lyd", 3, "cancelled"), // task cancelled
  task("t5", "g4", "kjokken", 1), // in the past
  task("t6", "g5", "kjokken", 3),
];

const assignments: Assignment[] = [
  assignment("a1", "t1", "nils", "pending", "2026-11-26T09:00:00.000Z"),
  assignment("a2", "t1", "mia", "confirmed", "2026-11-20T09:00:00.000Z", "2026-11-27T09:00:00.000Z"),
  assignment("a3", "t1", "kari", "confirmed", "2026-11-10T09:00:00.000Z"),
  assignment("a4", "t2", "lars", "declined", "2026-11-26T09:00:00.000Z", "2026-11-26T10:00:00.000Z"),
  assignment("a5", "t3", "mia", "withdrawn", "2026-11-10T09:00:00.000Z", "2026-11-28T09:00:00.000Z"),
  assignment("a6", "t4", "nils", "pending", "2026-11-29T09:00:00.000Z"),
  assignment("a7", "t5", "kari", "confirmed", "2026-11-01T09:00:00.000Z", "2026-11-20T09:00:00.000Z"),
  assignment("a8", "t6", "uten", "pending", "2026-11-10T09:00:00.000Z"),
];

const accounts: AccountRow[] = [
  account("lars@example.org", "2026-11-20T08:00:00.000Z", "2026-11-29T08:00:00.000Z"),
  account("kari@example.org", "2026-11-01T08:00:00.000Z"),
];

const input = (overrides: Partial<LeaderOverviewInput> = {}): LeaderOverviewInput => ({
  persons,
  groups,
  accounts,
  gatherings,
  tasks,
  assignments,
  now: NOW,
  weeks: 2,
  since: SINCE,
  ...overrides,
});

const rowOf = (overview: ReturnType<typeof leaderOverviewOf>, groupId: string) => overview.groups.find((row) => row.group.id === groupId);

describe("Ledere: innlogging", () => {
  test("den som har logget inn, den som aldri har, og den som ikke kan logge inn", () => {
    const overview = leaderOverviewOf(input());
    const lyd = rowOf(overview, "lyd")!;
    expect(lyd.leaders.find((row) => row.person.id === "lars")).toMatchObject({
      access: "signed-in",
      lastLoginAt: "2026-11-20T08:00:00.000Z",
      lastActiveAt: "2026-11-29T08:00:00.000Z",
    });
    expect(lyd.leaders.find((row) => row.person.id === "mia")).toMatchObject({ access: "never", lastLoginAt: null, lastActiveAt: null });
    const kjokken = rowOf(overview, "kjokken")!;
    expect(kjokken.leaders.find((row) => row.person.id === "uten")).toMatchObject({ access: "cannot", lastLoginAt: null, lastActiveAt: null });
  });

  test("sist brukt er den nyeste av innlogging og fornyelse, og er null når ingen er kjent", () => {
    const overview = leaderOverviewOf(input());
    const kari = rowOf(overview, "lyd")!.leaders.find((row) => row.person.id === "kari");
    expect(kari).toMatchObject({ access: "signed-in", lastActiveAt: "2026-11-01T08:00:00.000Z" });
  });
});

describe("Ledere: brukt siden et valgt tidspunkt", () => {
  test("sant når personen har brukt appen på eller etter tidspunktet, usant ellers, og null uten tidspunkt", () => {
    const overview = leaderOverviewOf(input());
    const lyd = rowOf(overview, "lyd")!.leaders;
    expect(lyd.find((row) => row.person.id === "lars")?.usedSince).toBe(true);
    expect(lyd.find((row) => row.person.id === "kari")?.usedSince).toBe(false);
    expect(lyd.find((row) => row.person.id === "mia")?.usedSince).toBe(false);

    const withoutTime = leaderOverviewOf(input({ since: null }));
    for (const row of withoutTime.groups) for (const leader of row.leaders) expect(leader.usedSince).toBeNull();
    expect(withoutTime.leadersUsedSince).toBeNull();
    for (const row of withoutTime.groups) expect(row.news).toBeNull();
  });

  test("antall ledere som har brukt appen siden tidspunktet, telt én gang per person", () => {
    const overview = leaderOverviewOf(input());
    expect(overview.leadersUsedSince).toBe(1);
  });
});

describe("Ledere: nestleder og ledere i flere grupper", () => {
  test("leder først, så nestleder, hver sortert på navn; den som står begge steder er leder", () => {
    const overview = leaderOverviewOf(input());
    const lyd = rowOf(overview, "lyd")!.leaders;
    expect(lyd.map((row) => [row.person.name, row.deputy])).toEqual([
      ["Kari", false],
      ["Lars", false],
      ["Mia", true],
    ]);
  });

  test("en som leder to grupper står i begge, men telles én gang i antallet ledere", () => {
    const overview = leaderOverviewOf(input());
    expect(rowOf(overview, "lyd")!.leaders.map((row) => row.person.id)).toContain("kari");
    expect(rowOf(overview, "kjokken")!.leaders.map((row) => row.person.id)).toContain("kari");
    // lars, kari, mia and uten (nestleder i kjøkken). Ghost finnes ikke i registeret.
    expect(overview.leaderCount).toBe(4);
  });

  test("ukjente id-er hoppes over, og en gruppe uten ledere og uten oppgaver vises ikke", () => {
    const overview = leaderOverviewOf(input());
    expect(overview.groups.map((row) => row.group.id)).toEqual(["kjokken", "lyd"]);
    expect(rowOf(overview, "kjokken")!.leaders.map((row) => row.person.id)).not.toContain("ghost");
  });
});

describe("Ledere: bemanning", () => {
  test("tellingen for lyd: en oppgave innen to uker, uten avlyste og avlyste oppgaver", () => {
    const staffing = rowOf(leaderOverviewOf(input()), "lyd")!.staffing;
    expect(staffing).toEqual({ tasks: 1, needed: 2, free: 0, asked: 1, saidYes: 1, placed: 1, refused: 0, persons: 2 });
  });

  test("tellingen for kjøkken: ledige plasser og oppgaver som ikke er avlyst, men den i fortiden telles ikke", () => {
    const staffing = rowOf(leaderOverviewOf(input()), "kjokken")!.staffing;
    expect(staffing).toEqual({ tasks: 1, needed: 3, free: 2, asked: 1, saidYes: 0, placed: 0, refused: 0, persons: 0 });
  });

  test("en oppgave akkurat to uker fram er utenfor tellingen, og en avlyst oppgave er ikke med", () => {
    const overview = leaderOverviewOf(input());
    expect(rowOf(overview, "lyd")!.staffing.tasks).toBe(1);
    // A cancelled gathering does not count, not even as a refused task
    expect(rowOf(overview, "lyd")!.staffing.refused).toBe(0);
  });

  test("oppgaver som ligger innenfor vinduet, teller med når de starter nå", () => {
    const overview = leaderOverviewOf(input({ now: Date.parse("2026-12-03T12:00:00.000Z"), weeks: 1 }));
    expect(rowOf(overview, "lyd")!.staffing.tasks).toBe(1);
  });
});

describe("Ledere: nytt siden tidspunktet", () => {
  test("nyheter teller alle oppgavene til gruppen, også de utenfor vinduet, og bare det som er endret etter tidspunktet", () => {
    const overview = leaderOverviewOf(input());
    // a1 pending (asked), a2 confirmed with response (yes), a5 withdrawn on the task outside the window (refused)
    expect(rowOf(overview, "lyd")!.news).toEqual({ asked: 1, yes: 1, refused: 1 });
    // a7 answered before the chosen time, and a8 was assigned before it
    expect(rowOf(overview, "kjokken")!.news).toEqual({ asked: 0, yes: 0, refused: 0 });
  });
});

describe("Ledere: plassering på siden", () => {
  test("gruppene sorteres på navn", () => {
    const overview = leaderOverviewOf(input());
    expect(overview.groups.map((row) => row.group.name)).toEqual(["Kjøkken", "Lyd"]);
  });
});

// Leaders and groups for the sorting and the sections. The names are made up.
const leaderRow = (name: string, deputy: boolean, active: boolean): LeaderRow => ({
  person: person(name.toLowerCase(), name),
  deputy,
  access: active ? "signed-in" : "never",
  lastLoginAt: null,
  lastActiveAt: null,
  usedSince: null,
});
const groupRowOf = (name: string, leaders: LeaderRow[]): LeaderGroupRow => ({
  group: { id: name.toLowerCase(), name, memberIds: [], leaderIds: [] },
  leaders,
  staffing: { tasks: 0, needed: 0, free: 0, asked: 0, saidYes: 0, placed: 0, refused: 0, persons: 0 },
  news: null,
});
const namesOf = (rows: LeaderGroupRow[]): string[] => rows.map((row) => row.group.name);

describe("Ledere: aktiv leder", () => {
  test("med tidspunkt gjelder brukt-siden, uten tidspunkt gjelder innlogging", () => {
    expect(isActiveLeader({ ...leaderRow("Lars", false, false), usedSince: true })).toBe(true);
    expect(isActiveLeader({ ...leaderRow("Lars", false, true), usedSince: false })).toBe(false);
    expect(isActiveLeader(leaderRow("Lars", false, true))).toBe(true);
    expect(isActiveLeader(leaderRow("Lars", false, false))).toBe(false);
  });
});

describe("Ledere: sortering", () => {
  // Lyd is led by Mia and deputised by Anne (Mia is sorted first even though Anne comes first alphabetically).
  // Kjøkken has only a deputy, Bål is led by Lars, Ole has nobody.
  const rows = [
    groupRowOf("Lyd", [leaderRow("Mia", false, true), leaderRow("Anne", true, true)]),
    groupRowOf("Kjøkken", [leaderRow("Anne", true, false)]),
    groupRowOf("Ole", []),
    groupRowOf("Bål", [leaderRow("Lars", false, true)]),
  ];

  test("sortering på gruppe gir gruppenavnene i alfabetisk rekkefølge", () => {
    expect(namesOf(sortGroupRows(rows, "group"))).toEqual(["Bål", "Kjøkken", "Lyd", "Ole"]);
  });

  test("sortering på leder bruker første leder, eller første nestleder når det ikke finnes leder, og rader uten noen kommer sist", () => {
    expect(namesOf(sortGroupRows(rows, "leader"))).toEqual(["Kjøkken", "Bål", "Lyd", "Ole"]);
  });

  test("ved lik leder avgjør gruppenavnet, og den gamle rekkefølgen endres ikke", () => {
    const sameLeader = [groupRowOf("Lyd", [leaderRow("Mia", false, true)]), groupRowOf("Bål", [leaderRow("Mia", false, true)])];
    expect(namesOf(sortGroupRows(sameLeader, "leader"))).toEqual(["Bål", "Lyd"]);
    expect(namesOf(sameLeader)).toEqual(["Lyd", "Bål"]);
    expect(sortGroupRows(sameLeader, "leader")).not.toBe(sameLeader);
  });

  test("flere ledere: den første ledere i listen gir sorteringen", () => {
    const several = [groupRowOf("Lyd", [leaderRow("Kari", false, true), leaderRow("Lars", false, true), leaderRow("Anne", true, true)]), groupRowOf("Bål", [leaderRow("Lars", false, true)])];
    expect(namesOf(sortGroupRows(several, "leader"))).toEqual(["Lyd", "Bål"]);
  });
});

describe("Ledere: seksjoner", () => {
  test("hver seksjon etter hvem som har vært inne", () => {
    expect(sectionOf(groupRowOf("A", [leaderRow("Lars", false, true), leaderRow("Anne", true, true)]))).toBe("both");
    expect(sectionOf(groupRowOf("A", [leaderRow("Lars", false, true), leaderRow("Anne", true, false)]))).toBe("one");
    expect(sectionOf(groupRowOf("A", [leaderRow("Lars", false, false), leaderRow("Anne", true, true)]))).toBe("one");
    expect(sectionOf(groupRowOf("A", [leaderRow("Lars", false, false), leaderRow("Anne", true, false)]))).toBe("none");
    expect(sectionOf(groupRowOf("A", [leaderRow("Lars", false, true)]))).toBe("noDeputy");
    expect(sectionOf(groupRowOf("A", [leaderRow("Anne", true, true)]))).toBe("noLeader");
    expect(sectionOf(groupRowOf("A", []))).toBe("noLeader");
  });

  test("flere ledere og nestledere: en av dem som er aktiv er nok", () => {
    const row = groupRowOf("A", [leaderRow("Kari", false, false), leaderRow("Lars", false, true), leaderRow("Mia", true, false), leaderRow("Nils", true, false)]);
    expect(sectionOf(row)).toBe("one");
  });

  test("seksjonene kommer i fast rekkefølge, tomme utelates, og radene beholder sin rekkefølge", () => {
    const sections = sectionsOf([
      groupRowOf("A", [leaderRow("Lars", false, false), leaderRow("Anne", true, false)]),
      groupRowOf("B", [leaderRow("Lars", false, true), leaderRow("Anne", true, true)]),
      groupRowOf("C", [leaderRow("Anne", true, true)]),
      groupRowOf("D", [leaderRow("Lars", false, true), leaderRow("Anne", true, false)]),
      groupRowOf("E", [leaderRow("Lars", false, true)]),
      groupRowOf("F", [leaderRow("Lars", false, false), leaderRow("Mia", false, true), leaderRow("Anne", true, true)]),
    ]);
    expect(sections.map((section) => [section.section, namesOf(section.rows)])).toEqual([
      ["both", ["B", "F"]],
      ["one", ["D"]],
      ["none", ["A"]],
      ["noDeputy", ["E"]],
      ["noLeader", ["C"]],
    ]);
  });

  test("ingen rader gir ingen seksjoner", () => {
    expect(sectionsOf([])).toEqual([]);
  });
});

describe("Gruppetype", () => {
  const kinds = [
    { id: "a", name: "A", leaderIds: [], memberIds: [] },
    { id: "b", name: "B", category: "husgruppe" as const, leaderIds: [], memberIds: [] },
    { id: "c", name: "C", category: "ledergruppe" as const, leaderIds: [], memberIds: [] },
  ];
  assert(categoryOf(kinds[0]) === "tjenestegruppe", "en gruppe uten type regnes som tjenestegruppe");
  assert(groupsOfCategory(kinds, "all").length === 3, "alle viser alle gruppene");
  assert(groupsOfCategory(kinds, "husgruppe").map((group) => group.id).join() === "b", "husgrupper viser bare husgruppene");
  assert(groupsOfCategory(kinds, "tjenestegruppe").map((group) => group.id).join() === "a", "gruppen uten type står under tjenestegrupper");
});
