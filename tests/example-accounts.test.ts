import { describe, expect, test } from "vitest";
import { exampleAccounts } from "../src/data/exampleAccounts";
import type { Person } from "../src/types";

// Every person and address here is made up.

const NOW = new Date("2026-11-30T12:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

const persons: Person[] = Array.from({ length: 200 }, (_, index): Person => ({
  id: `demo-${index}`,
  name: `Person ${index}`,
  email: `person${index}@example.org`,
  globalRole: "member",
}));

const registerAddresses = new Set(persons.map((person) => person.email));
const registerAccounts = () => exampleAccounts(persons, NOW).filter((account) => registerAddresses.has(account.email ?? ""));

describe("Eksempelkontoene i demoen", () => {
  test("de samme personene gir de samme kontoene hver gang", () => {
    expect(exampleAccounts(persons, NOW)).toEqual(exampleAccounts(persons, NOW));
  });

  test("omtrent en fjerdedel av personene har ingen konto", () => {
    const withAccount = registerAccounts().length;
    expect(withAccount).toBeGreaterThan(persons.length * 0.6);
    expect(withAccount).toBeLessThan(persons.length * 0.9);
  });

  test("opprettet, sist innlogget og sist brukt er i denne rekkefølgen, og ingen er etter nå", () => {
    const nowMs = NOW.getTime();
    for (const account of registerAccounts()) {
      const created = Date.parse(account.createdAt ?? "");
      const loggedIn = Date.parse(account.lastLoginAt ?? "");
      const used = Date.parse(account.lastUsedAt ?? "");
      expect(created).toBeLessThanOrEqual(loggedIn);
      expect(loggedIn).toBeLessThanOrEqual(used);
      expect(used).toBeLessThanOrEqual(nowMs);
    }
  });

  test("sist brukt ligger fra i dag og tilbake til omtrent tre uker, og spres slik at noen er før og noen etter et valgt tidspunkt", () => {
    const nowMs = NOW.getTime();
    const usedTimes = registerAccounts().map((account) => Date.parse(account.lastUsedAt ?? ""));
    expect(Math.min(...usedTimes)).toBeGreaterThanOrEqual(nowMs - 21 * DAY_MS - 24 * 60 * 60 * 1000);
    const cutoff = nowMs - 10 * DAY_MS;
    expect(usedTimes.some((time) => time < cutoff)).toBe(true);
    expect(usedTimes.some((time) => time >= cutoff)).toBe(true);
  });

  test("to kontoer har en adresse som ikke står i registeret, og begge er på example.com", () => {
    const outside = exampleAccounts(persons, NOW).filter((account) => !registerAddresses.has(account.email ?? ""));
    expect(outside.map((account) => account.email).sort()).toEqual(["feil.adresse@example.com", "gammel.adresse@example.com"]);
    for (const account of outside) expect(account.email?.endsWith("@example.com")).toBe(true);
  });

  test("ingen eksempelkonto er sperret eller har uventet leverandør", () => {
    for (const account of exampleAccounts(persons, NOW)) {
      expect(account.disabled).toBe(false);
      expect(["google", "e-postlenke"]).toContain(account.provider);
    }
  });
});
