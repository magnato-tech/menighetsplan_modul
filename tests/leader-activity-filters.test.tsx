// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { GroupActivities } from "../src/pages/leaderGroup/GroupActivities";
import type { LeaderGroupDetail } from "../src/pages/leaderGroup/leaderGroupDetail";
import { formatMonthHeading, formatWeekdayDayTime } from "../src/utils/dates";

// A group leader's work list: the upcoming activities, first those that lack people, all open.

type Color = "red" | "yellow" | "green";

const activity = (id: string, color: Color, startsAt = "2026-12-13T11:00:00", extra: { cancelled?: boolean; noTasks?: boolean } = {}) => {
  const tasks = extra.noTasks ? [] : [{ id: `oppg-${id}`, title: `Oppgave ${id}`, gatheringId: id, status: "open" }];
  return {
    gathering: { id, groupId: "g", title: `Gudstjeneste ${id}`, startsAt, type: "arrangement", visibility: "offentlig", cancelled: extra.cancelled },
    tasks,
    taskItems: tasks.map((task) => ({ task, assignedPersons: [], confirmedCount: 0, neededCount: 1, isFullyCovered: color === "green", hasForfall: false })),
    totalNeeded: tasks.length,
    totalConfirmed: color === "green" ? tasks.length : 0,
    staffing: { color },
  };
};

type Activity = ReturnType<typeof activity>;

const show = (activities: Activity[], over: Record<string, unknown> = {}) => {
  const detail = {
    hasLeaderAccess: true,
    isAdmin: false,
    group: { id: "g", name: "Rigging" },
    members: [{ id: "per-1", name: "Ola" }],
    groupGatherings: activities,
    dayLoads: new Map(),
    volunteerRoles: [],
    undistributedTasks: [],
    canGiveBack: () => false,
    assignTaskToPerson: () => ({ success: true }),
    ...over,
  };
  render(
    <MemoryRouter>
      <GroupActivities detail={detail as unknown as LeaderGroupDetail} showToast={() => {}} />
    </MemoryRouter>
  );
  return detail;
};

const byId = (id: string) => document.getElementById(id);
const card = (id: string) => byId(`group-gathering-card-${id}`);
const pressed = (filter: "mangler" | "venter" | "alle") => byId(`btn-group-filter-${filter}`)!.getAttribute("aria-pressed");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-30T12:00:00"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Gruppelederens arbeidsliste", () => {
  test("åpner på «Mangler», med alle aktivitetene foldet ut", () => {
    show([activity("a", "red"), activity("b", "yellow"), activity("c", "green"), activity("d", "red")]);

    expect(pressed("mangler")).toBe("true");
    expect(byId("btn-group-filter-mangler")!.textContent).toBe("Mangler 2");
    expect(byId("btn-group-filter-venter")!.textContent).toBe("Venter 1");
    expect(byId("btn-group-filter-alle")!.textContent).toBe("Alle 4");
    expect(card("a")).not.toBeNull();
    expect(card("b")).toBeNull();
    expect(card("c")).toBeNull();
    expect(byId("group-gathering-task-oppg-a")).not.toBeNull();
    expect(byId("group-gathering-task-oppg-d")).not.toBeNull();
  });

  test("«Venter» og «Alle» bytter listen", () => {
    show([activity("a", "red"), activity("b", "yellow"), activity("c", "green")]);

    fireEvent.click(byId("btn-group-filter-venter")!);
    expect(card("a")).toBeNull();
    expect(card("b")).not.toBeNull();

    fireEvent.click(byId("btn-group-filter-alle")!);
    expect(card("a")).not.toBeNull();
    expect(card("b")).not.toBeNull();
    expect(card("c")).not.toBeNull();
  });

  test("viser bare kommende aktiviteter: i dag er med, i går og avlyste er ikke med", () => {
    show([
      activity("igar", "red", "2026-11-29T11:00:00"),
      activity("idag", "red", "2026-11-30T08:00:00"),
      activity("avlyst", "red", "2026-12-06T11:00:00", { cancelled: true }),
    ]);

    expect(card("idag")).not.toBeNull();
    expect(card("igar")).toBeNull();
    expect(card("avlyst")).toBeNull();
    expect(byId("btn-group-filter-alle")!.textContent).toBe("Alle 1");
  });

  test("har en overskrift for hver måned, med år når det er et annet år", () => {
    show([activity("a", "red", "2026-12-13T11:00:00"), activity("b", "red", "2027-01-10T11:00:00")]);

    expect(byId("group-month-2026-12")!.textContent).toContain("Desember");
    expect(byId("group-month-2027-01")!.textContent).toContain("Januar 2027");
    expect(byId("btn-toggle-tasks-a")!.textContent).toContain("Søn 13. · 11:00");
  });

  test("en aktivitet lederen har fylt, blir stående til visningen byttes", () => {
    const detail = show([activity("a", "red")], {
      assignTaskToPerson: () => {
        detail.groupGatherings = [activity("a", "green")];
        return { success: true };
      },
    });

    fireEvent.click(byId("btn-quick-assign-oppg-a")!);
    fireEvent.click(byId("btn-do-quick-assign-oppg-a-per-1")!);
    expect(card("a")).not.toBeNull();
    expect(byId("btn-group-filter-mangler")!.textContent).toBe("Mangler 0");

    fireEvent.click(byId("btn-group-filter-mangler")!);
    expect(card("a")).toBeNull();
    expect(screen.getByText("Alt er bemannet.")).toBeTruthy();
  });

  test("mangler ingen folk, men noen har ikke svart, sier den det", () => {
    show([activity("a", "yellow"), activity("b", "green")]);

    expect(screen.getByText("Ingen aktiviteter mangler folk. Venter på svar: 1.")).toBeTruthy();
  });

  test("uten oppgaver på gruppen vises alle aktivitetene, og det sies hvorfor det er tomt for oppgaver", () => {
    show([activity("a", "green", undefined, { noTasks: true })]);

    expect(pressed("alle")).toBe("true");
    expect(card("a")).not.toBeNull();
    expect(screen.getByText("Gruppen har ingen oppgaver ennå.")).toBeTruthy();
    // Only an administrator is told where the team is set
    expect(screen.queryByText("Det gjøres i Admin → Roller → Team.")).toBeNull();
    expect(byId("btn-group-toggle-all")).toBeNull();
  });

  test("administratoren får også vite hvor teamet settes", () => {
    show([], { isAdmin: true });

    expect(screen.getByText("Det gjøres i Admin → Roller → Team.")).toBeTruthy();
  });

  test("en deltaker uten lederrett starter på «Alle» og kan ikke legge til folk", () => {
    show([activity("a", "red"), activity("b", "green")], { hasLeaderAccess: false });

    expect(pressed("alle")).toBe("true");
    expect(card("b")).not.toBeNull();
    expect(byId("btn-quick-assign-oppg-a")).toBeNull();
  });

  test("«Gi fra oss» ligger bak de tre prikkene", () => {
    show([activity("a", "red")], { canGiveBack: () => true });

    expect(byId("btn-give-back-oppg-a")).toBeNull();
    fireEvent.click(byId("btn-task-menu-oppg-a")!);
    expect(byId("btn-give-back-oppg-a")).not.toBeNull();
  });
});

describe("Datoene i arbeidslisten", () => {
  test("kortet viser ukedag, dag og klokkeslett", () => {
    expect(formatWeekdayDayTime("2026-12-13T11:00:00")).toBe("Søn 13. · 11:00");
    expect(formatWeekdayDayTime("ikke en dato")).toBe("ikke en dato");
  });

  test("månedsoverskriften tar med året bare når det er et annet", () => {
    const now = new Date("2026-11-30T12:00:00");
    expect(formatMonthHeading("2026-12", now)).toBe("Desember");
    expect(formatMonthHeading("2027-01", now)).toBe("Januar 2027");
  });
});
