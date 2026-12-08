import React from "react";
import { Check, ChevronDown, ChevronRight, SquareArrowOutUpRight } from "lucide-react";
import { formatWeekdayDayTime } from "../../utils/dates";
import { GroupActivitiesTaskRow } from "./GroupActivitiesTaskRow";
import type { GroupActivityActions, GroupGathering } from "./groupActivitiesTypes";

interface GroupActivitiesGatheringCardProps {
  item: GroupGathering;
  isExpanded: boolean;
  onToggle: () => void;
  onOpenDetail: () => void;
  actions: GroupActivityActions;
}

// One gathering in the list: a header line, and its task rows when open
export const GroupActivitiesGatheringCard: React.FC<GroupActivitiesGatheringCardProps> = ({ item, isExpanded, onToggle, onOpenDetail, actions }) => {
  const { gathering, tasks: gTasks, taskItems, totalNeeded, totalConfirmed, staffing } = item;
  const hasTasks = gTasks.length > 0;
  const isGreen = staffing.color === "green";
  const stripe = staffing.color === "red" ? "border-l-red-400" : staffing.color === "yellow" ? "border-l-amber-400" : "border-l-emerald-400";

  const dateAndTitle = (
    <>
      <span className="text-xs font-bold text-slate-900 whitespace-nowrap">{formatWeekdayDayTime(gathering.startsAt)}</span>
      <span className="text-xs text-slate-600 truncate min-w-0">{gathering.title}</span>
    </>
  );

  return (
    <div
      id={`group-gathering-card-${gathering.id}`}
      className={`bg-white rounded-xl border border-slate-200 border-l-4 ${stripe} ${isExpanded ? "" : "overflow-hidden"}`}
    >
      {/* Header row */}
      <div className={`flex items-center gap-2 bg-slate-50 px-2 py-2 ${isExpanded ? "rounded-t-xl" : "rounded-xl"}`}>
        {hasTasks ? (
          <button
            type="button"
            id={`btn-toggle-tasks-${gathering.id}`}
            onClick={onToggle}
            aria-expanded={isExpanded}
            className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer"
          >
            {isExpanded ? (
              <ChevronDown className="w-4 h-4 shrink-0 text-slate-500" />
            ) : (
              <ChevronRight className="w-4 h-4 shrink-0 text-slate-500" />
            )}
            {dateAndTitle}
            <span
              role="img"
              aria-label={`${totalConfirmed} av ${totalNeeded} dekket`}
              className={`ml-auto shrink-0 inline-flex items-center gap-1 text-xs font-bold ${isGreen ? "text-emerald-700" : "text-slate-600"}`}
            >
              {isGreen && <Check className="w-3.5 h-3.5" />}
              {totalConfirmed}/{totalNeeded}
            </span>
          </button>
        ) : (
          <div className="flex-1 min-w-0 flex items-center gap-2">
            <span className="w-4 h-4 shrink-0" />
            {dateAndTitle}
          </div>
        )}

        <button
          type="button"
          id={`btn-open-gathering-detail-${gathering.id}`}
          onClick={onOpenDetail}
          aria-label="Åpne aktivitetsdetalj"
          title="Åpne aktivitetsdetalj"
          className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-white transition-colors cursor-pointer"
        >
          <SquareArrowOutUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Task rows */}
      {hasTasks && isExpanded && (
        <div className="border-t border-slate-100 divide-y divide-slate-100">
          {taskItems.map((taskItem) => (
            <GroupActivitiesTaskRow key={taskItem.task.id} taskItem={taskItem} gathering={gathering} actions={actions} />
          ))}
        </div>
      )}
    </div>
  );
};
