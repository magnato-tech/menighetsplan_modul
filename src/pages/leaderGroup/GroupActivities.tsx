import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { parseIsoToDateAndTime } from "../../utils/dates";
import { otherLoadsSameDay } from "../../utils/sameDayLoads";
import { PC_HEADING } from "../../utils/pcColumns";
import { useConfirm } from "../../components/ConfirmProvider";
import { LeaderGroupDetail } from "./leaderGroupDetail";
import { GroupActivitiesUndistributed } from "./GroupActivitiesUndistributed";
import { GroupActivitiesFilterBar } from "./GroupActivitiesFilterBar";
import { GroupActivitiesCards } from "./GroupActivitiesCards";
import type { GroupActivityActions, StatusFilter } from "./groupActivitiesTypes";

interface GroupActivitiesProps {
  detail: LeaderGroupDetail;
  showToast: (text: string) => void;
}

export const GroupActivities: React.FC<GroupActivitiesProps> = ({ detail, showToast }) => {
  const { hasLeaderAccess, members, congregationNames, group, groupGatherings, dayLoads, assignTaskToPerson, undistributedTasks, takeTask, giveTaskBack, canGiveBack, volunteerRoles, isAdmin, assignGuestToTask, guestNamesFor } = detail;
  const navigate = useNavigate();
  const confirm = useConfirm();

  // null until the leader picks one: then the default is "mangler" when there is something to staff
  const [chosenFilter, setChosenFilter] = useState<StatusFilter | null>(null);
  // Gatherings that the user has closed; all the others are open
  const [closedIds, setClosedIds] = useState<ReadonlySet<string>>(() => new Set());
  // Gatherings where a person was just given a task: they stay in the list while the leader works
  const [keptIds, setKeptIds] = useState<ReadonlySet<string>>(() => new Set());
  const [quickAssignTaskId, setQuickAssignTaskId] = useState<string | null>(null);
  // Only the gatherings with a double booking, when the conflict counter is pressed
  const [showConflictsOnly, setShowConflictsOnly] = useState(false);

  // The other live tasks a person has on the same day, for the warnings
  const sameDayOf = (personId: string, startsAt: string, taskId: string) => otherLoadsSameDay(dayLoads, personId, startsAt, taskId);

  // Text for those tasks, e.g. "Lyd kl. 11:00", with the group name when it is another group
  const sameDayTexts = (loads: ReturnType<typeof sameDayOf>) =>
    loads.map((load) => {
      const time = parseIsoToDateAndTime(load.startsAt).time;
      const otherGroup = load.groupId !== group?.id && load.groupName ? ` – ${load.groupName}` : "";
      return `${load.taskTitle} kl. ${time}${otherGroup}`;
    });

  const toggleGathering = (gatheringId: string) => {
    setClosedIds((prev) => {
      const next = new Set(prev);
      if (next.has(gatheringId)) next.delete(gatheringId);
      else next.add(gatheringId);
      return next;
    });
  };

  const toggleQuickAssign = (taskId: string) => setQuickAssignTaskId(quickAssignTaskId === taskId ? null : taskId);

  // Give the task to a member: at once (confirmed), or as a request they answer (pending)
  const quickAssign = (taskId: string, personId: string, personName: string, response: "confirmed" | "pending") => {
    const res = assignTaskToPerson(taskId, personId, response);
    if (res.success) {
      // Keep the gathering in the list, even if it no longer matches the filter
      const gathering = upcoming.find((item) => item.tasks.some((task) => task.id === taskId));
      if (gathering) setKeptIds((prev) => new Set(prev).add(gathering.gathering.id));
      setQuickAssignTaskId(null);
      showToast(response === "confirmed" ? `Oppgaven ble direkte tildelt ${personName}!` : `${personName} er forespurt.`);
    } else {
      showToast(res.error || "Kunne ikke tildele oppgaven.");
    }
  };

  // An admin may put on a guest: a name not in the register, stored on the task alone (utils/guests.ts)
  const quickAssignGuest = (taskId: string, name: string) => {
    const res = assignGuestToTask(taskId, name);
    if (res.success) {
      const gathering = upcoming.find((item) => item.tasks.some((task) => task.id === taskId));
      if (gathering) setKeptIds((prev) => new Set(prev).add(gathering.gathering.id));
      setQuickAssignTaskId(null);
      showToast(`${name} er satt på som gjest.`);
    } else {
      showToast(res.error || "Kunne ikke tildele oppgaven.");
    }
  };

  // Today's date for the person looking, as "2026-11-30"
  const todayKey = parseIsoToDateAndTime(new Date().toISOString()).date;

  // Activities from today on, not cancelled. Past ones are never shown.
  const upcoming = useMemo(
    () =>
      groupGatherings.filter(
        (item) => !item.gathering.cancelled && parseIsoToDateAndTime(item.gathering.startsAt).date >= todayKey
      ),
    [groupGatherings, todayKey]
  );

  // Per gathering, the people with a double booking on it: one pair per person and gathering
  const conflictPairs = useMemo(() => {
    const pairs = new Map<string, Set<string>>();
    for (const item of upcoming) {
      for (const { task, assignedPersons } of item.taskItems) {
        for (const { person, response } of assignedPersons) {
          if (!person || (response !== "pending" && response !== "confirmed")) continue;
          if (otherLoadsSameDay(dayLoads, person.id, item.gathering.startsAt, task.id).length === 0) continue;
          const people = pairs.get(item.gathering.id) ?? new Set<string>();
          people.add(person.id);
          pairs.set(item.gathering.id, people);
        }
      }
    }
    return pairs;
  }, [upcoming, dayLoads]);
  const conflictCount = Array.from(conflictPairs.values()).reduce((acc, people) => acc + people.size, 0);
  // Ignored when no conflict is left, so the list never stays empty by a stale filter
  const conflictsOnly = showConflictsOnly && conflictCount > 0;

  // The default filter is set here, not in useState: the data can arrive after the first render
  const hasLeaderTasks = upcoming.some((item) => item.tasks.length > 0);
  const effectiveFilter: StatusFilter = chosenFilter ?? (hasLeaderAccess && hasLeaderTasks ? "mangler" : "alle");

  const mangler = upcoming.filter((item) => item.staffing.color === "red").length;
  const venter = upcoming.filter((item) => item.staffing.color === "yellow").length;
  const counts: Record<StatusFilter, number> = { mangler, venter, alle: upcoming.length };

  // The list: the upcoming activities that match the filter, or that were just kept in the list
  const visible = useMemo(
    () =>
      upcoming.filter((item) => {
        if (conflictsOnly) return conflictPairs.has(item.gathering.id);
        if (keptIds.has(item.gathering.id)) return true;
        if (effectiveFilter === "alle") return true;
        return effectiveFilter === "mangler" ? item.staffing.color === "red" : item.staffing.color === "yellow";
      }),
    [upcoming, conflictsOnly, conflictPairs, keptIds, effectiveFilter]
  );

  // Open or close all the visible activities that have tasks
  const visibleWithTasks = useMemo(() => visible.filter((item) => item.tasks.length > 0), [visible]);
  const allClosed = visibleWithTasks.length > 0 && visibleWithTasks.every((item) => closedIds.has(item.gathering.id));

  const toggleAll = () => {
    const ids = visibleWithTasks.map((item) => item.gathering.id);
    setClosedIds((prev) => {
      const next = new Set(prev);
      if (allClosed) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.add(id));
      return next;
    });
  };

  // Choosing a filter starts the list over: the kept activities and the conflict view are dropped
  const chooseFilter = (filter: StatusFilter) => {
    setChosenFilter(filter);
    setKeptIds(new Set());
    setShowConflictsOnly(false);
  };

  // The text when the list is empty
  const emptyText =
    effectiveFilter === "mangler"
      ? upcoming.length === 0
        ? "Ingen kommende aktiviteter."
        : venter > 0
        ? `Ingen aktiviteter mangler folk. Venter på svar: ${venter}.`
        : "Alt er bemannet."
      : effectiveFilter === "venter"
      ? upcoming.length === 0
        ? "Ingen kommende aktiviteter."
        : "Ingen venter på svar."
      : "Ingen kommende aktiviteter.";

  const hasAnyTasks = groupGatherings.some((item) => item.tasks.length > 0);

  const openGathering = (gatheringId: string) => navigate(`/leder/samling/${gatheringId}`);

  // Everything the cards and their task rows need
  const congregationPeople = useMemo(
    () => (congregationNames ?? []).map((item) => ({ id: item.personId, name: item.name })),
    [congregationNames]
  );

  const actions: GroupActivityActions = {
    hasLeaderAccess,
    group,
    members,
    congregationPeople,
    quickAssignTaskId,
    onToggleQuickAssign: toggleQuickAssign,
    sameDayOf,
    sameDayTexts,
    quickAssign,
    canGiveBack,
    giveTaskBack,
    volunteerRoles,
    confirm,
    showToast,
    ...(isAdmin ? { guestNamesFor, quickAssignGuest } : {}),
  };

  return (
    <section id="section-group-gatherings" className="space-y-3">
      <h2 className={PC_HEADING}>Aktiviteter</h2>

      {/* No activity has a task at all: «all covered» would then say nothing about the group */}
      {!hasAnyTasks && (
        <div id="group-status-no-tasks" className="px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 shadow-2xs space-y-0.5">
          <p className="text-xs font-semibold text-slate-800">Gruppen har ingen oppgaver ennå.</p>
          <p className="text-[11px] text-slate-500">Oppgaver kommer hit når en rolle er knyttet til gruppen.</p>
          {detail.isAdmin && <p className="text-[11px] text-slate-500">Det gjøres i Admin → Roller → Team.</p>}
        </div>
      )}

      {/* Tasks of a shared role that no team has taken yet: this group may take them */}
      {hasLeaderAccess && undistributedTasks.length > 0 && (
        <GroupActivitiesUndistributed tasks={undistributedTasks} takeTask={takeTask} showToast={showToast} />
      )}

      <GroupActivitiesFilterBar
        filter={effectiveFilter}
        counts={counts}
        onChooseFilter={chooseFilter}
        conflictCount={conflictCount}
        conflictsOnly={conflictsOnly}
        onToggleConflicts={() => setShowConflictsOnly((prev) => !prev)}
        showToggleAll={visibleWithTasks.length > 0}
        allClosed={allClosed}
        onToggleAll={toggleAll}
      />

      <GroupActivitiesCards
        items={visible}
        closedIds={closedIds}
        emptyText={emptyText}
        onToggleGathering={toggleGathering}
        onOpenGathering={openGathering}
        actions={actions}
      />
    </section>
  );
};
