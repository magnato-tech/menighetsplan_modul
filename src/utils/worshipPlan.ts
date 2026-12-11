import type { Assignment, Gathering, Task, VolunteerRole } from "../types";
import { leadsGroup, type GroupRoles } from "./groups";
import { isOpenCommunityGathering } from "./gatherings";
import { countSlots } from "./staffing";

// Who does what at the congregation's next events («Program» on Min side), as it is shown to everyone
// in the register: worship services and the other events meant for the whole congregation.
// Only those who have accepted are named, the same rule as the run sheet («Kjøreplan»).

const startOf = (g: Pick<Gathering, "startsAt">) => new Date(g.startsAt).getTime();
const NOT_IN_PROGRAMME = Number.MAX_SAFE_INTEGER;

/** Whether an event is shown under Program: open to all, not a group's own meeting, and not taken out of it. */
export function isInProgramme(g: Pick<Partial<Gathering>, "type" | "visibility" | "isPublic" | "inProgramme">): boolean {
  return isOpenCommunityGathering(g) && g.inProgramme !== false;
}

/**
 * The programme ahead: every event meant for the whole congregation (open to all, not a group's own
 * meeting), worship service or not, unless it is taken out of the programme. Not cancelled, nearest
 * first, at most `limit`.
 */
export function upcomingProgramme<T extends Gathering>(gatherings: readonly T[], now: number, limit: number): T[] {
  return gatherings
    .filter((g) => isInProgramme(g) && !g.cancelled && startOf(g) >= now)
    .sort((a, b) => startOf(a) - startOf(b))
    .slice(0, Math.max(0, limit));
}

export interface WorshipPlanPerson {
  personId: string;
  name: string;
  isMe: boolean;
}

export interface WorshipPlanRow {
  taskId: string;
  /** The name of the volunteer role, or the task's own title when it has no role. */
  role: string;
  /** Those who have accepted, in the order they were assigned. Empty when nobody has. */
  people: WorshipPlanPerson[];
  /** The reader is on the task, as accepted. */
  isMine: boolean;
}

export interface WorshipPlanInput {
  gathering: Gathering;
  tasks: readonly Task[];
  assignments: readonly Assignment[];
  volunteerRoles: readonly VolunteerRole[];
  personName: (personId: string) => string | undefined;
  me: string;
}

/**
 * One row per task of a service, in the order of the programme when a programme item is linked to
 * the task, and otherwise in the order the tasks are stored. A cancelled task is left out, and a
 * person whose name is not known is left out too: an id is never shown.
 */
export function worshipPlanRows(input: WorshipPlanInput): WorshipPlanRow[] {
  const { gathering, tasks, assignments, volunteerRoles, personName, me } = input;
  const roles = new Map(volunteerRoles.map((role) => [role.id, role.name]));
  const programmeIndex = new Map<string, number>();
  (gathering.programSchedule ?? []).forEach((item, index) => {
    if (item.taskId && !programmeIndex.has(item.taskId)) programmeIndex.set(item.taskId, index);
  });

  const shown = tasks
    .filter((task) => task.gatheringId === gathering.id && task.status !== "cancelled")
    // Tasks without a programme item go last, in the order they are stored
    .sort((a, b) => (programmeIndex.get(a.id) ?? NOT_IN_PROGRAMME) - (programmeIndex.get(b.id) ?? NOT_IN_PROGRAMME));

  return shown.map((task) => {
    const people: WorshipPlanPerson[] = [];
    for (const assignment of assignments) {
      if (assignment.taskId !== task.id || assignment.response !== "confirmed") continue;
      const name = personName(assignment.personId) ?? assignment.personName;
      if (!name) continue;
      people.push({ personId: assignment.personId, name, isMe: assignment.personId === me });
    }
    const role = (task.volunteerRoleId && roles.get(task.volunteerRoleId)) || task.title;
    return { taskId: task.id, role, people, isMine: people.some((person) => person.isMe) };
  });
}

export interface WorshipServiceActionsInput {
  gathering: Pick<Gathering, "id" | "groupId">;
  tasks: readonly Task[];
  /** The groups the reader can see. The ones the service uses are looked up here. */
  groups: readonly (GroupRoles & { id: string })[];
  personId: string;
  isAdmin: boolean;
  /** The reader is on a task at this service, as accepted. */
  hasTaskThatDay: boolean;
}

export interface WorshipServiceActions {
  /** «Kjøreplan»: for those on a task that day, leaders of the service's groups, and admins. */
  runSheet: boolean;
  /** Where «Planlegg» goes, or null when the reader may not plan the service. */
  planningPath: string | null;
}

/**
 * What the reader may open from a service on Min side. The service's groups are its own group and
 * the group of each live task on it. Leading a group counts for a deputy leader too.
 */
export function worshipServiceActions(input: WorshipServiceActionsInput): WorshipServiceActions {
  const { gathering, tasks, groups, personId, isAdmin, hasTaskThatDay } = input;
  const groupIds = new Set<string>([gathering.groupId]);
  for (const task of tasks) {
    if (task.gatheringId === gathering.id && task.status !== "cancelled" && task.groupId) groupIds.add(task.groupId);
  }
  const leads = groups.some((group) => groupIds.has(group.id) && leadsGroup(group, personId));
  const planningPath = isAdmin
    ? `/admin/samling/${gathering.id}?fra=kjoreplan`
    : leads
    ? `/leder/samling/${gathering.id}?fra=kjoreplan`
    : null;
  return { runSheet: hasTaskThatDay || leads || isAdmin, planningPath };
}

export const WORSHIP_ROLE_GROUPS: Record<string, readonly string[]> = {
  Program: ["Møteleder", "Taler", "Lovsang", "Barnekirke", "Forbønn"],
  Teknikk: ["Lyd", "Rigging", "Bilde"],
  Praktisk: ["Møtevert", "Kjøkken", "Pynting", "Baking"],
};

export const WORSHIP_OTHER_GROUP = "Annet";

const worshipRoleKey = (role: string) => role.trim().toLocaleLowerCase("nb");

/** Groups worship roles under Program, Teknikk, Praktisk, and Annet, omitting empty sections. */
export function groupByWorshipSection<T>(
  items: readonly T[],
  roleOf: (item: T) => string
): { title: string; items: T[] }[] {
  const listed = new Set(Object.values(WORSHIP_ROLE_GROUPS).flat().map(worshipRoleKey));
  const sections = Object.entries(WORSHIP_ROLE_GROUPS).map(([title, roles]) => ({
    title,
    items: roles.flatMap((role) => items.filter((item) => worshipRoleKey(roleOf(item)) === worshipRoleKey(role))),
  }));
  sections.push({
    title: WORSHIP_OTHER_GROUP,
    items: items.filter((item) => !listed.has(worshipRoleKey(roleOf(item)))),
  });
  return sections.filter((section) => section.items.length > 0);
}

export interface GatheringMultiTaskPerson {
  personId: string;
  name: string;
  count: number;
  roles: string[];
}

export interface GatheringMultiTasksResult {
  countOf: Map<string, number>;
  rolesOf: Map<string, string[]>;
  multiPeople: GatheringMultiTaskPerson[];
}

/**
 * Counts how many distinct live tasks each person holds on one gathering,
 * returning per-person counts, role names, and everyone with 2+ tasks.
 */
export function gatheringMultiTasks(
  tasks: readonly Task[],
  assignments: readonly Assignment[],
  volunteerRoles: readonly VolunteerRole[],
  resolveName: (personId: string) => string | undefined,
  options: { confirmedOnly?: boolean } = {}
): GatheringMultiTasksResult {
  const roleNameById = new Map(volunteerRoles.map((r) => [r.id, r.name]));
  const taskById = new Map<string, { role: string }>();
  for (const task of tasks) {
    if (task.status === "cancelled") continue;
    const role = (task.volunteerRoleId && roleNameById.get(task.volunteerRoleId)) || task.title;
    taskById.set(task.id, { role });
  }

  const seenTasks = new Map<string, Set<string>>();
  const rolesByPerson = new Map<string, string[]>();
  const nameByPerson = new Map<string, string>();

  for (const assignment of assignments) {
    const taskInfo = taskById.get(assignment.taskId);
    if (!taskInfo) continue;
    const isActive = options.confirmedOnly
      ? assignment.response === "confirmed"
      : assignment.response === "confirmed" || assignment.response === "pending";
    if (!isActive) continue;

    const taskSet = seenTasks.get(assignment.personId) ?? new Set<string>();
    if (taskSet.has(assignment.taskId)) continue;
    taskSet.add(assignment.taskId);
    seenTasks.set(assignment.personId, taskSet);

    const list = rolesByPerson.get(assignment.personId) ?? [];
    list.push(taskInfo.role);
    rolesByPerson.set(assignment.personId, list);

    if (!nameByPerson.has(assignment.personId)) {
      const resolved = resolveName(assignment.personId) ?? assignment.personName;
      if (resolved) nameByPerson.set(assignment.personId, resolved);
    }
  }

  const countOf = new Map<string, number>();
  const multiPeople: GatheringMultiTaskPerson[] = [];

  for (const [personId, taskSet] of seenTasks) {
    const count = taskSet.size;
    countOf.set(personId, count);
    if (count >= 2) {
      multiPeople.push({
        personId,
        name: nameByPerson.get(personId) ?? "Ukjent",
        count,
        roles: rolesByPerson.get(personId) ?? [],
      });
    }
  }

  multiPeople.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "nb"));

  return { countOf, rolesOf: rolesByPerson, multiPeople };
}

/**
 * Red staffing indicator for a worship service: true only when the group leader
 * has at least one non-cancelled task in a group they lead that has an unfilled slot
 * or an acute/active withdrawal (withdrawn assignment while confirmed < needed).
 */
export function worshipLeaderNeedsAttention(
  gathering: Pick<Gathering, "id" | "cancelled">,
  tasks: readonly Task[],
  assignments: readonly Assignment[],
  ledGroupIds: ReadonlySet<string>
): boolean {
  if (gathering.cancelled || ledGroupIds.size === 0) return false;
  for (const task of tasks) {
    if (task.gatheringId !== gathering.id || task.status === "cancelled") continue;
    if (!task.groupId || !ledGroupIds.has(task.groupId)) continue;
    const taskAssignments = assignments.filter((a) => a.taskId === task.id);
    if (taskAssignments.length === 0 && (task.status === "confirmed" || task.status === "assigned")) {
      continue;
    }
    const { needed, confirmed, free } = countSlots(task, taskAssignments);
    const hasWithdrawn = taskAssignments.some((a) => a.response === "withdrawn");
    if (free > 0 || (hasWithdrawn && confirmed < needed)) return true;
  }
  return false;
}
