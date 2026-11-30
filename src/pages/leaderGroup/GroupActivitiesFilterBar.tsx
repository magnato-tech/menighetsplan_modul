import React from "react";
import { AlertTriangle, ChevronDown, ChevronRight, Clock } from "lucide-react";
import type { StatusFilter } from "./groupActivitiesTypes";

interface GroupActivitiesFilterBarProps {
  filter: StatusFilter;
  counts: Record<StatusFilter, number>;
  onChooseFilter: (filter: StatusFilter) => void;
  conflictCount: number;
  conflictsOnly: boolean;
  onToggleConflicts: () => void;
  showToggleAll: boolean;
  allClosed: boolean;
  onToggleAll: () => void;
}

const FILTERS: { id: StatusFilter; label: string; pressed: string }[] = [
  { id: "mangler", label: "Mangler", pressed: "bg-red-100 text-red-800 border-red-300" },
  { id: "venter", label: "Venter", pressed: "bg-amber-100 text-amber-800 border-amber-300" },
  { id: "alle", label: "Alle", pressed: "bg-slate-800 text-white border-slate-800" },
];

// One row above the list: fold all, the three status filters, and the conflict counter
export const GroupActivitiesFilterBar: React.FC<GroupActivitiesFilterBarProps> = ({
  filter,
  counts,
  onChooseFilter,
  conflictCount,
  conflictsOnly,
  onToggleConflicts,
  showToggleAll,
  allClosed,
  onToggleAll,
}) => {
  const toggleLabel = allClosed ? "Fold ut alle" : "Fold sammen alle";

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {showToggleAll && (
        <button
          type="button"
          id="btn-group-toggle-all"
          onClick={onToggleAll}
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={!allClosed}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          {allClosed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      )}

      {FILTERS.map((item) => {
        const pressed = !conflictsOnly && filter === item.id;
        return (
          <button
            key={item.id}
            type="button"
            id={`btn-group-filter-${item.id}`}
            onClick={() => onChooseFilter(item.id)}
            aria-pressed={pressed}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
              pressed ? item.pressed : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {item.id === "venter" && <Clock className="w-3 h-3" />}
            <span>
              {item.label} {counts[item.id]}
            </span>
          </button>
        );
      })}

      {conflictCount > 0 && (
        <button
          type="button"
          id="btn-group-filter-conflicts"
          onClick={onToggleConflicts}
          aria-pressed={conflictsOnly}
          aria-label={conflictsOnly ? "Vis alle" : conflictCount === 1 ? "1 mulig konflikt" : `${conflictCount} mulige konflikter`}
          title={conflictsOnly ? "Vis alle" : conflictCount === 1 ? "1 mulig konflikt" : `${conflictCount} mulige konflikter`}
          className={`ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold text-amber-800 transition-colors cursor-pointer ${
            conflictsOnly ? "bg-amber-200 border-amber-400" : "bg-amber-100 border-amber-300 hover:bg-amber-200"
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>{conflictCount}</span>
        </button>
      )}
    </div>
  );
};
