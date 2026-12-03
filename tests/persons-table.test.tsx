// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { PersonsTable } from "../src/pages/admin/tabs/persons/PersonsTable";
import type { PersonDirectoryRow } from "../src/utils/personDirectory";

afterEach(() => cleanup());

const rows = [
  { person: { id: "p1", name: "Anne Berg", globalRole: "member", email: "anne@example.org" }, groups: [], leaderInGroups: [], deputyInGroups: [] },
] as unknown as PersonDirectoryRow[];

function renderTable() {
  render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route path="/admin" element={<PersonsTable rows={rows} sortKey="name" sortDirection="asc" onSort={vi.fn()} />} />
        <Route path="/admin/person/:id" element={<p>Personkortet</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Personlisten", () => {
  test("har ingen blyant eller Handling-kolonne, og navnet er en lenke til personen", () => {
    renderTable();
    expect(screen.queryByRole("link", { name: /Åpne og rediger/ })).toBeNull();
    expect(screen.queryByText("Handling")).toBeNull();
    expect(screen.getByRole("link", { name: "Anne Berg" }).getAttribute("href")).toBe("/admin/person/p1");
  });

  test("et trykk hvor som helst på raden åpner personen", () => {
    renderTable();
    fireEvent.click(screen.getByText("anne@example.org"));
    expect(screen.getByText("Personkortet")).toBeTruthy();
  });

  test("å trykke på sorteringsknappene åpner ikke en person", () => {
    renderTable();
    fireEvent.click(screen.getByRole("button", { name: /Navn/ }));
    expect(screen.queryByText("Personkortet")).toBeNull();
  });
});
