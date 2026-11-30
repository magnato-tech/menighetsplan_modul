import React from "react";
import { Link } from "react-router-dom";
import { DEMO } from "../../../demo";
import { useGivingAccess } from "../../../hooks/useGivingAccess";
import { studioTabUrl, type ShowFeedback } from "../studio";
import { studioLink, studioMuted } from "../studioTheme";
import { GiversBoard } from "./giving/givers/GiversBoard";

interface GiversTabProps {
  showFeedback: ShowFeedback;
}

/**
 * Givere: the givers of the congregation, their fixed agreements and their card. Only someone with the right «Givere»
 * sees it (see utils/giving/access.ts). Nothing is read from the database before the right is in use.
 */
export const GiversTab: React.FC<GiversTabProps> = ({ showFeedback }) => {
  const giving = useGivingAccess();
  const settingsLink = (
    <Link to={studioTabUrl("giver-innstillinger")} className={studioLink}>
      Åpne Gaveinnstillinger
    </Link>
  );

  let content: React.ReactNode;
  if (giving.loading) {
    content = <p className={`text-xs ${studioMuted}`}>Henter tilgangen din …</p>;
  } else if (giving.access?.individual !== true) {
    content = (
      <div className="space-y-2 text-xs text-[var(--studio-text)]">
        <p>Du har ikke tilgang til givere. Å være administrator gir ikke tilgang.</p>
        {settingsLink}
      </div>
    );
  } else if (giving.state !== "active") {
    content = (
      <div className="space-y-2 text-xs text-[var(--studio-text)]">
        <p>Tilgangen din er ikke tatt i bruk ennå, eller du er ikke logget inn med Google.</p>
        {settingsLink}
      </div>
    );
  } else {
    content = <GiversBoard showFeedback={showFeedback} />;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="border-b border-[var(--studio-border)] pb-4">
        <h2 className="text-xl sm:text-2xl font-black text-[var(--studio-text)]">Givere</h2>
        <p className={`text-xs ${studioMuted} mt-1`}>Hvem som gir til menigheten, og de faste gavene de har sagt at de vil gi.</p>
      </div>

      {DEMO && (
        <p className="text-xs font-semibold text-amber-500">Demo: alt er synlig for alle. Skriv aldri inn ekte navn eller beløp.</p>
      )}

      {content}
    </div>
  );
};
