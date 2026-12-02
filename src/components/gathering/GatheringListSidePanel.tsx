import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, Clock } from "lucide-react";
import type { WorshipPanelItem } from "../../utils/worshipPanel";
import { formatNorwegianShortDateTime } from "../../utils/dates";

const STORAGE_KEY = "menighetsplan_program_kalender";

/** Whether the panel was left open. Open when nothing is stored, or when storage is blocked. */
function readOpen(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "folded";
  } catch {
    return true;
  }
}

function rememberOpen(open: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, open ? "open" : "folded");
  } catch {
    // Storage is blocked: the panel still folds, it just does not remember it
  }
}

interface GatheringListSidePanelProps {
  /** The church services to pick from, in order, each with how it stands. */
  items: WorshipPanelItem[];
  /** The service open now, marked in the list. */
  currentId: string;
  onOpen: (gatheringId: string) => void;
}

/**
 * «Kalender» beside «Program» on a large screen: the church services in order, each with how it stands
 * (what is missing, waiting or covered). One press opens that service's programme, so the gaps can be
 * filled one service after another. Folded, it is a narrow strip, like the programme beside «Bemanning».
 */
export const GatheringListSidePanel: React.FC<GatheringListSidePanelProps> = ({ items, currentId, onOpen }) => {
  const [open, setOpen] = useState(readOpen);
  const currentRef = useRef<HTMLLIElement>(null);

  const setFolded = (next: boolean) => {
    setOpen(next);
    rememberOpen(next);
  };

  // The service open now is brought into view, also after another one has been picked
  useEffect(() => {
    if (open) currentRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [open, currentId]);

  if (!open) {
    return (
      <div className="hidden xl:block print:hidden w-[44px] shrink-0 xl:sticky xl:top-4 xl:self-start">
        <button
          type="button"
          aria-label="Vis kalenderen"
          onClick={() => setFolded(true)}
          className="w-[44px] min-h-40 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <span className="[writing-mode:vertical-rl]">Kalender</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Kalender"
      className="hidden xl:block print:hidden w-[300px] shrink-0 xl:sticky xl:top-4 xl:self-start bg-white rounded-xl border border-slate-200 overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200">
        <h2 className="text-base font-semibold text-slate-900">Kalender</h2>
        <button
          type="button"
          aria-label="Fold sammen kalenderen"
          onClick={() => setFolded(false)}
          className="inline-flex items-center gap-1 min-h-9 px-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden />
          Fold sammen
        </button>
      </div>

      {items.length === 0 ? (
        <p className="px-4 py-6 text-xs text-slate-500">Ingen gudstjenester å velge mellom.</p>
      ) : (
        <ul className="divide-y divide-slate-100 max-h-[calc(100vh-12rem)] overflow-y-auto">
          {items.map(({ gathering, standing, missing }) => {
            const current = gathering.id === currentId;
            return (
              <li key={gathering.id} ref={current ? currentRef : undefined}>
                <button
                  type="button"
                  onClick={() => onOpen(gathering.id)}
                  aria-current={current ? "true" : undefined}
                  className={`w-full px-4 py-2.5 text-left cursor-pointer hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 ${
                    current ? "bg-indigo-50" : ""
                  }`}
                >
                  <span className="block text-sm font-semibold text-slate-900 leading-snug">{gathering.title}</span>
                  <span className="block text-xs text-slate-600">{formatNorwegianShortDateTime(gathering.startsAt)}</span>
                  {standing === "mangler" && (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden />
                      Mangler {missing}
                    </span>
                  )}
                  {standing === "venter" && (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden />
                      Venter på svar
                    </span>
                  )}
                  {standing === "dekket" && (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden />
                      Dekket
                    </span>
                  )}
                  {standing === "ingen-oppgaver" && <span className="mt-0.5 block text-xs text-slate-500">Ingen oppgaver</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
};
