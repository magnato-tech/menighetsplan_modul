import React, { useMemo, useState } from "react";
import { AlertTriangle, Send } from "lucide-react";
import type { Person } from "../../types";
import type { GatheringDetail } from "./gatheringDetail";
import { assignCandidates } from "../../utils/assignCandidates";
import { GuestOffer } from "../staffing/GuestOffer";
import type { AssignMode } from "./StaffingRosterRowCard";

interface StaffingPersonFieldProps {
  detail: GatheringDetail;
  taskId: string;
  roleTitle: string;
  canAdminister: boolean;
  onPick: (person: Person, mode: AssignMode) => void;
  /** Given for an admin: a name not in the register can be put on as a guest (utils/guests.ts). */
  onPickGuest?: (name: string) => void;
}

/** How many names the list shows at once; typing narrows it. */
const SHOWN = 8;

/**
 * «Legg til person …» in a line of the staffing table: type the first letters, and a press on a name
 * puts the person on the role (Tildel). «Forespør» beside a name sends a request instead. The same
 * people are offered as in the sheet from «Fyll plassen» (utils/assignCandidates.ts).
 */
export const StaffingPersonField: React.FC<StaffingPersonFieldProps> = ({ detail, taskId, roleTitle, canAdminister, onPick, onPickGuest }) => {
  const { gathering, groupMembers, membersOf, allPersons, tasksWithDetails, guestNamesFor } = detail;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const taskGroup = tasksWithDetails.find((td) => td.task.id === taskId)?.taskGroup;

  const candidates = useMemo(() => {
    if (!open) return [];
    const { team, others } = assignCandidates({
      taskId,
      tasks: tasksWithDetails,
      day: gathering?.startsAt ? gathering.startsAt.split("T")[0] : "",
      teamPeople: taskGroup ? membersOf(taskGroup) : canAdminister ? [] : groupMembers,
      allPersons,
      canAdminister,
      query,
    });
    return [...team, ...others].slice(0, SHOWN);
  }, [open, taskId, tasksWithDetails, gathering, taskGroup, membersOf, canAdminister, groupMembers, allPersons, query]);
  const typing = query.trim() !== "";
  const guestNames = useMemo(
    () => (open && onPickGuest && typing ? guestNamesFor(taskId, query) : []),
    [open, onPickGuest, typing, guestNamesFor, taskId, query]
  );

  const pick = (person: Person, mode: AssignMode) => {
    onPick(person, mode);
    setQuery("");
    setOpen(false);
  };
  const listId = `staffing-field-${taskId}`;

  return (
    <div
      className="relative flex-1 min-w-[9rem]"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <input
        type="text"
        role="combobox"
        aria-expanded={open && candidates.length > 0}
        aria-controls={listId}
        aria-label={`Legg til person på ${roleTitle}`}
        value={query}
        placeholder="Legg til person …"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            (e.target as HTMLInputElement).blur();
          }
          if (e.key === "Enter" && candidates[0]) {
            e.preventDefault();
            pick(candidates[0].person, "confirmed");
          }
        }}
        className="w-full min-h-8 bg-transparent text-sm text-slate-800 placeholder:text-slate-500 focus:outline-none"
      />
      {open && (
        <div className="absolute left-0 top-full mt-2 z-20 w-72 max-w-[80vw] bg-white rounded-xl border border-slate-200 shadow-lg py-1 print:hidden">
        <ul id={listId} role="listbox" aria-label={`Personer til ${roleTitle}`}>
          {candidates.length === 0 ? (onPickGuest && typing ? null : (
            <li className="px-3 py-2 text-xs text-slate-500">Ingen personer passer.</li>
          )) : (
            candidates.map(({ person, away, otherRole, substitute }) => (
              <li key={person.id} role="option" aria-selected={false} className="flex items-center gap-1 px-1">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(person, "confirmed")}
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg text-left hover:bg-slate-50 cursor-pointer"
                >
                  <span className="block text-sm font-semibold text-slate-900 truncate">{person.name}</span>
                  {(away || otherRole || substitute) && (
                    <span className={`flex items-center gap-1 text-[11px] ${away ? "text-amber-800" : "text-slate-500"}`}>
                      {away && <AlertTriangle className="w-3 h-3" aria-hidden />}
                      {away ? `Borte: ${away}` : otherRole ? `Står på ${otherRole}` : "Vikar i dag"}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(person, "pending")}
                  aria-label={`Forespør ${person.name}`}
                  title="Forespør"
                  className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden />
                </button>
              </li>
            ))
          )}
        </ul>
        {onPickGuest && typing && (
          <GuestOffer
            typed={query}
            roleTitle={roleTitle}
            pastNames={guestNames}
            foundInRegister={candidates.length > 0}
            onAssign={(name) => {
              onPickGuest(name);
              setQuery("");
              setOpen(false);
            }}
          />
        )}
        </div>
      )}
    </div>
  );
};
