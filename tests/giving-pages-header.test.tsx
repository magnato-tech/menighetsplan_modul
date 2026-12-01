// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import type { GivingAccess } from "../src/utils/giving/access";

// The heading «Gaver» and its sub-tabs, shown on the three pages of givertjeneste. Everything here is made up.

const { app, giving } = vi.hoisted(() => ({
  app: { currentUser: { id: "kari", name: "Kari Nordmann", globalRole: "admin" } as Record<string, unknown> },
  giving: { access: null as GivingAccess | null },
}));
vi.mock("../src/context/FirebaseDataContext", () => ({ useFirebase: () => app }));
vi.mock("../src/hooks/useGivingAccess", () => ({
  useGivingAccess: () => ({ loading: false, access: giving.access, state: "active", reload: () => undefined }),
}));

import { GivingPagesHeader } from "../src/pages/admin/tabs/giving/GivingPagesHeader";
import type { GivingPage } from "../src/utils/giving/pages";

const rights = (overrides: Partial<GivingAccess>): GivingAccess => ({
  address: "kari@eksempel.no",
  personId: "kari",
  name: "Kari Nordmann",
  overview: false,
  budget: false,
  individual: false,
  manage: false,
  version: 1,
  ...overrides,
});

/** Where the page is, so a click on a sub-tab can be seen */
const Where = () => {
  const location = useLocation();
  return <p data-testid="where">{`${location.pathname}${location.search}`}</p>;
};

const renderHeader = (current: GivingPage, address = "/admin?tab=" + current) =>
  render(
    <MemoryRouter initialEntries={[address]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <GivingPagesHeader current={current} />
              <Where />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );

const subTabs = () => within(screen.getByRole("navigation", { name: "Gaver" }));

afterEach(() => {
  cleanup();
  app.currentUser = { id: "kari", name: "Kari Nordmann", globalRole: "admin" };
  giving.access = null;
});

describe("Overskriften og underfanene", () => {
  test("overskriften er «Gaver», og den åpne siden er merket med aria-current", () => {
    renderHeader("gaveformal");

    expect(screen.getByRole("heading", { level: 2, name: "Gaver" })).toBeTruthy();
    expect(subTabs().getByRole("link", { name: "Gaveformål" }).getAttribute("aria-current")).toBe("page");
    expect(subTabs().getByRole("link", { name: "Innstillinger" }).getAttribute("aria-current")).toBeNull();
  });

  test("administrator uten «Givere» ser Gaveformål og Innstillinger, og ikke Givere", () => {
    renderHeader("gaveformal");

    expect(subTabs().queryByRole("link", { name: "Givere" })).toBeNull();
    expect(subTabs().getByRole("link", { name: "Gaveformål" })).toBeTruthy();
    expect(subTabs().getByRole("link", { name: "Innstillinger" })).toBeTruthy();
  });

  test("administrator med «Givere» ser alle tre, i rekkefølgen", () => {
    giving.access = rights({ individual: true, manage: true });
    renderHeader("giver-givere");

    const names = subTabs()
      .getAllByRole("link")
      .map((link) => link.textContent);
    expect(names).toEqual(["Givere", "Gaveformål", "Innstillinger"]);
  });

  test("den som bare har en rettighet, ser bare Innstillinger", () => {
    app.currentUser = { id: "ola", name: "Ola Hansen", globalRole: "member" };
    giving.access = rights({ personId: "ola", overview: true });
    renderHeader("giver-innstillinger");

    expect(subTabs().getAllByRole("link").map((link) => link.textContent)).toEqual(["Innstillinger"]);
  });

  test("en side man ikke ser, står likevel i listen, så forklaringen har sin plass", () => {
    app.currentUser = { id: "ola", name: "Ola Hansen", globalRole: "member" };
    giving.access = rights({ personId: "ola", overview: true });
    renderHeader("gaveformal");

    const link = subTabs().getByRole("link", { name: "Gaveformål" });
    expect(link.getAttribute("aria-current")).toBe("page");
    expect(subTabs().getAllByRole("link").map((item) => item.textContent)).toEqual(["Gaveformål", "Innstillinger"]);
  });
});

describe("Byttet av underfane", () => {
  test("de peker til hver side sin adresse, og ingen giver-parameter", () => {
    giving.access = rights({ individual: true, manage: true });
    renderHeader("giver-givere", "/admin?tab=giver-givere&giver=abc");

    expect(subTabs().getByRole("link", { name: "Gaveformål" }).getAttribute("href")).toBe("/admin?tab=gaveformal");
    expect(subTabs().getByRole("link", { name: "Innstillinger" }).getAttribute("href")).toBe("/admin?tab=giver-innstillinger");
  });

  test("et klikk endrer adressen, og giver-parameteren går bort", () => {
    giving.access = rights({ individual: true, manage: true });
    renderHeader("giver-givere", "/admin?tab=giver-givere&giver=abc");

    fireEvent.click(subTabs().getByRole("link", { name: "Innstillinger" }));
    expect(screen.getByTestId("where").textContent).toBe("/admin?tab=giver-innstillinger");
  });

  test("et klikk på Gaveformål fra Innstillinger", () => {
    giving.access = rights({ individual: true, manage: true });
    renderHeader("giver-innstillinger");

    fireEvent.click(subTabs().getByRole("link", { name: "Gaveformål" }));
    expect(screen.getByTestId("where").textContent).toBe("/admin?tab=gaveformal");
  });
});
