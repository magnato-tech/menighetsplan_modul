import React, { useState } from "react";
import { AlertTriangle, Check, Clock, MoreHorizontal, UserPlus, X } from "lucide-react";
import { formatNorwegianDateTime } from "../../utils/dates";
import { isInGroup } from "../../utils/groups";
import { PersonQuickSelect } from "../../components/staffing/PersonQuickSelect";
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
    group,
    members,
    congregationPeople,
    quickAssignTaskId,
    onToggleQuickAssign,
    sameDayOf,
    sameDayTexts,
    quickAssign,
    canGiveBack,
    giveTaskBack,
    volunteerRoles,
    confirm,
    guestNamesFor,
    quickAssignGuest,
    showToast,
  } = actions;
  const [menuOpen, setMenuOpen] = useState(false);

  const isPicking = quickAssignTaskId === task.id;
  const showGiveBack = hasLeaderAccess && canGiveBack(task);
  // People who are on the task or asked for it still count against the need
  const free = Math.max(0, neededCount - assignedPersons.filter(({ response }) => response === "confirmed" || response === "pending").length);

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
                title={`${person?.name || assignment.personName || "Ukjent"}: ${statusText}`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${pillClass}`}
              >
                <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{person?.name || assignment.personName || "Ukjent"}</span>
                {assignment.guest === true ? (
                  <span className="text-[10px] font-semibold opacity-75">Gjest</span>
                ) : (
                  group && person && !isInGroup(group, person.id) && (
                    <span className="text-[10px] font-semibold opacity-75">Vikar</span>
                  )
                )}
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

      {/* Searchable picker: group members first, typing searches congregation (Vikar) */}
      {isPicking && (
        <PersonQuickSelect
          taskId={task.id}
          groupMembers={members}
          allPeople={congregationPeople && congregationPeople.length > 0 ? congregationPeople : members}
          sameDayLoadsOf={(personId) => sameDayOf(personId, gathering.startsAt, task.id)}
          mode="group"
          onAssign={(personId, personName, response) => quickAssign(task.id, personId, personName, response)}
          roleTitle={task.title}
          guestNamesFor={guestNamesFor ? (typed) => guestNamesFor(task.id, typed) : undefined}
          onAssignGuest={quickAssignGuest ? (name) => quickAssignGuest(task.id, name) : undefined}
          onClose={() => onToggleQuickAssign(task.id)}
          autoFocus
          defaultOpen
        />
      )}
    </div>
  );
};
