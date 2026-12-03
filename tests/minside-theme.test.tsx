// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { Group, Person } from "../src/types";
import { MIN_SIDE_THEME_KEY, parseMinSideTheme } from "../src/utils/minSideTheme";

const { firebase } = vi.hoisted(() => ({ firebase: {} as Record<string, unknown> }));
vi.mock("../src/context/FirebaseDataContext", () => ({ useFirebase: () => firebase }));

import { AccountMenu } from "../src/components/AccountMenu";

const person = (id: string): Person => ({ id, name: "Anne Berg", globalRole: "member" }) as Person;
const group: Group = { id: "g1", name: "Lovsang", memberIds: [], leaderIds: ["leder"], deputyIds: [] } as unknown as Group;

function open(personId: string) {
  firebase.session = { status: "member", person: person(personId) };
  firebase.groups = [group];
  firebase.signOut = vi.fn();
  render(
    <MemoryRouter>
      <AccountMenu />
    </MemoryRouter>
  );
  fireEvent.click(screen.getByRole("button", { name: /Konto/ }));
}

beforeEach(() => window.localStorage.clear());
afterEach(() => cleanup());

describe("Mørk modus på Min side", () => {
  test("lagret verdi leses forsiktig: alt annet enn «dark» er lyst", () => {
    expect(parseMinSideTheme("dark")).toBe("dark");
    expect(parseMinSideTheme("noe annet")).toBe("light");
    expect(parseMinSideTheme(null)).toBe("light");
  });

  test("valget ligger i kontomenyen, og det huskes i nettleseren", () => {
    open("leder");
    const toggle = screen.getByRole("menuitemcheckbox", { name: "Mørk modus" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(toggle);
    expect(window.localStorage.getItem(MIN_SIDE_THEME_KEY)).toBe("dark");
    expect(screen.getByRole("menuitemcheckbox", { name: "Lys modus" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Lys modus" }));
    expect(window.localStorage.getItem(MIN_SIDE_THEME_KEY)).toBe("light");
  });

  test("også en frivillig som ikke leder noen gruppe har valget", () => {
    open("frivillig");
    expect(screen.getByRole("menuitemcheckbox", { name: "Mørk modus" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Logg ut" })).toBeTruthy();
  });
});
