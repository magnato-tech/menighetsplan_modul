import React, { useState } from "react";
import type { Person } from "../../../../../types";
import { reportWriteError } from "../../../../../services/writeErrors";
import { externalGiverFormError, type Giver } from "../../../../../utils/giving/givers";
import type { ShowFeedback } from "../../../studio";
import { studioPrimaryButton, studioSecondaryButton } from "../../../studioTheme";
import { saveGiverChange } from "./giverWrites";

interface GiverEditFormProps {
  /** An external giver: the name, e-mail and phone are its own. */
  giver: Giver;
  persons: Person[];
  byPersonId: string;
  showFeedback: ShowFeedback;
  onDone: () => void;
  onCancel: () => void;
}

const labelClass = "block text-xs font-bold text-[var(--studio-text)] mb-1.5";
const inputClass =
  "w-full px-3 py-2 text-xs rounded-xl bg-[var(--studio-input)] border border-[var(--studio-border)] text-[var(--studio-input-text)] focus:outline-none focus:border-indigo-500";

/** Changes the name, e-mail and phone of an external giver. The form starts with what is stored. */
export const GiverEditForm: React.FC<GiverEditFormProps> = ({ giver, persons, byPersonId, showFeedback, onDone, onCancel }) => {
  const [name, setName] = useState(giver.name);
  const [email, setEmail] = useState(giver.email ?? "");
  const [phone, setPhone] = useState(giver.phone ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const problem = externalGiverFormError({ name, email, phone });
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await saveGiverChange(giver, { name, email, phone }, persons, byPersonId);
      showFeedback("Giveren er endret.");
      onDone();
    } catch (failure) {
      reportWriteError("lagre giveren (last siden på nytt og prøv igjen)", failure);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-[var(--studio-border)] p-3">
      <div>
        <label htmlFor="giver-edit-name" className={labelClass}>
          Navn
        </label>
        <input id="giver-edit-name" value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="giver-edit-email" className={labelClass}>
          E-post (valgfritt)
        </label>
        <input id="giver-edit-email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="giver-edit-phone" className={labelClass}>
          Telefon (valgfritt)
        </label>
        <input id="giver-edit-phone" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} />
      </div>
      {error && (
        <p role="alert" className="text-xs font-semibold text-red-500">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={`${studioPrimaryButton} px-4 py-2 text-xs disabled:opacity-50`}>
          Lagre
        </button>
        <button type="button" onClick={onCancel} className={studioSecondaryButton}>
          Avbryt
        </button>
      </div>
    </form>
  );
};
