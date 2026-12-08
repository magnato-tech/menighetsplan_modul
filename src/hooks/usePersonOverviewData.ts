import { useEffect, useMemo, useState } from "react";
import { useFirebase } from "../context/FirebaseDataContext";
import { useCms } from "../context/CmsContext";
import { COLLECTIONS, GROUP_DIRECTORY_COLLECTION } from "../data/collections";
import { subscribeCollection, subscribeWhere } from "../services/firestore";
import type { Assignment, Group, Person } from "../types";
import { allGroupPersonIds, leadsGroup } from "../utils/groups";
import { personFromCard, type GroupDirectoryCard } from "../utils/groupAccess";
import { isAdministrator, leadsAGroup } from "../utils/session";
import { currentAssignments } from "../utils/staffing";
import { buildPersonOverview } from "../utils/personOverview";
import { DEFAULT_LEADER_PERSON_OVERVIEW_SCOPE, type LeaderPersonOverviewScope } from "../utils/personOverviewScope";

export function usePersonOverviewData(mode: "admin" | "leader") {
  const {
    currentUser,
    allPersons,
    hasFullRegister,
    getPersonById,
    groups: contextGroups,
    gatherings,
    tasks,
    assignments: contextAssignments,
    volunteerRoles,
  } = useFirebase();
  const cms = useCms();
  const scope: LeaderPersonOverviewScope = cms.leaderPersonOverviewScope ?? DEFAULT_LEADER_PERSON_OVERVIEW_SCOPE;
  const setScope = cms.setLeaderPersonOverviewScope;

  const isAdmin = isAdministrator(currentUser);
  const ledGroups = useMemo(
    () => contextGroups.filter((group) => leadsGroup(group, currentUser.id)),
    [contextGroups, currentUser.id]
  );
  const ledGroupIds = useMemo(() => ledGroups.map((group) => group.id), [ledGroups]);
  const isLeader = leadsAGroup(currentUser, contextGroups);

  // In a closed production database, a group leader only holds their own groups' data in
  // FirebaseDataContext. Fetch the extra allowed slices on demand while Personoversikt is open.
  const needsClosedLeaderSync = !hasFullRegister && mode === "leader" && isLeader;
  const [extraGroups, setExtraGroups] = useState<Group[] | null>(null);
  const [extraDirectory, setExtraDirectory] = useState<GroupDirectoryCard[] | null>(null);
  const [extraAssignments, setExtraAssignments] = useState<Assignment[] | null>(null);

  const ledKey = ledGroupIds.join("|");

  useEffect(() => {
    if (!needsClosedLeaderSync) {
      setExtraGroups(null);
      setExtraDirectory(null);
      setExtraAssignments(null);
      return;
    }

    if (scope === "all_groups") {
      setExtraGroups(null);
      setExtraDirectory(null);
      setExtraAssignments(null);
      const stops = [
        subscribeCollection<Group>(COLLECTIONS.GROUPS, setExtraGroups),
        subscribeCollection<GroupDirectoryCard>(GROUP_DIRECTORY_COLLECTION, setExtraDirectory),
        subscribeCollection<Assignment>(COLLECTIONS.ASSIGNMENTS, setExtraAssignments),
      ];
      return () => stops.forEach((stop) => stop());
    }

    // "own_group": read public-gathering assignments + taskGroupId assignments for led groups.
    setExtraGroups(null);
    setExtraDirectory(null);
    const parts = new Map<string, Assignment[]>();
    const publish = () => {
      const byId = new Map<string, Assignment>();
      for (const list of parts.values()) {
        for (const item of list) byId.set(item.id, item);
      }
      setExtraAssignments([...byId.values()]);
    };

    const stops: (() => void)[] = [
      subscribeWhere<Assignment>(COLLECTIONS.ASSIGNMENTS, "gatheringPublic", "==", true, (list) => {
        parts.set("public", list);
        publish();
      }),
    ];
    for (const groupId of ledGroupIds) {
      stops.push(
        subscribeWhere<Assignment>(COLLECTIONS.ASSIGNMENTS, "taskGroupId", "==", groupId, (list) => {
          parts.set(`taskGroup:${groupId}`, list);
          publish();
        })
      );
    }
    return () => stops.forEach((stop) => stop());
  }, [needsClosedLeaderSync, scope, ledKey]);

  const effectiveGroups = useMemo(() => {
    if (!needsClosedLeaderSync || scope !== "all_groups" || !extraGroups) return contextGroups;
    const byId = new Map(contextGroups.map((group) => [group.id, group]));
    for (const group of extraGroups) byId.set(group.id, group);
    return [...byId.values()];
  }, [needsClosedLeaderSync, scope, extraGroups, contextGroups]);

  const effectiveAssignments = useMemo(() => {
    if (!needsClosedLeaderSync || !extraAssignments) return contextAssignments;
    const byId = new Map(contextAssignments.map((assignment) => [assignment.id, assignment]));
    for (const assignment of extraAssignments) byId.set(assignment.id, assignment);
    return currentAssignments([...byId.values()]);
  }, [needsClosedLeaderSync, extraAssignments, contextAssignments]);

  const effectivePersons = useMemo<Person[]>(() => {
    if (hasFullRegister) return allPersons;
    if (scope === "all_groups" && extraDirectory) {
      const byId = new Map<string, Person>();
      if (currentUser.id) byId.set(currentUser.id, currentUser);
      for (const card of extraDirectory) {
        if (!byId.has(card.personId)) byId.set(card.personId, personFromCard(card));
      }
      for (const person of allPersons) {
        if (!byId.has(person.id)) byId.set(person.id, person);
      }
      return [...byId.values()];
    }

    const byId = new Map<string, Person>();
    for (const group of ledGroups) {
      for (const personId of allGroupPersonIds(group)) {
        const person = getPersonById(personId);
        if (person) byId.set(person.id, person);
      }
    }
    return [...byId.values()];
  }, [hasFullRegister, allPersons, scope, extraDirectory, currentUser, ledGroups, getPersonById]);

  const overview = useMemo(
    () =>
      buildPersonOverview({
        mode,
        scope,
        viewerId: currentUser.id,
        persons: effectivePersons,
        groups: effectiveGroups,
        gatherings,
        tasks,
        assignments: effectiveAssignments,
        volunteerRoles,
      }),
    [mode, scope, currentUser.id, effectivePersons, effectiveGroups, gatherings, tasks, effectiveAssignments, volunteerRoles]
  );

  const loading =
    needsClosedLeaderSync &&
    (scope === "all_groups" ? extraGroups === null || extraDirectory === null || extraAssignments === null : extraAssignments === null);

  return {
    ...overview,
    scope,
    setScope,
    isAdmin,
    isLeader,
    ledGroups,
    loading,
  };
}
