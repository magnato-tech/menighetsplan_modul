// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { AccountListAnswer } from "../src/utils/accountOverview";
import type { Person } from "../src/types";
import type { StudioData } from "../src/pages/admin/studio";

// The Innlogging tab in the demo: no real sign-ins, so made-up accounts stand in for them.

// The settings the app was built with: the demo here
const { installation } = vi.hoisted(() => ({ installation: { demo: null as null | Record<string, never> } }));
vi.mock("../src/demo", () => ({
  get DEMO() {
    return installation.demo;
  },
}));

// Nothing is read from the server or followed live for the accounts in the demo: this must never be called
const { requestAccountList, subscribeSiteTraffic, subscribeLoginRequests } = vi.hoisted(() => ({
  requestAccountList: vi.fn<() => Promise<AccountListAnswer>>(),
  subscribeSiteTraffic: vi.fn(() => () => {}),
  subscribeLoginRequests: vi.fn(() => () => {}),
}));
vi.mock("../src/services/accountList", () => ({ requestAccountList }));
vi.mock("../src/services/siteTraffic", () => ({ subscribeSiteTraffic }));
vi.mock("../src/services/loginRequests", () => ({ subscribeLoginRequests }));
vi.mock("../src/hooks/useMembershipClerkTasks", () => ({ useMembershipClerkTasks: () => [] }));
vi.mock("../src/context/FirebaseDataContext", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFirebase: () => ({ updatePerson: vi.fn() }),
}));

import { AccountsTab } from "../src/pages/admin/tabs/AccountsTab";

const names = ["Ola Eksempel", "Kari Eksempel", "Per Eksempel", "Liv Eksempel", "Tor Eksempel", "Ida Eksempel"];
const persons: Person[] = names.map((name, index) => ({
  id: `d${index}`,
  name,
  email: `${name.split(" ")[0].toLowerCase()}@example.org`,
  globalRole: "member",
  congregationMember: index % 2 === 0,
}));
const studio = {
  adminPersons: persons.map((row) => ({ person: row })),
  adminGroups: [],
} as unknown as Pick<StudioData, "adminPersons" | "adminGroups">;

afterEach(() => {
  cleanup();
  installation.demo = null;
  requestAccountList.mockReset();
  subscribeSiteTraffic.mockClear();
  subscribeLoginRequests.mockClear();
});

describe("Innlogging-fanen i demoen", () => {
  test("viser eksempelmerknaden, bruker ingen ekte innlogginger, og viser eksempelpersoner som har logget inn", async () => {
    installation.demo = {};
    render(
      <MemoryRouter>
        <AccountsTab studio={studio} />
      </MemoryRouter>
    );

    expect(await screen.findByText("Eksempler i demoen: kontoene under er laget av eksempelpersonene. Ingen har logget inn ekte.")).toBeTruthy();
    expect(requestAccountList).not.toHaveBeenCalled();

    const signedIn = (await screen.findByRole("button", { name: /Har logget inn \(\d+\)/ })).closest("section") as HTMLElement;
    const shown = names.filter((name) => within(signedIn).queryByText(name) !== null);
    expect(shown.length).toBeGreaterThan(0);
    expect(requestAccountList).not.toHaveBeenCalled();
  });

  test("utenfor demoen vises ingen eksempelmerknad", async () => {
    requestAccountList.mockResolvedValue({ ok: true, accounts: [], fetchedAt: "2026-11-24T10:00:00.000Z" });
    render(
      <MemoryRouter>
        <AccountsTab studio={studio} />
      </MemoryRouter>
    );

    expect(await screen.findByRole("button", { name: "Alt" })).toBeTruthy();
    expect(screen.queryByText(/Eksempler i demoen/)).toBeNull();
    expect(requestAccountList).toHaveBeenCalledTimes(1);
  });
});
