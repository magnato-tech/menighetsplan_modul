import type { Assignment, Gathering, Task } from "../types";

// Made-up times for the demo only: the demo's example assignments say nothing about when they were
// made or answered, so the Aktivitet page would have no events about tasks there. They are never
// used outside the demo (see src/demo.ts). Every choice comes from a hash of the assignment.

/** FNV-1a, 32 bits, unsigned. Turns a text into a number that is the same every time. */
function hashOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

const HOUR_MS = 60 * 60 * 1000;
/** How far back the made-up times go. */
const SPREAD_HOURS = 14 * 24;

/**
 * The assignments of coming gatherings that have no time of their own, each with a time in the last
 * two weeks. About half of those who have said yes also get a time for the answer, and a "no" or an
 * absence always does. Every other assignment is returned as it is.
 */
export function withExampleStamps(assignments: readonly Assignment[], tasks: readonly Task[], gatherings: readonly Gathering[], now: number): Assignment[] {
  const coming = new Set(gatherings.filter((gathering) => Date.parse(gathering.startsAt) >= now).map((gathering) => gathering.id));
  const comingTasks = new Set(tasks.filter((task) => coming.has(task.gatheringId)).map((task) => task.id));
  return assignments.map((assignment) => {
    if (assignment.assignedAt || assignment.respondedAt || !comingTasks.has(assignment.taskId)) return assignment;
    const hash = hashOf(assignment.id);
    const hoursBack = 2 + (hash % SPREAD_HOURS);
    const assignedAt = new Date(now - hoursBack * HOUR_MS).toISOString();
    const answered = assignment.response === "declined" || assignment.response === "withdrawn" || (assignment.response === "confirmed" && hash % 2 === 0);
    if (!answered) return { ...assignment, assignedAt };
    return { ...assignment, assignedAt, respondedAt: new Date(now - Math.floor(hoursBack / 2) * HOUR_MS).toISOString() };
  });
}
