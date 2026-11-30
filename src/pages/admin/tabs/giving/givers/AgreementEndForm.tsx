import React, { useState } from "react";
import { NorwegianField } from "../../../../../components/admin/NorwegianField";
import { dayToNorwegian, norwegianToDay } from "../../../../../utils/norwegianDateInput";
import { endDateError, type Agreement } from "../../../../../utils/giving/agreements";
import { studioPrimaryButton, studioSecondaryButton } from "../../../studioTheme";

interface AgreementEndFormProps {
  agreement: Agreement;
  saving: boolean;
  /** Called with the last day of the agreement. */
  onSave: (endDate: string) => void;
  onCancel: () => void;
}

const labelClass = "block text-xs font-bold text-[var(--studio-text)] mb-1.5";

/** The last day of an agreement. An ended agreement is not started again; a new one is made instead. */
export const AgreementEndForm: React.FC<AgreementEndFormProps> = ({ agreement, saving, onSave, onCancel }) => {
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const problem = endDateError(agreement, endDate);
    setError(problem);
    if (!problem) onSave(endDate);
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-[var(--studio-border)] p-3">
      <p className="text-xs text-[var(--studio-muted)]">En avsluttet avtale startes ikke igjen. Lag en ny i stedet.</p>
      <div className="max-w-xs">
        <label htmlFor={`end-${agreement.id}`} className={labelClass}>
          Sluttdato
        </label>
        <NorwegianField id={`end-${agreement.id}`} value={endDate} toText={dayToNorwegian} fromText={norwegianToDay} placeholder="dd.mm.åååå" onChange={setEndDate} />
      </div>
      {error && (
        <p role="alert" className="text-xs font-semibold text-red-500">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={`${studioPrimaryButton} px-4 py-2 text-xs disabled:opacity-50`}>
          Avslutt avtalen
        </button>
        <button type="button" onClick={onCancel} className={studioSecondaryButton}>
          Avbryt
        </button>
      </div>
    </form>
  );
};
