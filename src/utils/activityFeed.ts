import type { Assignment, Gathering, Group, GroupMessage, MemberProposal, Person, Task, VolunteerRole } from "../types";
import { taskLabel } from "./semesterPlan";
import { currentAssignments, latestStamp } from "./staffing";

export type ActivityKind = "asked" | "placed" | "yes" | "no" | "withdrawn" | "proposal" | "message" | "program";

export interface ActivityEvent {
  id: string;
  /** ISO */
  at: string;
  kind: ActivityKind;
  /** A Norwegian sentence */
  text: string;
}

export interface ActivityFeedInput {
  persons: readonly Person[];
  groups: readonly Group[];
  gatherings: readonly Gathering[];
  tasks: readonly Task[];
  assignments: readonly Assignment[];
  volunteerRoles: readonly VolunteerRole[];
  messages: readonly GroupMessage[];
  proposals: readonly MemberProposal[];
  /** ISO: only events at or after this */
  since: string | null;
  /** epoch ms: events later than now + 60 s are left out */
  now: number;
}

type AssignmentKind = Exclude<ActivityKind, "proposal" | "message" | "program">;

/** A clock that runs a little ahead of the server must not hide an event. */
const FUTURE_SLACK_MS = 60_000;
const UNKNOWN_PERSON = "Ukjent person";
const UNKNOWN_GROUP = "en gruppe";

const DAY_FORMAT = new Intl.DateTimeFormat("nb-NO", { timeZone: "Europe/Oslo", weekday: "long", day: "numeric", month: "short" });

/** The moment in epoch ms, or null when the text is missing or not a date. */
function timeOf(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

/** "søndag 6. des." in Norwegian time, or "" when the gathering has no readable start. */
function dayOf(iso: string | undefined): string {
  const ms = timeOf(iso);
  return ms === null ? "" : DAY_FORMAT.format(new Date(ms));
}

function withDay(sentence: string, day: string): string {
  return day ? `${sentence}, ${day}` : sentence;
}

function assignmentKindOf(assignment: Assignment): AssignmentKind | null {
  switch (assignment.response) {
    case "pending":
      return "asked";
    case "confirmed":
      return assignment.respondedAt ? "yes" : "placed";
    case "declined":
      return "no";
    case "withdrawn":
      return "withdrawn";
    default:
      return null;
  }
}

const ASSIGNMENT_SENTENCE: Record<AssignmentKind, (name: string, where: string) => string> = {
  asked: (name, where) => `${name} er spurt til ${where}`,
  placed: (name, where) => `${name} er satt opp på ${where}`,
  yes: (name, where) => `${name} har sagt ja til ${where}`,
  no: (name, where) => `${name} har sagt nei til ${where}`,
  withdrawn: (name, where) => `${name} har meldt forfall på ${where}`,
};

interface TimedEvent {
  event: ActivityEvent;
  ms: number;
}

/**
 * What has happened in the groups, newest first. It names people and groups, and says what kind of
 * thing happened. It never shows a proposed name or the text of a message.
 */
export function activityFeedOf(input: ActivityFeedInput): ActivityEvent[] {
  const persons = new Map(input.persons.map((person) => [person.id, person]));
  const groups = new Map(input.groups.map((group) => [group.id, group]));
  const gatherings = new Map(input.gatherings.map((gathering) => [gathering.id, gathering]));
  const tasks = new Map(input.tasks.map((task) => [task.id, task]));
  const found: TimedEvent[] = [];

  const groupNameOf = (groupId: string | undefined): string => groups.get(groupId ?? "")?.name || UNKNOWN_GROUP;
  const personNameOf = (personId: string | undefined): string => persons.get(personId ?? "")?.name || UNKNOWN_PERSON;

  const add = (id: string, at: string | null | undefined, kind: ActivityKind, text: string): void => {
    const ms = timeOf(at);
    if (ms === null || !at) return;
    found.push({ event: { id, at, kind, text }, ms });
  };

  for (const assignment of currentAssignments(input.assignments)) {
    const kind = assignmentKindOf(assignment);
    const at = latestStamp(assignment);
    if (!kind || timeOf(at) === null) continue;

    const task = tasks.get(assignment.taskId);
    if (!task || task.status === "cancelled") continue;
    const gathering = gatherings.get(task.gatheringId);
    if (!gathering || gathering.cancelled) continue;

    const role = taskLabel(task, input.volunteerRoles);
    const groupName = task.groupId ? groups.get(task.groupId)?.name : undefined;
    const group = groupName && groupName !== role ? ` (${groupName})` : "";
    const name = assignment.personName || personNameOf(assignment.personId);
    const sentence = ASSIGNMENT_SENTENCE[kind](name, `${role}${group}`);
    add(`assignment:${assignment.id}`, at, kind, withDay(sentence, dayOf(gathering.startsAt)));
  }

  for (const proposal of input.proposals) {
    const sentence = `${personNameOf(proposal.proposedBy)} foreslo en ny person i ${groupNameOf(proposal.groupId)}`;
    add(`proposal:${proposal.id}`, proposal.proposedAt, "proposal", sentence);
  }

  for (const message of input.messages) {
    const sender = message.senderName || UNKNOWN_PERSON;
    add(`message:${message.id}`, message.createdAt, "message", `${sender} skrev en melding i ${groupNameOf(message.groupId)}`);
  }

  for (const gathering of input.gatherings) {
    if (!gathering.programEditedBy || !gathering.programEditedAt) continue;
    const sentence = `${gathering.programEditedBy.personName} endret programmet til ${gathering.title}`;
    add(`program:${gathering.id}`, gathering.programEditedAt, "program", withDay(sentence, dayOf(gathering.startsAt)));
  }

  const sinceMs = timeOf(input.since);
  const latestMs = input.now + FUTURE_SLACK_MS;
  return found
    .filter(({ ms }) => (sinceMs === null || ms >= sinceMs) && ms <= latestMs)
    .sort((a, b) => b.ms - a.ms || (a.event.id < b.event.id ? -1 : a.event.id > b.event.id ? 1 : 0))
    .map(({ event }) => event);
}
