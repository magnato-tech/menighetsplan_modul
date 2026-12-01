import React, { useState } from "react";
import { NorwegianField } from "../../../../../components/admin/NorwegianField";
import { dayToNorwegian, norwegianToDay } from "../../../../../utils/norwegianDateInput";
import {
  agreementFormError,
  FREQUENCY_LABELS,
  METHOD_LABELS,
  type AgreementFormValues,
  type AgreementFrequency,
  type AgreementMethod,
} from "../../../../../utils/giving/agreements";
import type { GivingPurpose } from "../../../../../utils/giving/purposes";
import { studioPrimaryButton, studioSecondaryButton } from "../../../studioTheme";

interface AgreementFormProps {
  /** The purposes the agreement can be given to: those in use, and the agreement's own when it is changed. */
  purposes: readonly GivingPurpose[];
  /** What the form starts with: empty when it is new, the stored values when it is changed. */
  initial: AgreementFormValues;
  /** Set when the agreement is ended, which needs an end day. */
  endDateRequired?: boolean;
  /** The id prefix of the fields, so that several forms can be open. */
  idPrefix: string;
  saveLabel: string;
  saving: boolean;
  onSave: (values: AgreementFormValues) => void;
  onCancel: () => void;
}

const labelClass = "block text-xs font-bold text-[var(--studio-text)] mb-1.5";
const inputClass =
  "w-full px-3 py-2 text-xs rounded-xl bg-[var(--studio-input)] border border-[var(--studio-border)] text-[var(--studio-input-text)] focus:outline-none focus:border-indigo-500";

/** The fields of a fixed agreement. Every choice starts empty, unless the agreement is being changed. */
export const AgreementForm: React.FC<AgreementFormProps> = ({ purposes, initial, endDateRequired = false, idPrefix, saveLabel, saving, onSave, onCancel }) => {
  const [values, setValues] = useState<AgreementFormValues>(initial);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof AgreementFormValues>(field: K) => (value: AgreementFormValues[K]) => setValues({ ...values, [field]: value });
  const noPurposes = purposes.length === 0;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || noPurposes) return;
    const problem = agreementFormError(values, { endDateRequired });
    setError(problem);
    if (!problem) onSave(values);
  };

  const id = (name: string) => `${idPrefix}-${name}`;

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-[var(--studio-border)] p-3">
      {noPurposes && (
        <p className="text-xs font-semibold text-amber-500">Legg inn et gaveformål først (Gaver → Gaveformål, administrator).</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor={id("purpose")} className={labelClass}>
            Gaveformål
          </label>
          <select id={id("purpose")} value={values.purposeId} onChange={(event) => set("purposeId")(event.target.value)} className={inputClass}>
            <option value="">Velg gaveformål</option>
            {purposes.map((purpose) => (
              <option key={purpose.id} value={purpose.id}>
                {purpose.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id("amount")} className={labelClass}>
            Beløp
          </label>
          <input id={id("amount")} inputMode="decimal" placeholder="1200" value={values.amountText} onChange={(event) => set("amountText")(event.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor={id("frequency")} className={labelClass}>
            Hvor ofte
          </label>
          <select
            id={id("frequency")}
            value={values.frequency}
            onChange={(event) => set("frequency")(event.target.value as AgreementFrequency | "")}
            className={inputClass}
          >
            <option value="">Velg hvor ofte</option>
            {(Object.keys(FREQUENCY_LABELS) as AgreementFrequency[]).map((frequency) => (
              <option key={frequency} value={frequency}>
                {FREQUENCY_LABELS[frequency]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id("start")} className={labelClass}>
            Startdato
          </label>
          <NorwegianField id={id("start")} value={values.startDate} toText={dayToNorwegian} fromText={norwegianToDay} placeholder="dd.mm.åååå" onChange={set("startDate")} />
        </div>
        <div>
          <label htmlFor={id("end")} className={labelClass}>
            {endDateRequired ? "Sluttdato" : "Sluttdato (valgfritt)"}
          </label>
          <NorwegianField id={id("end")} value={values.endDate} toText={dayToNorwegian} fromText={norwegianToDay} placeholder="dd.mm.åååå" onChange={set("endDate")} />
        </div>
        <div>
          <label htmlFor={id("method")} className={labelClass}>
            Betalingsmåte
          </label>
          <select id={id("method")} value={values.method} onChange={(event) => set("method")(event.target.value as AgreementMethod | "")} className={inputClass}>
            <option value="">Velg betalingsmåte</option>
            {(Object.keys(METHOD_LABELS) as AgreementMethod[]).map((method) => (
              <option key={method} value={method}>
                {METHOD_LABELS[method]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor={id("ref")} className={labelClass}>
          Ekstern avtalereferanse (valgfritt)
        </label>
        <input id={id("ref")} value={values.externalRef} onChange={(event) => set("externalRef")(event.target.value)} className={inputClass} />
      </div>

      {error && (
        <p role="alert" className="text-xs font-semibold text-red-500">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button type="submit" disabled={saving || noPurposes} className={`${studioPrimaryButton} px-4 py-2 text-xs disabled:opacity-50`}>
          {saveLabel}
        </button>
        <button type="button" onClick={onCancel} className={studioSecondaryButton}>
          Avbryt
        </button>
      </div>
    </form>
  );
};
