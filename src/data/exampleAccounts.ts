import type { Person } from "../types";
import type { AccountRow } from "../utils/accountOverview";
import { loginsOf } from "../utils/logins";

// Made-up sign-in accounts for the demo only, so that the Innlogging tab has something to show there:
// nobody signs in for real in the demo. They are built from the demo's own example persons, and are
// never used outside the demo (see src/demo.ts). Every choice comes from a hash of the person, so the
// same persons give the same accounts each time.

/** FNV-1a, 32 bits, unsigned. Turns a text into a number that is the same every time. */
function hashOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/**
 * The made-up accounts for the persons who can sign in. About a quarter of them have no account. The
 * last use of the others lies between today and about three weeks back, so a chosen time has some
 * of them before it and some after. Two accounts have an address that is not in the register.
 */
export function exampleAccounts(persons: readonly Person[], now: Date): AccountRow[] {
  const nowMs = now.getTime();
  const accounts: AccountRow[] = [];

  // One account per person: the first login, whose id is the address
  const firstLoginOf = new Map<string, string>();
  for (const login of loginsOf(persons)) {
    if (!firstLoginOf.has(login.personId)) firstLoginOf.set(login.personId, login.id);
  }

  for (const [personId, address] of firstLoginOf) {
    const h = hashOf(personId);
    // About a quarter never sign in: no account
    if (h % 100 >= 75) continue;

    // Last use: 0 to 20 days back, at some hour that is not after now
    const lastUsedMs = nowMs - (h % 21) * DAY_MS - (hashOf(personId + "klokke") % 600) * MINUTE_MS;
    // Last sign-in: at or before the last use
    const lastLoginMs = lastUsedMs - (hashOf(personId + "innlogging") % 14) * DAY_MS;
    // Created: at or before the last sign-in
    const createdMs = lastLoginMs - (1 + (hashOf(personId + "opprettet") % 60)) * DAY_MS;

    accounts.push({
      email: address,
      emailVerified: true,
      disabled: false,
      provider: h % 10 < 4 ? "google" : "e-postlenke",
      createdAt: new Date(createdMs).toISOString(),
      lastLoginAt: new Date(lastLoginMs).toISOString(),
      lastUsedAt: new Date(lastUsedMs).toISOString(),
    });
  }

  // Two accounts whose address is not in the register: someone tried with another address
  const recent = nowMs - 2 * DAY_MS;
  const older = nowMs - 4 * DAY_MS;
  accounts.push(
    {
      email: "feil.adresse@example.com",
      emailVerified: true,
      disabled: false,
      provider: "google",
      createdAt: new Date(recent).toISOString(),
      lastLoginAt: new Date(recent).toISOString(),
      lastUsedAt: new Date(recent).toISOString(),
    },
    {
      email: "gammel.adresse@example.com",
      emailVerified: true,
      disabled: false,
      provider: "e-postlenke",
      createdAt: new Date(nowMs - 9 * DAY_MS).toISOString(),
      lastLoginAt: new Date(older).toISOString(),
      lastUsedAt: new Date(older).toISOString(),
    }
  );

  return accounts;
}
