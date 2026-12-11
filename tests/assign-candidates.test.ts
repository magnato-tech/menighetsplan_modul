/** Who can be put on a role: the sheet from «Fyll plassen» and the field in the staffing table both ask here. */
import { describe, expect, test } from "vitest";
import type { Assignment, Person, Task } from "../src/types";
import type { RunSheetTask } from "../src/utils/runSheet";
import { assignCandidates } from "../src/utils/assignCandidates";

const person = (id: string, name: string, extra: Partial<Person> = {}): Person => ({ id, name, globalRole: "member", ...extra });
const anna = person("anna", "Anna Ask");
const arne = person("arne", "Arne Berg", { unavailablePeriods: [{ from: "2026-10-17", to: "2026-10-19", reason: "Ferie" }] });
const atle = person("atle", "Atle Dal");
const berit = person("berit", "Berit Eik");
const ola = person("ola", "Ola Fjell");

function task(id: string, holders: [Person, Assignment["response"]][], groupId?: string): RunSheetTask {
  const t: Task = { id, gatheringId: "g", title: id, status: "open", neededCount: 1, groupId };
  return {
    task: t,
    taskGroup: groupId ? { id: groupId, name: "Lovsang", memberIds: [], leaderIds: ["berit"] } : undefined,
    isMyGroup: false,
    neededCount: 1,
    assignedPersons: holders.map(([p, response], i) => ({
      assignment: { id: `${id}-${i}`, taskId: id, personId: p.id, response },
      person: p,
      statusLabel: "",
      response,
    })),
    confirmedPersonsCount: 0,
    isFullyCovered: false,
    hasWithdrawn: false,
  };
}

const tasks = [task("Lovsang", [[ola, "confirmed"]], "lovsang"), task("Taler", [[atle, "confirmed"]])];
const base = { taskId: "Lovsang", tasks, day: "2026-10-18", teamPeople: [anna, arne, atle, berit, ola], allPersons: [anna, arne, atle, berit, ola], canAdminister: true, query: "" };

describe("Hvem kan settes på en rolle", () => {
  test("den som alt står på rollen er ikke med, lederen kommer først, så ledige, så de på en annen rolle, så de som er borte", () => {
    const { team } = assignCandidates(base);
    expect(team.map((c) => c.person.name)).toEqual(["Berit Eik", "Anna Ask", "Atle Dal", "Arne Berg"]);
    expect(team.find((c) => c.person.id === "atle")?.otherRole).toBe("Taler");
    expect(team.find((c) => c.person.id === "arne")?.away).toBe("Ferie");
  });

  test("det som er skrevet, gir navnene som begynner med det", () => {
    expect(assignCandidates({ ...base, query: "a" }).team.map((c) => c.person.id)).toEqual(["anna", "atle", "arne"]);
  });

  test("andre i menigheten er vikarer, og bare for administrator", () => {
    const narrow = { ...base, teamPeople: [anna] };
    expect(assignCandidates(narrow).others.every((c) => c.substitute)).toBe(true);
    expect(assignCandidates({ ...narrow, canAdminister: false }).others).toEqual([]);
  });
});
