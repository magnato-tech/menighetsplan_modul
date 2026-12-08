// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CMS_COLLECTIONS, COLLECTIONS } from "../src/data/collections";
import { ADDONS_DOC_ID, ADDONS_RECORD } from "../src/utils/addons";
import { SURFACES_DOC_ID, SURFACES_RECORD } from "../src/data/settingsRecords";
import type { Assignment, Gathering, Group, Person, Task } from "../src/types";
import { clearCollections, offline, seed, stored } from "./support/offlineFirestore";
import { resetSession, startAsPerson } from "./support/session";

vi.mock("../src/firebase", async () => (await import("./support/offlineFirestore")).firebaseModuleMock);
vi.mock("../src/services/auth", async () => (await import("./support/session")).authModuleMock);

import { FirebaseDataProvider, useFirebase } from "../src/context/FirebaseDataContext";
import { CmsProvider } from "../src/context/CmsContext";
import { PersonOverviewTab } from "../src/pages/admin/tabs/PersonOverviewTab";
import { LeaderPersonOverviewPage } from "../src/pages/LeaderPersonOverviewPage";
import { Header } from "../src/components/Header";

const inDaysAt = (days: number, hour = 11): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const persons: Person[] = [
  { id: "admin-1", name: "Kari Leder", email: "kari@eksempel.no", globalRole: "admin" },
  { id: "leader-1", name: "Ola Teamleder", email: "ola@eksempel.no", globalRole: "member" },
  { id: "vol-1", name: "Per Frivillig", email: "per@eksempel.no", globalRole: "member" },
  { id: "vol-2", name: "Anne Utenoppgaver", email: "anne@eksempel.no", globalRole: "member" },
  { id: "vol-3", name: "Lisa Lovsang", email: "lisa@eksempel.no", globalRole: "member" },
];

const groups: Group[] = [
  { id: "g-lyd", name: "Lydteam", leaderIds: ["leader-1"], memberIds: ["leader-1", "vol-1", "vol-2"] },
  { id: "g-lovsang", name: "Lovsangsteam", leaderIds: ["admin-1"], memberIds: ["admin-1", "vol-3"] },
];

const gatherings: Gathering[] = [
  { id: "m-snart", groupId: "g-lyd", title: "Søndagsgudstjeneste", startsAt: inDaysAt(10, 11), visibility: "offentlig", isPublic: true },
  { id: "m-samme-dag", groupId: "g-lovsang", title: "Kveldsmøte", startsAt: inDaysAt(10, 18), visibility: "offentlig", isPublic: true },
  { id: "m-langt-frem", groupId: "g-lyd", title: "Semesterfest", startsAt: inDaysAt(160, 11), visibility: "offentlig", isPublic: true },
  { id: "m-lovsang-frem", groupId: "g-lovsang", title: "Lovsangskveld", startsAt: inDaysAt(190, 19), visibility: "intern", isPublic: false },
];

const tasks: Task[] = [
  { id: "t-lyd-snart", gatheringId: "m-snart", groupId: "g-lyd", title: "Lydtekniker", status: "confirmed", neededCount: 1 },
  { id: "t-lovsang-samme", gatheringId: "m-samme-dag", groupId: "g-lovsang", title: "Forsanger", status: "assigned", neededCount: 1 },
  { id: "t-lyd-frem", gatheringId: "m-langt-frem", groupId: "g-lyd", title: "Mikser", status: "assigned", neededCount: 1 },
  { id: "t-lovsang-frem", gatheringId: "m-lovsang-frem", groupId: "g-lovsang", title: "Piano", status: "confirmed", neededCount: 1 },
  { id: "t-ledig", gatheringId: "m-langt-frem", groupId: "g-lyd", title: "Rigging", status: "open", neededCount: 1 },
];

const assignments: Assignment[] = [
  { id: "a1", taskId: "t-lyd-snart", personId: "vol-1", personName: "Per Frivillig", response: "confirmed", gatheringId: "m-snart", gatheringGroupId: "g-lyd", taskGroupId: "g-lyd", gatheringPublic: true },
  { id: "a2", taskId: "t-lovsang-samme", personId: "vol-1", personName: "Per Frivillig", response: "pending", gatheringId: "m-samme-dag", gatheringGroupId: "g-lovsang", taskGroupId: "g-lovsang", gatheringPublic: true },
  { id: "a3", taskId: "t-lyd-frem", personId: "vol-1", personName: "Per Frivillig", response: "pending", gatheringId: "m-langt-frem", gatheringGroupId: "g-lyd", taskGroupId: "g-lyd", gatheringPublic: true },
  { id: "a4", taskId: "t-lovsang-frem", personId: "vol-3", personName: "Lisa Lovsang", response: "confirmed", gatheringId: "m-lovsang-frem", gatheringGroupId: "g-lovsang", taskGroupId: "g-lovsang", gatheringPublic: false },
];

function seedBase(scope: "own_group" | "all_groups" = "own_group") {
  seed(COLLECTIONS.PERSONS, persons);
  seed(COLLECTIONS.GROUPS, groups);
  seed(COLLECTIONS.GATHERINGS, gatherings);
  seed(COLLECTIONS.TASKS, tasks);
  seed(COLLECTIONS.ASSIGNMENTS, assignments);
  seed(CMS_COLLECTIONS.SETTINGS, [
    { id: ADDONS_DOC_ID, recordType: ADDONS_RECORD, on: {}, leaderPersonOverviewScope: scope },
    { id: SURFACES_DOC_ID, recordType: SURFACES_RECORD, minSide: true, ownWebsite: true },
  ]);
}

function Harness({ children, route = "/admin?tab=personoversikt" }: { children: React.ReactNode; route?: string }) {
  return (
    <MemoryRouter initialEntries={[route]}>
      <FirebaseDataProvider>
        <CmsProvider>{children}</CmsProvider>
      </FirebaseDataProvider>
    </MemoryRouter>
  );
}

beforeEach(async () => {
  await offline;
  resetSession();
  await clearCollections([
    COLLECTIONS.PERSONS,
    COLLECTIONS.GROUPS,
    COLLECTIONS.GATHERINGS,
    COLLECTIONS.TASKS,
    COLLECTIONS.ASSIGNMENTS,
    CMS_COLLECTIONS.SETTINGS,
  ]);
});

afterEach(() => {
  cleanup();
  resetSession();
});

describe("Personoversikt UI for administrator og gruppeledere", () => {
  test("administrator ser hele semesteret, søker, filtrerer, bytter mellom nøyaktig to innsynsvalg, og ser live endringer", async () => {
    startAsPerson(persons[0].id);
    seedBase("own_group");

    let assignFn: ((taskId: string, personId: string, response: "confirmed" | "pending") => unknown) | null = null;
    function AssignSpy() {
      const { assignTaskToPerson } = useFirebase();
      assignFn = assignTaskToPerson;
      return null;
    }

    const showFeedback = vi.fn();
    render(
      <Harness>
        <AssignSpy />
        <PersonOverviewTab showFeedback={showFeedback} />
      </Harness>
    );

    const listSection = await screen.findByRole("region", { name: "Personliste" });
    await waitFor(() => expect(within(listSection).getByText("2 forespurt")).toBeTruthy());

    // Exactly two scope radio options: Kun egen gruppe and Alle grupper
    const scopeGroup = screen.getByRole("radiogroup", { name: /Gruppeledernes innsyn/i });
    const radios = within(scopeGroup).getAllByRole("radio");
    expect(radios.map((r) => r.textContent)).toEqual(["Kun egen gruppe", "Alle grupper"]);
    expect(radios[0].getAttribute("aria-checked")).toBe("true");

    // Select Per Frivillig and verify long-horizon tasks (160 days ahead) + statuses
    fireEvent.click(within(listSection).getByRole("button", { name: /Per Frivillig/ }));

    const detailSection = await screen.findByRole("region", { name: "Oppgaveplan for Per Frivillig" });
    await waitFor(() => expect(within(detailSection).getByText("Lydtekniker")).toBeTruthy());
    expect(within(detailSection).getByText("Forsanger")).toBeTruthy();
    expect(within(detailSection).getByText("Semesterfest")).toBeTruthy();
    expect(within(detailSection).getByText("Mikser")).toBeTruthy();
    expect(within(detailSection).getByText(/Flere oppgaver på samme dato/)).toBeTruthy();
    expect(within(detailSection).getByText("1 bekreftet")).toBeTruthy();
    expect(within(detailSection).getByText("2 forespurt")).toBeTruthy();

    // Filter: Ingen oppgaver shows Anne Utenoppgaver
    fireEvent.click(screen.getByRole("button", { name: /^Ingen oppgaver \(/ }));
    expect(within(listSection).getByText("Anne Utenoppgaver")).toBeTruthy();
    expect(within(listSection).queryByText("Per Frivillig")).toBeNull();

    // Switch back to Alle and test search
    fireEvent.click(screen.getByRole("button", { name: /^Alle \(/ }));
    fireEvent.change(screen.getByRole("searchbox", { name: /Søk i personoversikt/i }), {
      target: { value: "Lisa" },
    });
    expect(within(listSection).getByText("Lisa Lovsang")).toBeTruthy();
    expect(within(listSection).queryByText("Anne Utenoppgaver")).toBeNull();
    fireEvent.change(screen.getByRole("searchbox", { name: /Søk i personoversikt/i }), {
      target: { value: "" },
    });

    // Live update from program/staffing action reflects immediately in Personoversikt
    fireEvent.click(within(listSection).getByText("Anne Utenoppgaver"));
    expect(within(screen.getByRole("region", { name: "Oppgaveplan for Anne Utenoppgaver" })).getByText("Ingen kommende oppgaver")).toBeTruthy();

    act(() => {
      assignFn?.("t-ledig", "vol-2", "confirmed");
    });

    await waitFor(() => {
      const anneDetail = screen.getByRole("region", { name: "Oppgaveplan for Anne Utenoppgaver" });
      expect(within(anneDetail).getByText("Rigging")).toBeTruthy();
    });

    // Switch scope to Alle grupper and verify persistence and ability to switch back
    fireEvent.click(within(scopeGroup).getByRole("radio", { name: "Alle grupper" }));
    await waitFor(async () => {
      const saved = await stored(CMS_COLLECTIONS.SETTINGS, ADDONS_DOC_ID);
      expect(saved?.leaderPersonOverviewScope).toBe("all_groups");
      expect(within(scopeGroup).getByRole("radio", { name: "Alle grupper" }).getAttribute("aria-checked")).toBe("true");
    });
    expect(showFeedback).toHaveBeenCalled();

    fireEvent.click(within(scopeGroup).getByRole("radio", { name: "Kun egen gruppe" }));
    await waitFor(async () => {
      const saved = await stored(CMS_COLLECTIONS.SETTINGS, ADDONS_DOC_ID);
      expect(saved?.leaderPersonOverviewScope).toBe("own_group");
    });
  });

  test("gruppeleder med «Kun egen gruppe» ser bare egne grupper og oppgaver", async () => {
    startAsPerson(persons[1].id); // Ola Teamleder (leder kun g-lyd)
    seedBase("own_group");

    render(
      <Harness route="/leder/personoversikt">
        <Header />
        <LeaderPersonOverviewPage />
      </Harness>
    );

    await waitFor(() => expect(screen.getByText("Innsyn: Kun egen gruppe")).toBeTruthy());
    expect(screen.getByRole("link", { name: "Personoversikt" })).toBeTruthy();

    const listSection = screen.getByRole("region", { name: "Personliste" });
    await waitFor(() => expect(within(listSection).getByText("Per Frivillig")).toBeTruthy());
    expect(within(listSection).queryByText("Lisa Lovsang")).toBeNull();

    fireEvent.click(within(listSection).getByText("Per Frivillig"));
    const detailSection = screen.getByRole("region", { name: "Oppgaveplan for Per Frivillig" });
    await waitFor(() => expect(within(detailSection).getByText("Lydtekniker")).toBeTruthy());
    expect(within(detailSection).getByText("Mikser")).toBeTruthy();
    // Forsanger belongs to g-lovsang and must not appear in own_group mode
    expect(within(detailSection).queryByText("Forsanger")).toBeNull();
  });

  test("gruppeleder med «Alle grupper» ser oppgaver på tvers uten redigeringsrett i andre grupper", async () => {
    startAsPerson(persons[1].id); // Ola Teamleder (leder kun g-lyd)
    seedBase("all_groups");

    render(
      <Harness route="/leder/personoversikt">
        <LeaderPersonOverviewPage />
      </Harness>
    );

    await waitFor(() => expect(screen.getByText("Innsyn: Alle grupper")).toBeTruthy());

    const listSection = screen.getByRole("region", { name: "Personliste" });
    await waitFor(() => expect(within(listSection).getByText("Lisa Lovsang")).toBeTruthy());

    // Check Per Frivillig: sees both g-lyd (Administrer -> /leder/samling/...) and g-lovsang (Kun innsyn -> /samling/...)
    fireEvent.click(within(listSection).getByText("Per Frivillig"));
    const detailSection = screen.getByRole("region", { name: "Oppgaveplan for Per Frivillig" });
    await waitFor(() => expect(within(detailSection).getByText("Forsanger")).toBeTruthy());
    expect(within(detailSection).getByText("Kun innsyn")).toBeTruthy();

    const adminLinks = within(detailSection).getAllByRole("link", { name: "Administrer" });
    expect(adminLinks.every((link) => link.getAttribute("href")?.startsWith("/leder/samling/"))).toBe(true);

    const readOnlyLink = within(detailSection).getByRole("link", { name: "Kjøreplan" });
    expect(readOnlyLink.getAttribute("href")).toBe("/samling/m-samme-dag");
  });

  test("vanlig medlem ser ikke Personoversikt i menyen og blokkeres på /leder/personoversikt", async () => {
    startAsPerson(persons[2].id); // Per Frivillig (ikke gruppeleder)
    seedBase("all_groups");

    render(
      <Harness route="/leder/personoversikt">
        <Header />
        <LeaderPersonOverviewPage />
      </Harness>
    );

    await waitFor(() => expect(screen.getByText("Personoversikt krever gruppeledertilgang")).toBeTruthy());
    expect(screen.queryByRole("link", { name: "Personoversikt" })).toBeNull();
  });
});
