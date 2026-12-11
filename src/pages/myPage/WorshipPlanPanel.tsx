import React, { useEffect, useMemo, useState } from "react";
import { Calendar, ChevronDown, ListOrdered, Printer, Users } from "lucide-react";
import { useOptionalCms } from "../../context/CmsContext";
import { useFirebase } from "../../context/FirebaseDataContext";
import { formatNorwegianDateTime } from "../../utils/dates";
import { leadsGroup } from "../../utils/groups";
import { MIN_SIDE_CARD_GRID } from "../../utils/minSideFrame";
import { buildRunSheet, sharedRunSheet, type RunSheetTask } from "../../utils/runSheet";
import { buildDayLoads } from "../../utils/sameDayLoads";
import { calculateTaskStaffingStatus, describeAssignments } from "../../utils/staffing";
import {
  gatheringMultiTasks,
  groupByWorshipSection,
  upcomingProgramme,
  worshipLeaderNeedsAttention,
  worshipPlanRows,
  worshipServiceActions,
  type WorshipPlanRow,
} from "../../utils/worshipPlan";
import { buildWorshipPrintHtml, printHtmlDocument } from "../../utils/worshipPrintDocument";
import type { Gathering } from "../../types";
import { InstructionDialog } from "../../components/gathering/InstructionDialog";
import { SharedRunSheetRowCard } from "../../components/gathering/SharedRunSheetRowCard";
import { StaffingDotMark } from "../../components/gathering/StaffingDotMark";
import type { InstructionTarget } from "../../components/gathering/gatheringDetail";
import { InlineGatheringStaffing } from "../../components/staffing/InlineGatheringStaffing";

// «Program»: the congregation's next events, worship services and the others meant for everyone,
// inline in the same card:
// - Plain members see the read-only role overview (with inline Kjøreplan toggle when allowed).
// - Group leaders and admins see Kjøreplan by default and can switch inline to Bemanning.

const SERVICES_SHOWN = 8;

const RoleTable: React.FC<{
  rows: readonly WorshipPlanRow[];
  caption: string;
  countOf: Map<string, number>;
}> = ({ rows, caption, countOf }) => (
  <table className="w-full border-separate border-spacing-0 text-sm">
    <caption className="sr-only">{caption}</caption>
    {groupByWorshipSection(rows, (row) => row.role).map((group) => (
      <tbody key={group.title}>
        <tr>
          <th scope="rowgroup" colSpan={2} className="px-2 pt-3.5 pb-1 text-left text-xs font-bold uppercase tracking-wide text-slate-700">
            {group.title}
          </th>
        </tr>
        {group.items.map((row, index) => {
          const line = index < group.items.length - 1 ? "border-b border-slate-100" : "";
          const cell = `py-1.5 align-middle ${line} ${row.isMine ? "bg-emerald-50 text-emerald-900" : ""}`;
          return (
            <tr key={row.taskId}>
              <th
                scope="row"
                className={`w-28 sm:w-32 rounded-l-lg pl-2 pr-3 text-left text-xs sm:text-sm font-normal truncate ${cell} ${row.isMine ? "" : "text-slate-500"}`}
              >
                {row.role}
              </th>
              <td className={`rounded-r-lg pr-2 text-left [overflow-wrap:anywhere] ${cell} ${row.isMine ? "" : "text-slate-900"}`}>
                {row.people.length === 0 ? (
                  <span className="text-xs italic text-amber-700">Ledig</span>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {row.people.map((person) => {
                      const taskCount = countOf.get(person.personId) ?? 1;
                      const pillStyle =
                        taskCount >= 2
                          ? "bg-amber-50 text-amber-900 border-amber-300"
                          : person.isMe
                          ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                          : "bg-slate-100 text-slate-800 border-slate-200/80";
                      return (
                        <span
                          key={person.personId}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${pillStyle}`}
                        >
                          <span>{person.name}</span>
                          {taskCount >= 2 && (
                            <span className="text-[10px] font-bold px-1.5 rounded-full bg-amber-200/80 text-amber-900">
                              {taskCount}×
                            </span>
                          )}
                          {person.isMe && (
                            <span className="text-[10px] font-bold px-1.5 rounded-full bg-emerald-200/80 text-emerald-900">Du</span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    ))}
  </table>
);

const ACTION_BUTTON =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer";

export const WORSHIP_VIEW_STORAGE_KEY = "mp_worship_view_mode";
type WorshipViewMode = "kjoreplan" | "bemanning";

function readSavedWorshipView(): WorshipViewMode | null {
  try {
    const saved = localStorage.getItem(WORSHIP_VIEW_STORAGE_KEY);
    return saved === "kjoreplan" || saved === "bemanning" ? saved : null;
  } catch {
    return null;
  }
}

function saveWorshipView(mode: WorshipViewMode): void {
  try {
    localStorage.setItem(WORSHIP_VIEW_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}

export const WorshipPlanPanel: React.FC = () => {
  const {
    gatherings = [],
    tasks = [],
    assignments = [],
    volunteerRoles = [],
    groups = [],
    allPersons = [],
    congregationNames,
    getPersonById,
    currentUser,
    watchGatheringAssignments,
    assignTaskToPerson,
    assignGuestToTask,
    removeAssignment,
  } = useFirebase();
  const cms = useOptionalCms();
  const churchName = cms?.settings?.churchName;

  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());
  const [savedViewMode, setSavedViewMode] = useState<WorshipViewMode | null>(readSavedWorshipView);
  const [instructionFor, setInstructionFor] = useState<InstructionTarget | null>(null);

  const services = useMemo(
    () => upcomingProgramme(gatherings, Date.now(), SERVICES_SHOWN),
    [gatherings]
  );

  const dayLoads = useMemo(
    () => buildDayLoads({ assignments, tasks, gatherings, groups }),
    [assignments, tasks, gatherings, groups]
  );

  const allPeople = useMemo(() => {
    if (congregationNames && congregationNames.length > 0) {
      return congregationNames.map((c) => ({ id: c.personId, name: c.name }));
    }
    return allPersons.map((p) => ({ id: p.id, name: p.name }));
  }, [congregationNames, allPersons]);

  const servicesKey = services.map((service) => service.id).join("|");
  useEffect(() => {
    const stops = services.map((service) => watchGatheringAssignments(service.id));
    return () => stops.forEach((stop) => stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servicesKey, watchGatheringAssignments]);

  if (services.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-slate-500 bg-white rounded-2xl border border-slate-200/80">
        Ingen arrangementer framover
      </div>
    );
  }

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const isAdmin = currentUser.globalRole === "admin";
  const groupsById = new Map(groups.map((g) => [g.id, g]));
  const ledGroupIds = useMemo(
    () => new Set(groups.filter((g) => leadsGroup(g, currentUser.id)).map((g) => g.id)),
    [groups, currentUser.id]
  );

  const selectViewMode = (mode: WorshipViewMode) => {
    setSavedViewMode(mode);
    saveWorshipView(mode);
  };

  const buildRunSheetRowsFor = (service: Gathering) => {
    const serviceTasks = tasks.filter((t) => t.gatheringId === service.id && t.status !== "cancelled");
    const runSheetTasks: RunSheetTask[] = serviceTasks.map((task) => {
      const taskAssignments = assignments.filter((a) => a.taskId === task.id);
      const assignedPersons = describeAssignments(taskAssignments, getPersonById);
      const taskGroup = task.groupId ? groupsById.get(task.groupId) : undefined;
      const staffingStatus = calculateTaskStaffingStatus(task, taskAssignments);
      return {
        task,
        taskGroup,
        isMyGroup: Boolean(taskGroup && leadsGroup(taskGroup, currentUser.id)),
        neededCount: staffingStatus.neededCount,
        assignedPersons,
        confirmedPersonsCount: staffingStatus.confirmedCount,
        isFullyCovered: staffingStatus.isFullyCovered,
        hasWithdrawn: staffingStatus.hasForfall,
      };
    });
    return sharedRunSheet(buildRunSheet(service.programSchedule ?? [], runSheetTasks, volunteerRoles), currentUser.id);
  };

  const handlePrintService = (service: Gathering, canStaff: boolean, includeRunSheet: boolean) => {
    const html = buildWorshipPrintHtml({
      churchName,
      gathering: service,
      tasks,
      assignments,
      groups,
      volunteerRoles,
      runSheetRows: includeRunSheet ? buildRunSheetRowsFor(service) : [],
      resolveName: (personId) => getPersonById(personId)?.name,
      options: {
        confirmedOnly: !canStaff,
        includeRunSheet,
      },
    });
    printHtmlDocument(html);
  };

  const serviceItems = services.map((service) => {
    const rows = worshipPlanRows({
      gathering: service,
      tasks,
      assignments,
      volunteerRoles,
      personName: (personId) => getPersonById(personId)?.name,
      me: currentUser.id,
    });
    const hasTaskThatDay = rows.some((row) => row.isMine);
    const actions = worshipServiceActions({
      gathering: service,
      tasks,
      groups,
      personId: currentUser.id,
      isAdmin,
      hasTaskThatDay,
    });
    const canStaff = Boolean(actions.planningPath);
    const needsAttention = worshipLeaderNeedsAttention(service, tasks, assignments, ledGroupIds);
    return { service, rows, hasTaskThatDay, actions, canStaff, needsAttention };
  });

  const hasStaffingAccess = serviceItems.some((item) => item.canStaff);
  const canToggleView = serviceItems.some((item) => item.canStaff || item.actions.runSheet);
  const viewMode: WorshipViewMode = savedViewMode ?? (hasStaffingAccess ? "kjoreplan" : "bemanning");

  return (
    <>
      {canToggleView && (
        <div id="worship-view-toggle" className="mb-3 flex items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-200/70 border border-slate-200 gap-1">
            <button
              type="button"
              id="btn-worship-view-kjoreplan"
              aria-pressed={viewMode === "kjoreplan"}
              onClick={() => selectViewMode("kjoreplan")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewMode === "kjoreplan"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" aria-hidden />
              Kjøreplan
            </button>
            <button
              type="button"
              id="btn-worship-view-bemanning"
              aria-pressed={viewMode === "bemanning"}
              onClick={() => selectViewMode("bemanning")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewMode === "bemanning"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden />
              Bemanning
            </button>
          </div>
        </div>
      )}

      <div id="worship-plan-list" className={MIN_SIDE_CARD_GRID}>
        {serviceItems.map(({ service, rows, hasTaskThatDay, actions, canStaff, needsAttention }) => {
          const isOpen = openIds.has(service.id);
          const panelId = `gudstjeneste-${service.id}`;
          const activeView: "kjoreplan" | "bemanning" | "roller" = canStaff
            ? viewMode
            : viewMode === "kjoreplan" && actions.runSheet
            ? "kjoreplan"
            : "roller";
          const serviceTasks = isOpen ? tasks.filter((t) => t.gatheringId === service.id && t.status !== "cancelled") : [];
          const sharedRows = isOpen && activeView === "kjoreplan" ? buildRunSheetRowsFor(service) : [];
          const roleCountOf =
            isOpen && activeView === "roller"
              ? gatheringMultiTasks(serviceTasks, assignments, volunteerRoles, (id) => getPersonById(id)?.name, {
                  confirmedOnly: true,
                }).countOf
              : new Map<string, number>();

          return (
            <div
              key={service.id}
              className={`bg-white rounded-2xl border border-slate-200/80 ${isOpen ? "" : "overflow-hidden"}`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(service.id)}
                className={`w-full text-left p-3.5 flex items-start gap-2 hover:bg-slate-50 transition-colors cursor-pointer ${
                  isOpen ? "rounded-t-2xl" : "rounded-2xl"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm lg:text-base font-bold text-slate-900">{service.title}</div>
                  <div className="flex items-center gap-1 text-xs lg:text-sm text-slate-500 mt-0.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden />
                    {formatNorwegianDateTime(service.startsAt)}
                  </div>
                </div>
                {needsAttention && (
                  <span className="shrink-0 flex items-center mt-1.5">
                    <StaffingDotMark dot="red" />
                  </span>
                )}
                {!isOpen && hasTaskThatDay && (
                  <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 mt-0.5">Du</span>
                )}
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 mt-0.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>

              {isOpen && (
                <div id={panelId} className="px-3.5 pb-3.5 space-y-2.5 border-t border-slate-100 pt-2.5">
                  {activeView === "roller" && rows.length > 0 && (
                    <RoleTable
                      rows={rows}
                      caption={`Roller, ${service.title} ${formatNorwegianDateTime(service.startsAt)}`}
                      countOf={roleCountOf}
                    />
                  )}

                  {activeView === "kjoreplan" && (
                    <div id={`inline-kjoreplan-${service.id}`} className="space-y-2">
                      {sharedRows.length === 0 ? (
                        <div className="py-4 text-center text-xs text-slate-500">
                          Programmet er ikke lagt inn ennå.
                        </div>
                      ) : (
                        sharedRows.map((row) => (
                          <SharedRunSheetRowCard
                            key={row.id}
                            row={row}
                            onShowInstruction={(shown) =>
                              setInstructionFor({
                                title: shown.roleTitle || shown.title,
                                instruction: shown.instruction || "",
                                time: shown.meetAt || shown.time,
                                groupName: shown.groupName,
                              })
                            }
                          />
                        ))
                      )}
                    </div>
                  )}

                  {activeView === "bemanning" && canStaff && (
                    <InlineGatheringStaffing
                      gathering={service}
                      tasks={tasks}
                      assignments={assignments}
                      groups={groups}
                      volunteerRoles={volunteerRoles}
                      allPeople={allPeople}
                      dayLoads={dayLoads}
                      currentUser={currentUser}
                      getPersonById={getPersonById}
                      onAssign={(taskId, personId, response) =>
                        assignTaskToPerson ? assignTaskToPerson(taskId, personId, response) : { success: false }
                      }
                      onRemove={(assignmentId) =>
                        removeAssignment ? removeAssignment(assignmentId) : { success: false }
                      }
                      onAssignGuest={assignGuestToTask}
                    />
                  )}

                  <div className="flex justify-end border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      id={`btn-print-service-${service.id}`}
                      onClick={() => handlePrintService(service, canStaff, canStaff || actions.runSheet)}
                      className={ACTION_BUTTON}
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-500" aria-hidden />
                      Skriv ut / PDF
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {instructionFor && (
        <InstructionDialog
          task={instructionFor}
          onClose={() => setInstructionFor(null)}
        />
      )}
    </>
  );
};
