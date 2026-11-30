import { describe, expect, test } from "vitest";
import { activityFeedOf, type ActivityFeedInput } from "../src/utils/activityFeed";
import type { Assignment, Gathering, Group, GroupMessage, MemberProposal, Person, Task, VolunteerRole } from "../src/types";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const EARLIER = "2026-12-01T09:00:00Z";
const LATER = "2026-12-01T10:00:00Z";

const persons: Person[] = [
  { id: "p-kari", name: "Kari Hansen" } as Person,
  { id: "p-ola", name: "Ola Nordmann" } as Person,
  { id: "p-per", name: "Per Olsen" } as Person,
];
const groups: Group[] = [
  { id: "g-lyd", name: "Lydteam", memberIds: [], leaderIds: [] },
  { id: "g-lyd-same", name: "Lyd", memberIds: [], leaderIds: [] },
];
const volunteerRoles: VolunteerRole[] = [
  { id: "role-lyd", name: "Lyd", sortOrder: 1 },
];
const gathering = (id: string, extra: Partial<Gathering> = {}): Gathering => ({
  id,
  groupId: "g-lyd",
  title: "Søndagsmøte",
  startsAt: "2026-12-06T10:00:00Z",
  visibility: "intern",
  ...extra,
});
const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id,
  gatheringId: "gath-1",
  groupId: "g-lyd",
  volunteerRoleId: "role-lyd",
  title: "Lyd",
  status: "open",
  neededCount: 1,
  ...extra,
});
const assignment = (id: string, extra: Partial<Assignment> = {}): Assignment => ({
  id,
  taskId: "task-1",
  personId: "p-kari",
  response: "pending",
  assignedAt: EARLIER,
  ...extra,
});
const message = (id: string, extra: Partial<GroupMessage> = {}): GroupMessage => ({
  id,
  groupId: "g-lyd",
  senderPersonId: "p-ola",
  senderName: "Ola Nordmann",
  content: "Hemmelig tekst i meldingen",
  createdAt: LATER,
  ...extra,
});
const proposal = (id: string, extra: Partial<MemberProposal> = {}): MemberProposal => ({
  id,
  groupId: "g-lyd",
  name: "Per Ukjent Hemmelig",
  proposedBy: "p-ola",
  proposedAt: LATER,
  status: "pending",
  ...extra,
});

function input(extra: Partial<ActivityFeedInput> = {}): ActivityFeedInput {
  return {
    persons,
    groups,
    gatherings: [gathering("gath-1")],
    tasks: [task("task-1")],
    assignments: [],
    volunteerRoles,
    messages: [],
    proposals: [],
    since: null,
    now: NOW,
    ...extra,
  };
}

describe("Aktivitetslogg", () => {
  test("hver type gir sin setning", () => {
    const feed = activityFeedOf(
      input({
        tasks: [task("task-1"), task("task-2")],
        gatherings: [gathering("gath-1", { programEditedBy: { assignmentId: "a-x", personId: "p-kari", personName: "Kari Hansen" }, programEditedAt: LATER })],
        assignments: [
          assignment("a-asked", { taskId: "task-1", response: "pending", personId: "p-per" }),
          assignment("a-placed", { taskId: "task-1", response: "confirmed", personId: "p-ola" }),
          assignment("a-yes", { taskId: "task-2", response: "confirmed", respondedAt: LATER, personId: "p-kari" }),
          assignment("a-no", { taskId: "task-2", response: "declined", personId: "p-ola", personName: "Ola fra lista" }),
          assignment("a-withdrawn", { taskId: "task-1", response: "withdrawn", personId: "p-kari", personName: "Kari Hansen" }),
        ],
        messages: [message("m-1")],
        proposals: [proposal("pr-1")],
      }),
    );
    const byKind = new Map(feed.map((event) => [event.kind, event.text]));
    expect(byKind.get("asked")).toBe("Per Olsen er spurt til Lyd (Lydteam), søndag 6. des.");
    expect(byKind.get("placed")).toBe("Ola Nordmann er satt opp på Lyd (Lydteam), søndag 6. des.");
    expect(byKind.get("yes")).toBe("Kari Hansen har sagt ja til Lyd (Lydteam), søndag 6. des.");
    expect(byKind.get("no")).toBe("Ola fra lista har sagt nei til Lyd (Lydteam), søndag 6. des.");
    expect(byKind.get("withdrawn")).toBe("Kari Hansen har meldt forfall på Lyd (Lydteam), søndag 6. des.");
    expect(byKind.get("message")).toBe("Ola Nordmann skrev en melding i Lydteam");
    expect(byKind.get("proposal")).toBe("Ola Nordmann foreslo en ny person i Lydteam");
    expect(byKind.get("program")).toBe("Kari Hansen endret programmet til Søndagsmøte, søndag 6. des.");
  });

  test("navnet på et foreslått medlem og teksten i en melding vises aldri", () => {
    const feed = activityFeedOf(input({ messages: [message("m-1")], proposals: [proposal("pr-1")] }));
    const texts = feed.map((event) => event.text).join("\n");
    expect(texts).not.toContain("Per Ukjent Hemmelig");
    expect(texts).not.toContain("Hemmelig tekst");
    expect(feed).toHaveLength(2);
  });

  test("en gruppe som ikke finnes, kalles en gruppe", () => {
    const feed = activityFeedOf(input({ messages: [message("m-1", { groupId: "finnes-ikke" })], proposals: [proposal("pr-1", { groupId: "finnes-ikke" })] }));
    expect(feed.map((event) => event.text)).toEqual([
      "Ola Nordmann skrev en melding i en gruppe",
      "Ola Nordmann foreslo en ny person i en gruppe",
    ]);
  });

  test("gruppenavnet utelates når det er likt rollen, og når gruppen mangler", () => {
    const sameName = activityFeedOf(input({ tasks: [task("task-1", { groupId: "g-lyd-same" })], assignments: [assignment("a-1", { response: "pending" })] }));
    expect(sameName[0].text).toBe("Kari Hansen er spurt til Lyd, søndag 6. des.");
    const noGroup = activityFeedOf(input({ tasks: [task("task-1", { groupId: "finnes-ikke" })], assignments: [assignment("a-1", { response: "pending" })] }));
    expect(noGroup[0].text).toBe("Kari Hansen er spurt til Lyd, søndag 6. des.");
  });

  test("oppgaver og arrangementer som er avlyst, eller mangler, hoppes over", () => {
    const assignments = [assignment("a-1", { taskId: "task-1" })];
    const cancelledTask = activityFeedOf(input({ tasks: [task("task-1", { status: "cancelled" })], assignments }));
    const missingTask = activityFeedOf(input({ tasks: [], assignments }));
    const cancelledGathering = activityFeedOf(input({ gatherings: [gathering("gath-1", { cancelled: true })], assignments }));
    const missingGathering = activityFeedOf(input({ gatherings: [], assignments }));
    expect(cancelledTask).toEqual([]);
    expect(missingTask).toEqual([]);
    expect(cancelledGathering).toEqual([]);
    expect(missingGathering).toEqual([]);
  });

  test("en tildeling uten lesbart tidspunkt hoppes over", () => {
    const feed = activityFeedOf(input({ assignments: [assignment("a-1", { assignedAt: undefined })] }));
    expect(feed).toEqual([]);
  });

  test("bare hendelser fra since og framover vises", () => {
    const feed = activityFeedOf(
      input({
        since: LATER,
        messages: [message("m-før", { createdAt: EARLIER }), message("m-på", { createdAt: LATER })],
      }),
    );
    expect(feed.map((event) => event.id)).toEqual(["message:m-på"]);
  });

  test("hendelser etter now + 60 sekunder vises ikke, men akkurat 60 sekunder fram gjør det", () => {
    const at60 = new Date(NOW + 60_000).toISOString();
    const at61 = new Date(NOW + 61_000).toISOString();
    const feed = activityFeedOf(input({ messages: [message("m-60", { createdAt: at60 }), message("m-61", { createdAt: at61 })] }));
    expect(feed.map((event) => event.id)).toEqual(["message:m-60"]);
  });

  test("nyeste først, og like tidspunkt sorteres på id", () => {
    const feed = activityFeedOf(
      input({
        messages: [
          message("m-b", { createdAt: EARLIER }),
          message("m-a", { createdAt: EARLIER }),
          message("m-ny", { createdAt: LATER }),
        ],
      }),
    );
    expect(feed.map((event) => event.id)).toEqual(["message:m-ny", "message:m-a", "message:m-b"]);
  });

  test("to kopier av samme tildeling gir én hendelse", () => {
    const older = assignment("a-old", { response: "pending", assignedAt: EARLIER });
    const newer = assignment("a-new", { response: "confirmed", respondedAt: LATER, assignedAt: EARLIER });
    const feed = activityFeedOf(input({ assignments: [older, newer] }));
    expect(feed).toHaveLength(1);
    expect(feed[0]).toMatchObject({ kind: "yes", id: "assignment:a-new" });
  });

  test("hver hendelse har en unik id", () => {
    const feed = activityFeedOf(
      input({
        assignments: [assignment("a-1"), assignment("a-2", { personId: "p-ola", response: "declined" })],
        messages: [message("1")],
        proposals: [proposal("1")],
      }),
    );
    const ids = feed.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
