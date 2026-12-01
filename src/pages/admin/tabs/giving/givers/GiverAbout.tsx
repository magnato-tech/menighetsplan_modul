import React, { useState } from "react";
import type { Person } from "../../../../../types";
import { reportWriteError } from "../../../../../services/writeErrors";
import { todayInNorway } from "../../../../../utils/birthDate";
import { agreedPerMonthOre, type Agreement } from "../../../../../utils/giving/agreements";
import type { Giver } from "../../../../../utils/giving/givers";
import { formatKroner } from "../../../../../utils/giving/money";
import type { ShowFeedback } from "../../../studio";
import { studioSecondaryButton, studioMuted } from "../../../studioTheme";
import { GiverEditForm } from "./GiverEditForm";
import { GiverLinkPerson } from "./GiverLinkPerson";
import { saveGiverChange } from "./giverWrites";

interface GiverAboutProps {
  giver: Giver;
  givers: Giver[];
  /** The agreements of this giver only. */
  agreements: Agreement[];
  persons: Person[];
  byPersonId: string;
  showFeedback: ShowFeedback;
}

/** What is known about the giver: contact details from the register or stored with the giver, what is agreed per month, and the status. */
export const GiverAbout: React.FC<GiverAboutProps> = ({ giver, givers, agreements, persons, byPersonId, showFeedback }) => {
  const [mode, setMode] = useState<"idle" | "edit" | "link">("idle");
  const [saving, setSaving] = useState(false);

  const person = giver.personId ? persons.find((one) => one.id === giver.personId) : undefined;
  // A giver tied to a person shows the register's details; when the person is gone from the register, it says so
  const fromRegister = (value: string | undefined): string => {
    if (giver.personId && !person) return "Ikke lenger i registeret";
    return value || "–";
  };
  const email = giver.personId ? fromRegister(person?.email) : giver.email || "–";
  const phone = giver.personId ? fromRegister(person?.phone) : giver.phone || "–";
  const monthlyOre = agreedPerMonthOre(agreements, todayInNorway());

  const toggleActive = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await saveGiverChange(giver, { active: !giver.active }, persons, byPersonId);
      showFeedback(giver.active ? "Giveren er satt som ikke aktiv." : "Giveren er satt som aktiv.");
    } catch (failure) {
      reportWriteError("lagre giveren (last siden på nytt og prøv igjen)", failure);
    } finally {
      setSaving(false);
    }
  };

  const dl = "grid grid-cols-[8rem_1fr] gap-x-3 gap-y-2 text-xs";
  return (
    <div className="space-y-4">
      {!giver.personId && <p className={`text-xs ${studioMuted}`}>Giveren er ikke knyttet til en person i registeret.</p>}
      <dl className={dl}>
        <dt className={studioMuted}>E-post</dt>
        <dd className="text-[var(--studio-text)]">{email}</dd>
        <dt className={studioMuted}>Telefon</dt>
        <dd className="text-[var(--studio-text)]">{phone}</dd>
        <dt className={studioMuted}>Avtalt per måned</dt>
        <dd className="text-[var(--studio-text)]">{monthlyOre === 0 ? "–" : formatKroner(monthlyOre)}</dd>
        <dt className={studioMuted}>Status</dt>
        <dd className="text-[var(--studio-text)]">{giver.active ? "Aktiv" : "Ikke aktiv"}</dd>
      </dl>

      {mode === "edit" && (
        <GiverEditForm
          giver={giver}
          persons={persons}
          byPersonId={byPersonId}
          showFeedback={showFeedback}
          onDone={() => setMode("idle")}
          onCancel={() => setMode("idle")}
        />
      )}
      {mode === "link" && (
        <GiverLinkPerson
          giver={giver}
          givers={givers}
          persons={persons}
          byPersonId={byPersonId}
          showFeedback={showFeedback}
          onDone={() => setMode("idle")}
          onCancel={() => setMode("idle")}
        />
      )}

      {mode === "idle" && (
        <div className="flex flex-wrap gap-2">
          {!giver.personId && (
            <button type="button" onClick={() => setMode("edit")} className={studioSecondaryButton}>
              Rediger
            </button>
          )}
          <button type="button" disabled={saving} onClick={toggleActive} className={`${studioSecondaryButton} disabled:opacity-50`}>
            {giver.active ? "Sett som ikke aktiv" : "Sett som aktiv"}
          </button>
          {!giver.personId && (
            <button type="button" onClick={() => setMode("link")} className={studioSecondaryButton}>
              Koble til person
            </button>
          )}
        </div>
      )}
    </div>
  );
};
