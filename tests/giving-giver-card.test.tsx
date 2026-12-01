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
import { getWriteError } from "../src/services/writeErrors";

// The giver card: the contact details, the fixed agreements and what can be done with them. Everything here is made up.

const { store, listeners } = vi.hoisted(() => ({
  store: { givers: [] as Giver[], agreements: [] as Agreement[], persons: [] as Person[], purposes: [] as GivingPurpose[] },
  listeners: {
    givers: new Set<(list: Giver[]) => void>(),
    agreements: new Set<(list: Agreement[]) => void>(),
  },
}));

vi.mock("../src/demo", () => ({ DEMO: null }));
vi.mock("../src/context/FirebaseDataContext", () => ({
  useFirebase: () => ({
    currentUser: { id: "kari", name: "Kari Nordmann", globalRole: "admin" },
    session: { status: "member" },
    allPersons: store.persons,
  }),
}));
vi.mock("../src/hooks/useGivingAccess", () => ({
  useGivingAccess: () => ({
    loading: false,
    state: "active",
    reload: () => {},
    access: { address: "kari@eksempel.example", personId: "kari", name: "Kari", overview: true, budget: true, individual: true, manage: true, googleId: "g", version: 1 } as GivingAccess,
  }),
}));
vi.mock("../src/services/firestore", () => ({
  subscribeCollection: (_name: string, onChange: (items: unknown[]) => void) => {
    onChange(store.persons);
    return () => {};
  },
}));
vi.mock("../src/services/giving/purposes", () => ({
  subscribeGivingPurposes: (onChange: (items: GivingPurpose[]) => void) => {
    onChange(store.purposes);
    return () => {};
  },
}));
vi.mock("../src/services/giving/givers", () => ({
  subscribeGivers: (onChange: (items: Giver[]) => void) => {
    listeners.givers.add(onChange);
    onChange(store.givers);
    return () => listeners.givers.delete(onChange);
  },
  subscribeAgreements: (onChange: (items: Agreement[]) => void) => {
    listeners.agreements.add(onChange);
    onChange(store.agreements);
    return () => listeners.agreements.delete(onChange);
  },
  saveGiver: vi.fn(async () => {}),
  saveAgreements: vi.fn(async () => {}),
  logGiverOpened: vi.fn(async () => {}),
}));

import { GiversTab } from "../src/pages/admin/tabs/GiversTab";
import { logGiverOpened, saveAgreements, saveGiver } from "../src/services/giving/givers";

const STAMP = { version: 1, createdAt: "2026-01-01T10:00:00.000Z", createdBy: "kari", updatedAt: "2026-01-01T10:00:00.000Z", updatedBy: "kari" };

const OLA: Person = { id: "p-ola", name: "Ola Hansen", email: "ola@eksempel.example", phone: "900 00 001" } as Person;
const LISE: Person = { id: "p-lise", name: "Lise Dahl", email: "lise@eksempel.example" } as Person;

const PURPOSES: GivingPurpose[] = [
  { id: "purpose-drift", name: "Menighetens arbeid", usage: "drift", active: true, createdAt: "", updatedAt: "", updatedBy: "kari" },
  { id: "purpose-gammel", name: "Gammelt formål", usage: "drift", active: false, createdAt: "", updatedAt: "", updatedBy: "kari" },
];

const agreement = (id: string, giverId: string, overrides: Partial<Agreement> = {}): Agreement =>
  ({
    id,
    giverId,
    purposeId: "purpose-drift",
    amountOre: 120000,
    frequency: "maned",
    startDate: "2020-01-01",
    method: "vipps",
    status: "aktiv",
    ...STAMP,
    ...overrides,
  }) as Agreement;

const ANNA: Giver = { id: "giver-anna", name: "Anna Utenfor", email: "anna@eksempel.example", active: true, ...STAMP };

const renderCard = (giverId: string) => {
  const showFeedback = vi.fn();
  render(
    <ConfirmProvider>
      <MemoryRouter initialEntries={[`/admin?tab=giver-givere&giver=${giverId}`]}>
        <GiversTab showFeedback={showFeedback} />
      </MemoryRouter>
    </ConfirmProvider>
  );
  return { showFeedback };
};

beforeEach(() => {
  store.givers = [
    { id: "p-ola", personId: "p-ola", name: "Ola Hansen", active: true, ...STAMP },
    ANNA,
    { id: "giver-logg", name: "Logg Testsen", active: true, ...STAMP },
    { id: "p-borte", personId: "p-borte", name: "Borte Person", active: true, ...STAMP },
  ];
  store.agreements = [agreement("agreement-ola", "p-ola")];
  store.persons = [OLA, LISE];
  store.purposes = [...PURPOSES];
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Logging av åpnede giverkort", () => {
  test("et giverkort som åpnes, skrives i loggen én gang, også når det vises på nytt", () => {
    const first = renderCard("giver-logg");
    expect(logGiverOpened).toHaveBeenCalledTimes(1);
    expect(logGiverOpened).toHaveBeenCalledWith("giver-logg", "kari");
    cleanup();
    renderCard("giver-logg");
    expect(logGiverOpened).toHaveBeenCalledTimes(1);
    expect(first.showFeedback).not.toHaveBeenCalled();
  });
});

describe("Om giveren", () => {
  test("en person viser e-post og telefon fra registeret", () => {
    renderCard("p-ola");
    expect(screen.getByText("ola@eksempel.example")).toBeTruthy();
    expect(screen.getByText("900 00 001")).toBeTruthy();
  });

  test("en person som er borte fra registeret, står det med", () => {
    renderCard("p-borte");
    expect(screen.getAllByText("Ikke lenger i registeret")).toHaveLength(2);
    expect(screen.getByRole("heading", { name: /Borte Person/ })).toBeTruthy();
  });

  test("en person har ingen «Rediger» og ingen «Koble til person»", () => {
    renderCard("p-ola");
    expect(screen.queryByRole("button", { name: "Rediger" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Koble til person" })).toBeNull();
    expect(screen.getByRole("button", { name: "Sett som ikke aktiv" })).toBeTruthy();
  });

  test("statusknappen lagrer giveren med navnet fra registeret", async () => {
    const { showFeedback } = renderCard("p-ola");
    fireEvent.click(screen.getByRole("button", { name: "Sett som ikke aktiv" }));

    await vi.waitFor(() => expect(saveGiver).toHaveBeenCalledTimes(1));
    const [giver, byPersonId] = vi.mocked(saveGiver).mock.calls[0];
    expect(giver).toMatchObject({ id: "p-ola", personId: "p-ola", name: "Ola Hansen", active: false, version: 2 });
    expect(byPersonId).toBe("kari");
    await vi.waitFor(() => expect(showFeedback).toHaveBeenCalledWith("Giveren er satt som ikke aktiv."));
  });

  test("en ekstern giver kan redigeres", async () => {
    renderCard("giver-anna");
    fireEvent.click(screen.getByRole("button", { name: "Rediger" }));
    fireEvent.change(screen.getByLabelText("Navn"), { target: { value: "Anna Nordli" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));

    await vi.waitFor(() => expect(saveGiver).toHaveBeenCalledTimes(1));
    expect(vi.mocked(saveGiver).mock.calls[0][0]).toMatchObject({ id: "giver-anna", name: "Anna Nordli", email: "anna@eksempel.example" });
  });

  test("en ekstern giver kobles til en person: e-post og telefon fjernes, og navnet tas fra registeret", async () => {
    renderCard("giver-anna");
    fireEvent.click(screen.getByRole("button", { name: "Koble til person" }));
    fireEvent.change(screen.getByRole("searchbox", { name: "Søk etter person" }), { target: { value: "Lise" } });
    fireEvent.click(screen.getByRole("button", { name: "Lise Dahl" }));
    fireEvent.click(await screen.findByRole("button", { name: "Koble til" }));

    await vi.waitFor(() => expect(saveGiver).toHaveBeenCalledTimes(1));
    const [giver] = vi.mocked(saveGiver).mock.calls[0];
    expect(giver).toMatchObject({ id: "giver-anna", personId: "p-lise", name: "Lise Dahl" });
    expect(giver).not.toHaveProperty("email");
  });

  test("en person som ikke lagres, gir en feilmelding som sier å prøve igjen", async () => {
    vi.mocked(saveGiver).mockRejectedValueOnce(new Error("Regelen sa nei"));
    renderCard("p-ola");
    fireEvent.click(screen.getByRole("button", { name: "Sett som ikke aktiv" }));

    await vi.waitFor(() => expect(getWriteError()?.action).toContain("last siden på nytt og prøv igjen"));
  });
});

describe("Faste avtaler", () => {
  test("Vipps- og banklinjen står alltid over avtalene", () => {
    renderCard("giver-anna");
    expect(screen.getByText("Dette er det giveren har sagt. Avtalen er ikke bekreftet hos Vipps eller banken.")).toBeTruthy();
  });

  test("uten avtaler står det ingen faste avtaler", () => {
    renderCard("giver-anna");
    expect(screen.getByText("Ingen faste avtaler.")).toBeTruthy();
  });

  test("en aktiv avtale kan rettes, få nytt beløp, pauses og avsluttes", () => {
    renderCard("p-ola");
    const row = screen.getByRole("listitem");
    for (const label of ["Rett opplysninger", "Nytt beløp", "Sett på pause", "Avslutt"]) {
      expect(within(row).getByRole("button", { name: label }), label).toBeTruthy();
    }
    expect(within(row).queryByRole("button", { name: "Start igjen" })).toBeNull();
  });

  test("en avtale på pause kan startes igjen eller avsluttes, men ikke få nytt beløp", () => {
    store.agreements = [agreement("agreement-pause", "giver-anna", { status: "pause" })];
    renderCard("giver-anna");
    const row = screen.getByRole("listitem");
    expect(within(row).getByRole("button", { name: "Start igjen" })).toBeTruthy();
    expect(within(row).getByRole("button", { name: "Avslutt" })).toBeTruthy();
    expect(within(row).queryByRole("button", { name: "Nytt beløp" })).toBeNull();
    expect(within(row).queryByRole("button", { name: "Sett på pause" })).toBeNull();
  });

  test("en avsluttet avtale kan bare rettes", () => {
    store.agreements = [agreement("agreement-ferdig", "giver-anna", { status: "avsluttet", endDate: "2025-12-31" })];
    renderCard("giver-anna");
    const row = screen.getByRole("listitem");
    expect(within(row).getByRole("button", { name: "Rett opplysninger" })).toBeTruthy();
    for (const label of ["Nytt beløp", "Sett på pause", "Start igjen", "Avslutt"]) {
      expect(within(row).queryByRole("button", { name: label }), label).toBeNull();
    }
  });

  test("nytt beløp lagres i én sending: den gamle avsluttes dagen før, og en ny starter", async () => {
    renderCard("p-ola");
    fireEvent.click(screen.getByRole("button", { name: "Nytt beløp" }));
    fireEvent.change(screen.getByLabelText("Nytt beløp"), { target: { value: "1500" } });
    fireEvent.change(screen.getByLabelText("Fra dato"), { target: { value: "01.06.2026" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre nytt beløp" }));

    await vi.waitFor(() => expect(saveAgreements).toHaveBeenCalledTimes(1));
    const [list] = vi.mocked(saveAgreements).mock.calls[0];
    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({ id: "agreement-ola", status: "avsluttet", endDate: "2026-05-31" });
    expect(list[1]).toMatchObject({ giverId: "p-ola", amountOre: 150000, startDate: "2026-06-01", status: "aktiv" });
  });

  test("på pause lagres avtalen med status pause, uten spørsmål", async () => {
    renderCard("p-ola");
    fireEvent.click(screen.getByRole("button", { name: "Sett på pause" }));

    await vi.waitFor(() => expect(saveAgreements).toHaveBeenCalledTimes(1));
    expect(vi.mocked(saveAgreements).mock.calls[0][0]).toMatchObject([{ id: "agreement-ola", status: "pause" }]);
  });

  test("avslutt krever en sluttdato, og lagrer avtalen som avsluttet", async () => {
    renderCard("p-ola");
    fireEvent.click(screen.getByRole("button", { name: "Avslutt" }));
    fireEvent.click(screen.getByRole("button", { name: "Avslutt avtalen" }));
    expect(screen.getByRole("alert").textContent).toBe("Skriv sluttdatoen.");
    expect(saveAgreements).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Sluttdato"), { target: { value: "30.06.2026" } });
    fireEvent.click(screen.getByRole("button", { name: "Avslutt avtalen" }));

    await vi.waitFor(() => expect(saveAgreements).toHaveBeenCalledTimes(1));
    expect(vi.mocked(saveAgreements).mock.calls[0][0]).toMatchObject([{ id: "agreement-ola", status: "avsluttet", endDate: "2026-06-30" }]);
  });

  test("rett opplysninger lagrer den samme avtalen med de nye verdiene", async () => {
    renderCard("p-ola");
    fireEvent.click(screen.getByRole("button", { name: "Rett opplysninger" }));
    fireEvent.change(screen.getByLabelText("Beløp"), { target: { value: "1300" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));

    await vi.waitFor(() => expect(saveAgreements).toHaveBeenCalledTimes(1));
    expect(vi.mocked(saveAgreements).mock.calls[0][0]).toMatchObject([{ id: "agreement-ola", amountOre: 130000, status: "aktiv" }]);
  });

  test("ny avtale starter tom, og lagres når alt er fylt ut", async () => {
    renderCard("giver-anna");
    fireEvent.click(screen.getByRole("button", { name: "Ny avtale" }));
    expect((screen.getByLabelText("Gaveformål") as HTMLSelectElement).value).toBe("");
    expect((screen.getByLabelText("Hvor ofte") as HTMLSelectElement).value).toBe("");
    expect((screen.getByLabelText("Betalingsmåte") as HTMLSelectElement).value).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Lagre avtalen" }));
    expect(screen.getByRole("alert").textContent).toBe("Velg gaveformål.");
    expect(saveAgreements).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Gaveformål"), { target: { value: "purpose-drift" } });
    fireEvent.change(screen.getByLabelText("Beløp"), { target: { value: "500" } });
    fireEvent.change(screen.getByLabelText("Hvor ofte"), { target: { value: "kvartal" } });
    fireEvent.change(screen.getByLabelText("Startdato"), { target: { value: "01.02.2026" } });
    fireEvent.change(screen.getByLabelText("Betalingsmåte"), { target: { value: "bank" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre avtalen" }));

    await vi.waitFor(() => expect(saveAgreements).toHaveBeenCalledTimes(1));
    const [list] = vi.mocked(saveAgreements).mock.calls[0];
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ giverId: "giver-anna", purposeId: "purpose-drift", amountOre: 50000, frequency: "kvartal", startDate: "2026-02-01", method: "bank", status: "aktiv" });
  });

  test("uten gaveformål i bruk sier det, og lagring er slått av", () => {
    store.purposes = [PURPOSES[1]];
    renderCard("giver-anna");
    fireEvent.click(screen.getByRole("button", { name: "Ny avtale" }));
    expect(screen.getByText("Legg inn et gaveformål først (Gaver → Gaveformål, administrator).")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Lagre avtalen" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
