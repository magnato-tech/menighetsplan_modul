import React, { useState } from "react";
import { useConfirm } from "../../../../../components/ConfirmProvider";
import type { Person } from "../../../../../types";
import { reportWriteError } from "../../../../../services/writeErrors";
import { giverOfPerson, type Giver } from "../../../../../utils/giving/givers";
import type { ShowFeedback } from "../../../studio";
import { studioSecondaryButton } from "../../../studioTheme";
import { PersonSearch } from "./PersonSearch";
import { saveGiverChange } from "./giverWrites";

interface GiverLinkPersonProps {
  /** An external giver, to be tied to a person in the register. */
  giver: Giver;
  givers: Giver[];
  persons: Person[];
  byPersonId: string;
  showFeedback: ShowFeedback;
  onDone: () => void;
  onCancel: () => void;
}

/**
 * Ties an external giver to a person in the register. Only persons who are not givers yet can be chosen, so nobody is a
 * giver twice. The e-mail and the phone are taken away from the giver, since the register holds them from now on.
 */
export const GiverLinkPerson: React.FC<GiverLinkPersonProps> = ({ giver, givers, persons, byPersonId, showFeedback, onDone, onCancel }) => {
  const confirm = useConfirm();
  const [saving, setSaving] = useState(false);
  const candidates = persons.filter((person) => giverOfPerson(givers, person.id) === undefined);

  const link = async (person: Person) => {
    if (saving) return;
    const yes = await confirm(`E-post og telefon fjernes fra giveren, fordi registeret holder dem. Koble giveren til ${person.name}?`, {
      yes: "Koble til",
    });
    if (!yes) return;
    setSaving(true);
    try {
      await saveGiverChange(giver, { personId: person.id, name: person.name }, persons, byPersonId);
      showFeedback("Giveren er koblet til personen.");
      onDone();
    } catch (failure) {
      reportWriteError("koble giveren til personen (last siden på nytt og prøv igjen)", failure);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-[var(--studio-border)] p-3">
      <PersonSearch id="giver-link-person" persons={candidates} onPick={link} />
      <button type="button" onClick={onCancel} className={studioSecondaryButton}>
        Avbryt
      </button>
    </div>
  );
};
