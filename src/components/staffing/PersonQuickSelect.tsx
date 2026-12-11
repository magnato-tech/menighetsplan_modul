import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Send } from "lucide-react";
import { GuestOffer } from "./GuestOffer";

export interface QuickSelectPerson {
  id: string;
  name: string;
}

export interface QuickSelectLoad {
  taskTitle: string;
  groupName?: string;
}

interface Candidate {
  person: QuickSelectPerson;
  loads: readonly QuickSelectLoad[];
  isSubstitute: boolean;
}

interface PersonQuickSelectProps {
  taskId: string;
  groupMembers: readonly QuickSelectPerson[];
  allPeople: readonly QuickSelectPerson[];
  excludedPersonIds?: ReadonlySet<string>;
  sameDayLoadsOf: (personId: string) => readonly QuickSelectLoad[];
  mode: "direct" | "group";
  onAssign: (personId: string, personName: string, response: "confirmed" | "pending") => void;
  autoFocus?: boolean;
  defaultOpen?: boolean;
  placeholder?: string;
  inputId?: string;
  onClose?: () => void;
  /** The role's name, for the question before a guest is put on. */
  roleTitle?: string;
  /** Given for an admin: earlier guests on the role whose name begins with what is typed. */
  guestNamesFor?: (typed: string) => string[];
  /** Given for an admin: puts a name not in the register on the task as a guest (utils/guests.ts). */
  onAssignGuest?: (name: string) => void;
}

function uniquePeople(people: readonly QuickSelectPerson[]): QuickSelectPerson[] {
  const seen = new Set<string>();
  const result: QuickSelectPerson[] = [];
  for (const person of people) {
    if (!person.id || !person.name || seen.has(person.id)) continue;
    seen.add(person.id);
    result.push(person);
  }
  return result;
}

/**
 * Searchable picker for staffing a task: shows the group's own members on focus,
 * searches across the full congregation when typing, and marks outsiders as Vikar.
 */
export const PersonQuickSelect: React.FC<PersonQuickSelectProps> = ({
  taskId,
  groupMembers,
  allPeople,
  excludedPersonIds,
  sameDayLoadsOf,
  mode,
  onAssign,
  autoFocus = false,
  defaultOpen = false,
  placeholder = "Legg til person ...",
  inputId,
  onClose,
  roleTitle = "oppgaven",
  guestNamesFor,
  onAssignGuest,
}) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(defaultOpen);
  const [highlighted, setHighlighted] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const groupBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode !== "group" || !onClose) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (groupBoxRef.current?.contains(target)) return;
      if (target.closest(`#btn-quick-assign-${taskId}`)) return;
      onClose();
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [mode, onClose, taskId]);

  const uniqueGroupMembers = useMemo(() => uniquePeople(groupMembers), [groupMembers]);
  const uniqueAllPeople = useMemo(() => uniquePeople(allPeople), [allPeople]);

  const candidates = useMemo<Candidate[]>(() => {
    const q = query.trim().toLocaleLowerCase("nb");
    const groupIds = new Set(uniqueGroupMembers.map((m) => m.id));
    const hasGroupScope = uniqueGroupMembers.length > 0;

    const toCandidate = (person: QuickSelectPerson, isSubstitute: boolean): Candidate => ({
      person,
      loads: sameDayLoadsOf(person.id),
      isSubstitute,
    });

    const sortAvailableFirst = (list: Candidate[]) =>
      [...list].sort((a, b) => Number(a.loads.length > 0) - Number(b.loads.length > 0));

    const notExcluded = (person: QuickSelectPerson) => !excludedPersonIds?.has(person.id);
    const matchesQuery = (person: QuickSelectPerson) => !q || person.name.toLocaleLowerCase("nb").includes(q);

    if (!q) {
      const base = hasGroupScope ? uniqueGroupMembers : uniqueAllPeople;
      return sortAvailableFirst(base.filter(notExcluded).map((p) => toCandidate(p, false)));
    }

    const inGroup = sortAvailableFirst(
      uniqueGroupMembers
        .filter((p) => notExcluded(p) && matchesQuery(p))
        .map((p) => toCandidate(p, false))
    );
    const outside = sortAvailableFirst(
      uniqueAllPeople
        .filter((p) => !groupIds.has(p.id) && notExcluded(p) && matchesQuery(p))
        .map((p) => toCandidate(p, hasGroupScope))
    );
    return [...inGroup, ...outside];
  }, [query, uniqueGroupMembers, uniqueAllPeople, excludedPersonIds, sameDayLoadsOf]);

  const typing = query.trim() !== "";
  const offersGuest = Boolean(onAssignGuest) && typing;
  const guestNames = useMemo(() => (offersGuest && guestNamesFor ? guestNamesFor(query) : []), [offersGuest, guestNamesFor, query]);
  const guestOffer = offersGuest && onAssignGuest && (
    <GuestOffer
      typed={query}
      roleTitle={roleTitle}
      pastNames={guestNames}
      foundInRegister={candidates.length > 0}
      onAssign={(name) => {
        onAssignGuest(name);
        setQuery("");
        setOpen(false);
      }}
    />
  );

  const handleSelectDirect = (candidate: Candidate) => {
    onAssign(candidate.person.id, candidate.person.name, "confirmed");
    setQuery("");
    setHighlighted(0);
    setOpen(false);
    inputRef.current?.blur();
  };

  if (mode === "group") {
    return (
      <div className="relative">
        <div
          ref={groupBoxRef}
          role="listbox"
          className="absolute right-2 left-2 sm:left-auto sm:w-[27rem] top-1 z-30 bg-white border border-slate-200 rounded-xl shadow-lg p-2 space-y-1.5"
        >
          <input
            ref={inputRef}
            id={inputId ?? `input-quick-assign-${taskId}`}
            type="text"
            value={query}
            autoFocus={autoFocus}
            placeholder={placeholder}
            aria-label={placeholder}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                setQuery("");
                onClose?.();
                inputRef.current?.blur();
              }
            }}
            className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
          {candidates.length === 0 ? (
            offersGuest ? null : (
            <p className="py-1.5 px-1 text-[11px] text-slate-500">
              {query.trim() ? "Ingen registrert person funnet" : "Ingen deltakere i gruppen."}
            </p>
            )
          ) : (
            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
              {candidates.map(({ person, loads, isSubstitute }) => {
                const first = loads[0];
                return (
                  <div key={person.id} className="py-1.5 px-1 flex items-center justify-between gap-2 hover:bg-slate-50 rounded-lg">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap text-xs font-medium text-slate-800">
                        <span className="truncate">{person.name}</span>
                        {isSubstitute && (
                          <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            Vikar
                          </span>
                        )}
                      </div>
                      {first ? (
                        <div className="flex items-center gap-1 text-[11px] font-medium text-amber-700">
                          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden />
                          <span>
                            {`har allerede ${first.taskTitle} denne dagen${loads.length > 1 ? ` +${loads.length - 1} til` : ""}`}
                          </span>
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-400">Ledig denne dagen</div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        id={`btn-do-quick-assign-${taskId}-${person.id}`}
                        onClick={() => onAssign(person.id, person.name, "confirmed")}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-[11px] font-bold text-emerald-700 transition-colors cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Tildel</span>
                      </button>
                      <button
                        type="button"
                        id={`btn-do-quick-ask-${taskId}-${person.id}`}
                        onClick={() => onAssign(person.id, person.name, "pending")}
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
          {guestOffer}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex-1 min-w-[6.5rem]">
      <input
        ref={inputRef}
        id={inputId ?? `input-staffing-person-${taskId}`}
        type="text"
        value={query}
        autoFocus={autoFocus}
        placeholder={placeholder}
        aria-label={placeholder}
        aria-expanded={open}
        aria-autocomplete="list"
        onFocus={() => {
          setOpen(true);
          setHighlighted(0);
        }}
        onBlur={() => {
          setOpen(false);
          setQuery("");
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setHighlighted(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setHighlighted((i) => Math.min(i + 1, Math.max(0, candidates.length - 1)));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlighted((i) => Math.max(0, i - 1));
          } else if (e.key === "Enter" && open && candidates[highlighted]) {
            e.preventDefault();
            handleSelectDirect(candidates[highlighted]);
          } else if (e.key === "Escape") {
            setOpen(false);
            setQuery("");
            inputRef.current?.blur();
          }
        }}
        className="w-full bg-transparent text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none py-0.5"
      />
      {open && (
        <div
          role="listbox"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto z-30 min-w-[16rem]"
        >
          {candidates.length === 0 ? (
            offersGuest ? null : <div className="px-3 py-2 text-xs text-slate-500">Ingen registrert person funnet</div>
          ) : (
            candidates.map((candidate, index) => {
              const { person, loads, isSubstitute } = candidate;
              const isHighlighted = index === highlighted;
              return (
                <button
                  key={person.id}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  id={`btn-quick-pick-${taskId}-${person.id}`}
                  onClick={() => handleSelectDirect(candidate)}
                  onMouseEnter={() => setHighlighted(index)}
                  className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                    isHighlighted ? "bg-blue-50" : "hover:bg-slate-50"
                  }`}
                >
                  <span className="min-w-0 flex items-center gap-1.5 truncate font-medium text-slate-800">
                    <span className="truncate">{person.name}</span>
                    {isSubstitute && (
                      <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        Vikar
                      </span>
                    )}
                  </span>
                  <span
                    className={`shrink-0 text-[11px] ${
                      loads.length === 0 ? "text-slate-400" : "font-medium text-amber-700"
                    }`}
                  >
                    {loads.length === 0
                      ? "Ledig denne dagen"
                      : `${loads.length} oppg. denne dagen: ${loads[0].taskTitle}`}
                  </span>
                </button>
              );
            })
          )}
          {guestOffer}
        </div>
      )}
    </div>
  );
};
