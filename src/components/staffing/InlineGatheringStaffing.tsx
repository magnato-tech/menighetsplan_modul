import React, { useMemo } from "react";
import { Clock, X } from "lucide-react";
import type { ActionResult } from "../../context/FirebaseDataContext";
import type { Assignment, Gathering, Group, Person, Task, VolunteerRole } from "../../types";
import { allGroupPersonIds, isInGroup, leadsGroup } from "../../utils/groups";
import { otherLoadsSameDay, type DayLoads } from "../../utils/sameDayLoads";
import { gatheringMultiTasks, groupByWorshipSection } from "../../utils/worshipPlan";
import { isGuestAssignment, pastGuestNames } from "../../utils/guests";
import { PersonQuickSelect, type QuickSelectPerson } from "./PersonQuickSelect";

const NOT_IN_PROGRAMME = Number.MAX_SAFE_INTEGER;

interface InlineGatheringStaffingProps {
  gathering: Gathering;
  tasks: readonly Task[];
  assignments: readonly Assignment[];
  groups: readonly Group[];
  volunteerRoles: readonly VolunteerRole[];
  allPeople: readonly QuickSelectPerson[];
  dayLoads: DayLoads;
  currentUser: Pick<Person, "id" | "globalRole">;
  getPersonById: (personId: string) => Pick<Person, "id" | "name"> | undefined;
  onAssign: (taskId: string, personId: string, response: "confirmed" | "pending") => ActionResult;
  onRemove: (assignmentId: string) => ActionResult;
  /** Puts a name not in the register on a task as a guest (utils/guests.ts). Offered to an admin only. */
  onAssignGuest?: (taskId: string, name: string) => ActionResult;
}

/**
 * Clean Program / Teknikk / Praktisk / Annet staffing view inside Program on Min side.
 * Names sit tightly next to role labels with 2× / 3× multi-task indicators.
 */
export const InlineGatheringStaffing: React.FC<InlineGatheringStaffingProps> = ({
  gathering,
  tasks,
  assignments,
  groups,
  volunteerRoles,
  allPeople,
  dayLoads,
  currentUser,
  getPersonById,
  onAssign,
  onRemove,
  onAssignGuest,
}) => {
  const isAdmin = currentUser.globalRole === "admin";
  const rolesById = useMemo(() => new Map(volunteerRoles.map((r) => [r.id, r.name])), [volunteerRoles]);
  const groupsById = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const peopleById = useMemo(() => new Map(allPeople.map((p) => [p.id, p])), [allPeople]);

  const orderedTasks = useMemo(() => {
    const programmeIndex = new Map<string, number>();
    (gathering.programSchedule ?? []).forEach((item, index) => {
      if (item.taskId && !programmeIndex.has(item.taskId)) programmeIndex.set(item.taskId, index);
    });
    return tasks
      .filter((task) => task.gatheringId === gathering.id && task.status !== "cancelled")
      .sort((a, b) => (programmeIndex.get(a.id) ?? NOT_IN_PROGRAMME) - (programmeIndex.get(b.id) ?? NOT_IN_PROGRAMME));
  }, [gathering.id, gathering.programSchedule, tasks]);

  const sections = useMemo(() => {
    const prepared = orderedTasks.map((task) => {
      const roleLabel = (task.volunteerRoleId && rolesById.get(task.volunteerRoleId)) || task.title;
      const taskGroup = task.groupId ? groupsById.get(task.groupId) : undefined;
      const canEdit = isAdmin || Boolean(taskGroup && leadsGroup(taskGroup, currentUser.id));
      return { task, roleLabel, taskGroup, canEdit };
    });
    return groupByWorshipSection(prepared, (item) => item.roleLabel);
  }, [currentUser.id, groupsById, isAdmin, orderedTasks, rolesById]);

  const multiTasks = useMemo(
    () =>
      gatheringMultiTasks(
        orderedTasks,
        assignments,
        volunteerRoles,
        (personId) => getPersonById(personId)?.name ?? peopleById.get(personId)?.name
      ),
    [assignments, getPersonById, orderedTasks, peopleById, volunteerRoles]
  );

  if (sections.length === 0) {
    return (
      <div className="py-3 text-xs text-slate-500">
        Ingen oppgaver registrert for denne samlingen.
      </div>
    );
  }

  return (
    <div id={`inline-staffing-${gathering.id}`} className="space-y-2">
      {sections.map((section) => (
        <div key={section.title}>
          <div className="px-2 pt-2.5 pb-1 text-xs font-bold uppercase tracking-wide text-slate-700">
            {section.title}
          </div>

          <div className="divide-y divide-slate-100">
            {section.items.map(({ task, roleLabel, taskGroup, canEdit }) => {
              const activeAssignments = assignments.filter(
                (a) => a.taskId === task.id && (a.response === "confirmed" || a.response === "pending")
              );
              const excludedPersonIds = new Set(activeAssignments.map((a) => a.personId));

              const groupMembers: QuickSelectPerson[] = taskGroup
                ? allGroupPersonIds(taskGroup)
                    .map((id) => {
                      const name = getPersonById(id)?.name || peopleById.get(id)?.name;
                      return name ? { id, name } : null;
                    })
                    .filter((p): p is QuickSelectPerson => p !== null)
                    .sort((a, b) => a.name.localeCompare(b.name, "nb"))
                : [];

              if (!canEdit) {
                return (
                  <div
                    key={task.id}
                    id={`staffing-row-${task.id}`}
                    className="grid grid-cols-[6.75rem_minmax(0,1fr)] sm:grid-cols-[7.75rem_minmax(0,1fr)] items-center gap-2.5 py-1.5 px-2 text-sm"
                  >
                    <span className="text-xs sm:text-sm font-medium text-slate-500 truncate">{roleLabel}</span>
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      {activeAssignments.length === 0 ? (
                        <span className="text-xs italic text-amber-700">Ledig</span>
                      ) : (
                        activeAssignments.map((assignment) => {
                          const name =
                            getPersonById(assignment.personId)?.name ||
                            assignment.personName ||
                            peopleById.get(assignment.personId)?.name ||
                            "Ukjent";
                          const isGuest = isGuestAssignment(assignment);
                          const isSubstitute = !isGuest && Boolean(taskGroup && !isInGroup(taskGroup, assignment.personId));
                          const isPending = assignment.response === "pending";
                          const taskCount = multiTasks.countOf.get(assignment.personId) ?? 1;
                          const allRoles = multiTasks.rolesOf.get(assignment.personId);
                          const pillStyle =
                            taskCount >= 2
                              ? "bg-amber-50 text-amber-900 border-amber-300"
                              : isPending
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-slate-100 text-slate-800 border-slate-200/80";

                          return (
                            <span
                              key={assignment.id}
                              title={taskCount >= 2 && allRoles ? allRoles.join(", ") : undefined}
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${pillStyle}`}
                            >
                              {isPending && <Clock className="w-3 h-3 shrink-0" aria-hidden />}
                              <span>{name}</span>
                              {taskCount >= 2 && (
                                <span className="text-[10px] font-bold px-1.5 rounded-full bg-amber-200/80 text-amber-900">
                                  {taskCount}×
                                </span>
                              )}
                              {isSubstitute && (
                                <span className="text-[10px] font-medium opacity-75">Vikar</span>
                              )}
                              {isGuest && <span className="text-[10px] font-medium opacity-75">Gjest</span>}
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={task.id}
                  id={`staffing-row-${task.id}`}
                  className="grid grid-cols-[6.75rem_minmax(0,1fr)] sm:grid-cols-[7.75rem_minmax(0,1fr)] items-start gap-2.5 py-1.5 px-2"
                >
                  <div className="pt-2 min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-slate-800 truncate">{roleLabel}</div>
                    {taskGroup && taskGroup.name.toLocaleLowerCase("nb") !== roleLabel.toLocaleLowerCase("nb") && (
                      <div className="text-[10px] text-slate-400 truncate">{taskGroup.name}</div>
                    )}
                  </div>

                  <div className="min-w-0 flex flex-wrap items-center gap-1.5 min-h-[2.375rem] px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-colors">
                    {activeAssignments.map((assignment) => {
                      const name =
                        getPersonById(assignment.personId)?.name ||
                        assignment.personName ||
                        peopleById.get(assignment.personId)?.name ||
                        "Ukjent";
                      const isGuest = isGuestAssignment(assignment);
                      const isSubstitute = !isGuest && Boolean(taskGroup && !isInGroup(taskGroup, assignment.personId));
                      const isPending = assignment.response === "pending";
                      const taskCount = multiTasks.countOf.get(assignment.personId) ?? 1;
                      const allRoles = multiTasks.rolesOf.get(assignment.personId);
                      const pillStyle =
                        taskCount >= 2
                          ? "bg-amber-50 text-amber-900 border-amber-300"
                          : isPending
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-blue-50 text-blue-700 border-blue-200/80";

                      return (
                        <span
                          key={assignment.id}
                          title={taskCount >= 2 && allRoles ? allRoles.join(", ") : undefined}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${pillStyle}`}
                        >
                          {isPending && <Clock className="w-3 h-3 shrink-0" aria-hidden />}
                          <span>{name}</span>
                          {taskCount >= 2 && (
                            <span className="text-[10px] font-bold px-1.5 rounded-full bg-amber-200/80 text-amber-900">
                              {taskCount}×
                            </span>
                          )}
                          {isSubstitute && (
                            <span className="text-[10px] font-medium opacity-80">Vikar</span>
                          )}
                          {isGuest && <span className="text-[10px] font-medium opacity-80">Gjest</span>}
                          <button
                            type="button"
                            id={`btn-remove-assignment-${assignment.id}`}
                            onClick={() => onRemove(assignment.id)}
                            aria-label={`Fjern ${name} fra ${roleLabel}`}
                            className="ml-0.5 hover:opacity-75 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}

                    <PersonQuickSelect
                      taskId={task.id}
                      groupMembers={groupMembers}
                      allPeople={allPeople}
                      excludedPersonIds={excludedPersonIds}
                      sameDayLoadsOf={(personId) => otherLoadsSameDay(dayLoads, personId, gathering.startsAt, task.id)}
                      mode="direct"
                      onAssign={(personId) => onAssign(task.id, personId, "confirmed")}
                      roleTitle={task.title}
                      guestNamesFor={isAdmin && onAssignGuest ? (typed) => pastGuestNames(assignments, tasks, task.id, typed) : undefined}
                      onAssignGuest={isAdmin && onAssignGuest ? (name) => onAssignGuest(task.id, name) : undefined}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
