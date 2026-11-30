import { describe } from "vitest";
import { withExampleStamps } from "../src/data/exampleStamps";
import type { Assignment, Gathering, Task } from "../src/types";
import { assert } from "./assert";

// The made-up times the demo gives its example assignments

const NOW = Date.parse("2026-11-30T12:00:00.000Z");

const gathering = (id: string, startsAt: string) => ({ id, startsAt }) as Gathering;
const task = (id: string, gatheringId: string) => ({ id, gatheringId }) as Task;
const assignment = (id: string, taskId: string, response: Assignment["response"], extra: Partial<Assignment> = {}): Assignment => ({
  id,
  taskId,
  personId: "p",
  response,
  ...extra,
});

const gatherings = [gathering("coming", "2026-12-06T10:00:00.000Z"), gathering("held", "2026-11-01T10:00:00.000Z")];
const tasks = [task("t-coming", "coming"), task("t-held", "held")];

const stored = [
  ...Array.from({ length: 20 }, (_, index) => assignment(`yes-${index}`, "t-coming", "confirmed")),
  assignment("asked", "t-coming", "pending"),
  assignment("no", "t-coming", "declined"),
  assignment("held", "t-held", "confirmed"),
  assignment("own", "t-coming", "confirmed", { assignedAt: "2026-11-02T10:00:00.000Z" }),
];

const result = withExampleStamps(stored, tasks, gatherings, NOW);
const byId = (id: string) => result.find((item) => item.id === id) as Assignment;
const inThePast = (iso: string | undefined) => iso !== undefined && Date.parse(iso) < NOW;

describe("Oppdiktede tidspunkter i demoen", () => {
  assert(byId("asked").assignedAt !== undefined && inThePast(byId("asked").assignedAt) && byId("asked").respondedAt === undefined, "den som er spurt får bare et tidspunkt for forespørselen");
  assert(inThePast(byId("no").respondedAt) && Date.parse(byId("no").respondedAt as string) >= Date.parse(byId("no").assignedAt as string), "et nei får et svartidspunkt etter forespørselen");
  const confirmed = result.filter((item) => item.id.startsWith("yes-"));
  assert(confirmed.some((item) => item.respondedAt !== undefined) && confirmed.some((item) => item.respondedAt === undefined), "noen av dem som er satt opp har svart ja, andre ikke");
  assert(byId("held").assignedAt === undefined, "oppgaver på holdte samlinger får ingen tidspunkter");
  assert(byId("own").assignedAt === "2026-11-02T10:00:00.000Z" && byId("own").respondedAt === undefined, "et tidspunkt som finnes fra før, beholdes");
  assert(JSON.stringify(withExampleStamps(stored, tasks, gatherings, NOW)) === JSON.stringify(result), "samme tildelinger gir samme tidspunkter hver gang");
});
