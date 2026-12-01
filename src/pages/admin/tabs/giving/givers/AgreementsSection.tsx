import React, { useState } from "react";
import { saveAgreements } from "../../../../../services/giving/givers";
import { reportWriteError } from "../../../../../services/writeErrors";
import { buildAgreement } from "../../../../../data/newDocuments";
import { todayInNorway } from "../../../../../utils/birthDate";
import { sortAgreements, type Agreement, type AgreementFormValues } from "../../../../../utils/giving/agreements";
import { parseKroner } from "../../../../../utils/giving/money";
import type { GivingPurpose } from "../../../../../utils/giving/purposes";
import type { ShowFeedback } from "../../../studio";
import { studioMuted, studioSecondaryButton } from "../../../studioTheme";
import { AgreementForm } from "./AgreementForm";
import { AgreementRow } from "./AgreementRow";

const EMPTY_FORM: AgreementFormValues = {
  purposeId: "",
  amountText: "",
  frequency: "",
  startDate: "",
  endDate: "",
  method: "",
  externalRef: "",
};

interface AgreementsSectionProps {
  giverId: string;
  /** The agreements of this giver only. */
  agreements: Agreement[];
  purposes: GivingPurpose[];
  byPersonId: string;
  showFeedback: ShowFeedback;
}

/**
 * The fixed agreements of a giver: what the giver has said, which is not confirmed by Vipps or the bank. New ones are made
 * here; the others are changed on their own rows.
 */
export const AgreementsSection: React.FC<AgreementsSectionProps> = ({ giverId, agreements, purposes, byPersonId, showFeedback }) => {
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const today = todayInNorway();
  const inUse = purposes.filter((purpose) => purpose.active);
  const sorted = sortAgreements(agreements, today);

  const createAgreement = async (values: AgreementFormValues) => {
    const amountOre = parseKroner(values.amountText);
    if (saving || amountOre === null) return;
    setSaving(true);
    try {
      const agreement = buildAgreement(
        {
          giverId,
          purposeId: values.purposeId,
          amountOre,
          frequency: values.frequency as Agreement["frequency"],
          startDate: values.startDate,
          endDate: values.endDate || undefined,
          method: values.method as Agreement["method"],
          externalRef: values.externalRef,
        },
        byPersonId,
        new Date()
      );
      await saveAgreements([agreement], byPersonId);
      setCreating(false);
      showFeedback("Avtalen er lagt inn.");
    } catch (failure) {
      reportWriteError("lagre avtalen (last siden på nytt og prøv igjen)", failure);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold text-amber-500">
        Dette er det giveren har sagt. Avtalen er ikke bekreftet hos Vipps eller banken.
      </p>

      {!creating && (
        <div>
          <button type="button" onClick={() => setCreating(true)} className={studioSecondaryButton}>
            Ny avtale
          </button>
        </div>
      )}

      {creating && (
        <AgreementForm
          purposes={inUse}
          initial={EMPTY_FORM}
          idPrefix={`new-agreement-${giverId}`}
          saveLabel="Lagre avtalen"
          saving={saving}
          onSave={createAgreement}
          onCancel={() => setCreating(false)}
        />
      )}

      {sorted.length === 0 ? (
        <p className={`text-xs ${studioMuted}`}>Ingen faste avtaler.</p>
      ) : (
        <ul className="space-y-3">
          {sorted.map((agreement) => (
            <AgreementRow key={agreement.id} agreement={agreement} purposes={purposes} byPersonId={byPersonId} showFeedback={showFeedback} />
          ))}
        </ul>
      )}
    </div>
  );
};
