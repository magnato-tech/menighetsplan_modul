// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import type { Assignment, Gathering, Group, Task, VolunteerRole } from "../src/types";
import type { SharedRunSheetRow } from "../src/utils/runSheet";
import { buildWorshipPrintHtml, escapeHtml, printHtmlDocument } from "../src/utils/worshipPrintDocument";

const gathering: Gathering = {
  id: "g1",
  groupId: "menigheten",
  title: "Gudstjeneste & dåp",
  startsAt: "2027-01-17T10:00:00Z",
  location: "Lillesand Misjonskirke",
  theme: "Velkommen til familiegudstjeneste <Alle>",
  visibility: "offentlig",
  isGudstjeneste: true,
  programSchedule: [
    { id: "p1", time: "11:00", title: "Velkommen", taskId: "t-taler" },
    { id: "p2", time: "11:05", title: "Lyd & rigg", taskId: "t-lyd" },
  ],
};

const groups: Group[] = [
  { id: "grp-tale", name: "Talegruppe", memberIds: ["kari"], leaderIds: ["ola"] },
  { id: "grp-lyd", name: "Teknikk", memberIds: ["per"], leaderIds: ["ola"] },
  { id: "grp-kaffe", name: "Kjøkken", memberIds: [], leaderIds: ["camilla"] },
];

const roles: VolunteerRole[] = [
  { id: "r-taler", name: "Taler", sortOrder: 1 },
  { id: "r-lyd", name: "Lyd", sortOrder: 2 },
  { id: "r-kaffe", name: "Kjøkken", sortOrder: 3 },
];

const tasks: Task[] = [
  { id: "t-taler", gatheringId: "g1", groupId: "grp-tale", volunteerRoleId: "r-taler", title: "Taler", status: "confirmed", neededCount: 1 },
  { id: "t-lyd", gatheringId: "g1", groupId: "grp-lyd", volunteerRoleId: "r-lyd", title: "Lyd", status: "assigned", neededCount: 1 },
  { id: "t-kaffe", gatheringId: "g1", groupId: "grp-kaffe", volunteerRoleId: "r-kaffe", title: "Kjøkken", status: "open", neededCount: 1 },
];

const assignments: Assignment[] = [
  { id: "a1", taskId: "t-taler", personId: "kari", response: "confirmed" },
  { id: "a2", taskId: "t-lyd", personId: "kari", response: "pending" },
  { id: "a3", taskId: "t-kaffe", personId: "jonas", response: "confirmed" },
  { id: "a4", taskId: "t-kaffe", personId: "avslatt", response: "declined" },
];

const names: Record<string, string> = {
  kari: "Kari Nordmann",
  jonas: "Jonas <Vikar>",
  avslatt: "Bjarne Avslått",
};

const runSheetRows: SharedRunSheetRow[] = [
  {
    id: "p1",
    time: "11:00",
    title: "Velkommen",
    roleTitle: "Møteleder",
    groupName: "Program",
    names: ["Kari Nordmann"],
    isMine: true,
    isMyGroup: false,
  },
  {
    id: "p2",
    time: "11:10",
    title: "Preken & <sang>",
    description: "Tekster fra Salmene",
    names: [],
    isMine: false,
    isMyGroup: false,
  },
];

describe("buildWorshipPrintHtml", () => {
  test("lager komplett A4-utskrift med Kjøreplan, Bemanning, 2×, Forespurt og Vikar for leder/admin", () => {
    const html = buildWorshipPrintHtml({
      churchName: "Lillesand Misjonskirke",
      gathering,
      tasks,
      assignments,
      groups,
      volunteerRoles: roles,
      runSheetRows,
      resolveName: (id) => names[id],
      options: { confirmedOnly: false, includeRunSheet: true },
    });

    expect(html).toContain("@page");
    expect(html).toContain("size: A4");
    expect(html).toContain("Lillesand Misjonskirke");
    expect(html).toContain("Gudstjeneste &amp; dåp");
    expect(html).toContain("Velkommen til familiegudstjeneste &lt;Alle&gt;");

    // Kjøreplan
    expect(html).toContain("<h2>Kjøreplan</h2>");
    expect(html).toContain("11:00");
    expect(html).toContain("Preken &amp; &lt;sang&gt;");
    expect(html).toContain("Tekster fra Salmene");

    // Bemanning med seksjoner, 2×, Forespurt, Vikar, og ingen avslått person
    expect(html).toContain("<h2>Bemanning</h2>");
    expect(html).toContain("Program");
    expect(html).toContain("Teknikk");
    expect(html).toContain("Praktisk");
    expect(html).not.toContain("flere oppgaver denne gudstjenesten");
    expect(html).toContain("2×");
    expect(html).toContain("Forespurt");
    expect(html).toContain("Jonas &lt;Vikar&gt;");
    expect(html).toContain("Vikar");
    expect(html).not.toContain("Bjarne Avslått");
  });

  test("skjuler forespurte, avslåtte, Vikar og valgfri kjøreplan for vanlige medlemmer", () => {
    const html = buildWorshipPrintHtml({
      gathering,
      tasks,
      assignments,
      groups,
      volunteerRoles: roles,
      runSheetRows,
      resolveName: (id) => names[id],
      options: { confirmedOnly: true, includeRunSheet: false },
    });

    expect(html).not.toContain("<h2>Kjøreplan</h2>");
    expect(html).toContain("<h2>Bemanning</h2>");
    // Kari har bare én bekreftet oppgave (t-taler), ikke t-lyd som er pending
    expect(html).toContain("Kari Nordmann");
    expect(html).not.toContain("Forespurt");
    expect(html).not.toContain("Vikar</span>");
    expect(html).not.toContain("2×");
    expect(html).not.toContain("Bjarne Avslått");
  });

  test("escaper farlige HTML-tegn riktig", () => {
    expect(escapeHtml(`<script>alert("x&y'z")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&amp;y&#39;z&quot;)&lt;/script&gt;"
    );
  });
});

describe("printHtmlDocument", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  test("oppretter skjult iframe, skriver HTML og kaller contentWindow.print()", () => {
    const printSpy = vi.fn();
    const focusSpy = vi.fn();
    const origCreateElement = document.createElement.bind(document);

    vi.spyOn(document, "createElement").mockImplementation((tagName: string) => {
      const el = origCreateElement(tagName);
      if (tagName.toLowerCase() === "iframe") {
        Object.defineProperty(el, "contentWindow", {
          value: {
            focus: focusSpy,
            print: printSpy,
            addEventListener: vi.fn(),
          },
        });
        Object.defineProperty(el, "contentDocument", {
          value: {
            open: vi.fn(),
            write: vi.fn(),
            close: vi.fn(),
          },
        });
      }
      return el;
    });

    const ok = printHtmlDocument("<html><body>Test</body></html>");
    expect(ok).toBe(true);
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(printSpy).toHaveBeenCalledTimes(1);
  });
});
