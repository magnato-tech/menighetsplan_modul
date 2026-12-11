import type { Assignment, Task } from "../types";
import { nameStartsWith } from "./roleStaffing";
import { holdsSlot } from "./staffing";

// A guest on a task: someone who is not in the register, such as a speaker from another church at a
// joint service. Only the name is stored, on the assignment itself (`guest: true`), and the guest is
// always confirmed: a guest has no Min side to answer on. A guest is not a volunteer, so the
// analysis board does not count one.

/** An assignment that holds a name typed in, not a person in the register. */
export function isGuestAssignment(assignment: Pick<Assignment, "guest">): boolean {
  return assignment.guest === true;
}

/** The name as it is stored: spaces tidied. Null when there is too little to be a name. */
export function guestNameOf(typed: string): string | null {
  const name = typed.trim().replace(/\s+/g, " ");
  return name.length >= 2 ? name : null;
}

const sameName = (a: string, b: string) => a.toLocaleLowerCase("nb") === b.toLocaleLowerCase("nb");

/**
 * Guests who have stood on the same role before (same role in the role list, or the same title when
 * the task has none), newest first, each name once: offered again when their name is typed. Those
 * already on this task are left out.
 */
export function pastGuestNames(
  assignments: readonly Pick<Assignment, "taskId" | "guest" | "personName" | "response" | "assignedAt">[],
  tasks: readonly Pick<Task, "id" | "title" | "volunteerRoleId">[],
  taskId: string,
  typed: string
): string[] {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return [];
  const title = task.title.trim();
  const sameRole = (t: Pick<Task, "title" | "volunteerRoleId">) =>
    task.volunteerRoleId ? t.volunteerRoleId === task.volunteerRoleId : sameName(t.title.trim(), title);
  const roleTasks = new Set(tasks.filter(sameRole).map((t) => t.id));
  const guests = assignments.filter((a) => isGuestAssignment(a) && a.personName);
  const onThisTask = guests.filter((a) => a.taskId === taskId && holdsSlot(a)).map((a) => a.personName!);
  const names: string[] = [];
  for (const a of [...guests].sort((x, y) => (y.assignedAt ?? "").localeCompare(x.assignedAt ?? ""))) {
    const name = a.personName!;
    if (!roleTasks.has(a.taskId) || !nameStartsWith(name, typed)) continue;
    if (names.some((n) => sameName(n, name)) || onThisTask.some((n) => sameName(n, name))) continue;
    names.push(name);
  }
  return names;
}
