// @vitest-environment jsdom
/**
 * The church services beside «Program»: which services the list holds, how each stands, and the
 * panel that folds to a strip and opens a service when it is pressed.
 */
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { Assignment, Gathering, Group, Task } from "../src/types";
import { panelWindow, standingOf, worshipPanelItems, worshipServices } from "../src/utils/worshipPanel";
import { GatheringListSidePanel } from "../src/components/gathering/GatheringListSidePanel";
import { assert } from "./assert";

const STORAGE_KEY = "menighetsplan_program_kalender";

const groups: Group[] = [
  { id: "hovedgruppe", name: "Menigheten", category: "tjenestegruppe", memberIds: [], leaderIds: [] } as Group,
  { id: "hus", name: "Husgruppe", category: "husgruppe", memberIds: [], leaderIds: [] } as Group,
];

const day = (d: number) => new Date(2099, 0, d, 11, 0).toISOString();

function service(id: string, d: number, extra: Partial<Gathering> = {}): Gathering {
  return { id, title: "Gudstjeneste", groupId: "hovedgruppe", startsAt: day(d), type: "worship", ...extra } as Gathering;
}

const NOW = new Date(2099, 0, 15, 12, 0);
const SERVICES = [1, 4, 8, 11, 18, 25].map((d) => service(`g${d}`, d));
const OTHER: Gathering = { id: "hus-1", title: "Husfellesskap", groupId: "hus", startsAt: day(12) } as Gathering;

const task = (id: string, gatheringId: string, extra: Partial<Task> = {}): Task =>
  ({ id, gatheringId, groupId: "hovedgruppe", title: id, status: "open", neededCount: 1, ...extra }) as Task;
const answer = (taskId: string, response: Assignment["response"]): Assignment =>
  ({ id: `${taskId}-a`, taskId, personId: `${taskId}-p`, response, personName: "Person" }) as Assignment;

describe("Gudstjenestene i panelet", () => {
  test("bare gudstjenester kommer med, i rekkefølge", () => {
    const list = worshipServices([...SERVICES].reverse().concat(OTHER), groups);
    expect(list.map((g) => g.id)).toEqual(["g1", "g4", "g8", "g11", "g18", "g25"]);
  });

  test("de to siste før i dag og alle som kommer", () => {
    expect(panelWindow(SERVICES, NOW).map((g) => g.id)).toEqual(["g8", "g11", "g18", "g25"]);
  });

  test("den som er åpen kommer alltid med, også langt tilbake", () => {
    expect(panelWindow(SERVICES, NOW, "g1").map((g) => g.id)).toEqual(["g1", "g4", "g8", "g11", "g18", "g25"]);
  });

  test("alle er gamle: de to siste vises", () => {
    expect(panelWindow(SERVICES, new Date(2100, 0, 1)).map((g) => g.id)).toEqual(["g18", "g25"]);
  });

  test("hver gudstjeneste får sin status fra oppgavene sine", () => {
    const tasks = [task("a", "g18"), task("b", "g25"), task("c", "g8")];
    const assignments = [answer("a", "confirmed"), answer("b", "pending")];
    const items = worshipPanelItems(SERVICES, groups, tasks, assignments, NOW);
    const standing = Object.fromEntries(items.map((i) => [i.gathering.id, i.standing]));
    expect(standing).toEqual({ g8: "mangler", g11: "ingen-oppgaver", g18: "dekket", g25: "venter" });
  });
});

assert(standingOf([], []).standing === "ingen-oppgaver", "uten oppgaver står det «ingen oppgaver»");
assert(
  standingOf([task("a", "g"), task("b", "g", { neededCount: 2 })], []).missing === 3,
  "mangler teller alle plassene som er ledige"
);

const ITEMS = worshipPanelItems(
  SERVICES,
  groups,
  [task("a", "g8"), task("b", "g18")],
  [answer("b", "confirmed")],
  NOW
);

describe("GatheringListSidePanel", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => cleanup());

  test("viser hver gudstjeneste med status, og markerer den som er åpen", () => {
    render(<GatheringListSidePanel items={ITEMS} currentId="g18" onOpen={vi.fn()} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(4);
    expect(within(rows[0]).getByText("Mangler 1")).toBeTruthy();
    expect(within(rows[2]).getByText("Dekket")).toBeTruthy();
    expect(within(rows[2]).getByRole("button").getAttribute("aria-current")).toBe("true");
    expect(within(rows[0]).getByRole("button").getAttribute("aria-current")).toBeNull();
  });

  test("et trykk åpner gudstjenesten", () => {
    const onOpen = vi.fn();
    render(<GatheringListSidePanel items={ITEMS} currentId="g18" onOpen={onOpen} />);
    fireEvent.click(within(screen.getAllByRole("listitem")[0]).getByRole("button"));
    expect(onOpen).toHaveBeenCalledWith("g8");
  });

  test("foldes til en stripe og husker det", () => {
    render(<GatheringListSidePanel items={ITEMS} currentId="g18" onOpen={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Fold sammen kalenderen" }));
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("folded");
    cleanup();

    render(<GatheringListSidePanel items={ITEMS} currentId="g18" onOpen={vi.fn()} />);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Vis kalenderen" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });
});
