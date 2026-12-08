// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import * as printDoc from "../src/utils/worshipPrintDocument";
import { WORSHIP_VIEW_STORAGE_KEY, WorshipPlanPanel } from "../src/pages/myPage/WorshipPlanPanel";

// The Gudstjenester tab on Min side. Today is fixed to 10 January 2027; the nearest service opens.

const ctx = vi.hoisted(() => ({
  gatherings: [] as unknown[],
  tasks: [] as unknown[],
  assignments: [] as unknown[],
  groups: [] as unknown[],
  allPersons: [] as { id: string; name: string; globalRole: string }[],
  congregationNames: [] as { id: string; personId: string; name: string }[],
  currentUser: { id: "kari", globalRole: "member" },
  names: { kari: "Kari Nordmann", ola: "Ola Hansen" } as Record<string, string>,
  watchGatheringAssignments: () => () => undefined,
  assignTaskToPerson: vi.fn(() => ({ success: true })),
  removeAssignment: vi.fn(() => ({ success: true })),
}));
vi.mock("../src/context/FirebaseDataContext", () => ({
  useFirebase: () => ({
    ...ctx,
    volunteerRoles: [],
    getPersonById: (id: string) => (ctx.names[id] ? { id, name: ctx.names[id], globalRole: "member" } : undefined),
  }),
}));

const service = (id: string, startsAt: string) => ({
  id,
  groupId: "menigheten",
  title: "Gudstjeneste",
  startsAt,
  visibility: "offentlig",
  isGudstjeneste: true,
  programSchedule: [
    { id: "p1", time: "11:00", title: "Lyd", taskId: "t1" },
  ],
});

const Probe = () => {
  const location = useLocation();
  return <div data-testid="adresse">{location.pathname + location.search}</div>;
};

const renderPanel = () =>
  render(
    <MemoryRouter initialEntries={["/minside"]}>
      <Routes>
        <Route path="/minside" element={<WorshipPlanPanel />} />
        <Route path="*" element={<Probe />} />
      </Routes>
    </MemoryRouter>
  );

// The two folding headers, nearest first
const folds = () => screen.getAllByRole("button").filter((button) => button.hasAttribute("aria-expanded"));

beforeEach(() => {
  localStorage.removeItem(WORSHIP_VIEW_STORAGE_KEY);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2027, 0, 10, 12, 0, 0));
  ctx.gatherings = [service("g1", "2027-01-17T11:00:00Z"), service("g2", "2027-01-24T11:00:00Z")];
  ctx.tasks = [
    { id: "t1", gatheringId: "g1", groupId: "group-lyd", title: "Lyd", status: "assigned", neededCount: 1 },
    { id: "t2", gatheringId: "g2", groupId: "group-kjokken", title: "Kaffe", status: "assigned", neededCount: 1 },
  ];
  ctx.assignments = [
    { id: "a1", taskId: "t1", personId: "kari", response: "confirmed" },
    { id: "a2", taskId: "t2", personId: "kari", response: "confirmed" },
  ];
  ctx.groups = [];
  ctx.names = { kari: "Kari Nordmann", ola: "Ola Hansen", per: "Per Vikar" };
  ctx.allPersons = [
    { id: "kari", name: "Kari Nordmann", globalRole: "member" },
    { id: "ola", name: "Ola Hansen", globalRole: "member" },
    { id: "per", name: "Per Vikar", globalRole: "member" },
  ];
  ctx.congregationNames = ctx.allPersons.map((p) => ({ id: p.id, personId: p.id, name: p.name }));
  ctx.currentUser = { id: "kari", globalRole: "member" };
  ctx.assignTaskToPerson.mockClear();
  ctx.removeAssignment.mockClear();
});

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

describe("Gudstjenester på Min side", () => {
  test("alle gudstjenester starter sammenslått for å gi oversikt", () => {
    renderPanel();
    expect(folds().map((button) => button.getAttribute("aria-expanded"))).toEqual(["false", "false"]);
    expect(screen.queryByText("Kari Nordmann")).toBeNull();
    expect(screen.queryByText("Kaffe")).toBeNull();
    fireEvent.click(folds()[0]);
    expect(folds().map((button) => button.getAttribute("aria-expanded"))).toEqual(["true", "false"]);
    expect(screen.getByText("Kari Nordmann")).toBeTruthy();
  });

  test("sammenslåtte gudstjenester viser en «Du»-merkelapp i toppen når man står på en oppgave", () => {
    renderPanel();
    const [first, second] = folds();
    expect(first.textContent).toContain("Du");
    expect(second.textContent).toContain("Du");
    expect(second.textContent).not.toContain("Kaffe");
  });

  test("et trykk på toppen av et kort åpner og lukker det, uavhengig av de andre", () => {
    renderPanel();
    const [first, second] = folds();
    fireEvent.click(second);
    expect(second.getAttribute("aria-expanded")).toBe("true");
    expect(first.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByText("Kaffe")).toBeTruthy();
    fireEvent.click(first);
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Lyd")).toBeTruthy();
    fireEvent.click(first);
    expect(first.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Lyd")).toBeNull();
    expect(screen.getByText("Kaffe")).toBeTruthy();
  });

  test("en vanlig deltaker ser kjøreplan inline i samme kort og ser ikke redigering eller Planlegg", () => {
    renderPanel();
    fireEvent.click(folds()[0]);
    fireEvent.click(document.querySelector("#btn-worship-view-kjoreplan")!);
    expect(document.querySelector("#inline-kjoreplan-g1")).not.toBeNull();
    expect(screen.queryByTestId("adresse")).toBeNull();
    expect(screen.queryByRole("button", { name: "Planlegg" })).toBeNull();
    expect(document.querySelector('[id^="input-staffing-person-"]')).toBeNull();
  });

  test("gruppeleder åpner på kjøreplan inline og redigerer kun egne gruppers poster i Bemanning", () => {
    ctx.currentUser = { id: "camilla", globalRole: "member" };
    ctx.names.camilla = "Camilla Bakke";
    ctx.groups = [
      { id: "group-lyd", name: "Lyd", memberIds: ["kari"], leaderIds: ["ola"] },
      { id: "group-kjokken", name: "Kjøkken", memberIds: ["ola"], leaderIds: ["camilla"] },
    ];
    ctx.tasks = [
      { id: "t-lyd", gatheringId: "g1", groupId: "group-lyd", title: "Lyd", status: "assigned", neededCount: 1 },
      { id: "t-kjokken", gatheringId: "g1", groupId: "group-kjokken", title: "Kjøkken", status: "open", neededCount: 1 },
    ];
    ctx.assignments = [
      { id: "a-lyd", taskId: "t-lyd", personId: "kari", response: "confirmed" },
    ];

    renderPanel();
    fireEvent.click(folds()[0]);
    // Åpner på Kjøreplan som standard
    expect(document.querySelector("#inline-kjoreplan-g1")).not.toBeNull();

    // Bytter til Bemanning med felles toggle øverst
    fireEvent.click(document.querySelector("#btn-worship-view-bemanning")!);
    expect(document.querySelector("#inline-staffing-g1")).not.toBeNull();
    expect(screen.getByText("Teknikk")).toBeTruthy();
    expect(screen.getByText("Praktisk")).toBeTruthy();

    // Kan ikke redigere Lyd (ingen input, ingen fjern-knapp)
    expect(document.querySelector("#input-staffing-person-t-lyd")).toBeNull();
    expect(document.querySelector("#btn-remove-assignment-a-lyd")).toBeNull();

    // Kan redigere Kjøkken og søke opp vikar utenfor gruppen for direkte tildeling (uten Spør)
    const kjokkenInput = document.querySelector("#input-staffing-person-t-kjokken") as HTMLInputElement;
    expect(kjokkenInput).not.toBeNull();
    fireEvent.focus(kjokkenInput);
    expect(screen.queryByText("Per Vikar")).toBeNull();
    expect(screen.getByText("Ola Hansen")).toBeTruthy();

    fireEvent.change(kjokkenInput, { target: { value: "Per" } });
    expect(screen.getByText("Per Vikar")).toBeTruthy();
    expect(screen.getByText("Vikar")).toBeTruthy();
    expect(screen.queryByText("Forespør")).toBeNull();
    expect(screen.queryByText("Spør")).toBeNull();

    fireEvent.click(document.querySelector("#btn-quick-pick-t-kjokken-per")!);
    expect(ctx.assignTaskToPerson).toHaveBeenCalledWith("t-kjokken", "per", "confirmed");
  });

  test("administrator kan redigere alle poster i Bemanning", () => {
    ctx.currentUser = { id: "admin-1", globalRole: "admin" };
    ctx.groups = [
      { id: "group-lyd", name: "Lyd", memberIds: ["kari"], leaderIds: ["ola"] },
      { id: "group-kjokken", name: "Kjøkken", memberIds: ["ola"], leaderIds: ["camilla"] },
    ];
    ctx.tasks = [
      { id: "t-lyd", gatheringId: "g1", groupId: "group-lyd", title: "Lyd", status: "assigned", neededCount: 1 },
      { id: "t-kjokken", gatheringId: "g1", groupId: "group-kjokken", title: "Kjøkken", status: "open", neededCount: 1 },
    ];
    ctx.assignments = [
      { id: "a-lyd", taskId: "t-lyd", personId: "kari", response: "confirmed" },
    ];

    renderPanel();
    fireEvent.click(folds()[0]);
    fireEvent.click(document.querySelector("#btn-worship-view-bemanning")!);

    expect(document.querySelector("#input-staffing-person-t-lyd")).not.toBeNull();
    expect(document.querySelector("#input-staffing-person-t-kjokken")).not.toBeNull();
    const removeLyd = document.querySelector("#btn-remove-assignment-a-lyd")!;
    expect(removeLyd).not.toBeNull();
    fireEvent.click(removeLyd);
    expect(ctx.removeAssignment).toHaveBeenCalledWith("a-lyd");
  });

  test("viser 2×-merke og oppsummering når samme person har flere oppgaver på gudstjenesten", () => {
    ctx.currentUser = { id: "camilla", globalRole: "member" };
    ctx.groups = [
      { id: "group-lyd", name: "Lyd", memberIds: ["kari"], leaderIds: ["ola"] },
      { id: "group-kjokken", name: "Kjøkken", memberIds: ["ola", "kari"], leaderIds: ["camilla"] },
    ];
    ctx.tasks = [
      { id: "t-lyd", gatheringId: "g1", groupId: "group-lyd", title: "Lyd", status: "assigned", neededCount: 1 },
      { id: "t-kjokken", gatheringId: "g1", groupId: "group-kjokken", title: "Kjøkken", status: "assigned", neededCount: 1 },
    ];
    ctx.assignments = [
      { id: "a-lyd", taskId: "t-lyd", personId: "kari", response: "confirmed" },
      { id: "a-kjokken", taskId: "t-kjokken", personId: "kari", response: "confirmed" },
    ];

    renderPanel();
    fireEvent.click(folds()[0]);
    fireEvent.click(document.querySelector("#btn-worship-view-bemanning")!);

    expect(screen.queryByText(/flere oppgaver denne gudstjenesten/)).toBeNull();
    expect(screen.getAllByText("2×")).toHaveLength(2);
  });

  test("Skriv ut / PDF genererer A4-utskrift med kjøreplan og bemanning", () => {
    const printSpy = vi.spyOn(printDoc, "printHtmlDocument").mockReturnValue(true);
    const buildSpy = vi.spyOn(printDoc, "buildWorshipPrintHtml");

    ctx.currentUser = { id: "camilla", globalRole: "member" };
    ctx.groups = [
      { id: "group-lyd", name: "Lyd", memberIds: ["kari"], leaderIds: ["camilla"] },
    ];
    ctx.tasks = [
      { id: "t1", gatheringId: "g1", groupId: "group-lyd", title: "Lyd", status: "assigned", neededCount: 1 },
    ];
    ctx.assignments = [
      { id: "a1", taskId: "t1", personId: "kari", response: "pending" },
    ];

    renderPanel();
    fireEvent.click(folds()[0]);
    const printBtn = document.querySelector("#btn-print-service-g1") as HTMLButtonElement;
    expect(printBtn).not.toBeNull();
    fireEvent.click(printBtn);

    expect(buildSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        options: { confirmedOnly: false, includeRunSheet: true },
      })
    );
    expect(printSpy).toHaveBeenCalledTimes(1);
    const renderedHtml = printSpy.mock.calls[0][0];
    expect(renderedHtml).toContain("<h2>Kjøreplan</h2>");
    expect(renderedHtml).toContain("<h2>Bemanning</h2>");
    expect(renderedHtml).toContain("Kari Nordmann");
  });

  test("vanlig medlem får Skriv ut / PDF med kun bekreftede navn", () => {
    const printSpy = vi.spyOn(printDoc, "printHtmlDocument").mockReturnValue(true);
    ctx.currentUser = { id: "ola", globalRole: "member" };
    ctx.tasks = [
      { id: "t1", gatheringId: "g1", groupId: "group-lyd", title: "Lyd", status: "assigned", neededCount: 1 },
    ];
    ctx.assignments = [
      { id: "a1", taskId: "t1", personId: "kari", response: "pending" },
    ];

    renderPanel();
    fireEvent.click(folds()[0]);
    const printBtn = document.querySelector("#btn-print-service-g1") as HTMLButtonElement;
    expect(printBtn).not.toBeNull();
    fireEvent.click(printBtn);

    expect(printSpy).toHaveBeenCalledTimes(1);
    const renderedHtml = printSpy.mock.calls[0][0];
    expect(renderedHtml).not.toContain("<h2>Kjøreplan</h2>");
    expect(renderedHtml).not.toContain("Kari Nordmann");
  });

  test("felles toggle over første gudstjeneste huskes og styrer hva som åpnes", () => {
    ctx.currentUser = { id: "camilla", globalRole: "member" };
    ctx.groups = [
      { id: "group-kjokken", name: "Kjøkken", memberIds: ["ola"], leaderIds: ["camilla"] },
    ];
    ctx.tasks = [
      { id: "t-kjokken", gatheringId: "g1", groupId: "group-kjokken", title: "Kjøkken", status: "open", neededCount: 1 },
    ];
    ctx.assignments = [];

    const firstMount = renderPanel();
    expect(document.querySelector("#worship-view-toggle")).not.toBeNull();
    fireEvent.click(document.querySelector("#btn-worship-view-bemanning")!);
    expect(localStorage.getItem(WORSHIP_VIEW_STORAGE_KEY)).toBe("bemanning");
    firstMount.unmount();

    // Ny visning husker Bemanning og åpner gudstjenesten rett på Bemanning
    renderPanel();
    fireEvent.click(folds()[0]);
    expect(document.querySelector("#inline-staffing-g1")).not.toBeNull();
    expect(document.querySelector("#inline-kjoreplan-g1")).toBeNull();
  });

  test("rød prikk vises kun når gruppelederen har ubesatt eller avbudt oppgave i egne grupper", () => {
    ctx.currentUser = { id: "camilla", globalRole: "member" };
    ctx.groups = [
      { id: "group-lyd", name: "Lyd", memberIds: ["kari"], leaderIds: ["ola"] },
      { id: "group-kjokken", name: "Kjøkken", memberIds: ["ola"], leaderIds: ["camilla"] },
    ];
    ctx.tasks = [
      // g1: egen gruppe har avbudt uten erstatter (forfall) -> rød prikk
      { id: "t1-k", gatheringId: "g1", groupId: "group-kjokken", title: "Kjøkken", status: "vacant", neededCount: 1 },
      // g2: egen gruppe er besatt (pending/confirmed), men en annen gruppe (Lyd) mangler -> INGEN rød prikk
      { id: "t2-k", gatheringId: "g2", groupId: "group-kjokken", title: "Kjøkken", status: "confirmed", neededCount: 1 },
      { id: "t2-l", gatheringId: "g2", groupId: "group-lyd", title: "Lyd", status: "open", neededCount: 1 },
    ];
    ctx.assignments = [
      { id: "a1", taskId: "t1-k", personId: "ola", response: "withdrawn" },
      { id: "a2", taskId: "t2-k", personId: "ola", response: "confirmed" },
    ];

    renderPanel();
    const [firstFold, secondFold] = folds();
    expect(firstFold.querySelector('[aria-label="Mangler folk"]')).not.toBeNull();
    expect(secondFold.querySelector('[aria-label="Mangler folk"]')).toBeNull();
  });
});
