// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ConfirmProvider } from "../src/components/ConfirmProvider";
import type { Person } from "../src/types";
import type { Agreement } from "../src/utils/giving/agreements";
import type { GivingAccess } from "../src/utils/giving/access";
import type { Giver } from "../src/utils/giving/givers";
import type { GivingPurpose } from "../src/utils/giving/purposes";
import { formatKroner } from "../src/utils/giving/money";

// The givers page: who sees what, the list, and the new-giver form. Everything here is made up.

const { store, access, installation, listeners } = vi.hoisted(() => ({
  store: { givers: [] as Giver[], agreements: [] as Agreement[], persons: [] as Person[], purposes: [] as GivingPurpose[] },
  access: { loading: false, access: null as GivingAccess | null, state: "active" as string },
  installation: { demo: null as null | object },
  // The followers of the givers and agreements, as the database would call them after a change
  listeners: {
    givers: new Set<(list: Giver[]) => void>(),
    agreements: new Set<(list: Agreement[]) => void>(),
  },
}));

vi.mock("../src/demo", () => ({
  get DEMO() {
    return installation.demo;
  },
}));
vi.mock("../src/context/FirebaseDataContext", () => ({
  useFirebase: () => ({
    currentUser: { id: "kari", name: "Kari Nordmann", globalRole: "admin" },
    session: { status: "member" },
    allPersons: store.persons,
  }),
}));
vi.mock("../src/hooks/useGivingAccess", () => ({
  useGivingAccess: () => ({ loading: access.loading, access: access.access, state: access.state, reload: () => {} }),
}));
vi.mock("../src/services/firestore", () => ({
  subscribeCollection: (_name: string, onChange: (items: unknown[]) => void) => {
    onChange(store.persons);
    return () => {};
  },
}));
vi.mock("../src/services/giving/givers", () => ({
  subscribeGivers: vi.fn((onChange: (items: Giver[]) => void) => {
    listeners.givers.add(onChange);
    onChange(store.givers);
    return () => listeners.givers.delete(onChange);
  }),
  subscribeAgreements: (onChange: (items: Agreement[]) => void) => {
    listeners.agreements.add(onChange);
    onChange(store.agreements);
    return () => listeners.agreements.delete(onChange);
  },
  // A saved giver shows at once, as the database listener would show it
  saveGiver: vi.fn(async (giver: Giver) => {
    store.givers = [...store.givers.filter((one) => one.id !== giver.id), giver];
    listeners.givers.forEach((listener) => listener(store.givers));
  }),
  saveAgreements: vi.fn(async (list: Agreement[]) => {
    const ids = new Set(list.map((one) => one.id));
    store.agreements = [...store.agreements.filter((one) => !ids.has(one.id)), ...list];
    listeners.agreements.forEach((listener) => listener(store.agreements));
  }),
  logGiverOpened: vi.fn(async () => {}),
}));
vi.mock("../src/services/giving/purposes", () => ({
  subscribeGivingPurposes: (onChange: (items: GivingPurpose[]) => void) => {
    onChange(store.purposes);
    return () => {};
  },
}));

import { GiversTab } from "../src/pages/admin/tabs/GiversTab";
import { saveGiver, subscribeGivers } from "../src/services/giving/givers";

const STAMP = { version: 1, createdAt: "2026-01-01T10:00:00.000Z", createdBy: "kari", updatedAt: "2026-01-01T10:00:00.000Z", updatedBy: "kari" };

const OLA: Person = { id: "p-ola", name: "Ola Hansen", email: "ola@eksempel.example", phone: "900 00 001" } as Person;
const LISE: Person = { id: "p-lise", name: "Lise Dahl", email: "lise@eksempel.example" } as Person;

const GIVERS: Giver[] = [
  { id: "p-ola", personId: "p-ola", name: "Ola Hansen", active: true, ...STAMP },
  { id: "giver-anna", name: "Anna Utenfor", email: "anna@eksempel.example", active: true, ...STAMP },
  { id: "giver-tidligere", name: "Åse Tidligere", active: false, ...STAMP },
];

const AGREEMENT: Agreement = {
  id: "agreement-1",
  giverId: "p-ola",
  purposeId: "purpose-drift",
  amountOre: 120000,
  frequency: "maned",
  startDate: "2020-01-01",
  method: "vipps",
  status: "aktiv",
  ...STAMP,
} as Agreement;

const PURPOSES: GivingPurpose[] = [
  { id: "purpose-drift", name: "Menighetens arbeid", usage: "drift", active: true, createdAt: "", updatedAt: "", updatedBy: "kari" },
];

const ADMIN_WITH_GIVERE: GivingAccess = {
  address: "kari@eksempel.example",
  personId: "kari",
  name: "Kari Nordmann",
  overview: true,
  budget: true,
  individual: true,
  manage: true,
  googleId: "g-kari",
  version: 1,
};

const renderTab = (path = "/admin?tab=giver-givere") => {
  const showFeedback = vi.fn();
  render(
    <ConfirmProvider>
      <MemoryRouter initialEntries={[path]}>
        <GiversTab showFeedback={showFeedback} />
      </MemoryRouter>
    </ConfirmProvider>
  );
  return { showFeedback };
};

const useAsSigned = (state: string) => {
  access.loading = false;
  access.state = state;
  access.access = ADMIN_WITH_GIVERE;
};

beforeEach(() => {
  store.givers = [...GIVERS];
  store.agreements = [AGREEMENT];
  store.persons = [OLA, LISE];
  store.purposes = [...PURPOSES];
  useAsSigned("active");
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  installation.demo = null;
  access.access = null;
});

describe("Hvem som får se siden", () => {
  test("mens tilgangen leses, står det det", () => {
    access.loading = true;
    renderTab();
    expect(screen.getByText("Henter tilgangen din …")).toBeTruthy();
  });

  test("uten tilgangen «Givere» står det hvor den gis, og ingenting leses", () => {
    access.access = { ...ADMIN_WITH_GIVERE, individual: false, overview: true };
    renderTab();
    expect(screen.getByText("Du har ikke tilgang til givere. Å være administrator gir ikke tilgang.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Åpne Gaveinnstillinger" }).getAttribute("href")).toBe("/admin?tab=giver-innstillinger");
    expect(subscribeGivers).not.toHaveBeenCalled();
  });

  test("med «Givere», men ikke tatt i bruk ennå, står det det, og ingenting leses", () => {
    useAsSigned("needs-activation");
    renderTab();
    expect(screen.getByText("Tilgangen din er ikke tatt i bruk ennå, eller du er ikke logget inn med Google.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Åpne Gaveinnstillinger" })).toBeTruthy();
    expect(subscribeGivers).not.toHaveBeenCalled();
  });

  test("med «Givere» i bruk ser man listen", () => {
    renderTab();
    expect(screen.getByRole("searchbox", { name: "Søk etter navn" })).toBeTruthy();
    expect(subscribeGivers).toHaveBeenCalled();
  });
});

describe("Listen", () => {
  test("viser navn, ekstern-merket, avtalt per måned og status, og ikke aktive skjules", () => {
    renderTab();
    const table = screen.getByRole("table");
    const rows = within(table).getAllByRole("row").slice(1).map((row) => row.textContent ?? "");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain("Anna Utenfor");
    expect(rows[0]).toContain("Ekstern");
    expect(rows[0]).toContain("–");
    expect(rows[1]).toContain("Ola Hansen");
    expect(rows[1]).toContain(formatKroner(120000));
    expect(rows[1]).toContain("Aktiv");
    expect(screen.queryByRole("button", { name: "Åse Tidligere" })).toBeNull();
  });

  test("«Vis ikke aktive» viser de ikke aktive også", () => {
    renderTab();
    fireEvent.click(screen.getByRole("checkbox", { name: "Vis ikke aktive" }));
    expect(screen.getByRole("button", { name: "Åse Tidligere" })).toBeTruthy();
    expect(screen.getByRole("table").textContent).toContain("Ikke aktiv");
  });

  test("søk på navn filtrerer listen", () => {
    renderTab();
    fireEvent.change(screen.getByRole("searchbox", { name: "Søk etter navn" }), { target: { value: "anna" } });
    expect(screen.getByRole("button", { name: "Anna Utenfor" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Ola Hansen" })).toBeNull();
  });

  test("summen står under listen og er over de aktive givere", () => {
    renderTab();
    expect(screen.getByText(/^Avtalt per måned til sammen/).textContent).toBe(`Avtalt per måned til sammen: ${formatKroner(120000)}`);
  });

  test("uten givere står det ingen givere ennå", () => {
    store.givers = [];
    renderTab();
    expect(screen.getByText("Ingen givere ennå.")).toBeTruthy();
  });

  test("i demoen står advarselen øverst", () => {
    installation.demo = {};
    renderTab();
    expect(screen.getByText("Demo: alt er synlig for alle. Skriv aldri inn ekte navn eller beløp.")).toBeTruthy();
  });

  test("en giver som ikke finnes i adressen, får beskjed og en vei tilbake", () => {
    renderTab("/admin?tab=giver-givere&giver=finnes-ikke");
    expect(screen.getByText("Giveren finnes ikke.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tilbake til givere" })).toBeTruthy();
  });
});

describe("Ny giver", () => {
  test("ingen av valgene er satt fra start", () => {
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: "Ny giver" }));
    expect((screen.getByRole("radio", { name: "Person i registeret" }) as HTMLInputElement).checked).toBe(false);
    expect((screen.getByRole("radio", { name: "Ekstern giver" }) as HTMLInputElement).checked).toBe(false);
  });

  test("en person i registeret som ikke er giver, opprettes som giver og åpnes", async () => {
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: "Ny giver" }));
    fireEvent.click(screen.getByRole("radio", { name: "Person i registeret" }));
    const form = within(screen.getByRole("region", { name: "Ny giver" }));
    fireEvent.change(form.getByRole("searchbox", { name: "Søk etter person" }), { target: { value: "Lise" } });
    fireEvent.click(form.getByRole("button", { name: "Lise Dahl" }));
    fireEvent.click(form.getByRole("button", { name: "Opprett giver" }));

    expect(saveGiver).toHaveBeenCalledTimes(1);
    const [giver, byPersonId] = vi.mocked(saveGiver).mock.calls[0];
    expect(giver).toMatchObject({ id: "p-lise", personId: "p-lise", name: "Lise Dahl", active: true });
    expect(byPersonId).toBe("kari");
    await vi.waitFor(() => expect(screen.getByRole("heading", { name: /Lise Dahl/ })).toBeTruthy());
  });

  test("en person som alt er giver, åpnes med beskjeden", () => {
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: "Ny giver" }));
    fireEvent.click(screen.getByRole("radio", { name: "Person i registeret" }));
    const form = within(screen.getByRole("region", { name: "Ny giver" }));
    fireEvent.change(form.getByRole("searchbox", { name: "Søk etter person" }), { target: { value: "Ola" } });
    fireEvent.click(form.getByRole("button", { name: "Ola Hansen" }));

    expect(screen.getByText("Personen er alt giver.")).toBeTruthy();
    expect(saveGiver).not.toHaveBeenCalled();
  });

  test("en ekstern giver med samme navn spørres først", async () => {
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: "Ny giver" }));
    fireEvent.click(screen.getByRole("radio", { name: "Ekstern giver" }));
    fireEvent.change(screen.getByLabelText("Navn"), { target: { value: "anna utenfor" } });
    fireEvent.click(screen.getByRole("button", { name: "Opprett giver" }));

    expect(await screen.findByText("Det finnes allerede en giver med dette navnet. Opprette likevel?")).toBeTruthy();
    expect(saveGiver).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Opprett likevel" }));
    await vi.waitFor(() => expect(saveGiver).toHaveBeenCalledTimes(1));
  });

  test("en ekstern giver uten navn får beskjed og lagres ikke", () => {
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: "Ny giver" }));
    fireEvent.click(screen.getByRole("radio", { name: "Ekstern giver" }));
    fireEvent.click(screen.getByRole("button", { name: "Opprett giver" }));

    expect(screen.getByRole("alert").textContent).toBe("Skriv et navn.");
    expect(saveGiver).not.toHaveBeenCalled();
  });
});
