import { ADDONS_RECORD } from "./addons";

export type LeaderPersonOverviewScope = "own_group" | "all_groups";

export const DEFAULT_LEADER_PERSON_OVERVIEW_SCOPE: LeaderPersonOverviewScope = "own_group";

/**
 * Parses the stored leader scope setting from `cms_settings/addons`.
 * Only `"all_groups"` on a valid `addons` record enables congregation-wide read access;
 * anything else falls back safely to `"own_group"`.
 */
export function parseLeaderPersonOverviewScope(data: unknown): LeaderPersonOverviewScope {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return DEFAULT_LEADER_PERSON_OVERVIEW_SCOPE;
  }
  const record = data as Record<string, unknown>;
  if (record.recordType === ADDONS_RECORD && record.leaderPersonOverviewScope === "all_groups") {
    return "all_groups";
  }
  return DEFAULT_LEADER_PERSON_OVERVIEW_SCOPE;
}
