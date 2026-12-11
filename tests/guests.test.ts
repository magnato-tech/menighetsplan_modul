/** A guest on a task: a name typed in, stored on the assignment alone (utils/guests.ts). */
import { describe, expect, test } from "vitest";
import type { Assignment, Task } from "../src/types";
import { guestNameOf, isGuestAssignment, pastGuestNames } from "../src/utils/guests";
import { buildGuestAssignment } from "../src/data/newDocuments";

const tasks: Pick<Task, "id" | "title" | "volunteerRoleId">[] = [
  { id: "t-jan", title: "Taler", volunteerRoleId: "r-taler" },
  { id: "t-feb", title: "Taler", volunteerRoleId: "r-taler" },
  { id: "t-mars", title: "Taler", volunteerRoleId: "r-taler" },
  { id: "t-lyd", title: "Lyd", volunteerRoleId: "r-lyd" },
  { id: "t-fri", title: "Gjestetaler" },
  { id: "t-fri2", title: "gjestetaler " },
];
const guest = (taskId: string, personName: string, assignedAt: string, response: Assignment["response"] = "confirmed") => ({
  taskId,
  personName,
  assignedAt,
  response,
  guest: true,
});

describe("Gjest på en oppgave", () => {
  test("navnet ryddes, og for lite er ikke et navn", () => {
    expect(guestNameOf("  Pastor   Per  Hansen ")).toBe("Pastor Per Hansen");
    expect(guestNameOf(" P ")).toBeNull();
  });

  test("en gjest lagres bekreftet, med navnet og et laget person-id", () => {
    const a = buildGuestAssignment("t-jan", "Per Hansen", { gatheringId: "g", gatheringGroupId: "gr", gatheringPublic: true });
    expect(a).toMatchObject({ taskId: "t-jan", personName: "Per Hansen", response: "confirmed", guest: true, gatheringId: "g" });
    expect(a.personId.startsWith("gjest")).toBe(true);
    expect(a.respondedAt).toBeTruthy();
    expect(isGuestAssignment(a)).toBe(true);
    expect(isGuestAssignment({})).toBe(false);
  });

  test("gjester på samme rolle før foreslås, nyeste først og hvert navn én gang", () => {
    const assignments = [
      guest("t-jan", "Per Hansen", "2026-01-01"),
      guest("t-feb", "Pål Berg", "2026-02-01"),
      guest("t-feb", "per hansen", "2026-02-02"),
      guest("t-lyd", "Petter Lyd", "2026-02-03"),
      { taskId: "t-feb", personName: "Pia Medlem", assignedAt: "2026-02-04", response: "confirmed" as const },
    ];
    expect(pastGuestNames(assignments, tasks, "t-mars", "P")).toEqual(["per hansen", "Pål Berg"]);
    expect(pastGuestNames(assignments, tasks, "t-mars", "På")).toEqual(["Pål Berg"]);
  });

  test("den som alt står på oppgaven foreslås ikke igjen, og en oppgave uten rolle sammenlignes på tittelen", () => {
    const assignments = [guest("t-jan", "Per Hansen", "2026-01-01"), guest("t-mars", "Per Hansen", "2026-03-01"), guest("t-fri2", "Gro Gjest", "2026-01-01")];
    expect(pastGuestNames(assignments, tasks, "t-mars", "")).toEqual([]);
    expect(pastGuestNames(assignments, tasks, "t-fri", "g")).toEqual(["Gro Gjest"]);
  });
});
