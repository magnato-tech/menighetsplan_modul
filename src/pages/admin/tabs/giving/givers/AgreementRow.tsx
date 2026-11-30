import React, { useState } from "react";
import { saveAgreements } from "../../../../../services/giving/givers";
import { reportWriteError } from "../../../../../services/writeErrors";
import { newId } from "../../../../../utils/id";
import { todayInNorway } from "../../../../../utils/birthDate";
import { dayToNorwegian } from "../../../../../utils/norwegianDateInput";
import {
  changedAgreement,
  FREQUENCY_LABELS,
  METHOD_LABELS,
  statusText,
  withNewAmount,
  type Agreement,
  type AgreementChanges,
  type AgreementFormValues,
  type AgreementFrequency,
  type AgreementMethod,
} from "../../../../../utils/giving/agreements";
import { formatKroner, kronerInputValue, parseKroner } from "../../../../../utils/giving/money";
import type { GivingPurpose } from "../../../../../utils/giving/purposes";
import type { ShowFeedback } from "../../../studio";
import { studioSecondaryButton, studioMuted } from "../../../studioTheme";
import { AgreementAmountForm } from "./AgreementAmountForm";
import { AgreementEndForm } from "./AgreementEndForm";
import { AgreementForm } from "./AgreementForm";

type Mode = "edit" | "amount" | "end" | null;

const SAVE_FAILED = "lagre avtalen (last siden på nytt og prøv igjen)";

interface AgreementRowProps {
  agreement: Agreement;
  /** All the gift purposes: the agreement's own is shown even when it is no longer in use. */
  purposes: readonly GivingPurpose[];
  byPersonId: string;
  showFeedback: ShowFeedback;
}

/**
 * One fixed agreement, with the actions it allows: what is possible depends on its status (see the
 * screen rules in the plan). Nothing is deleted. A change is stored together with its history entry.
 */
export const AgreementRow: React.FC<AgreementRowProps> = ({ agreement, purposes, byPersonId, showFeedback }) => {
  const [mode, setMode] = useState<Mode>(null);
  const [saving, setSaving] = useState(false);
  const today = todayInNorway();

  const purposeName = purposes.find((purpose) => purpose.id === agreement.purposeId)?.name ?? "Ukjent gaveformål";
  // In use, plus the agreement's own purpose when it has been taken out of use
  const purposeOptions = purposes.filter((purpose) => purpose.active || purpose.id === agreement.purposeId);
  const status = statusText(agreement, today);
  const pillClass =
    status === "Aktiv"
      ? "bg-emerald-100 text-emerald-800"
      : agreement.status === "pause"
        ? "bg-amber-100 text-amber-800"
        : "bg-[var(--studio-row)] text-[var(--studio-muted)]";

  /** Stores the given agreements in one sending. Returns whether it was stored, so a form closes only then. */
  const save = async (list: Agreement[], done: string): Promise<boolean> => {
    if (saving) return false;
    setSaving(true);
    try {
      await saveAgreements(list, byPersonId);
      showFeedback(done);
      return true;
    } catch (failure) {
      reportWriteError(SAVE_FAILED, failure);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = (changes: AgreementChanges, done: string) => save([changedAgreement(agreement, changes, byPersonId, new Date())], done);

  const saveEdit = async (values: AgreementFormValues) => {
    const amountOre = parseKroner(values.amountText);
    if (amountOre === null) return;
    const changes: AgreementChanges = {
      purposeId: values.purposeId,
      amountOre,
      frequency: values.frequency as AgreementFrequency,
      startDate: values.startDate,
      endDate: values.endDate,
      method: values.method as AgreementMethod,
      externalRef: values.externalRef,
    };
    if (await save([changedAgreement(agreement, changes, byPersonId, new Date())], "Opplysningene er rettet.")) setMode(null);
  };

  const saveNewAmount = async (amountOre: number, fromDate: string) => {
    const { ended, created } = withNewAmount(agreement, amountOre, fromDate, newId("agreement"), byPersonId, new Date());
    if (await save([ended, created], "Det nye beløpet er lagret.")) setMode(null);
  };

  const saveEnd = async (endDate: string) => {
    if (await changeStatus({ status: "avsluttet", endDate }, "Avtalen er avsluttet.")) setMode(null);
  };

  const editStart: AgreementFormValues = {
    purposeId: agreement.purposeId,
    amountText: kronerInputValue(agreement.amountOre),
    frequency: agreement.frequency,
    startDate: agreement.startDate,
    endDate: agreement.endDate ?? "",
    method: agreement.method,
    externalRef: agreement.externalRef ?? "",
  };

  const button = (label: string, onClick: () => void) => (
    <button type="button" disabled={saving} onClick={onClick} className={`${studioSecondaryButton} disabled:opacity-50`}>
      {label}
    </button>
  );

  return (
    <li className="rounded-xl border border-[var(--studio-border)] p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[var(--studio-text)]">
          {formatKroner(agreement.amountOre)} · {FREQUENCY_LABELS[agreement.frequency]}
        </p>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${pillClass}`}>{status}</span>
      </div>
      <p className="text-xs text-[var(--studio-text)]">{purposeName}</p>
      <p className={`text-xs ${studioMuted}`}>
        Fra {dayToNorwegian(agreement.startDate)}
        {agreement.endDate ? ` til ${dayToNorwegian(agreement.endDate)}` : ""} · {METHOD_LABELS[agreement.method]}
        {agreement.externalRef ? ` · Ref. ${agreement.externalRef}` : ""}
      </p>

      {mode === "edit" && (
        <AgreementForm
          purposes={purposeOptions}
          initial={editStart}
          endDateRequired={agreement.status === "avsluttet"}
          idPrefix={`agreement-${agreement.id}`}
          saveLabel="Lagre"
          saving={saving}
          onSave={saveEdit}
          onCancel={() => setMode(null)}
        />
      )}
      {mode === "amount" && (
        <AgreementAmountForm agreement={agreement} today={today} saving={saving} onSave={saveNewAmount} onCancel={() => setMode(null)} />
      )}
      {mode === "end" && <AgreementEndForm agreement={agreement} saving={saving} onSave={saveEnd} onCancel={() => setMode(null)} />}

      {mode === null && (
        <div className="flex flex-wrap gap-2 pt-1">
          {button("Rett opplysninger", () => setMode("edit"))}
          {agreement.status === "aktiv" && button("Nytt beløp", () => setMode("amount"))}
          {agreement.status === "aktiv" &&
            button("Sett på pause", () => {
              void changeStatus({ status: "pause" }, "Avtalen er satt på pause.");
            })}
          {agreement.status === "pause" &&
            button("Start igjen", () => {
              void changeStatus({ status: "aktiv" }, "Avtalen er i gang igjen.");
            })}
          {agreement.status !== "avsluttet" && button("Avslutt", () => setMode("end"))}
        </div>
      )}
    </li>
  );
};
