// Givertjeneste: givers (givers/<id>). A giver is a person in the register, or someone outside it, who has said they give.
// Pure functions, with no Firebase and no React. The database rules (firestore.rules, «Givertjeneste») decide what is
// really stored; storedGiverFields says what is stored, and it is exactly the fields those rules allow.

import type { Person } from "../../types";

/** A giver. The id is the document's id, and is never stored inside it. */
export interface Giver {
  id: string;
  /** The person in the register this giver is. Set once, and then it stands. A giver with a person has no e-mail or phone of its own. */
  personId?: string;
  name: string;
  email?: string;
  phone?: string;
  active: boolean;
  version: number;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

/** The fields the database keeps for a giver, without the id. */
export type StoredGiverFields = Omit<Giver, "id">;

export const GIVER_NAME_MAX = 120;

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The text as it is compared: the ends trimmed, every run of whitespace as one space, lower case in Norwegian. */
const comparable = (text: string): string => text.trim().replace(/\s+/g, " ").toLocaleLowerCase("nb");

/**
 * The name to show for a giver. A giver tied to a person shows the name in the register. When that person is gone from
 * the register, the stored name is shown and marked. An external giver shows its stored name.
 */
export function displayNameOf(
  giver: Giver,
  persons: readonly Pick<Person, "id" | "name">[]
): { name: string; missingFromRegister: boolean } {
  if (!giver.personId) return { name: giver.name, missingFromRegister: false };
  const person = persons.find((one) => one.id === giver.personId);
  if (!person) return { name: giver.name, missingFromRegister: true };
  return { name: person.name, missingFromRegister: false };
}

/** The giver of a person: the one tied to the person, or the one whose id is the person's id. */
export function giverOfPerson(givers: readonly Giver[], personId: string): Giver | undefined {
  return givers.find((giver) => giver.personId === personId) ?? givers.find((giver) => giver.id === personId);
}

/** The givers with the same name, ignoring case and extra spaces. `exceptId` leaves out the giver being looked at. */
export function sameNameGivers(givers: readonly Giver[], name: string, exceptId?: string): Giver[] {
  const wanted = comparable(name);
  return givers.filter((giver) => giver.id !== exceptId && comparable(giver.name) === wanted);
}

/**
 * What is wrong with the form for an external giver, in the order it is checked. Null when it can be saved. The
 * e-mail is checked only when it is filled in.
 */
export function externalGiverFormError(values: { name: string; email?: string; phone?: string }): string | null {
  const name = values.name.trim();
  if (name === "") return "Skriv et navn.";
  if (name.length > GIVER_NAME_MAX) return "Navnet kan ha høyst 120 tegn.";
  const email = values.email?.trim() ?? "";
  if (email !== "" && !EMAIL_SHAPE.test(email)) return "E-postadressen ser ikke riktig ut.";
  return null;
}

/**
 * The givers to list: those that are active, unless `showInactive` is set, and those whose name contains the search
 * text (ignoring case). Sorted by name in Norwegian. Returns a new list; the one given is not changed.
 */
export function filterGivers<T extends { name: string; active: boolean }>(
  rows: readonly T[],
  search: string,
  showInactive: boolean
): T[] {
  const wanted = comparable(search);
  return rows
    .filter((row) => (showInactive || row.active) && (wanted === "" || comparable(row.name).includes(wanted)))
    .sort((a, b) => a.name.localeCompare(b.name, "nb"));
}

/**
 * The document as it is stored: exactly the fields the rules allow. personId is there only when the giver has one, and
 * then there is never an e-mail or a phone. email and phone are left out when they are empty.
 */
export function storedGiverFields(giver: Giver): StoredGiverFields {
  const stored: StoredGiverFields = {
    name: giver.name,
    active: giver.active,
    version: giver.version,
    createdAt: giver.createdAt,
    createdBy: giver.createdBy,
    updatedAt: giver.updatedAt,
    updatedBy: giver.updatedBy,
  };
  if (giver.personId) {
    stored.personId = giver.personId;
    return stored;
  }
  const email = giver.email?.trim() ?? "";
  if (email !== "") stored.email = email;
  const phone = giver.phone?.trim() ?? "";
  if (phone !== "") stored.phone = phone;
  return stored;
}

/** What may be changed on a giver. An empty e-mail or phone takes the stored one away. */
export interface GiverChanges {
  name?: string;
  email?: string;
  phone?: string;
  active?: boolean;
  personId?: string;
}

/**
 * The giver after a change: version counts up, and the creation stays. The person can be set once, and never changed or
 * removed. Setting the person removes the e-mail and the phone.
 */
export function changedGiver(existing: Giver, changes: GiverChanges, byPersonId: string, now: Date): Giver {
  const next: Giver = {
    ...existing,
    version: existing.version + 1,
    updatedAt: now.toISOString(),
    updatedBy: byPersonId,
  };
  if (changes.name !== undefined) next.name = changes.name.trim();
  if (changes.active !== undefined) next.active = changes.active;
  if (!next.personId && changes.personId) next.personId = changes.personId;

  if (next.personId) {
    delete next.email;
    delete next.phone;
    return next;
  }
  if (changes.email !== undefined) setOrRemove(next, "email", changes.email);
  if (changes.phone !== undefined) setOrRemove(next, "phone", changes.phone);
  return next;
}

function setOrRemove(giver: Giver, key: "email" | "phone", value: string): void {
  const text = value.trim();
  if (text === "") delete giver[key];
  else giver[key] = text;
}
