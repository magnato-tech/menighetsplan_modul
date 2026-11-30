import { addDays, osloDayAndHour } from "./siteTraffic";

export interface ActivityDay {
  /** "2026-11-30", Norwegian time */
  date: string;
  opened: number;
  done: number;
}

/**
 * One entry per day from `from` to `to`, both included, for the card «Aktivitet per dag». `opened`
 * comes from the stored counts (days not in them count as zero), `done` is the number of events
 * that fall on that day in Norwegian time. Days and events outside the stretch are left out.
 */
export function activityPerDay(input: {
  from: string;
  to: string;
  counts: readonly { date: string; minSide: number }[];
  events: readonly { at: string }[];
}): ActivityDay[] {
  const { from, to } = input;
  if (from > to) return [];

  const openedBy = new Map<string, number>();
  for (const count of input.counts) {
    if (count.date >= from && count.date <= to) openedBy.set(count.date, (openedBy.get(count.date) ?? 0) + count.minSide);
  }

  const doneBy = new Map<string, number>();
  for (const event of input.events) {
    const ms = Date.parse(event.at);
    // A text that is not a moment cannot be placed on a day
    if (Number.isNaN(ms)) continue;
    const date = osloDayAndHour(new Date(ms)).date;
    if (date >= from && date <= to) doneBy.set(date, (doneBy.get(date) ?? 0) + 1);
  }

  const days: ActivityDay[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    days.push({ date, opened: openedBy.get(date) ?? 0, done: doneBy.get(date) ?? 0 });
  }
  return days;
}
