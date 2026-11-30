import { describe, expect, test } from "vitest";
import { activityPerDay } from "../src/utils/activityPerDay";
import { exampleMinSideCounts } from "../src/data/exampleDayCounts";

// The card «Aktivitet per dag»: one entry per day, with the openings of Min side and the things done.

describe("activityPerDay", () => {
  test("én rad per dag, fra og med første dag til og med siste dag", () => {
    const days = activityPerDay({ from: "2026-11-24", to: "2026-11-30", counts: [], events: [] });
    expect(days.map((day) => day.date)).toEqual([
      "2026-11-24",
      "2026-11-25",
      "2026-11-26",
      "2026-11-27",
      "2026-11-28",
      "2026-11-29",
      "2026-11-30",
    ]);
  });

  test("åpnet Min side kommer fra tellingene, og dager uten telling er null", () => {
    const days = activityPerDay({
      from: "2026-11-29",
      to: "2026-11-30",
      counts: [{ date: "2026-11-30", minSide: 4 }],
      events: [],
    });
    expect(days).toEqual([
      { date: "2026-11-29", opened: 0, done: 0 },
      { date: "2026-11-30", opened: 4, done: 0 },
    ]);
  });

  test("tellinger utenfor perioden telles ikke", () => {
    const days = activityPerDay({
      from: "2026-11-29",
      to: "2026-11-30",
      counts: [
        { date: "2026-10-01", minSide: 9 },
        { date: "2026-12-01", minSide: 9 },
      ],
      events: [],
    });
    expect(days.map((day) => day.opened)).toEqual([0, 0]);
  });

  test("ting gjort telles på dagen i norsk tid, også rett etter midnatt", () => {
    // 22:30 UTC on 29 November is 23:30 in Norway: still the 29th
    // 23:30 UTC on 29 November is 00:30 in Norway on the 30th
    const days = activityPerDay({
      from: "2026-11-29",
      to: "2026-11-30",
      counts: [],
      events: [{ at: "2026-11-29T22:30:00.000Z" }, { at: "2026-11-29T23:30:00.000Z" }, { at: "2026-11-30T09:00:00.000Z" }],
    });
    expect(days.map((day) => day.done)).toEqual([1, 2]);
  });

  test("hendelser utenfor perioden og tekster som ikke er et tidspunkt telles ikke", () => {
    const days = activityPerDay({
      from: "2026-11-29",
      to: "2026-11-29",
      counts: [],
      events: [{ at: "2026-11-28T10:00:00.000Z" }, { at: "2026-11-30T10:00:00.000Z" }, { at: "ikke en dato" }, { at: "2026-11-29T10:00:00.000Z" }],
    });
    expect(days).toEqual([{ date: "2026-11-29", opened: 0, done: 1 }]);
  });

  test("en periode som starter etter at den slutter, gir ingen dager", () => {
    expect(activityPerDay({ from: "2026-12-01", to: "2026-11-30", counts: [], events: [] })).toEqual([]);
  });

  test("tellingene for demoen er de samme for samme datoer, og holder seg mellom 0 og 25", () => {
    const first = exampleMinSideCounts("2026-11-01", "2026-11-30");
    const again = exampleMinSideCounts("2026-11-01", "2026-11-30");
    expect(first).toEqual(again);
    expect(first).toHaveLength(30);
    for (const day of first) {
      expect(day.minSide).toBeGreaterThanOrEqual(0);
      expect(day.minSide).toBeLessThanOrEqual(25);
    }
    // The same day gets the same number, whatever the stretch it is asked in
    expect(exampleMinSideCounts("2026-11-20", "2026-11-20")[0]).toEqual(first[19]);
  });
});
