import React from "react";
import { GroupActivitiesGatheringCard } from "./GroupActivitiesGatheringCard";
import { formatMonthHeading, monthKeyOf } from "../../utils/dates";
import type { GroupActivityActions, GroupGathering } from "./groupActivitiesTypes";

interface GroupActivitiesCardsProps {
  items: GroupGathering[];
  closedIds: ReadonlySet<string>;
  emptyText: string;
  onToggleGathering: (gatheringId: string) => void;
  onOpenGathering: (gatheringId: string) => void;
  actions: GroupActivityActions;
}

// The list of gathering cards, under a heading for each month
export const GroupActivitiesCards: React.FC<GroupActivitiesCardsProps> = ({
  items,
  closedIds,
  emptyText,
  onToggleGathering,
  onOpenGathering,
  actions,
}) => {
  if (items.length === 0) {
    return (
      <div id="group-empty" className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
        {emptyText}
      </div>
    );
  }

  // The items arrive sorted by start, so each month is one run of items
  const months: { key: string; items: GroupGathering[] }[] = [];
  for (const item of items) {
    const key = monthKeyOf(item.gathering.startsAt);
    const last = months[months.length - 1];
    if (last && last.key === key) last.items.push(item);
    else months.push({ key, items: [item] });
  }

  return (
    <div className="space-y-4">
      {months.map((month) => (
        <div key={month.key} id={`group-month-${month.key}`} className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{formatMonthHeading(month.key)}</h3>
          {month.items.map((item) => (
            <GroupActivitiesGatheringCard
              key={item.gathering.id}
              item={item}
              isExpanded={!closedIds.has(item.gathering.id)}
              onToggle={() => onToggleGathering(item.gathering.id)}
              onOpenDetail={() => onOpenGathering(item.gathering.id)}
              actions={actions}
            />
          ))}
        </div>
      ))}
    </div>
  );
};
