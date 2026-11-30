import { addDays } from "../utils/siteTraffic";

// Made-up counts of openings of Min side per day, for the demo only: the card «Aktivitet per dag»
// has something to show there, as the demo has no visitors of its own. They are never used outside
// the demo (see src/demo.ts). Every number comes from a hash of the date, so the same dates give the
// same numbers each time.

/** FNV-1a, 32 bits, unsigned. Turns a text into a number that is the same every time. */
function hashOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** One made-up count per day from `from` to `to`, both included: between 0 and 25 openings of Min side. */
export function exampleMinSideCounts(from: string, to: string): { date: string; minSide: number }[] {
  const days: { date: string; minSide: number }[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    days.push({ date, minSide: hashOf(date) % 26 });
  }
  return days;
}
