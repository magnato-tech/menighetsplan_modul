import React, { useState } from "react";
import { Check, UserPlus } from "lucide-react";
import { guestNameOf } from "../../utils/guests";

interface GuestOfferProps {
  /** What is typed in the search. */
  typed: string;
  roleTitle: string;
  /** Guests who have stood on the role before and match what is typed (pastGuestNames). */
  pastNames: readonly string[];
  /** Whether the search found someone in the register. «Tildel» for a new name is offered only when it did not. */
  foundInRegister: boolean;
  onAssign: (name: string) => void;
}

/** Keeps the search field focused while a button in the list is pressed. */
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

/**
 * A guest in a person picker (utils/guests.ts): earlier guests on the role whose name matches, and,
 * when nobody in the register matches, «Tildel» for the name as typed. A new name is asked about
 * first, since it is stored on the task and not in the register.
 */
export const GuestOffer: React.FC<GuestOfferProps> = ({ typed, roleTitle, pastNames, foundInRegister, onAssign }) => {
  const [asking, setAsking] = useState<string | null>(null);
  const name = guestNameOf(typed);
  const isKnown = name ? pastNames.some((n) => n.toLocaleLowerCase("nb") === name.toLocaleLowerCase("nb")) : false;
  const offerNew = Boolean(name) && !isKnown && !foundInRegister;
  if (pastNames.length === 0 && !offerNew) return null;

  if (asking) {
    return (
      <div role="group" aria-label="Sett på som gjest" className="m-1 p-2.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
        <p className="text-xs text-slate-800">
          Sett <strong>{asking}</strong> på {roleTitle} som gjest? Navnet lagres bare på oppgaven, ikke i personregisteret.
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={() => {
              onAssign(asking);
              setAsking(null);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" aria-hidden />
            Ja, sett på som gjest
          </button>
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={() => setAsking(null)}
            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            Avbryt
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-1">
      {pastNames.map((past) => (
        <button
          key={past}
          type="button"
          onMouseDown={keepFocus}
          onClick={() => onAssign(past)}
          className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left rounded-lg hover:bg-slate-50 cursor-pointer"
        >
          <span className="text-sm font-semibold text-slate-900 truncate">{past}</span>
          <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">Gjest før</span>
        </button>
      ))}
      {offerNew && name && (
        <div className="px-3 py-1.5 flex items-center justify-between gap-2">
          <span className="min-w-0 text-xs text-slate-500">
            <span className="font-semibold text-slate-800">«{name}»</span> står ikke i registeret
          </span>
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={() => setAsking(name)}
            aria-label={`Tildel ${name} som gjest`}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden />
            Tildel
          </button>
        </div>
      )}
    </div>
  );
};
