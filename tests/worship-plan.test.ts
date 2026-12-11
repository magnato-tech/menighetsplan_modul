import { describe, expect, test } from "vitest";
import { assert } from "./assert";
import { upcomingProgramme, worshipPlanRows, worshipServiceActions } from "../src/utils/worshipPlan";
import type { Assignment, Gathering, Group, Task, VolunteerRole } from "../src/types";

const NOW = new Date("2026-11-08T12:00:00Z").getTime();
const gathering = (id: string, startsAt: string, extra: Partial<Gathering> = {}): Gathering => ({
  id,
  groupId: "g-gudstjeneste",
  title: "Gudstjeneste",
  startsAt,
  visibility: "offentlig",
  isGudstjeneste: true,
  ...extra,
});

describe("Programmet framover", () => {
  const list = [
    gathering("sent", "2026-11-22T11:00:00Z"),
    gathering("neste", "2026-11-15T11:00:00Z"),
    gathering("avlyst", "2026-11-12T11:00:00Z", { cancelled: true }),
    gathering("fortid", "2026-11-01T11:00:00Z"),
    gathering("intern", "2026-11-13T11:00:00Z", { visibility: "intern" }),
    gathering("advent", "2026-11-14T17:00:00Z", { title: "Adventssamling", isGudstjeneste: false }),
    gathering("gruppe", "2026-11-16T11:00:00Z", { type: "gruppesamling" }),
    gathering("tredje", "2026-11-29T11:00:00Z"),
  ];
  const ids = (items: Gathering[]) => items.map((g) => g.id);

  assert(
    JSON.stringify(ids(upcomingProgramme(list, NOW, 8))) === JSON.stringify(["advent", "neste", "sent", "tredje"]),
    "Alle åpne arrangementer for menigheten framover, også det som ikke er gudstjeneste, nærmest først"
  );
  assert(JSON.stringify(ids(upcomingProgramme(list, NOW, 2))) === JSON.stringify(["advent", "neste"]), "Grensen gir de nærmeste");
  assert(upcomingProgramme(list, NOW, 0).length === 0, "Grense null gir ingen");
  assert(upcomingProgramme([gathering("i-gar", "2026-11-08T08:00:00Z")], NOW, 6).length === 0, "Et arrangement som er startet, er ikke framover");
  assert(!ids(upcomingProgramme(list, NOW, 8)).includes("intern"), "Et internt arrangement er ikke med");
  assert(!ids(upcomingProgramme(list, NOW, 8)).includes("gruppe"), "En gruppes eget møte er ikke med");
  assert(
    upcomingProgramme([gathering("ute", "2026-11-20T11:00:00Z", { title: "Årsmøte", isGudstjeneste: false, inProgramme: false })], NOW, 8).length === 0,
    "Et arrangement som er tatt ut av programmet, er ikke med"
  );
  assert(upcomingProgramme([gathering("eldre", "2026-11-20T11:00:00Z", { inProgramme: undefined })], NOW, 8).length === 1, "Uten merket er et arrangement med");
});

describe("Hvem som gjør hva på en gudstjeneste", () => {
  const service = gathering("gt", "2026-11-15T11:00:00Z", {
    programSchedule: [
      { time: "11:00", title: "Velkommen", taskId: "t-lyd" },
      { time: "11:10", title: "Preken", taskId: "t-taler" },
    ],
  });
  const task = (id: string, extra: Partial<Task> = {}): Task => ({ id, gatheringId: "gt", title: `Tittel ${id}`, status: "assigned", neededCount: 1, ...extra });
  const roles: VolunteerRole[] = [{ id: "role-lyd", name: "Lyd", sortOrder: 1 }];
  const names: Record<string, string> = { kari: "Kari Nordmann", ola: "Ola Hansen" };
  const assignment = (id: string, taskId: string, personId: string, response: Assignment["response"], personName?: string): Assignment => ({
    id,
    taskId,
    personId,
    response,
    personName,
  });
  const input = (tasks: Task[], assignments: Assignment[], me = "ola") => ({
    gathering: service,
    tasks,
    assignments,
    volunteerRoles: roles,
    personName: (id: string) => names[id],
    me,
  });

  const rows = worshipPlanRows(
    input(
      [
        task("t-taler", { title: "Taler" }),
        task("t-lyd", { volunteerRoleId: "role-lyd", title: "Lyd og bilde" }),
        task("t-avlyst", { title: "Avlyst oppgave", status: "cancelled" }),
        task("t-ledig", { title: "Kaffe" }),
      ],
      [
        assignment("a1", "t-lyd", "kari", "confirmed"),
        assignment("a2", "t-lyd", "ola", "confirmed"),
        assignment("a3", "t-lyd", "per", "pending"),
        assignment("a4", "t-lyd", "lise", "declined"),
        assignment("a5", "t-taler", "ola", "pending"),
        assignment("a6", "t-avlyst", "kari", "confirmed"),
        assignment("a7", "t-taler", "ukjent", "confirmed"),
        assignment("a8", "t-taler", "x", "confirmed", "Navn fra tildelingen"),
      ]
    )
  );

  assert(rows.map((row) => row.taskId).join() === "t-lyd,t-taler,t-ledig", "Radene følger programmet, og en avlyst oppgave er borte");
  assert(rows[0].role === "Lyd" && rows[1].role === "Taler", "Rollen er navnet på rollen, ellers tittelen på oppgaven");
  assert(rows[0].people.map((p) => p.name).join() === "Kari Nordmann,Ola Hansen", "Bare dem som har sagt ja står med");
  assert(rows[0].isMine && !rows[1].isMine, "Egen rad er markert, og bare der man står som ja");
  assert(rows[0].people.find((p) => p.personId === "ola")?.isMe === true, "Den innloggede er merket i navnelisten");
  assert(rows[1].people.length === 1 && rows[1].people[0].name === "Navn fra tildelingen", "Navnet på tildelingen brukes når personen er ukjent i registeret");
  assert(rows.find((row) => row.taskId === "t-ledig")?.people.length === 0, "En rolle uten noen som har sagt ja, står tom");
  assert(!JSON.stringify(rows).includes("ukjent"), "En person uten kjent navn vises aldri med id");
});

describe("Hva man kan åpne fra en gudstjeneste på Min side", () => {
  const service = gathering("gt", "2026-11-29T11:00:00Z", { groupId: "menigheten" });
  const group = (id: string, extra: Partial<Group> = {}): Group => ({ id, name: id, memberIds: [], leaderIds: [], ...extra } as Group);
  const groups = [
    group("menigheten", { leaderIds: ["leder-menighet"] }),
    group("lyd", { leaderIds: ["lars"], deputyLeaderIds: ["dagny"], memberIds: ["ola"] }),
    group("kaffe", { leaderIds: ["kari-leder"], memberIds: ["ola"] }),
  ];
  const task = (id: string, extra: Partial<Task> = {}): Task => ({ id, gatheringId: "gt", title: id, status: "assigned", neededCount: 1, ...extra });
  const base = { gathering: service, groups, isAdmin: false, hasTaskThatDay: false };

  test("vanlig medlem uten oppgave ser ingen knapper", () => {
    expect(worshipServiceActions({ ...base, tasks: [], personId: "ola" })).toEqual({ runSheet: false, planningPath: null });
  });

  test("medlem med oppgave den dagen ser bare kjøreplanen", () => {
    expect(worshipServiceActions({ ...base, tasks: [], personId: "ola", hasTaskThatDay: true })).toEqual({ runSheet: true, planningPath: null });
  });

  test("leder av gudstjenestens gruppe ser begge, og planleggingen går til lederveien", () => {
    expect(worshipServiceActions({ ...base, tasks: [], personId: "leder-menighet" })).toEqual({
      runSheet: true,
      planningPath: "/leder/samling/gt?fra=kjoreplan",
    });
  });

  test("nestleder for gruppen på en oppgave ser begge, med lederveien", () => {
    const tasks = [task("t1", { groupId: "lyd" })];
    expect(worshipServiceActions({ ...base, tasks, personId: "dagny" })).toEqual({
      runSheet: true,
      planningPath: "/leder/samling/gt?fra=kjoreplan",
    });
  });

  test("leder av en gruppe med en oppgave på gudstjenesten ser begge", () => {
    const tasks = [task("t1", { groupId: "kaffe" })];
    expect(worshipServiceActions({ ...base, tasks, personId: "kari-leder" }).runSheet).toBe(true);
    expect(worshipServiceActions({ ...base, tasks, personId: "kari-leder" }).planningPath).toBe("/leder/samling/gt?fra=kjoreplan");
  });

  test("leder av en gruppe uten oppgave på gudstjenesten ser ingenting av den", () => {
    expect(worshipServiceActions({ ...base, tasks: [], personId: "kari-leder" })).toEqual({ runSheet: false, planningPath: null });
  });

  test("en avlyst oppgave gir ikke gruppen rett til planleggingen", () => {
    const tasks = [task("t1", { groupId: "kaffe", status: "cancelled" })];
    expect(worshipServiceActions({ ...base, tasks, personId: "kari-leder" })).toEqual({ runSheet: false, planningPath: null });
  });

  test("administrator ser begge, og planleggingen går til adminveien", () => {
    expect(worshipServiceActions({ ...base, tasks: [], personId: "admin", isAdmin: true })).toEqual({
      runSheet: true,
      planningPath: "/admin/samling/gt?fra=kjoreplan",
    });
  });
});
