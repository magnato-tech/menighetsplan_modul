// @vitest-environment jsdom
/** The picker on the group page and in Program: «Tildel» for a name not in the register, for an admin. */
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PersonQuickSelect } from "../src/components/staffing/PersonQuickSelect";

afterEach(cleanup);

const members = [{ id: "p1", name: "Lars Martin Torp" }];

function show(withGuest: boolean, mode: "group" | "direct" = "group") {
  const onAssignGuest = vi.fn();
  render(
    <PersonQuickSelect
      taskId="t1"
      groupMembers={members}
      allPeople={members}
      sameDayLoadsOf={() => []}
      mode={mode}
      onAssign={() => undefined}
      roleTitle="Taler"
      placeholder="Søk"
      {...(withGuest ? { onAssignGuest, guestNamesFor: () => [] } : {})}
    />
  );
  return onAssignGuest;
}

describe("Gjest i velgeren", () => {
  test.each(["group", "direct"] as const)("ingen treff gir «Tildel», og et ja setter navnet på (%s)", (mode) => {
    const onAssignGuest = show(true, mode);
    const field = screen.getByLabelText("Søk");
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "Frikirken" } });
    expect(screen.queryByText("Ingen registrert person funnet")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tildel Frikirken som gjest" }));
    fireEvent.click(screen.getByRole("button", { name: "Ja, sett på som gjest" }));
    expect(onAssignGuest).toHaveBeenCalledWith("Frikirken");
  });

  test("uten rett til å sette på gjester er det som før", () => {
    show(false);
    fireEvent.change(screen.getByLabelText("Søk"), { target: { value: "Frikirken" } });
    expect(screen.getByText("Ingen registrert person funnet")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /som gjest$/ })).toBeNull();
  });
});
