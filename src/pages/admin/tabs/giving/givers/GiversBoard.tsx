import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useFirebase } from "../../../../../context/FirebaseDataContext";
import { useGivingData } from "../../../../../hooks/useGivingData";
import { useGivingPurposes } from "../../../../../hooks/useGivingPurposes";
import type { ShowFeedback } from "../../../studio";
import { studioMuted } from "../../../studioTheme";
import { GiverCard } from "./GiverCard";
import { GiverList } from "./GiverList";

const PROBLEM_TEXT = {
  denied: "Databasen avviste lesingen. Sikkerhetsreglene må publiseres på nytt.",
  failed: "Givere kunne ikke leses. Last siden på nytt og prøv igjen.",
} as const;

interface GiversBoardProps {
  showFeedback: ShowFeedback;
}

/**
 * The givers page once the right is in use: the list, or the card of the giver named in the address (?giver=<id>).
 * Only this part follows the database, so nothing is read for someone without the right.
 */
export const GiversBoard: React.FC<GiversBoardProps> = ({ showFeedback }) => {
  const { currentUser } = useFirebase();
  const data = useGivingData(true);
  const purposes = useGivingPurposes();
  const [params, setParams] = useSearchParams();
  // Shown once on the card it was sent to, for instance «Personen er alt giver.»
  const [notice, setNotice] = useState<string | null>(null);

  const giverId = params.get("giver");
  const problem = data.problem ?? purposes.problem;

  const openGiver = (id: string, message?: string) => {
    setNotice(message ?? null);
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("giver", id);
      return next;
    });
  };

  const backToList = () => {
    setNotice(null);
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete("giver");
      return next;
    });
  };

  if (problem) return <p className="text-xs font-semibold text-red-500">{PROBLEM_TEXT[problem]}</p>;
  if (data.loading || purposes.purposes === null) return <p className={`text-xs ${studioMuted}`}>Henter givere …</p>;

  if (giverId === null) {
    return (
      <GiverList
        givers={data.givers}
        agreements={data.agreements}
        persons={data.persons}
        byPersonId={currentUser.id}
        onOpen={openGiver}
      />
    );
  }

  const giver = data.givers.find((one) => one.id === giverId);
  if (!giver) {
    return (
      <div className="space-y-2 text-xs text-[var(--studio-text)]">
        <p>Giveren finnes ikke.</p>
        <button type="button" onClick={backToList} className="font-bold text-indigo-500 hover:text-indigo-600">
          Tilbake til givere
        </button>
      </div>
    );
  }

  return (
    <GiverCard
      giver={giver}
      givers={data.givers}
      agreements={data.agreements.filter((agreement) => agreement.giverId === giver.id)}
      persons={data.persons}
      purposes={purposes.purposes}
      byPersonId={currentUser.id}
      notice={notice}
      showFeedback={showFeedback}
      onBack={backToList}
    />
  );
};
