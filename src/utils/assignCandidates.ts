import type { Person } from "../types";
import { nameStartsWith, suggestedLeaderIds } from "./roleStaffing";
import { holdsSlot } from "./staffing";
import type { RunSheetTask } from "./runSheet";

// Who can be put on a role at a gathering, and in which order. Used by the sheet that opens from
// «Fyll plassen» and by the field in the staffing table, so both offer the same people.

export interface AssignCandidate {
  person: Person;
  /** On leave the day of the gathering. */
  away?: string;
  /** Already on another role at the same gathering. */
  otherRole?: string;
  suggested: boolean;
  /** Not on the role's team: steps in for the day. Only said when the role has a team. */
  substitute: boolean;
}

export interface AssignCandidates {
  /** The role's team, or for a leader without a team on the role, her group's members. */
  team: AssignCandidate[];
  /** The rest of the congregation: only for an admin. */
  others: AssignCandidate[];
}

export function assignCandidates(input: {
  taskId: string;
  tasks: readonly RunSheetTask[];
  /** The day of the gathering, YYYY-MM-DD, to see who is away. Empty when unknown. */
  day: string;
  /** The people on the role's team (or the leader's group members when the role has none). */
  teamPeople: readonly Person[];
  allPersons: readonly Person[];
  canAdminister: boolean;
  /** What is typed: the names that begin with it. */
  query: string;
}): AssignCandidates {
  const { taskId, tasks, day, teamPeople, allPersons, canAdminister, query } = input;
  const activeTask = tasks.find((td) => td.task.id === taskId);
  const taskGroup = activeTask?.taskGroup;
  const onThisTask = new Set(activeTask?.assignedPersons.filter((p) => holdsSlot(p.assignment)).map((p) => p.assignment.personId));
  const leaderIds = new Set(suggestedLeaderIds(taskGroup));
  // Who already holds another role at this gathering
  const otherRoles = new Map<string, string>();
  for (const td of tasks) {
    if (td.task.id === taskId) continue;
    for (const p of td.assignedPersons) if (holdsSlot(p.assignment)) otherRoles.set(p.assignment.personId, td.task.title);
  }
  const teamIds = new Set(teamPeople.map((p) => p.id));
  const toCandidate = (person: Person, substitute = false): AssignCandidate => {
    const period = day ? person.unavailablePeriods?.find((p) => day >= p.from && day <= p.to) : undefined;
    return {
      person,
      away: period ? period.reason || "Borte" : undefined,
      otherRole: otherRoles.get(person.id),
      suggested: leaderIds.has(person.id),
      substitute,
    };
  };
  // Available first, then those on another role, then those away; suggested leaders first within each
  const rank = (c: AssignCandidate) => (c.away ? 2 : c.otherRole ? 1 : 0);
  const pick = (list: readonly Person[], substitute = false) =>
    list
      .filter((p) => !onThisTask.has(p.id) && nameStartsWith(p.name, query))
      .map((p) => toCandidate(p, substitute))
      .sort(
        (a, b) =>
          rank(a) - rank(b) || Number(b.suggested) - Number(a.suggested) || a.person.name.localeCompare(b.person.name, "nb")
      );
  return {
    team: pick(teamPeople),
    // Someone from outside the team is a substitute for the day, when the role has a team to be outside of
    others: canAdminister ? pick(allPersons.filter((p) => !teamIds.has(p.id)), Boolean(taskGroup)) : [],
  };
}
