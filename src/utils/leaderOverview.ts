import type { Assignment, Gathering, Group, GroupCategory, Person, Task } from "../types";
import { lastActiveOf, overviewOf, type AccountRow } from "./accountOverview";
import { countSlots, currentAssignments, latestStamp } from "./staffing";

// The groups on the Aktivitet page: who leads or deputises each group, whether they can sign in and have used the app,
// and how the group's coming tasks are staffed. Pure functions, nothing is read or written here.
// Sign-in state comes from overviewOf (utils/accountOverview.ts), and staffing from utils/staffing.ts.

export type LeaderAccess = "signed-in" | "never" | "cannot";

export interface LeaderRow {
  person: Person;
  /** Deputy only (not also leader of this group) */
  deputy: boolean;
  access: LeaderAccess;
  lastLoginAt: string | null;
  /** lastActiveOf the person's account */
  lastActiveAt: string | null;
  /** null when no time is chosen; otherwise whether the person has used the app at or after it */
  usedSince: boolean | null;
}

export interface GroupStaffing {
  tasks: number; // counted tasks in the window
  needed: number;
  free: number;
  asked: number; // pending
  saidYes: number; // confirmed with respondedAt
  placed: number; // confirmed without respondedAt
  refused: number; // declined or withdrawn
  persons: number; // distinct personId among confirmed
}

export interface GroupNews {
  asked: number;
  yes: number;
  refused: number;
}

export interface LeaderGroupRow {
  group: Group;
  leaders: LeaderRow[];
  staffing: GroupStaffing;
  news: GroupNews | null;
}

export interface LeaderOverview {
  groups: LeaderGroupRow[];
  /** Distinct people who lead or deputise any group */
  leaderCount: number;
  /** Distinct leaders with usedSince true; null when no time is chosen */
  leadersUsedSince: number | null;
}

export interface LeaderOverviewInput {
  persons: readonly Person[];
  groups: readonly Group[];
  accounts: readonly AccountRow[];
  gatherings: readonly Gathering[];
  tasks: readonly Task[];
  assignments: readonly Assignment[];
  now: number; // epoch ms
  weeks: number; // how many weeks ahead the staffing counts
  since: string | null; // ISO time chosen by the admin
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Builds the view from the register, the groups, the accounts and the planning data. */
export function leaderOverviewOf(input: LeaderOverviewInput): LeaderOverview {
  const { persons, groups, accounts, gatherings, tasks, now, weeks, since } = input;
  const assignments = currentAssignments(input.assignments);
  const sinceMs = since === null ? NaN : Date.parse(since);
  const windowEnd = now + weeks * 7 * DAY_MS;

  const personById = new Map<string, Person>(persons.map((person): [string, Person] => [person.id, person]));
  const overview = overviewOf(persons, groups, accounts);
  const accountOfPerson = new Map<string, AccountRow>(overview.signedIn.map((row): [string, AccountRow] => [row.person.id, row.account]));
  const cannotSignIn = new Set<string>(overview.cannotSignIn.map((row) => row.person.id));
  const gatheringById = new Map<string, Gathering>(gatherings.map((gathering): [string, Gathering] => [gathering.id, gathering]));
  const assignmentsByTask = new Map<string, Assignment[]>();
  for (const assignment of assignments) assignmentsByTask.set(assignment.taskId, [...(assignmentsByTask.get(assignment.taskId) ?? []), assignment]);

  // A task counts for a group when it is the group's, not cancelled, and its gathering exists and is not cancelled
  const countedTasksOf = (group: Group): Task[] =>
    tasks.filter((task) => {
      if (task.groupId !== group.id || task.status === "cancelled") return false;
      const gathering = gatheringById.get(task.gatheringId);
      return gathering !== undefined && gathering.cancelled !== true;
    });

  const leaderRowFor = (person: Person, deputy: boolean): LeaderRow => {
    const account = accountOfPerson.get(person.id);
    const access: LeaderAccess = account ? "signed-in" : cannotSignIn.has(person.id) ? "cannot" : "never";
    const lastLoginAt = account ? account.lastLoginAt : null;
    const lastActiveAt = account ? lastActiveOf(account) : null;
    const usedSince = since === null ? null : lastActiveAt !== null && Date.parse(lastActiveAt) >= sinceMs;
    return { person, deputy, access, lastLoginAt, lastActiveAt, usedSince };
  };

  // Leaders first, then deputies, each sorted by name. Someone listed twice, or as both, is counted once.
  const leadersOf = (group: Group): LeaderRow[] => {
    const seen = new Set<string>();
    const rows: LeaderRow[] = [];
    const lists: [readonly string[], boolean][] = [
      [group.leaderIds, false],
      [group.deputyLeaderIds ?? [], true],
    ];
    for (const [ids, deputy] of lists) {
      const people = ids
        .flatMap((id): Person[] => {
          const person = personById.get(id);
          if (!person || seen.has(id)) return [];
          seen.add(id);
          return [person];
        })
        .sort((a, b) => a.name.localeCompare(b.name, "nb"));
      for (const person of people) rows.push(leaderRowFor(person, deputy));
    }
    return rows;
  };

  const staffingOf = (counted: Task[]): GroupStaffing => {
    const staffing: GroupStaffing = { tasks: 0, needed: 0, free: 0, asked: 0, saidYes: 0, placed: 0, refused: 0, persons: 0 };
    const confirmedPersons = new Set<string>();
    for (const task of counted) {
      const startsAt = Date.parse(gatheringById.get(task.gatheringId)?.startsAt ?? "");
      if (!(startsAt >= now && startsAt < windowEnd)) continue;
      const own = assignmentsByTask.get(task.id) ?? [];
      const slots = countSlots(task, own);
      staffing.tasks++;
      staffing.needed += slots.needed;
      staffing.free += slots.free;
      for (const assignment of own) {
        if (assignment.response === "pending") staffing.asked++;
        else if (assignment.response === "confirmed") {
          if (assignment.respondedAt) staffing.saidYes++;
          else staffing.placed++;
          confirmedPersons.add(assignment.personId);
        } else if (assignment.response === "declined" || assignment.response === "withdrawn") staffing.refused++;
      }
    }
    staffing.persons = confirmedPersons.size;
    return staffing;
  };

  // What has happened since the chosen time, over all the group's counted tasks, whatever their date
  const newsOf = (counted: Task[]): GroupNews | null => {
    if (since === null) return null;
    const news: GroupNews = { asked: 0, yes: 0, refused: 0 };
    for (const task of counted) {
      for (const assignment of assignmentsByTask.get(task.id) ?? []) {
        if (!(Date.parse(latestStamp(assignment)) >= sinceMs)) continue;
        if (assignment.response === "pending") news.asked++;
        else if (assignment.response === "confirmed") news.yes++;
        else if (assignment.response === "declined" || assignment.response === "withdrawn") news.refused++;
      }
    }
    return news;
  };

  const groupRows: LeaderGroupRow[] = [];
  for (const group of groups) {
    const leaders = leadersOf(group);
    const counted = countedTasksOf(group);
    const staffing = staffingOf(counted);
    if (leaders.length === 0 && staffing.tasks === 0) continue;
    groupRows.push({ group, leaders, staffing, news: newsOf(counted) });
  }
  groupRows.sort((a, b) => a.group.name.localeCompare(b.group.name, "nb"));

  // Distinct leaders across all groups, counted once each
  const leaderIds = new Set<string>();
  for (const group of groups) {
    for (const id of [...group.leaderIds, ...(group.deputyLeaderIds ?? [])]) {
      if (personById.has(id)) leaderIds.add(id);
    }
  }
  let leadersUsedSince: number | null = null;
  if (since !== null) {
    leadersUsedSince = 0;
    for (const id of leaderIds) {
      const person = personById.get(id);
      if (person && leaderRowFor(person, false).usedSince === true) leadersUsedSince++;
    }
  }

  return { groups: groupRows, leaderCount: leaderIds.size, leadersUsedSince };
}

export type CategoryFilter = "all" | GroupCategory;

/** The kind of group. A group saved without one is a service group, as the list of groups shows it. */
export const categoryOf = (group: Pick<Group, "category">): GroupCategory => group.category ?? "tjenestegruppe";

/** The groups of one kind, or all of them. */
export const groupsOfCategory = (groups: readonly Group[], filter: CategoryFilter): Group[] =>
  groups.filter((group) => filter === "all" || categoryOf(group) === filter);

export type LeaderSort = "group" | "leader";
export type ActiveSection = "both" | "one" | "none" | "noDeputy" | "noLeader";

const SECTION_ORDER: readonly ActiveSection[] = ["both", "one", "none", "noDeputy", "noLeader"];

/** With a chosen time: used the app since it. Without: has signed in at least once. */
export function isActiveLeader(leader: LeaderRow): boolean {
  return leader.usedSince ?? leader.access === "signed-in";
}

const byGroupName = (a: LeaderGroupRow, b: LeaderGroupRow): number => a.group.name.localeCompare(b.group.name, "nb");

/** The first non-deputy leader, or else the first deputy. Null when nobody is listed. */
const sortNameOf = (row: LeaderGroupRow): string | null => {
  const leader = row.leaders.find((candidate) => !candidate.deputy) ?? row.leaders[0];
  return leader ? leader.person.name : null;
};

/** A new array in the chosen order. Sorted on leaders, rows with nobody come last. */
export function sortGroupRows(rows: readonly LeaderGroupRow[], sort: LeaderSort): LeaderGroupRow[] {
  if (sort === "group") return [...rows].sort(byGroupName);
  return [...rows].sort((a, b) => {
    const nameA = sortNameOf(a);
    const nameB = sortNameOf(b);
    if (nameA === null || nameB === null) {
      if (nameA === nameB) return byGroupName(a, b);
      return nameA === null ? 1 : -1;
    }
    return nameA.localeCompare(nameB, "nb") || byGroupName(a, b);
  });
}

/** Which of the group's leaders and deputies have used the app. Leader means non-deputy. */
export function sectionOf(row: LeaderGroupRow): ActiveSection {
  const leaders = row.leaders.filter((leader) => !leader.deputy);
  const deputies = row.leaders.filter((leader) => leader.deputy);
  if (leaders.length === 0) return "noLeader";
  if (deputies.length === 0) return "noDeputy";
  const leaderActive = leaders.some(isActiveLeader);
  const deputyActive = deputies.some(isActiveLeader);
  if (leaderActive && deputyActive) return "both";
  if (leaderActive || deputyActive) return "one";
  return "none";
}

/** The rows split by section, in the order of SECTION_ORDER. Empty sections are left out; rows keep their order. */
export function sectionsOf(rows: readonly LeaderGroupRow[]): { section: ActiveSection; rows: LeaderGroupRow[] }[] {
  const buckets = new Map<ActiveSection, LeaderGroupRow[]>();
  for (const row of rows) {
    const section = sectionOf(row);
    buckets.set(section, [...(buckets.get(section) ?? []), row]);
  }
  return SECTION_ORDER.flatMap((section) => {
    const sectionRows = buckets.get(section);
    return sectionRows ? [{ section, rows: sectionRows }] : [];
  });
}
