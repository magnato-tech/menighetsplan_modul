import type { Person } from "../../../../../types";
import { saveGiver } from "../../../../../services/giving/givers";
import { changedGiver, type Giver, type GiverChanges } from "../../../../../utils/giving/givers";

// The one way a giver is changed on the card: the change is worked out by utils/giving/givers.ts, and stored with its
// history entry (services/giving/givers.ts). A giver tied to a person takes that person's name from the register each time.

/** The changes with the name from the register, when the giver is tied to a person who is still in the register. */
export function withRegisterName(giver: Giver, persons: readonly Person[], changes: GiverChanges): GiverChanges {
  if (!giver.personId) return changes;
  const person = persons.find((one) => one.id === giver.personId);
  return person ? { ...changes, name: person.name } : changes;
}

/** Stores a change to a giver, now. Resolves when the database has it, and rejects when it was refused. */
export function saveGiverChange(giver: Giver, changes: GiverChanges, persons: readonly Person[], byPersonId: string): Promise<void> {
  const next = changedGiver(giver, withRegisterName(giver, persons, changes), byPersonId, new Date());
  return saveGiver(next, byPersonId);
}
