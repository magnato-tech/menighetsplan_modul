import { COLLECTIONS, GIVING_PLAIN_COLLECTIONS } from "./collections";
import type { MockDocument } from "./mockDocuments";
import type { Person } from "../types";
import { storedAgreementFields, withNewAmount, type Agreement, type AgreementFrequency, type AgreementMethod } from "../utils/giving/agreements";
import { storedGiverFields, type Giver } from "../utils/giving/givers";

// The givertjeneste documents of the demo: the gift purposes, the access given to two of the example
// congregation's persons, and a few givers with their agreements and their history. Each congregation in the
// demo gets its own copy (see scripts/reset-demo.ts), under its own id. There is no log: the demo starts without one.
// Everything here is made up. The dates are set in the year before the one the demo is reset in, so they are always past.

/** The one outside giver of the demo: a made-up private person who is not in the register. */
const OUTSIDE_GIVER = {
  id: "giver-demo-ola-utenfor",
  name: "Ola Utenfor",
  email: "ola.utenfor@eksempel.example",
};

/** The access that is given: the rights of givertjeneste, one by one. */
type GivingRights = { overview: boolean; budget: boolean; individual: boolean; manage: boolean };

const PURPOSE_DATA = [
  { id: "purpose-drift", name: "Menighetens arbeid", usage: "drift" },
  { id: "purpose-misjon", name: "Misjonsarbeid", usage: "oremerket" },
  { id: "purpose-barn", name: "Barn og unge", usage: "oremerket" },
] as const;

/**
 * The givertjeneste documents of the example congregation, as they are when the demo is reset: three
 * gift purposes, and access for the first two of its persons who are not administrators and have an
 * e-mail address (sorted by id). The first of them is signed in as in the demo (`googleId`), the
 * second is waiting for its first sign-in. The purposes and the access are written by the first
 * administrator of the example. Nothing is invented: without an administrator there is nothing,
 * and without two such persons only the persons there are get access.
 */
export function demoGivingDocuments(example: MockDocument[], now: number): MockDocument[] {
  const persons = example
    .filter((document) => document.collection === COLLECTIONS.PERSONS)
    .map((document) => ({ ...(document.data as Person), id: document.id }));
  const administrator = persons.find((person) => person.globalRole === "admin");
  if (!administrator) return [];

  const updatedAt = new Date(now).toISOString();
  const purposes: MockDocument[] = PURPOSE_DATA.map((purpose) => ({
    collection: GIVING_PLAIN_COLLECTIONS.PURPOSES,
    id: purpose.id,
    data: {
      name: purpose.name,
      usage: purpose.usage,
      active: true,
      createdAt: updatedAt,
      updatedAt,
      updatedBy: administrator.id,
    },
  }));

  const candidates = persons
    .filter((person) => person.globalRole !== "admin" && typeof person.email === "string" && person.email.trim() !== "")
    .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }))
    .slice(0, 2);

  const rights: GivingRights[] = [
    { overview: true, budget: true, individual: true, manage: false },
    { overview: false, budget: false, individual: false, manage: true },
  ];
  const access: MockDocument[] = candidates.map((person, index) => ({
    collection: GIVING_PLAIN_COLLECTIONS.ACCESS,
    id: (person.email ?? "").trim().toLowerCase(),
    data: {
      personId: person.id,
      name: person.name,
      ...rights[index],
      version: 1,
      updatedAt,
      updatedBy: administrator.id,
      ...(index === 0 ? { googleId: "demo" } : {}),
    },
  }));

  // Givers: the first five persons who are not administrators and have no access (sorted by id), and one outside giver.
  const accessPersonIds = new Set(candidates.map((person) => person.id));
  const givingPersons = persons
    .filter((person) => person.globalRole !== "admin" && !accessPersonIds.has(person.id))
    .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }))
    .slice(0, 5);

  const stamp = { createdAt: updatedAt, createdBy: administrator.id, updatedAt, updatedBy: administrator.id };
  const givers: Giver[] = [
    ...givingPersons.map((person): Giver => ({ id: person.id, personId: person.id, name: person.name, active: true, version: 1, ...stamp })),
    { id: OUTSIDE_GIVER.id, name: OUTSIDE_GIVER.name, email: OUTSIDE_GIVER.email, active: true, version: 1, ...stamp },
  ];

  // Agreements, each on a giver that exists here. Ola Utenfor's agreement is ended, and a new amount starts from a
  // later day (withNewAmount), so the history holds both versions of the old one.
  const lastYear = String(new Date(now).getUTCFullYear() - 1);
  const twoYearsAgo = String(new Date(now).getUTCFullYear() - 2);
  const draft = (
    id: string,
    giver: Person | undefined,
    purposeId: string,
    amountOre: number,
    frequency: AgreementFrequency,
    startDate: string,
    method: AgreementMethod,
    status: Agreement["status"] = "aktiv"
  ): Agreement | undefined =>
    giver ? { id, giverId: giver.id, purposeId, amountOre, frequency, startDate, method, status, version: 1, ...stamp } : undefined;

  const drafts = [
    draft("agreement-demo-1", givingPersons[0], "purpose-drift", 50000, "maned", `${lastYear}-03-01`, "vipps"),
    draft("agreement-demo-2", givingPersons[1], "purpose-drift", 30000, "maned", `${lastYear}-01-15`, "bank"),
    draft("agreement-demo-3", givingPersons[1], "purpose-misjon", 10000, "maned", `${lastYear}-09-01`, "bank"),
    draft("agreement-demo-4", givingPersons[2], "purpose-drift", 120000, "kvartal", `${lastYear}-10-01`, "vipps"),
    draft("agreement-demo-5", givingPersons[3], "purpose-barn", 600000, "ar", `${twoYearsAgo}-01-01`, "bank"),
    draft("agreement-demo-6", givingPersons[4], "purpose-drift", 20000, "maned", `${lastYear}-04-01`, "vipps", "pause"),
  ].filter((agreement): agreement is Agreement => agreement !== undefined);

  const original: Agreement = {
    id: "agreement-demo-7",
    giverId: OUTSIDE_GIVER.id,
    purposeId: "purpose-barn",
    amountOre: 15000,
    frequency: "maned",
    startDate: `${twoYearsAgo}-02-01`,
    method: "bank",
    status: "aktiv",
    version: 1,
    ...stamp,
  };
  const { ended, created } = withNewAmount(original, 25000, `${lastYear}-07-01`, "agreement-demo-8", administrator.id, new Date(now));

  const currentAgreements = [...drafts, ended, created];
  const historyAgreements = [...drafts, original, ended, created];

  const givingDocuments: MockDocument[] = [
    ...givers.map((giver) => ({ collection: GIVING_PLAIN_COLLECTIONS.GIVERS, id: giver.id, data: storedGiverFields(giver) })),
    ...currentAgreements.map((agreement) => ({
      collection: GIVING_PLAIN_COLLECTIONS.AGREEMENTS,
      id: agreement.id,
      data: storedAgreementFields(agreement),
    })),
  ];

  // One history entry for every version, holding the document as it became (see services/giving/givers.ts)
  const entry = (kind: "giver" | "agreement", docId: string, version: number, data: object): MockDocument => ({
    collection: GIVING_PLAIN_COLLECTIONS.EVENTS,
    id: `${kind}_${docId}_${version}`,
    data: { kind, docId, version, at: updatedAt, by: administrator.id, data },
  });
  const history: MockDocument[] = [
    ...givers.map((giver) => entry("giver", giver.id, giver.version, storedGiverFields(giver))),
    ...historyAgreements.map((agreement) => entry("agreement", agreement.id, agreement.version, storedAgreementFields(agreement))),
  ];

  return [...purposes, ...access, ...givingDocuments, ...history];
}
