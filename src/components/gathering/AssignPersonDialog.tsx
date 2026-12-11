import React, { useMemo, useState } from "react";
import { X, Search, UserPlus, Send, AlertTriangle, ArrowLeftRight } from "lucide-react";
import type { Person } from "../../types";
import { GatheringDetail } from "./gatheringDetail";
import { assignCandidates, type AssignCandidate } from "../../utils/assignCandidates";
import { GuestOffer } from "../staffing/GuestOffer";
import type { AssignMode } from "./StaffingRosterRowCard";

interface AssignPersonDialogProps {
  detail: GatheringDetail;
  taskId: string;
  /** Tildel puts the person on as confirmed (it is agreed already); Forespør sends a request. */
  mode: AssignMode;
  /** Admins may pick anyone in the congregation; leaders pick among the group's members. */
  canAdminister: boolean;
  showToast: (text: string) => void;
  onClose: () => void;
}

/**
 * Picks the person for a role. One press on a name puts them on: as confirmed (Tildel) or asked
 * (Forespør), whichever button opened the sheet. The role's team comes first. On a phone it comes
 * up from the bottom, where the thumb is.
 */
export const AssignPersonDialog: React.FC<AssignPersonDialogProps> = ({
  detail,
  taskId,
  mode,
  canAdminister,
  showToast,
  onClose,
}) => {
  const { gathering, groupMembers, membersOf, allPersons, tasksWithDetails, assignTaskToPerson, assignGuestToTask, guestNamesFor } = detail;
  const [query, setQuery] = useState("");

  const activeTask = tasksWithDetails.find((td) => td.task.id === taskId);
  const taskGroup = activeTask?.taskGroup;
  const roleTitle = activeTask?.task.title ?? "oppgaven";

  const { team, others } = useMemo(
    () =>
      assignCandidates({
        taskId,
        tasks: tasksWithDetails,
        day: gathering?.startsAt ? gathering.startsAt.split("T")[0] : "",
        teamPeople: taskGroup ? membersOf(taskGroup) : canAdminister ? [] : groupMembers,
        allPersons,
        canAdminister,
        query,
      }),
    [taskGroup, gathering, tasksWithDetails, taskId, membersOf, canAdminister, groupMembers, allPersons, query]
  );

  // An admin may put on a name that is not in the register, as a guest (utils/guests.ts)
  const offersGuest = canAdminister && query.trim() !== "";
  const guestNames = useMemo(() => (offersGuest ? guestNamesFor(taskId, query) : []), [offersGuest, guestNamesFor, taskId, query]);
  const chooseGuest = (name: string) => {
    const res = assignGuestToTask(taskId, name);
    if (res.success) {
      onClose();
      showToast(`${name} er satt på ${roleTitle} som gjest.`);
    } else {
      showToast(res.error || "Kunne ikke lagre.");
    }
  };

  const choose = (person: Person) => {
    const res = assignTaskToPerson(taskId, person.id, mode);
    if (res.success) {
      onClose();
      showToast(mode === "confirmed" ? `${person.name} er tildelt ${roleTitle}.` : `${person.name} er forespurt som ${roleTitle}.`);
    } else {
      showToast(res.error || "Kunne ikke lagre.");
    }
  };

  const renderList = (list: AssignCandidate[]) =>
    list.map(({ person, away, otherRole, suggested, substitute }) => (
      <li key={person.id}>
        <button
          type="button"
          onClick={() => choose(person)}
          className={`w-full p-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
            away ? "bg-amber-50/70 border-amber-200 hover:bg-amber-100/70" : "bg-white border-slate-200 hover:bg-slate-50"
          }`}
        >
          <span className="min-w-0">
            <span className="block text-sm font-bold text-slate-900 truncate">
              {person.name}
              {suggested && <span className="ml-1.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">Leder</span>}
              {substitute && (
                <span
                  title="Vikar i dag"
                  aria-label="Vikar i dag"
                  role="img"
                  className="ml-1.5 inline-flex items-center justify-center w-5 h-5 text-amber-800 bg-amber-50 border border-amber-200 rounded-full align-middle"
                >
                  <ArrowLeftRight className="w-3 h-3" aria-hidden />
                </span>
              )}
            </span>
            {(away || otherRole) && (
              <span className={`flex items-center gap-1 text-[11px] font-semibold ${away ? "text-amber-800" : "text-slate-500"}`}>
                {away && <AlertTriangle className="w-3 h-3" aria-hidden />}
                {away ? `Borte: ${away}` : `Står på ${otherRole}`}
              </span>
            )}
          </span>
          {mode === "confirmed" ? (
            <UserPlus className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden />
          ) : (
            <Send className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden />
          )}
        </button>
      </li>
    ));

  return (
    <div
      id="modal-assign-person"
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 z-50 animate-fadeIn"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-person-title"
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-4 space-y-3 shadow-2xl border border-slate-100 max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id="assign-person-title" className="text-base font-extrabold text-slate-900 leading-tight truncate">
              {mode === "confirmed" ? "Tildel" : "Forespør"}: {roleTitle}
            </h3>
            <p className="text-xs text-slate-500">
              {mode === "confirmed" ? "Velg personen som har sagt ja." : "Personen får forespørselen på Min side."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Lukk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Skriv første bokstav"
            aria-label="Søk etter navn"
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="overflow-y-auto -mx-1 px-1 space-y-3 flex-1 min-h-0">
          {team.length === 0 && others.length === 0 ? (
            offersGuest ? null : <p className="p-6 text-center text-xs text-slate-400">Ingen personer passer søket.</p>
          ) : (
            <>
              {team.length > 0 && (
                <section className="space-y-1.5">
                  {canAdminister && (
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{taskGroup?.name ?? "Teamet"}</h4>
                  )}
                  <ul className="space-y-1.5">{renderList(team)}</ul>
                </section>
              )}
              {others.length > 0 && (
                <section className="space-y-1.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {team.length > 0 || taskGroup ? "Andre i menigheten" : "Menigheten"}
                  </h4>
                  <ul className="space-y-1.5">{renderList(others)}</ul>
                </section>
              )}
            </>
          )}
          {offersGuest && (
            <GuestOffer
              typed={query}
              roleTitle={roleTitle}
              pastNames={guestNames}
              foundInRegister={team.length + others.length > 0}
              onAssign={chooseGuest}
            />
          )}
        </div>
      </div>
    </div>
  );
};
