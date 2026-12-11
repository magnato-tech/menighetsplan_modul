import React from "react";
import { X } from "lucide-react";
import type { Person } from "../../types";
import { ROSTER_STATE_LABELS, type RosterRow, type RosterTeamCard } from "../../utils/staffingRoster";
import { holdsSlot, type AssignedPerson } from "../../utils/staffing";
import { isGuestAssignment } from "../../utils/guests";
import type { GatheringDetail } from "./gatheringDetail";
import type { AssignMode } from "./StaffingRosterRowCard";
import { StaffingPersonField } from "./StaffingPersonField";

interface StaffingTableProps {
  detail: GatheringDetail;
  /** The teams with the roles to show in each, in the order of the cards. */
  teams: { team: RosterTeamCard; shown: RosterRow[] }[];
  canAdminister: boolean;
  highlightTaskId?: string | null;
  onPick: (taskId: string, person: Person, mode: AssignMode) => void;
  onRemove: (assignmentId: string, personName?: string) => void;
  /** Puts a guest on a role (an admin only). */
  onPickGuest: (taskId: string, name: string) => void;
}

const nameOf = (p: AssignedPerson) => p.person?.name || p.assignment.personName || "Ukjent person";

/** What a role lacks, said beside its name. Nothing when it is covered. */
function lackOf(row: RosterRow): { text: string; tone: string } | null {
  if (row.state === "avlyst") return { text: ROSTER_STATE_LABELS.avlyst, tone: "text-slate-500" };
  if (row.state === "dekket") return null;
  if (row.free > 0) {
    const free = row.free === 1 ? "1 ledig" : `${row.free} ledige`;
    return { text: row.state === "forfall" ? `Forfall · ${free}` : free, tone: "text-red-700" };
  }
  return { text: ROSTER_STATE_LABELS.venter, tone: "text-amber-800" };
}

/**
 * «Bemanning» as a table: under each team a line per role, with the people on it as names that can
 * be taken off, and a field to put someone on. A name that has not answered yet is marked as waiting.
 */
export const StaffingTable: React.FC<StaffingTableProps> = ({ detail, teams, canAdminister, highlightTaskId = null, onPick, onRemove, onPickGuest }) => (
  <div className="bg-white rounded-xl border border-slate-200 px-4 py-2">
    <table className="w-full text-sm">
      {teams.map(({ team, shown }) => (
        <tbody key={team.groupId ?? "uten-team"}>
          <tr>
            <th colSpan={2} scope="colgroup" className="pt-4 pb-1 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {team.name}
            </th>
          </tr>
          {shown.map((row) => {
            const holders = row.people.filter((p) => holdsSlot(p.assignment));
            const canChange = canAdminister || row.isMyGroup;
            const lack = lackOf(row);
            return (
              <tr
                key={row.task.id}
                id={`roster-table-${row.task.id}`}
                className={`border-t border-slate-100 ${row.task.id === highlightTaskId ? "bg-indigo-50/60" : ""}`}
              >
                <th scope="row" className="w-40 sm:w-48 py-2 pr-3 text-left align-middle font-semibold text-slate-800">
                  <span className="block">{row.roleTitle}</span>
                  {(row.programTimes[0] || lack) && (
                    <span className="block text-[11px] font-normal">
                      {row.programTimes[0] && <span className="text-slate-500 tabular-nums">kl. {row.programTimes[0]}</span>}
                      {row.programTimes[0] && lack && <span className="text-slate-400"> · </span>}
                      {lack && <span className={`font-semibold ${lack.tone}`}>{lack.text}</span>}
                    </span>
                  )}
                </th>
                <td className="py-2 align-middle">
                  <div className="flex flex-wrap items-center gap-1.5 min-h-10 px-2 py-1 rounded-lg bg-slate-100 border border-slate-200">
                    {holders.map((p) => {
                      const name = nameOf(p);
                      const waiting = p.response === "pending";
                      return (
                        <span
                          key={p.assignment.id}
                          title={waiting ? "Venter på svar" : "Bekreftet"}
                          className={`inline-flex items-center gap-1 pl-2.5 ${canChange ? "pr-1" : "pr-2.5"} py-0.5 rounded-full text-sm font-semibold ${
                            waiting ? "bg-amber-50 text-amber-800 border border-dashed border-amber-300" : "bg-indigo-100 text-indigo-700"
                          }`}
                        >
                          {name}
                          {isGuestAssignment(p.assignment) && <span className="text-[10px] font-semibold opacity-75">gjest</span>}
                          {waiting && <span className="sr-only"> (venter på svar)</span>}
                          {canChange && (
                            <button
                              type="button"
                              onClick={() => onRemove(p.assignment.id, name)}
                              aria-label={`Ta ${name} av ${row.roleTitle}`}
                              className="w-5 h-5 flex items-center justify-center rounded-full opacity-70 hover:opacity-100 hover:bg-white/70 cursor-pointer print:hidden"
                            >
                              <X className="w-3 h-3" aria-hidden />
                            </button>
                          )}
                        </span>
                      );
                    })}
                    {canChange && row.state !== "avlyst" ? (
                      <StaffingPersonField
                        detail={detail}
                        taskId={row.task.id}
                        roleTitle={row.roleTitle}
                        canAdminister={canAdminister}
                        onPick={(person, mode) => onPick(row.task.id, person, mode)}
                        onPickGuest={canAdminister ? (name) => onPickGuest(row.task.id, name) : undefined}
                      />
                    ) : (
                      holders.length === 0 && <span className="px-1 text-sm text-slate-500">Ingen ennå</span>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      ))}
    </table>
  </div>
);
