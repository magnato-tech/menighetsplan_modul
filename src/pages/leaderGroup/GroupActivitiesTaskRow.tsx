import React, { useState } from "react";
import { AlertTriangle, Check, Clock, MoreHorizontal, Send, UserPlus, X } from "lucide-react";
import { formatNorwegianDateTime } from "../../utils/dates";
import type { GroupActivityActions, GroupGathering } from "./groupActivitiesTypes";

interface GroupActivitiesTaskRowProps {
  taskItem: GroupGathering["taskItems"][number];
  gathering: GroupGathering["gathering"];
  actions: GroupActivityActions;
}

// One task inside an expanded gathering, with its quick-assign picker when open
export const GroupActivitiesTaskRow: React.FC<GroupActivitiesTaskRowProps> = ({ taskItem, gathering, actions }) => {
  const { task, assignedPersons, neededCount, isFullyCovered: taskCovered } = taskItem;
  const {
    hasLeaderAccess,
    members,
    quickAssignTaskId,
    onToggleQuickAssign,
    sameDayOf,
    sameDayTexts,
    quickAssign,
    canGiveBack,
    giveTaskBack,
    volunteerRoles,
    confirm,
    showToast,
  } = actions;
  const [menuOpen, setMenuOpen] = useState(false);

  const isPicking = quickAssignTaskId === task.id;
  const showGiveBack = hasLeaderAccess && canGiveBack(task);
  // People who are on the task or asked for it still count against the need
  const free = Math.max(0, neededCount - assignedPersons.filter(({ response }) => response === "confirmed" || response === "pending").length);

  // Members with a task on the same day go last; the rest keep their order
  const orderedMembers = members
    .map((m) => ({ m, others: sameDayOf(m.id, gathering.startsAt, task.id) }))
    .sort((a, b) => Number(a.others.length > 0) - Number(b.others.length > 0));

  return (
    <div>
      <div id={`group-gathering-task-${task.id}`} className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs">
        <span className="min-w-0 font-semibold text-slate-800">{task.title}</span>

        <div className="flex flex-wrap justify-end items-center gap-1">
          {assignedPersons.map(({ assignment, person, response }) => {
            const statusText =
              response === "confirmed"
                ? "Har sagt ja"
                : response === "withdrawn"
                ? "Forfall"
                : response === "declined"
                ? "Avslått"
                : "Venter på svar";
            const Icon = response === "confirmed" ? Check : response === "withdrawn" || response === "declined" ? X : Clock;
            const pillClass =
              response === "confirmed"
                ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                : response === "withdrawn" || response === "declined"
                ? "bg-red-50 text-red-800 border-red-300"
                : "bg-amber-50 text-amber-800 border-amber-300";

            return (
              <span
                key={assignment.id}
                title={`${person?.name || "Ukjent"}: ${statusText}`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${pillClass}`}
              >
                <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{person?.name || "Ukjent"}</span>
                <span className="sr-only">{statusText}</span>
                {person && (response === "pending" || response === "confirmed") && sameDayOf(person.id, gathering.startsAt, task.id).length > 0 && (
                  <span
                    id={`warn-double-${task.id}-${person.id}`}
                    role="img"
                    title={`Har også: ${sameDayTexts(sameDayOf(person.id, gathering.startsAt, task.id)).join(", ")}`}
                    aria-label={`Har også: ${sameDayTexts(sameDayOf(person.id, gathering.startsAt, task.id)).join(", ")}`}
                    className="inline-flex"
                  >
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                  </span>
                )}
              </span>
            );
          })}

          {assignedPersons.length === 0 && !hasLeaderAccess && (
            <span className="text-[11px] text-slate-400 italic">Ingen tildelt</span>
          )}

          {/* Add a person: dashed, red while the task still needs someone */}
          {!taskCovered && hasLeaderAccess && (
            <button
              type="button"
              id={`btn-quick-assign-${task.id}`}
              onClick={() => onToggleQuickAssign(task.id)}
              aria-label="Legg til person"
              title="Legg til person"
              aria-expanded={isPicking}
              className={`inline-flex items-center gap-1 min-h-8 min-w-10 px-2 rounded-full border border-dashed text-[11px] font-bold transition-colors cursor-pointer ${
                free > 0 ? "border-red-400 text-red-700 hover:bg-red-50" : "border-slate-300 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              {free > 1 && <span>{free}</span>}
            </button>
          )}

          {/* Other actions, such as giving the task back */}
          {showGiveBack && (
            <button
              type="button"
              id={`btn-task-menu-${task.id}`}
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Flere valg"
              title="Flere valg"
              aria-expanded={menuOpen}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Give the task back, when its role is shared with other teams */}
      {showGiveBack && menuOpen && (
        <div className="px-3 pb-2 flex justify-end">
          <button
            type="button"
            id={`btn-give-back-${task.id}`}
            onClick={async () => {
              const roleName = volunteerRoles.find((role) => role.id === task.volunteerRoleId)?.name ?? task.title;
              const date = formatNorwegianDateTime(gathering.startsAt);
              const ok = await confirm(`Gi «${roleName}» ${date} tilbake? Da kan de andre teamene ta den.`, { yes: "Gi fra oss" });
              if (!ok) return;
              const res = giveTaskBack(task.id);
              if (!res.success) showToast(res.error || "Kunne ikke gi oppgaven tilbake.");
            }}
            className="text-[11px] font-bold text-slate-600 hover:text-slate-900 underline cursor-pointer"
          >
            Gi fra oss
          </button>
        </div>
      )}

      {/* Picker: give the task to a member at once, or ask them */}
      {isPicking && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl mx-2 mb-2 px-2">
          {members.length === 0 ? (
            <p className="py-2 text-[11px] text-slate-500">Ingen deltakere i gruppen.</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {orderedMembers.map(({ m, others }) => {
                const first = others[0];
                return (
                  <div key={m.id} className="py-1.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5 flex-wrap text-xs font-medium text-slate-800">
                      <span>{m.name}</span>
                      {first && (
                        <>
                          <AlertTriangle className="w-3 h-3 shrink-0 text-amber-600" />
                          <span className="text-[10px] font-semibold text-amber-700">
                            {`har allerede ${first.taskTitle} denne dagen${others.length > 1 ? ` +${others.length - 1} til` : ""}`}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {/* Tildel: the leader has already agreed it with the person */}
                      <button
                        type="button"
                        id={`btn-do-quick-assign-${task.id}-${m.id}`}
                        onClick={() => quickAssign(task.id, m.id, m.name, "confirmed")}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-[11px] font-bold text-emerald-700 transition-colors cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Tildel</span>
                      </button>
                      {/* Spør: the person answers yes or no */}
                      <button
                        type="button"
                        id={`btn-do-quick-ask-${task.id}-${m.id}`}
                        onClick={() => quickAssign(task.id, m.id, m.name, "pending")}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        <span>Spør</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
