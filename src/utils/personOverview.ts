import { isInGroup, leadsGroup } from "./groups";
import { todayInNorway } from "./birthDate";
import { formatMonthHeading, monthKeyOf, parseIsoToDateAndTime } from "./dates";
import type { Assignment, Gathering, Group, Person, Task, VolunteerRole } from "../types";
import type { LeaderPersonOverviewScope } from "./personOverviewScope";

export interface PersonOverviewTask {
  assignmentId: string;
  taskId: string;
  gatheringId: string;
  gatheringTitle: string;
  startsAt: string;
  dateKey: string;
  timeText: string;
  monthKey: string;
  monthLabel: string;
  roleName: string;
  groupId?: string;
  groupName?: string;
  response: "confirmed" | "pending";
  sameDayCount: number;
  hasSameDayConflict: boolean;
  canManage: boolean;
}

export interface PersonOverviewEntry {
  personId: string;
  name: string;
  groupIds: string[];
  groupNames: string[];
  tasks: PersonOverviewTask[];
  totalCount: number;
  confirmedCount: number;
  pendingCount: number;
  sameDayConflictDates: string[];
  nextStartsAt?: string;
}

export interface PersonOverviewSummary {
  totalPersons: number;
  personsWithTasks: number;
  personsWithoutTasks: number;
  personsWithSameDayConflicts: number;
  totalUpcomingTasks: number;
  totalConfirmed: number;
  totalPending: number;
}

export type PersonOverviewFilter = "all" | "with_tasks" | "no_tasks" | "same_day" | "pending";
export type PersonOverviewSort = "name" | "most_tasks" | "fewest_tasks" | "next_task";

export interface PersonOverviewMonthGroup {
  monthKey: string;
  monthLabel: string;
  tasks: PersonOverviewTask[];
}

export interface BuildPersonOverviewInput {
  mode: "admin" | "leader";
  scope: LeaderPersonOverviewScope;
  viewerId: string;
  persons: readonly Pick<Person, "id" | "name">[];
  groups: readonly Group[];
  gatherings: readonly Gathering[];
  tasks: readonly Task[];
  assignments: readonly Assignment[];
  volunteerRoles: readonly Pick<VolunteerRole, "id" | "name">[];
  now?: number;
}

export interface PersonOverviewResult {
  entries: PersonOverviewEntry[];
  summary: PersonOverviewSummary;
  ledGroupIds: string[];
}

export interface FilterAndSortPersonOverviewOptions {
  query?: string;
  filter?: PersonOverviewFilter;
  sort?: PersonOverviewSort;
}

function compareEntriesByName(a: PersonOverviewEntry, b: PersonOverviewEntry): number {
  return a.name.localeCompare(b.name, "nb") || a.personId.localeCompare(b.personId);
}

function compareTasksChronologically(a: PersonOverviewTask, b: PersonOverviewTask): number {
  const timeDiff = new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
  if (timeDiff !== 0) return timeDiff;
  const roleDiff = a.roleName.localeCompare(b.roleName, "nb");
  if (roleDiff !== 0) return roleDiff;
  return a.taskId.localeCompare(b.taskId);
}

function matchesQuery(entry: PersonOverviewEntry, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  if (entry.name.toLowerCase().includes(normalizedQuery)) return true;
  if (entry.groupNames.some((groupName) => groupName.toLowerCase().includes(normalizedQuery))) return true;
  return entry.tasks.some(
    (task) =>
      task.roleName.toLowerCase().includes(normalizedQuery) ||
      task.gatheringTitle.toLowerCase().includes(normalizedQuery) ||
      (task.groupName?.toLowerCase().includes(normalizedQuery) ?? false)
  );
}

function matchesFilter(entry: PersonOverviewEntry, filter: PersonOverviewFilter): boolean {
  switch (filter) {
    case "with_tasks":
      return entry.totalCount > 0;
    case "no_tasks":
      return entry.totalCount === 0;
    case "same_day":
      return entry.sameDayConflictDates.length > 0;
    case "pending":
      return entry.pendingCount > 0;
    case "all":
      return true;
  }
}

/**
 * Builds a person-centered overview of all upcoming active volunteer tasks
 * across the entire future schedule (no fixed week cap), scoped by viewer role.
 */
export function buildPersonOverview(input: BuildPersonOverviewInput): PersonOverviewResult {
  const nowDate = new Date(input.now ?? Date.now());
  const todayKey = todayInNorway(nowDate);

  const ledGroupIds = input.groups.filter((g) => leadsGroup(g, input.viewerId)).map((g) => g.id);
  const ledGroupSet = new Set(ledGroupIds);
  const ownGroupOnly = input.mode === "leader" && input.scope === "own_group";

  const groupById = new Map<string, Group>(input.groups.map((g) => [g.id, g]));
  const roleNameById = new Map<string, string>(input.volunteerRoles.map((r) => [r.id, r.name]));
  const personById = new Map<string, Pick<Person, "id" | "name">>(input.persons.map((p) => [p.id, p]));

  const upcomingGatheringById = new Map<string, { gathering: Gathering; dateKey: string; timeText: string }>();
  for (const gathering of input.gatherings) {
    if (gathering.cancelled === true) continue;
    const { date, time } = parseIsoToDateAndTime(gathering.startsAt);
    if (!date || date < todayKey) continue;
    upcomingGatheringById.set(gathering.id, { gathering, dateKey: date, timeText: time });
  }

  const taskOwnedByLedGroup = (task: Task, gathering: Gathering): boolean =>
    Boolean(task.groupId ? ledGroupSet.has(task.groupId) : ledGroupSet.has(gathering.groupId));

  const activeTaskById = new Map<string, Task>();
  for (const task of input.tasks) {
    if (task.status === "cancelled") continue;
    const gatheringInfo = upcomingGatheringById.get(task.gatheringId);
    if (!gatheringInfo) continue;
    if (ownGroupOnly && !taskOwnedByLedGroup(task, gatheringInfo.gathering)) continue;
    activeTaskById.set(task.id, task);
  }

  const tasksByPersonId = new Map<string, PersonOverviewTask[]>();
  const fallbackNameByPersonId = new Map<string, string>();

  for (const assignment of input.assignments) {
    if (assignment.response !== "confirmed" && assignment.response !== "pending") continue;
    const task = activeTaskById.get(assignment.taskId);
    if (!task) continue;
    const gatheringInfo = upcomingGatheringById.get(task.gatheringId);
    if (!gatheringInfo) continue;

    const { gathering, dateKey, timeText } = gatheringInfo;
    const monthKey = monthKeyOf(gathering.startsAt);
    const monthLabel = formatMonthHeading(monthKey, nowDate);
    const roleName = (task.volunteerRoleId && roleNameById.get(task.volunteerRoleId)) || task.title;
    const groupId = task.groupId || undefined;
    const groupName = groupId ? groupById.get(groupId)?.name : undefined;
    const canManage = input.mode === "admin" || taskOwnedByLedGroup(task, gathering);

    const overviewTask: PersonOverviewTask = {
      assignmentId: assignment.id,
      taskId: task.id,
      gatheringId: gathering.id,
      gatheringTitle: gathering.title,
      startsAt: gathering.startsAt,
      dateKey,
      timeText,
      monthKey,
      monthLabel,
      roleName,
      ...(groupId ? { groupId } : {}),
      ...(groupName ? { groupName } : {}),
      response: assignment.response,
      sameDayCount: 1,
      hasSameDayConflict: false,
      canManage,
    };

    const existing = tasksByPersonId.get(assignment.personId);
    if (existing) {
      existing.push(overviewTask);
    } else {
      tasksByPersonId.set(assignment.personId, [overviewTask]);
    }

    if (assignment.personName && !fallbackNameByPersonId.has(assignment.personId)) {
      fallbackNameByPersonId.set(assignment.personId, assignment.personName);
    }
  }

  const visibleGroups = ownGroupOnly ? input.groups.filter((g) => ledGroupSet.has(g.id)) : input.groups;

  const includedPersonIds = new Set<string>();
  if (ownGroupOnly) {
    for (const person of input.persons) {
      if (visibleGroups.some((group) => isInGroup(group, person.id))) {
        includedPersonIds.add(person.id);
      }
    }
  } else {
    for (const person of input.persons) {
      includedPersonIds.add(person.id);
    }
  }
  for (const personId of tasksByPersonId.keys()) {
    includedPersonIds.add(personId);
  }

  const entries: PersonOverviewEntry[] = [];
  let personsWithTasks = 0;
  let personsWithoutTasks = 0;
  let personsWithSameDayConflicts = 0;
  let totalUpcomingTasks = 0;
  let totalConfirmed = 0;
  let totalPending = 0;

  for (const personId of includedPersonIds) {
    const person = personById.get(personId);
    const name = person?.name || fallbackNameByPersonId.get(personId) || personId;

    const personGroups = visibleGroups.filter((group) => isInGroup(group, personId));
    const groupIds = personGroups.map((group) => group.id);
    const groupNames = personGroups.map((group) => group.name);

    const rawTasks = tasksByPersonId.get(personId) ?? [];
    const dateCounts = new Map<string, number>();
    for (const task of rawTasks) {
      dateCounts.set(task.dateKey, (dateCounts.get(task.dateKey) ?? 0) + 1);
    }

    const tasks = rawTasks
      .map((task) => {
        const sameDayCount = dateCounts.get(task.dateKey) ?? 1;
        return {
          ...task,
          sameDayCount,
          hasSameDayConflict: sameDayCount > 1,
        };
      })
      .sort(compareTasksChronologically);

    const sameDayConflictDates = Array.from(dateCounts.entries())
      .filter(([, count]) => count > 1)
      .map(([dateKey]) => dateKey)
      .sort();

    const confirmedCount = tasks.filter((task) => task.response === "confirmed").length;
    const pendingCount = tasks.filter((task) => task.response === "pending").length;
    const totalCount = tasks.length;
    const nextStartsAt = tasks[0]?.startsAt;

    if (totalCount > 0) {
      personsWithTasks += 1;
    } else {
      personsWithoutTasks += 1;
    }
    if (sameDayConflictDates.length > 0) {
      personsWithSameDayConflicts += 1;
    }
    totalUpcomingTasks += totalCount;
    totalConfirmed += confirmedCount;
    totalPending += pendingCount;

    entries.push({
      personId,
      name,
      groupIds,
      groupNames,
      tasks,
      totalCount,
      confirmedCount,
      pendingCount,
      sameDayConflictDates,
      ...(nextStartsAt ? { nextStartsAt } : {}),
    });
  }

  entries.sort(compareEntriesByName);

  return {
    entries,
    summary: {
      totalPersons: entries.length,
      personsWithTasks,
      personsWithoutTasks,
      personsWithSameDayConflicts,
      totalUpcomingTasks,
      totalConfirmed,
      totalPending,
    },
    ledGroupIds,
  };
}

/** Filters and sorts person overview entries without mutating the input array. */
export function filterAndSortPersonOverview(
  entries: readonly PersonOverviewEntry[],
  options: FilterAndSortPersonOverviewOptions
): PersonOverviewEntry[] {
  const normalizedQuery = (options.query ?? "").trim().toLowerCase();
  const filter = options.filter ?? "all";
  const sort = options.sort ?? "name";

  const filtered = entries.filter((entry) => matchesQuery(entry, normalizedQuery) && matchesFilter(entry, filter));

  return [...filtered].sort((a, b) => {
    switch (sort) {
      case "most_tasks":
        return b.totalCount - a.totalCount || compareEntriesByName(a, b);
      case "fewest_tasks":
        return a.totalCount - b.totalCount || compareEntriesByName(a, b);
      case "next_task": {
        if (a.nextStartsAt && b.nextStartsAt) {
          const diff = new Date(a.nextStartsAt).getTime() - new Date(b.nextStartsAt).getTime();
          if (diff !== 0) return diff;
          return compareEntriesByName(a, b);
        }
        if (a.nextStartsAt) return -1;
        if (b.nextStartsAt) return 1;
        return compareEntriesByName(a, b);
      }
      case "name":
        return compareEntriesByName(a, b);
    }
  });
}

/** Groups a chronologically ordered task list into month buckets preserving task order. */
export function groupTasksByMonth(tasks: readonly PersonOverviewTask[]): PersonOverviewMonthGroup[] {
  const groups: PersonOverviewMonthGroup[] = [];
  const byMonthKey = new Map<string, PersonOverviewMonthGroup>();

  for (const task of tasks) {
    let group = byMonthKey.get(task.monthKey);
    if (!group) {
      group = {
        monthKey: task.monthKey,
        monthLabel: task.monthLabel,
        tasks: [],
      };
      byMonthKey.set(task.monthKey, group);
      groups.push(group);
    }
    group.tasks.push(task);
  }

  return groups;
}
