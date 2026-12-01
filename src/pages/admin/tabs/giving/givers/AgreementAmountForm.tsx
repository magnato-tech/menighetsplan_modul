import React, { useState } from "react";
import { NorwegianField } from "../../../../../components/admin/NorwegianField";
import { dayToNorwegian, norwegianToDay } from "../../../../../utils/norwegianDateInput";
import { newAmountError, type Agreement } from "../../../../../utils/giving/agreements";
import { parseKroner } from "../../../../../utils/giving/money";
import { studioPrimaryButton, studioSecondaryButton } from "../../../studioTheme";

interface AgreementAmountFormProps {
  agreement: Agreement;
  today: string;
  saving: boolean;
  /** Called with the new amount in whole øre, and the day it starts. */
  onSave: (amountOre: number, fromDate: string) => void;
  onCancel: () => void;
}

const labelClass = "block text-xs font-bold text-[var(--studio-text)] mb-1.5";
const inputClass =
  "w-full px-3 py-2 text-xs rounded-xl bg-[var(--studio-input)] border border-[var(--studio-border)] text-[var(--studio-input-text)] focus:outline-none focus:border-indigo-500";

/** A new amount on an agreement, from a day. The old agreement ends the day before; see withNewAmount in utils/giving/agreements.ts. */
export const AgreementAmountForm: React.FC<AgreementAmountFormProps> = ({ agreement, today, saving, onSave, onCancel }) => {
  const [amountText, setAmountText] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const problem = newAmountError(agreement, amountText, fromDate, today);
    setError(problem);
    const amountOre = parseKroner(amountText);
    if (!problem && amountOre !== null) onSave(amountOre, fromDate);
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-[var(--studio-border)] p-3">
      <p className="text-xs text-[var(--studio-muted)]">Den gamle avtalen avsluttes dagen før, og en ny opprettes.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor={`amount-${agreement.id}`} className={labelClass}>
            Nytt beløp
          </label>
          <input id={`amount-${agreement.id}`} inputMode="decimal" placeholder="1200" value={amountText} onChange={(event) => setAmountText(event.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor={`amount-from-${agreement.id}`} className={labelClass}>
            Fra dato
          </label>
          <NorwegianField
            id={`amount-from-${agreement.id}`}
            value={fromDate}
            toText={dayToNorwegian}
            fromText={norwegianToDay}
            placeholder="dd.mm.åååå"
            onChange={setFromDate}
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-xs font-semibold text-red-500">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={`${studioPrimaryButton} px-4 py-2 text-xs disabled:opacity-50`}>
          Lagre nytt beløp
        </button>
        <button type="button" onClick={onCancel} className={studioSecondaryButton}>
          Avbryt
        </button>
      </div>
    </form>
  );
};
