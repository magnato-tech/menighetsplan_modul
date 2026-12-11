import type { Gathering, Group } from "../types";
import { isGroupGathering, isWorshipService } from "./gatherings";
import { visibilityOf } from "./visibility";
import { buildMonthGrid, dayBounds, isContinuationDay, lastsMoreThanOneDay, occursOnDay, type CalendarMonthCell } from "./calendarMonth";

// The calendar in the planner («Kalender»): which filter button an event falls under, and the days of
// a month or a week to draw. Only for the admin; the website has its own calendar module.

/** The filter buttons. Every event falls under exactly one of them. */
export type CalendarKind = "gudstjenester" | "husgrupper" | "tjenestegrupper" | "andre";

export const CALENDAR_KINDS: { value: CalendarKind; label: string }[] = [
  { value: "gudstjenester", label: "Gudstjenester" },
  { value: "husgrupper", label: "Husgrupper" },
  { value: "tjenestegrupper", label: "Tjenestegrupper" },
  { value: "andre", label: "Andre" },
];

/**
 * Which button an event falls under. A worship service is that, whoever is responsible. A meeting in a
 * house group is the house groups'. A service team's own meeting (a group meeting, or an internal event)
 * is the teams'. Everything else is «Andre»: prayer meetings, youth meetings and other open events a
 * team may be responsible for, and the leadership's meetings.
 */
export function calendarKindOf(gathering: Gathering, group?: Pick<Group, "category">): CalendarKind {
  if (isWorshipService(gathering)) return "gudstjenester";
  if (group?.category === "husgruppe") return "husgrupper";
  if (group?.category === "tjenestegruppe" && (isGroupGathering(gathering) || visibilityOf(gathering) === "intern")) return "tjenestegrupper";
  return "andre";
}

/** The events under the buttons that are on. With none on («Alle»), every event. */
export function filterByKinds<T extends { gathering: Gathering; group?: Pick<Group, "category"> }>(items: T[], kinds: CalendarKind[]): T[] {
  if (kinds.length === 0) return items;
  return items.filter((item) => kinds.includes(calendarKindOf(item.gathering, item.group)));
}

/** The weeks of a month, Monday first. A last row that lies wholly in the next month is left out. */
export function monthWeeks(year: number, month: number, events: Gathering[], today: Date = new Date()): CalendarMonthCell[][] {
  const cells = buildMonthGrid(year, month, events, today);
  const weeks: CalendarMonthCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks.filter((week) => week.some((cell) => cell.inMonth));
}

/** The Monday of the week a day lies in. */
export function mondayOf(day: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() - ((day.getDay() + 6) % 7));
}

/**
 * The seven days of the week a day lies in, Monday to Sunday, each with its events. An event lasting
 * several days is on each of them; the ones that started on an earlier day come first.
 */
export function weekDays(day: Date, events: Gathering[], today: Date = new Date()): CalendarMonthCell[] {
  const monday = mondayOf(day);
  const todayKey = dayKey(today);
  return Array.from({ length: 7 }, (_, i) => {
    // Counted in calendar days, so the week is right when the clocks change
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const { start, end } = dayBounds(date);
    // Events that began on an earlier day first, then by the time they start
    const startedEarlier = (g: Gathering) => (isContinuationDay(g, start) ? 0 : 1);
    const dayEvents = events
      .filter((g) => occursOnDay(g, start, end))
      .sort((a, b) => startedEarlier(a) - startedEarlier(b) || Date.parse(a.startsAt) - Date.parse(b.startsAt));
    return {
      date,
      inMonth: true,
      isToday: dayKey(date) === todayKey,
      events: dayEvents,
    };
  });
}

/** A day as the forms write it: "2026-10-25". */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** The week number as Norwegian calendars count it (ISO 8601): the week with the year's first Thursday is week 1. */
export function weekNumber(day: Date): number {
  const thursday = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 3 - ((day.getDay() + 6) % 7));
  const firstThursday = new Date(thursday.getFullYear(), 0, 4);
  return 1 + Math.round((thursday.getTime() - mondayOf(firstThursday).getTime() - 3 * 86400000) / (7 * 86400000));
}

/**
 * The day a phone's month opens on: today or the next day with events in the grid, also one of the
 * next month's days at its end, for what is ahead is what matters. Without that, the first day with
 * events in the month. A month without events opens on today, or on its first day.
 */
export function defaultMonthDay(cells: CalendarMonthCell[], today: Date = new Date()): string {
  const todayKey = dayKey(today);
  const shown = cells.filter((cell) => cell.inMonth);
  const ahead = cells.find((cell) => cell.events.length > 0 && dayKey(cell.date) >= todayKey);
  const day = ahead ?? shown.find((cell) => cell.events.length > 0);
  if (day) return dayKey(day.date);
  return shown.some((cell) => dayKey(cell.date) === todayKey) || shown.length === 0 ? todayKey : dayKey(shown[0].date);
}

// ---------- The week as hours ----------

/** How long an event without an end takes up in the week, and the least height one is drawn with. */
export const ASSUMED_MINUTES = 60;
export const SHORTEST_MINUTES = 30;
/** The hours the week shows when nothing lies earlier or later. */
export const WEEK_HOURS = { from: 8, to: 22 };

/** An event with a time of day, placed on its day: minutes since midnight, and its column among those it overlaps. */
export interface TimedEvent {
  gathering: Gathering;
  startMinute: number;
  endMinute: number;
  column: number;
  columns: number;
}

/** One day of the week as hours: the events that take the whole day, and those with a time. */
export interface DayHours {
  allDay: Gathering[];
  timed: TimedEvent[];
}

const minutesIntoDay = (time: number, dayStart: number): number => Math.round((time - dayStart) / 60000);

/**
 * Whether an event takes the whole day in the week, above the hours: one that lasts more than one day,
 * or one that starts at midnight without an end (a day without a time, as the church's calendar can
 * send it).
 */
export function isAllDayEvent(g: Pick<Gathering, "startsAt" | "endsAt">): boolean {
  if (lastsMoreThanOneDay(g)) return true;
  const start = new Date(g.startsAt);
  const atMidnight = start.getHours() === 0 && start.getMinutes() === 0;
  return atMidnight && (!g.endsAt || Date.parse(g.endsAt) >= dayBounds(start).end + 1);
}

/**
 * The events of one day placed on its hours. An event without an end takes an hour; a short one is drawn
 * as half an hour. Events that overlap stand side by side, each in its own column, as in Google Calendar.
 */
export function dayHours(cell: Pick<CalendarMonthCell, "date" | "events">): DayHours {
  const { start: dayStart } = dayBounds(cell.date);
  const allDay: Gathering[] = [];
  const placed: Omit<TimedEvent, "column" | "columns">[] = [];
  for (const g of cell.events) {
    if (isAllDayEvent(g) || isContinuationDay(g, dayStart)) {
      allDay.push(g);
      continue;
    }
    const startMinute = minutesIntoDay(Date.parse(g.startsAt), dayStart);
    const end = g.endsAt ? Date.parse(g.endsAt) : NaN;
    const lasts = Number.isFinite(end) && end > Date.parse(g.startsAt) ? minutesIntoDay(end, dayStart) - startMinute : ASSUMED_MINUTES;
    const endMinute = Math.min(24 * 60, startMinute + Math.max(lasts, SHORTEST_MINUTES));
    placed.push({ gathering: g, startMinute, endMinute });
  }
  placed.sort((a, b) => a.startMinute - b.startMinute || b.endMinute - a.endMinute);

  // Groups of events that overlap one another, each event in the first column that is free
  const timed: TimedEvent[] = [];
  let group: TimedEvent[] = [];
  let groupEnd = -1;
  const closeGroup = () => {
    const columns = Math.max(0, ...group.map((event) => event.column + 1));
    for (const event of group) timed.push({ ...event, columns });
    group = [];
  };
  for (const event of placed) {
    if (event.startMinute >= groupEnd) {
      closeGroup();
      groupEnd = -1;
    }
    const taken = new Set(group.filter((other) => other.endMinute > event.startMinute).map((other) => other.column));
    let column = 0;
    while (taken.has(column)) column++;
    group.push({ ...event, column, columns: 0 });
    groupEnd = Math.max(groupEnd, event.endMinute);
  }
  closeGroup();
  return { allDay, timed };
}

/** The hours the week shows: from 08 to 22, and wider when an event lies earlier or later. */
export function weekHourRange(days: DayHours[]): { from: number; to: number } {
  const timed = days.flatMap((day) => day.timed);
  const earliest = Math.min(WEEK_HOURS.from * 60, ...timed.map((event) => event.startMinute));
  const latest = Math.max(WEEK_HOURS.to * 60, ...timed.map((event) => event.endMinute));
  return { from: Math.max(0, Math.floor(earliest / 60)), to: Math.min(24, Math.ceil(latest / 60)) };
}
