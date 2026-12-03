// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ProgramItem, Task } from "../src/types";
import { ProgramView } from "../src/components/gathering/ProgramView";
import { buildRunSheet, type RunSheetTask } from "../src/utils/runSheet";
import { canDeleteProgramItem } from "../src/utils/programEditor";
import { nameStartsWith } from "../src/utils/roleStaffing";
import { assert } from "./assert";

afterEach(() => cleanup());

const STARTS_AT = new Date(2099, 0, 4, 10, 0).toISOString();

const POSTS: ProgramItem[] = [
  { id: "p1", time: "10:00", title: "Velkommen" },
  { id: "p2", time: "10:15", title: "Sang", taskId: "t-sang" },
];

const TASK: RunSheetTask = {
  task: { id: "t-sang", title: "Lovsang" } as Task,
  isMyGroup: false,
  neededCount: 1,
  assignedPersons: [],
  confirmedPersonsCount: 0,
  isFullyCovered: false,
  hasWithdrawn: false,
} as RunSheetTask;

function renderProgram(onQuickAssign?: (taskId: string) => void) {
  render(
    <ProgramView
      rows={buildRunSheet(POSTS, [TASK], [])}
      items={POSTS}
      startsAt={STARTS_AT}
      canAdminister
      permissions={{ reorder: true, edit: true, deleteItem: canDeleteProgramItem }}
      onChangeProgram={vi.fn()}
      onQuickAssign={onQuickAssign}
      emptyHint=""
    />
  );
}

const rowOf = (title: string) => screen.getByText(title).closest("[id^='schedule-row-']") as HTMLElement;

describe("Hurtigtildeling fra programkortet", () => {
  test("et trykk på kortet med en oppgave åpner listen for oppgaven", () => {
    const onQuickAssign = vi.fn();
    renderProgram(onQuickAssign);
    fireEvent.click(rowOf("Sang"));
    expect(onQuickAssign).toHaveBeenCalledWith("t-sang");
  });

  test("en post uten oppgave er ikke klikkbar", () => {
    const onQuickAssign = vi.fn();
    renderProgram(onQuickAssign);
    fireEvent.click(rowOf("Velkommen"));
    expect(onQuickAssign).not.toHaveBeenCalled();
  });

  test("blyanten og håndtaket åpner ikke listen", () => {
    const onQuickAssign = vi.fn();
    renderProgram(onQuickAssign);
    fireEvent.click(within(rowOf("Sang")).getByRole("button", { name: "Endre posten" }));
    fireEvent.click(within(rowOf("Sang")).getByRole("button", { name: "Flytt programposten Sang" }));
    expect(onQuickAssign).not.toHaveBeenCalled();
  });

  test("uten rett til å bemanne er kortet ikke klikkbart", () => {
    renderProgram(undefined);
    expect(rowOf("Sang").getAttribute("tabindex")).toBeNull();
  });
});

assert(nameStartsWith("Anne Berg", "a"), "én bokstav gir navn som begynner med den");
assert(!nameStartsWith("Maria Aas", "a"), "navn som bare har bokstaven senere, kommer ikke med");
assert(nameStartsWith("Ørjan Dal", "ø"), "norske bokstaver virker");
assert(nameStartsWith("anne", "  A "), "store og små bokstaver og mellomrom teller ikke");
assert(nameStartsWith("Anne", ""), "uten tekst kommer alle med");
