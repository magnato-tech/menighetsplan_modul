import React, { useState } from "react";
import { useConfirm } from "../../../../../components/ConfirmProvider";
import type { Person } from "../../../../../types";
import { saveGiver } from "../../../../../services/giving/givers";
import { reportWriteError } from "../../../../../services/writeErrors";
import { buildGiver } from "../../../../../data/newDocuments";
import { externalGiverFormError, giverOfPerson, sameNameGivers, type Giver } from "../../../../../utils/giving/givers";
import { studioCardPadded, studioPrimaryButton, studioSecondaryButton } from "../../../studioTheme";
import { PersonSearch } from "./PersonSearch";

type Kind = "person" | "external";

interface NewGiverFormProps {
  givers: readonly Giver[];
  persons: readonly Person[];
  byPersonId: string;
  /** Called with the new giver's id, or with the id of the giver the person already is (and the message to show there). */
  onOpen: (giverId: string, message?: string) => void;
  onCancel: () => void;
}

const labelClass = "block text-xs font-bold text-[var(--studio-text)] mb-1.5";
const inputClass =
  "w-full px-3 py-2 text-xs rounded-xl bg-[var(--studio-input)] border border-[var(--studio-border)] text-[var(--studio-input-text)] focus:outline-none focus:border-indigo-500";

/**
 * The form for a new giver. Nothing is chosen from the start: a giver is either a person in the register, or someone
 * outside it. A person who is already a giver opens that giver's card instead.
 */
export const NewGiverForm: React.FC<NewGiverFormProps> = ({ givers, persons, byPersonId, onOpen, onCancel }) => {
  const confirm = useConfirm();
  const [kind, setKind] = useState<Kind | null>(null);
  const [picked, setPicked] = useState<Person | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const create = async (input: { personId?: string; name: string; email?: string; phone?: string }) => {
    if (saving) return;
    setSaving(true);
    try {
      const giver = buildGiver(input, byPersonId, new Date());
      await saveGiver(giver, byPersonId);
      onOpen(giver.id);
    } catch (failure) {
      reportWriteError("opprette giveren (last siden på nytt og prøv igjen)", failure);
    } finally {
      setSaving(false);
    }
  };

  const choosePerson = (person: Person) => {
    const existing = giverOfPerson(givers, person.id);
    if (existing) {
      onOpen(existing.id, "Personen er alt giver.");
      return;
    }
    setError(null);
    setPicked(person);
  };

  const submitExternal = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = externalGiverFormError({ name, email, phone });
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    if (sameNameGivers(givers, name).length > 0) {
      const yes = await confirm("Det finnes allerede en giver med dette navnet. Opprette likevel?", { yes: "Opprett likevel" });
      if (!yes) return;
    }
    await create({ name, email, phone });
  };

  return (
    <section aria-labelledby="new-giver-heading" className={`${studioCardPadded} space-y-4`}>
      <h3 id="new-giver-heading" className="text-sm font-bold text-[var(--studio-text)]">
        Ny giver
      </h3>

      <fieldset className="space-y-2">
        <legend className={labelClass}>Hvem gjelder det?</legend>
        <label className="flex items-center gap-2 text-xs text-[var(--studio-text)]">
          <input
            type="radio"
            name="new-giver-kind"
            checked={kind === "person"}
            onChange={() => {
              setKind("person");
              setError(null);
            }}
          />
          Person i registeret
        </label>
        <label className="flex items-center gap-2 text-xs text-[var(--studio-text)]">
          <input
            type="radio"
            name="new-giver-kind"
            checked={kind === "external"}
            onChange={() => {
              setKind("external");
              setPicked(null);
              setError(null);
            }}
          />
          Ekstern giver
        </label>
      </fieldset>

      {kind === "person" && (
        <div className="space-y-3">
          <PersonSearch id="new-giver-person" persons={persons} onPick={choosePerson} />
          {picked && (
            <div className="space-y-2">
              <p className="text-xs text-[var(--studio-text)]">Valgt: {picked.name}</p>
              <button
                type="button"
                disabled={saving}
                onClick={() => create({ personId: picked.id, name: picked.name })}
                className={`${studioPrimaryButton} px-4 py-2 text-xs disabled:opacity-50`}
              >
                Opprett giver
              </button>
            </div>
          )}
        </div>
      )}

      {kind === "external" && (
        <form onSubmit={submitExternal} className="space-y-3">
          <div>
            <label htmlFor="new-giver-name" className={labelClass}>
              Navn
            </label>
            <input id="new-giver-name" value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="new-giver-email" className={labelClass}>
              E-post (valgfritt)
            </label>
            <input id="new-giver-email" type="text" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="new-giver-phone" className={labelClass}>
              Telefon (valgfritt)
            </label>
            <input id="new-giver-phone" type="text" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={saving} className={`${studioPrimaryButton} px-4 py-2 text-xs disabled:opacity-50`}>
            Opprett giver
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-xs font-semibold text-red-500">
          {error}
        </p>
      )}

      <div>
        <button type="button" onClick={onCancel} className={studioSecondaryButton}>
          Avbryt
        </button>
      </div>
    </section>
  );
};
