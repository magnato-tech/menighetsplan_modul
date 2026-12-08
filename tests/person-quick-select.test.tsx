// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PersonQuickSelect } from "../src/components/staffing/PersonQuickSelect";

afterEach(() => {
  cleanup();
});

const groupMembers = [
  { id: "m1", name: "Anne Grethe Nilsen" },
  { id: "m2", name: "Thomas Viken" },
];

const allPeople = [
  ...groupMembers,
  { id: "ext1", name: "Henrik Olsen" },
];

const loadsOf = (personId: string) =>
  personId === "m2" ? [{ taskTitle: "Lovsang" }] : [];

describe("PersonQuickSelect", () => {
  test("direct-modus viser kun gruppens medlemmer som standard (ledige først), og søk inkluderer menigheten som Vikar", () => {
    const onAssign = vi.fn();
    render(
      <PersonQuickSelect
        taskId="t1"
        groupMembers={groupMembers}
        allPeople={allPeople}
        sameDayLoadsOf={loadsOf}
        mode="direct"
        onAssign={onAssign}
      />
    );

    const input = document.querySelector("#input-staffing-person-t1") as HTMLInputElement;
    fireEvent.focus(input);

    // Som standard vises gruppemedlemmer, ikke utenforstående
    expect(screen.getByText("Anne Grethe Nilsen")).toBeTruthy();
    expect(screen.getByText("Thomas Viken")).toBeTruthy();
    expect(screen.queryByText("Henrik Olsen")).toBeNull();
    expect(screen.getByText("Ledig denne dagen")).toBeTruthy();
    expect(screen.getByText("1 oppg. denne dagen: Lovsang")).toBeTruthy();

    const options = screen.getAllByRole("option");
    expect(options.map((el) => el.id)).toEqual([
      "btn-quick-pick-t1-m1",
      "btn-quick-pick-t1-m2",
    ]);

    // Søk etter person utenfor gruppen viser Vikar og tildeler direkte
    fireEvent.change(input, { target: { value: "Henrik" } });
    expect(screen.getByText("Henrik Olsen")).toBeTruthy();
    expect(screen.getByText("Vikar")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Spør/i })).toBeNull();

    fireEvent.click(document.querySelector("#btn-quick-pick-t1-ext1")!);
    expect(onAssign).toHaveBeenCalledWith("ext1", "Henrik Olsen", "confirmed");
  });

  test("group-modus tilbyr både Tildel og Spør og støtter søk etter Vikar", () => {
    const onAssign = vi.fn();
    render(
      <PersonQuickSelect
        taskId="t2"
        groupMembers={groupMembers}
        allPeople={allPeople}
        sameDayLoadsOf={loadsOf}
        mode="group"
        onAssign={onAssign}
        defaultOpen
      />
    );

    const input = document.querySelector("#input-quick-assign-t2") as HTMLInputElement;
    expect(screen.getByText("har allerede Lovsang denne dagen")).toBeTruthy();
    expect(screen.queryByText("Henrik Olsen")).toBeNull();

    fireEvent.change(input, { target: { value: "Henrik" } });
    expect(screen.getByText("Henrik Olsen")).toBeTruthy();
    expect(screen.getByText("Vikar")).toBeTruthy();

    fireEvent.click(document.querySelector("#btn-do-quick-ask-t2-ext1")!);
    expect(onAssign).toHaveBeenCalledWith("ext1", "Henrik Olsen", "pending");

    fireEvent.click(document.querySelector("#btn-do-quick-assign-t2-ext1")!);
    expect(onAssign).toHaveBeenLastCalledWith("ext1", "Henrik Olsen", "confirmed");
  });

  test("ukjent navn kan ikke legges inn som fri tekst og tømmes når feltet mister fokus", () => {
    const onAssign = vi.fn();
    render(
      <PersonQuickSelect
        taskId="t3"
        groupMembers={groupMembers}
        allPeople={allPeople}
        sameDayLoadsOf={loadsOf}
        mode="direct"
        onAssign={onAssign}
      />
    );

    const input = document.querySelector("#input-staffing-person-t3") as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "Ukjent Person" } });

    expect(screen.getByText("Ingen registrert person funnet")).toBeTruthy();
    expect(onAssign).not.toHaveBeenCalled();

    fireEvent.blur(input);
    expect(input.value).toBe("");
    expect(onAssign).not.toHaveBeenCalled();
  });

  test("group-modus viser flytende nedtrekksliste med Ledig denne dagen og lukkes med Escape", () => {
    const onAssign = vi.fn();
    const onClose = vi.fn();
    render(
      <PersonQuickSelect
        taskId="t4"
        groupMembers={groupMembers}
        allPeople={allPeople}
        sameDayLoadsOf={loadsOf}
        mode="group"
        onAssign={onAssign}
        onClose={onClose}
        defaultOpen
      />
    );

    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(screen.getByText("Ledig denne dagen")).toBeTruthy();

    const input = document.querySelector("#input-quick-assign-t4") as HTMLInputElement;
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
