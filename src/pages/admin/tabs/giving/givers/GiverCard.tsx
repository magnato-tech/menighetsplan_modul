import React, { useEffect } from "react";
import type { Person } from "../../../../../types";
import { logGiverOpened } from "../../../../../services/giving/givers";
import { reportWriteError } from "../../../../../services/writeErrors";
import type { GivingPurpose } from "../../../../../utils/giving/purposes";
import { displayNameOf, type Giver } from "../../../../../utils/giving/givers";
import type { Agreement } from "../../../../../utils/giving/agreements";
import type { ShowFeedback } from "../../../studio";
import { studioCard, studioMuted } from "../../../studioTheme";
import { AgreementsSection } from "./AgreementsSection";
import { GiverAbout } from "./GiverAbout";

// The givers whose card has been logged in this session: a card is logged the first time it is shown, and not again
// when it is shown again or its data changes.
const loggedThisSession = new Set<string>();

interface GiverCardProps {
  giver: Giver;
  givers: Giver[];
  /** The agreements of this giver only. */
  agreements: Agreement[];
  persons: Person[];
  purposes: GivingPurpose[];
  byPersonId: string;
  /** A message for this card, shown once, for instance «Personen er alt giver.». */
  notice: string | null;
  showFeedback: ShowFeedback;
  onBack: () => void;
}

/** The card of one giver: who it is, its fixed agreements, and what can be done with them. */
export const GiverCard: React.FC<GiverCardProps> = ({ giver, givers, agreements, persons, purposes, byPersonId, notice, showFeedback, onBack }) => {
  const shown = displayNameOf(giver, persons);

  // Opening the card is written in the log: who, which giver and when, and nothing else
  useEffect(() => {
    if (loggedThisSession.has(giver.id)) return;
    loggedThisSession.add(giver.id);
    logGiverOpened(giver.id, byPersonId).catch((failure: unknown) => reportWriteError("loggføre at giverkortet ble åpnet", failure));
  }, [giver.id, byPersonId]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <button type="button" onClick={onBack} className="text-xs font-bold text-indigo-500 hover:text-indigo-600">
          Tilbake til givere
        </button>
        {notice && (
          <p role="status" className="text-xs font-semibold text-amber-500">
            {notice}
          </p>
        )}
        <h3 className="text-lg font-black text-[var(--studio-text)]">
          {shown.name}
          {!giver.personId && <span className={`ml-2 text-xs font-bold ${studioMuted}`}>Ekstern</span>}
        </h3>
      </div>

      <section aria-labelledby="giver-about-heading" className={`${studioCard} p-4 sm:p-5 space-y-4`}>
        <h4 id="giver-about-heading" className="text-sm font-bold text-[var(--studio-text)]">
          Om giveren
        </h4>
        <GiverAbout giver={giver} givers={givers} agreements={agreements} persons={persons} byPersonId={byPersonId} showFeedback={showFeedback} />
      </section>

      <section aria-labelledby="giver-agreements-heading" className={`${studioCard} p-4 sm:p-5 space-y-4`}>
        <h4 id="giver-agreements-heading" className="text-sm font-bold text-[var(--studio-text)]">
          Faste avtaler
        </h4>
        <AgreementsSection giverId={giver.id} agreements={agreements} purposes={purposes} byPersonId={byPersonId} showFeedback={showFeedback} />
      </section>
    </div>
  );
};
