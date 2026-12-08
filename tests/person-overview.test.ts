import { describe, expect, test } from "vitest";
import type { Assignment, Gathering, Group, Person, Task, VolunteerRole } from "../src/types";
import { ADDONS_RECORD } from "../src/utils/addons";
import {
  DEFAULT_LEADER_PERSON_OVERVIEW_SCOPE,
  parseLeaderPersonOverviewScope,
} from "../src/utils/personOverviewScope";
import {
  buildPersonOverview,
  filterAndSortPersonOverview,
  groupTasksByMonth,
} from "../src/utils/personOverview";

const NOW = new Date("2026-10-10T10:00:00.000Z").getTime();

const makePerson = (id: string, name: string): Pick<Person, "id" | "name"> => ({ id, name });

const makeGroup = (
  id: string,
  name: string,
  memberIds: string[],
  leaderIds: string[],
  deputyLeaderIds: string[] = []
): Group => ({
  id,
  name,
  memberIds,
  leaderIds,
  ...(deputyLeaderIds.length > 0 ? { deputyLeaderIds } : {}),
});

const makeGathering = (id: string, title: string, startsAt: string, groupId = "g-stab", extra: Partial<Gathering> = {}): Gathering => ({
  id,
  groupId,
  title,
  startsAt,
  visibility: "offentlig",
  ...extra,
});

const makeTask = (id: string, gatheringId: string, title: string, groupId?: string, extra: Partial<Task> = {}): Task => ({
  id,
  gatheringId,
  title,
  ...(groupId ? { groupId } : {}),
  status: "assigned",
  neededCount: 1,
  ...extra,
});

const makeAssignment = (
  id: string,
  taskId: string,
  personId: string,
  response: Assignment["response"],
  personName?: string
): Assignment => ({
  id,
  taskId,
  personId,
  response,
  ...(personName ? { personName } : {}),
});

const roles: Pick<VolunteerRole, "id" | "name">[] = [
  { id: "role-lyd", name: "Lydtekniker" },
  { id: "role-sang", name: "Forsanger" },
];

const groups: Group[] = [
  makeGroup("g-lovsang", "Lovsang", ["p-kari", "p-ole"], ["p-leder"]),
  makeGroup("g-lyd", "Lyd", ["p-kari", "p-per"], ["p-lydleder"], ["p-deputy"]),
  makeGroup("g-privat", "Stab", ["p-kari", "p-sara"], ["p-stab"]),
];

const persons: Pick<Person, "id" | "name">[] = [
  makePerson("p-kari", "Kari Hansen"),
  makePerson("p-ole", "Ole Berg"),
  makePerson("p-per", "Per Solberg"),
  makePerson("p-sara", "Sara Bakke"),
  makePerson("p-leder", "Linn Johansen"),
  makePerson("p-uten", "Anders Moen"),
];

describe("parseLeaderPersonOverviewScope", () => {
  test("returnerer all_groups bare når recordType er addons og feltet er all_groups", () => {
    expect(DEFAULT_LEADER_PERSON_OVERVIEW_SCOPE).toBe("own_group");
    expect(
      parseLeaderPersonOverviewScope({
        recordType: ADDONS_RECORD,
        leaderPersonOverviewScope: "all_groups",
      })
    ).toBe("all_groups");
  });

  test("faller trygt tilbake til own_group for alle andre verdier og former", () => {
    expect(parseLeaderPersonOverviewScope(null)).toBe("own_group");
    expect(parseLeaderPersonOverviewScope(undefined)).toBe("own_group");
    expect(parseLeaderPersonOverviewScope("all_groups")).toBe("own_group");
    expect(parseLeaderPersonOverviewScope(["all_groups"])).toBe("own_group");
    expect(parseLeaderPersonOverviewScope({ leaderPersonOverviewScope: "all_groups" })).toBe("own_group");
    expect(parseLeaderPersonOverviewScope({ recordType: "other", leaderPersonOverviewScope: "all_groups" })).toBe("own_group");
    expect(parseLeaderPersonOverviewScope({ recordType: ADDONS_RECORD, leaderPersonOverviewScope: "own_group" })).toBe("own_group");
    expect(parseLeaderPersonOverviewScope({ recordType: ADDONS_RECORD, leaderPersonOverviewScope: "third_option" })).toBe("own_group");
    expect(parseLeaderPersonOverviewScope({ recordType: ADDONS_RECORD, leaderPersonOverviewScope: true })).toBe("own_group");
  });
});

describe("buildPersonOverview", () => {
  const gatherings: Gathering[] = [
    makeGathering("e-past", "Gammel samling", "2026-10-09T10:00:00.000Z"),
    makeGathering("e-today-1", "Formiddagssamling", "2026-10-10T09:00:00.000Z"),
    makeGathering("e-today-2", "Kveldsmøte", "2026-10-10T17:00:00.000Z"),
    makeGathering("e-cancelled", "Avlyst samling", "2026-10-18T10:00:00.000Z", "g-stab", { cancelled: true }),
    makeGathering("e-nov", "Novembersamling", "2026-11-15T10:00:00.000Z"),
    makeGathering("e-far-4m", "Vintermøte", "2027-02-14T10:00:00.000Z"),
    makeGathering("e-far-10m", "Sensommersamling", "2027-08-22T10:00:00.000Z"),
  ];

  const tasks: Task[] = [
    makeTask("t-past", "e-past", "Lyd", "g-lyd"),
    makeTask("t-today-sang", "e-today-1", "Sang", "g-lovsang", { volunteerRoleId: "role-sang" }),
    makeTask("t-today-lyd", "e-today-2", "Lyd", "g-lyd", { volunteerRoleId: "role-lyd" }),
    makeTask("t-cancelled-gathering", "e-cancelled", "Sang", "g-lovsang"),
    makeTask("t-cancelled-task", "e-nov", "Avlyst oppgave", "g-lovsang", { status: "cancelled" }),
    makeTask("t-nov-lovsang", "e-nov", "Piano", "g-lovsang"),
    makeTask("t-nov-lyd", "e-nov", "Mikser", "g-lyd"),
    makeTask("t-nov-stab", "e-nov", "Vert", "g-privat"),
    makeTask("t-far-4m", "e-far-4m", "Møteleder", undefined),
    makeTask("t-far-10m", "e-far-10m", "Lyd", "g-lyd"),
  ];

  const assignments: Assignment[] = [
    makeAssignment("a-past", "t-past", "p-kari", "confirmed"),
    makeAssignment("a-kari-today-1", "t-today-sang", "p-kari", "confirmed"),
    makeAssignment("a-kari-today-2", "t-today-lyd", "p-kari", "pending"),
    makeAssignment("a-kari-cancelled-g", "t-cancelled-gathering", "p-kari", "confirmed"),
    makeAssignment("a-kari-cancelled-t", "t-cancelled-task", "p-kari", "confirmed"),
    makeAssignment("a-kari-far-4m", "t-far-4m", "p-kari", "confirmed"),
    makeAssignment("a-kari-far-10m", "t-far-10m", "p-kari", "pending"),
    makeAssignment("a-ole-nov", "t-nov-lovsang", "p-ole", "confirmed"),
    makeAssignment("a-ole-declined", "t-today-sang", "p-ole", "declined"),
    makeAssignment("a-per-withdrawn", "t-nov-lyd", "p-per", "withdrawn"),
    makeAssignment("a-sara-nov", "t-nov-stab", "p-sara", "confirmed"),
    makeAssignment("a-guest-nov", "t-nov-lovsang", "p-guest", "pending", "Gjest Frivillig"),
  ];

  test("tar med alle kommende samlinger uten 4-6 ukers grense, ekskluderer historiske, avlyste og avviste/trukne", () => {
    const result = buildPersonOverview({
      mode: "admin",
      scope: "own_group",
      viewerId: "p-admin",
      persons,
      groups,
      gatherings,
      tasks,
      assignments,
      volunteerRoles: roles,
      now: NOW,
    });

    expect(result.summary).toEqual({
      totalPersons: 7,
      personsWithTasks: 4,
      personsWithoutTasks: 3,
      personsWithSameDayConflicts: 1,
      totalUpcomingTasks: 7,
      totalConfirmed: 4,
      totalPending: 3,
    });

    const kari = result.entries.find((e) => e.personId === "p-kari");
    expect(kari).toBeDefined();
    expect(kari?.totalCount).toBe(4);
    expect(kari?.confirmedCount).toBe(2);
    expect(kari?.pendingCount).toBe(2);
    expect(kari?.sameDayConflictDates).toEqual(["2026-10-10"]);
    expect(kari?.tasks.map((t) => t.gatheringId)).toEqual(["e-today-1", "e-today-2", "e-far-4m", "e-far-10m"]);
    expect(kari?.tasks[0]).toMatchObject({
      roleName: "Forsanger",
      sameDayCount: 2,
      hasSameDayConflict: true,
      canManage: true,
    });
    expect(kari?.tasks[1]).toMatchObject({
      roleName: "Lydtekniker",
      sameDayCount: 2,
      hasSameDayConflict: true,
      canManage: true,
    });
    expect(kari?.tasks[2]).toMatchObject({
      roleName: "Møteleder",
      monthKey: "2027-02",
      monthLabel: "Februar 2027",
      sameDayCount: 1,
      hasSameDayConflict: false,
    });
    expect(kari?.tasks[3]).toMatchObject({
      monthKey: "2027-08",
      monthLabel: "August 2027",
    });

    const per = result.entries.find((e) => e.personId === "p-per");
    expect(per?.totalCount).toBe(0);
    expect(per?.nextStartsAt).toBeUndefined();

    const guest = result.entries.find((e) => e.personId === "p-guest");
    expect(guest?.name).toBe("Gjest Frivillig");
    expect(guest?.pendingCount).toBe(1);
  });

  test("gruppeleder i own_group ser bare egne grupper, medlemmer og oppgaver uten lekkasje fra private grupper", () => {
    const result = buildPersonOverview({
      mode: "leader",
      scope: "own_group",
      viewerId: "p-leder",
      persons,
      groups,
      gatherings,
      tasks,
      assignments,
      volunteerRoles: roles,
      now: NOW,
    });

    expect(result.ledGroupIds).toEqual(["g-lovsang"]);
    // p-kari, p-ole, p-leder are in g-lovsang; p-guest has a task in g-lovsang
    expect(result.entries.map((e) => e.personId)).toEqual(["p-guest", "p-kari", "p-leder", "p-ole"]);

    const kari = result.entries.find((e) => e.personId === "p-kari");
    expect(kari?.groupIds).toEqual(["g-lovsang"]);
    expect(kari?.groupNames).toEqual(["Lovsang"]);
    expect(kari?.tasks.map((t) => t.taskId)).toEqual(["t-today-sang"]);
    expect(kari?.sameDayConflictDates).toEqual([]);
    expect(kari?.tasks[0]?.canManage).toBe(true);

    // Sara and Per belong only to other groups and have no tasks in Lovsang
    expect(result.entries.find((e) => e.personId === "p-sara")).toBeUndefined();
    expect(result.entries.find((e) => e.personId === "p-per")).toBeUndefined();
  });

  test("gruppeleder i all_groups ser hele menigheten, med canManage=true bare for egne ledede grupper", () => {
    const result = buildPersonOverview({
      mode: "leader",
      scope: "all_groups",
      viewerId: "p-deputy",
      persons,
      groups,
      gatherings,
      tasks,
      assignments,
      volunteerRoles: roles,
      now: NOW,
    });

    expect(result.ledGroupIds).toEqual(["g-lyd"]);
    expect(result.entries.length).toBe(7);

    const kari = result.entries.find((e) => e.personId === "p-kari");
    expect(kari?.groupNames).toEqual(["Lovsang", "Lyd", "Stab"]);
    expect(kari?.tasks.map((t) => [t.taskId, t.canManage])).toEqual([
      ["t-today-sang", false],
      ["t-today-lyd", true],
      ["t-far-4m", false],
      ["t-far-10m", true],
    ]);

    const sara = result.entries.find((e) => e.personId === "p-sara");
    expect(sara?.tasks[0]?.canManage).toBe(false);
  });

  test("oppgave uten egen gruppe arver eierskap fra samlingens gruppe for gruppeleder", () => {
    const groupGathering = makeGathering("e-lovsang-intern", "Teamkveld", "2026-12-01T18:00:00.000Z", "g-lovsang");
    const ungroupedTask = makeTask("t-ungrouped", "e-lovsang-intern", "Andakt", undefined);
    const result = buildPersonOverview({
      mode: "leader",
      scope: "own_group",
      viewerId: "p-leder",
      persons,
      groups,
      gatherings: [groupGathering],
      tasks: [ungroupedTask],
      assignments: [makeAssignment("a-1", "t-ungrouped", "p-ole", "confirmed")],
      volunteerRoles: roles,
      now: NOW,
    });

    const ole = result.entries.find((e) => e.personId === "p-ole");
    expect(ole?.tasks).toHaveLength(1);
    expect(ole?.tasks[0]).toMatchObject({
      roleName: "Andakt",
      canManage: true,
    });
    expect(ole?.tasks[0]?.groupId).toBeUndefined();
  });
});

describe("groupTasksByMonth og filterAndSortPersonOverview", () => {
  const gatherings: Gathering[] = [
    makeGathering("e-1", "Oktobermøte", "2026-10-18T10:00:00.000Z"),
    makeGathering("e-1b", "Oktobermøte kveld", "2026-10-18T18:00:00.000Z"),
    makeGathering("e-2", "Oktoberkveld", "2026-10-25T17:00:00.000Z"),
    makeGathering("e-3", "Januarmøte", "2027-01-10T10:00:00.000Z"),
  ];
  const tasks: Task[] = [
    makeTask("t-1", "e-1", "Lyd", "g-lyd"),
    makeTask("t-1b", "e-1b", "Mikser", "g-lyd"),
    makeTask("t-2", "e-2", "Sang", "g-lovsang"),
    makeTask("t-3", "e-3", "Piano", "g-lovsang"),
    makeTask("t-4", "e-2", "Mikser", "g-lyd"),
  ];
  const assignments: Assignment[] = [
    makeAssignment("a-1", "t-1", "p-kari", "confirmed"),
    makeAssignment("a-1b", "t-1b", "p-kari", "confirmed"),
    makeAssignment("a-2", "t-2", "p-kari", "pending"),
    makeAssignment("a-3", "t-3", "p-kari", "confirmed"),
    makeAssignment("a-4", "t-4", "p-ole", "confirmed"),
  ];

  const overview = buildPersonOverview({
    mode: "admin",
    scope: "all_groups",
    viewerId: "p-admin",
    persons: [
      makePerson("p-kari", "Kari Hansen"),
      makePerson("p-ole", "Ole Berg"),
      makePerson("p-uten", "Anders Moen"),
    ],
    groups,
    gatherings,
    tasks,
    assignments,
    volunteerRoles: roles,
    now: NOW,
  });

  test("groupTasksByMonth grupperer kronologisk per måned", () => {
    const kari = overview.entries.find((e) => e.personId === "p-kari")!;
    const months = groupTasksByMonth(kari.tasks);
    expect(months.map((m) => [m.monthKey, m.monthLabel, m.tasks.map((t) => t.taskId)])).toEqual([
      ["2026-10", "Oktober", ["t-1", "t-1b", "t-2"]],
      ["2027-01", "Januar 2027", ["t-3"]],
    ]);
  });

  test("filterAndSortPersonOverview søker, filtrerer og sorterer riktig", () => {
    expect(
      filterAndSortPersonOverview(overview.entries, { query: "januar", filter: "all", sort: "name" }).map(
        (e) => e.personId
      )
    ).toEqual(["p-kari"]);

    expect(
      filterAndSortPersonOverview(overview.entries, { query: "lyd", filter: "all", sort: "name" }).map(
        (e) => e.personId
      )
    ).toEqual(["p-kari", "p-ole"]);

    expect(
      filterAndSortPersonOverview(overview.entries, { query: "", filter: "with_tasks", sort: "name" }).map(
        (e) => e.personId
      )
    ).toEqual(["p-kari", "p-ole"]);

    expect(
      filterAndSortPersonOverview(overview.entries, { query: "", filter: "no_tasks", sort: "name" }).map(
        (e) => e.personId
      )
    ).toEqual(["p-uten"]);

    expect(
      filterAndSortPersonOverview(overview.entries, { query: "", filter: "same_day", sort: "name" }).map(
        (e) => e.personId
      )
    ).toEqual(["p-kari"]);

    expect(
      filterAndSortPersonOverview(overview.entries, { query: "", filter: "pending", sort: "name" }).map(
        (e) => e.personId
      )
    ).toEqual(["p-kari"]);

    expect(
      filterAndSortPersonOverview(overview.entries, { query: "", filter: "all", sort: "most_tasks" }).map(
        (e) => e.personId
      )
    ).toEqual(["p-kari", "p-ole", "p-uten"]);

    expect(
      filterAndSortPersonOverview(overview.entries, { query: "", filter: "all", sort: "fewest_tasks" }).map(
        (e) => e.personId
      )
    ).toEqual(["p-uten", "p-ole", "p-kari"]);

    expect(
      filterAndSortPersonOverview(overview.entries, { query: "", filter: "all", sort: "next_task" }).map(
        (e) => e.personId
      )
    ).toEqual(["p-kari", "p-ole", "p-uten"]);
  });
});
