import type { Assignment, Gathering, Group, Task } from "../types";
import { calendarKindOf } from "./adminCalendar";
import { calculateTaskStaffingStatus, getStaffingStatus } from "./staffing";

// The church services in the panel beside «Program»: which ones, how many of the past ones, and how
// each stands. Pure; the panel only draws what this gives.

/** How a service stands, in the words of the Kalender list. */
export type WorshipStanding = "ingen-oppgaver" | "dekket" | "venter" | "mangler";

export interface WorshipPanelItem {
  gathering: Gathering;
  standing: WorshipStanding;
  /** The places still missing. Only said for «mangler». */
  missing: number;
}

const startOf = (g: Gathering) => new Date(g.startsAt).getTime();

/** Every church service, whatever its series, by start. */
export function worshipServices(gatherings: Gathering[], groups: Pick<Group, "id" | "category">[]): Gathering[] {
  const groupById = new Map(groups.map((g) => [g.id, g]));
  return gatherings
    .filter((g) => calendarKindOf(g, groupById.get(g.groupId)) === "gudstjenester")
    .sort((a, b) => startOf(a) - startOf(b) || a.id.localeCompare(b.id));
}

/**
 * The services the panel lists: the last few that are past, then every one to come. The one the
 * reader has open is always in it, also when it is further back.
 */
export function panelWindow(services: Gathering[], now: Date, currentId?: string, pastCount = 2): Gathering[] {
  const firstUpcoming = services.findIndex((g) => startOf(g) >= now.getTime());
  const from = firstUpcoming < 0 ? Math.max(0, services.length - pastCount) : Math.max(0, firstUpcoming - pastCount);
  const currentIndex = currentId ? services.findIndex((g) => g.id === currentId) : -1;
  return services.slice(currentIndex >= 0 ? Math.min(from, currentIndex) : from);
}

/** How one service stands, from its tasks and who is set up on them. */
export function standingOf(gatheringTasks: Task[], assignments: Assignment[]): { standing: WorshipStanding; missing: number } {
  if (gatheringTasks.length === 0) return { standing: "ingen-oppgaver", missing: 0 };
  const status = getStaffingStatus(gatheringTasks, assignments);
  let missing = 0;
  for (const task of gatheringTasks) {
    const taskStaffing = calculateTaskStaffingStatus(
      task,
      assignments.filter((a) => a.taskId === task.id)
    );
    if (!taskStaffing.isFullyCovered) missing += taskStaffing.missingCount;
  }
  if (status.color === "green") return { standing: "dekket", missing: 0 };
  if (status.color === "yellow") return { standing: "venter", missing: 0 };
  return { standing: "mangler", missing };
}

/** The panel's rows: the services in the window, each with how it stands. */
export function worshipPanelItems(
  gatherings: Gathering[],
  groups: Pick<Group, "id" | "category">[],
  tasks: Task[],
  assignments: Assignment[],
  now: Date,
  currentId?: string
): WorshipPanelItem[] {
  const tasksByGathering = new Map<string, Task[]>();
  for (const task of tasks) {
    if (!task.gatheringId) continue;
    const list = tasksByGathering.get(task.gatheringId);
    if (list) list.push(task);
    else tasksByGathering.set(task.gatheringId, [task]);
  }
  return panelWindow(worshipServices(gatherings, groups), now, currentId).map((gathering) => ({
    gathering,
    ...standingOf(tasksByGathering.get(gathering.id) ?? [], assignments),
  }));
}
