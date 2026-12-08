import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Lock,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { usePersonOverviewData } from "../hooks/usePersonOverviewData";
import { formatBirthDate } from "../utils/birthDate";
import { formatNorwegianDateTime } from "../utils/dates";
import {
  filterAndSortPersonOverview,
  groupTasksByMonth,
  type PersonOverviewEntry,
  type PersonOverviewFilter,
  type PersonOverviewSort,
} from "../utils/personOverview";
import type { LeaderPersonOverviewScope } from "../utils/personOverviewScope";

export interface PersonOverviewBoardProps {
  mode: "admin" | "leader";
  theme: "studio" | "minside";
  showFeedback?: (text: string, type?: "success" | "error") => void;
}

const FILTER_OPTIONS: { id: PersonOverviewFilter; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "with_tasks", label: "Har oppgaver" },
  { id: "no_tasks", label: "Ingen oppgaver" },
  { id: "same_day", label: "Flere samme dag" },
  { id: "pending", label: "Forespurte" },
];

const SORT_OPTIONS: { id: PersonOverviewSort; label: string }[] = [
  { id: "name", label: "Navn (A–Å)" },
  { id: "most_tasks", label: "Flest oppgaver" },
  { id: "fewest_tasks", label: "Færrest oppgaver" },
  { id: "next_task", label: "Neste oppgave" },
];

const SCOPE_OPTIONS: { value: LeaderPersonOverviewScope; label: string; description: string }[] = [
  {
    value: "own_group",
    label: "Kun egen gruppe",
    description: "Gruppeleder ser personer og kommende oppgaver knyttet til egne grupper.",
  },
  {
    value: "all_groups",
    label: "Alle grupper",
    description: "Gruppeleder ser personenes samlede oppgaveplan på tvers av alle grupper, uten å kunne redigere andre grupper.",
  },
];

export const PersonOverviewBoard: React.FC<PersonOverviewBoardProps> = ({
  mode,
  theme,
  showFeedback,
}) => {
  const { entries, summary, scope, setScope, loading } = usePersonOverviewData(mode);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PersonOverviewFilter>("all");
  const [sort, setSort] = useState<PersonOverviewSort>("name");
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const pendingScopeFeedback = useRef<LeaderPersonOverviewScope | null>(null);

  const filteredEntries = useMemo(
    () => filterAndSortPersonOverview(entries, { query, filter, sort }),
    [entries, query, filter, sort]
  );

  // Keep a valid person selected whenever the filtered list changes.
  useEffect(() => {
    if (filteredEntries.length === 0) {
      if (selectedPersonId !== null) setSelectedPersonId(null);
      return;
    }
    if (!selectedPersonId || !filteredEntries.some((entry) => entry.personId === selectedPersonId)) {
      setSelectedPersonId(filteredEntries[0].personId);
    }
  }, [filteredEntries, selectedPersonId]);

  const selectedEntry: PersonOverviewEntry | null = useMemo(
    () => filteredEntries.find((entry) => entry.personId === selectedPersonId) ?? filteredEntries[0] ?? null,
    [filteredEntries, selectedPersonId]
  );

  const monthGroups = useMemo(
    () => (selectedEntry ? groupTasksByMonth(selectedEntry.tasks) : []),
    [selectedEntry]
  );

  useEffect(() => {
    if (pendingScopeFeedback.current && pendingScopeFeedback.current === scope) {
      pendingScopeFeedback.current = null;
      showFeedback?.(
        scope === "all_groups"
          ? "Gruppeledere har nå innsyn i oppgaveplanen for alle grupper."
          : "Gruppeledere ser nå bare egne grupper i Personoversikt."
      );
    }
  }, [scope, showFeedback]);

  const handleChooseScope = async (nextScope: LeaderPersonOverviewScope) => {
    if (mode !== "admin" || scope === nextScope) return;
    pendingScopeFeedback.current = nextScope;
    const saved = await setScope(nextScope);
    if (!saved) {
      pendingScopeFeedback.current = null;
      showFeedback?.("Kunne ikke lagre tilgangsvalget for gruppeledere.", "error");
    }
  };

  // Theme classes: Admin Studio uses CSS variables (--studio-*), Min side uses standard light classes
  // so scripts/minside-dark-css.ts maps them cleanly for Min side dark mode.
  const isStudio = theme === "studio";
  const cardClass = isStudio
    ? "rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-border)] shadow-xs"
    : "rounded-2xl bg-white border border-slate-200 shadow-xs";
  const rowCardClass = isStudio
    ? "rounded-xl bg-[var(--studio-row)] border border-[var(--studio-border)]"
    : "rounded-xl bg-slate-50 border border-slate-200";
  const textClass = isStudio ? "text-[var(--studio-text)]" : "text-slate-900";
  const mutedClass = isStudio ? "text-[var(--studio-muted)]" : "text-slate-500";
  const borderBClass = isStudio ? "border-b border-[var(--studio-border)]" : "border-b border-slate-200";
  const borderTClass = isStudio ? "border-t border-[var(--studio-border)]" : "border-t border-slate-200";
  const inputClass = isStudio
    ? "bg-[var(--studio-input)] border border-[var(--studio-border)] text-[var(--studio-input-text)] placeholder:text-[var(--studio-muted)] focus:outline-none focus:border-indigo-500"
    : "bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500";
  const inactiveChipClass = isStudio
    ? "bg-[var(--studio-surface)] border-[var(--studio-border)] text-[var(--studio-text)] hover:bg-[var(--studio-hover)]"
    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50";

  const filterCount = (id: PersonOverviewFilter): number => {
    switch (id) {
      case "all":
        return summary.totalPersons;
      case "with_tasks":
        return summary.personsWithTasks;
      case "no_tasks":
        return summary.personsWithoutTasks;
      case "same_day":
        return summary.personsWithSameDayConflicts;
      case "pending":
        return entries.filter((entry) => entry.pendingCount > 0).length;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header & scope banner / configuration */}
      <div className={`flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 ${borderBClass}`}>
        <div className="space-y-1">
          <h1 className={`text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2 ${textClass}`}>
            <Users className="w-6 h-6 text-indigo-500 shrink-0" aria-hidden="true" />
            <span>Personoversikt</span>
          </h1>
          <p className={`text-xs sm:text-sm ${mutedClass}`}>
            Samlet oversikt over alle kommende oppgaver gjennom hele semesteret og videre frem i tid.
          </p>
        </div>

        {mode === "admin" ? (
          <div className={`${cardClass} p-3.5 space-y-2 lg:max-w-md w-full`}>
            <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-indigo-600">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Gruppeledernes innsyn</span>
            </div>
            <div
              role="radiogroup"
              aria-label="Gruppeledernes innsyn i Personoversikt"
              className="grid grid-cols-2 gap-2"
            >
              {SCOPE_OPTIONS.map((option) => {
                const selected = scope === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => void handleChooseScope(option.value)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer text-left ${
                      selected
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                        : inactiveChipClass
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className={`text-[11px] leading-snug ${mutedClass}`}>
              {SCOPE_OPTIONS.find((option) => option.value === scope)?.description}
            </p>
          </div>
        ) : (
          <div className={`${cardClass} px-3.5 py-2.5 flex items-center gap-2 text-xs self-start`}>
            {scope === "all_groups" ? (
              <>
                <Eye className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
                <div>
                  <p className={`font-bold ${textClass}`}>Innsyn: Alle grupper</p>
                  <p className={`text-[11px] ${mutedClass}`}>
                    Du ser oppgaver på tvers av alle grupper, men kan bare redigere egne grupper.
                  </p>
                </div>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <div>
                  <p className={`font-bold ${textClass}`}>Innsyn: Kun egen gruppe</p>
                  <p className={`text-[11px] ${mutedClass}`}>
                    Viser personer og kommende oppgaver i gruppene du leder.
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Workload summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className={`${cardClass} p-3.5`}>
          <p className={`text-[11px] font-bold uppercase tracking-wider ${mutedClass}`}>Personer</p>
          <p className={`text-xl font-black tabular-nums mt-0.5 ${textClass}`}>{summary.totalPersons}</p>
          <p className={`text-[11px] mt-0.5 ${mutedClass}`}>
            {summary.personsWithTasks} med oppgaver
          </p>
        </div>
        <div className={`${cardClass} p-3.5`}>
          <p className={`text-[11px] font-bold uppercase tracking-wider ${mutedClass}`}>Kommende oppgaver</p>
          <p className={`text-xl font-black tabular-nums mt-0.5 ${textClass}`}>{summary.totalUpcomingTasks}</p>
          <p className="text-[11px] mt-0.5 flex flex-wrap items-center gap-2">
            <span className="font-semibold text-emerald-700">{summary.totalConfirmed} bekreftet</span>
            <span className="font-semibold text-amber-700">{summary.totalPending} forespurt</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFilter(filter === "no_tasks" ? "all" : "no_tasks")}
          className={`${cardClass} p-3.5 text-left cursor-pointer transition-colors ${
            filter === "no_tasks" ? "ring-2 ring-indigo-500" : ""
          }`}
        >
          <p className={`text-[11px] font-bold uppercase tracking-wider ${mutedClass}`}>Ingen oppgaver</p>
          <p className={`text-xl font-black tabular-nums mt-0.5 ${textClass}`}>{summary.personsWithoutTasks}</p>
          <p className={`text-[11px] mt-0.5 ${mutedClass}`}>Uten kommende oppgaver</p>
        </button>
        <button
          type="button"
          onClick={() => setFilter(filter === "same_day" ? "all" : "same_day")}
          className={`${cardClass} p-3.5 text-left cursor-pointer transition-colors ${
            filter === "same_day" ? "ring-2 ring-amber-500" : ""
          }`}
        >
          <p className={`text-[11px] font-bold uppercase tracking-wider ${mutedClass}`}>Flere samme dato</p>
          <p className={`text-xl font-black tabular-nums mt-0.5 ${summary.personsWithSameDayConflicts > 0 ? "text-amber-700" : textClass}`}>
            {summary.personsWithSameDayConflicts}
          </p>
          <p className={`text-[11px] mt-0.5 ${mutedClass}`}>Personer med dobbeltrolle</p>
        </button>
      </div>

      {/* Search, filter chips, and sort */}
      <div className={`${cardClass} p-3.5 space-y-3`}>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className={`w-4 h-4 absolute left-3 top-2.5 ${mutedClass}`} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Søk etter person, oppgave, samling eller gruppe …"
              aria-label="Søk i personoversikt"
              className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl ${inputClass}`}
            />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <span className={`font-bold shrink-0 ${mutedClass}`}>Sorter:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as PersonOverviewSort)}
              aria-label="Sorter personlisten"
              className={`px-3 py-2 text-xs rounded-xl font-semibold cursor-pointer ${inputClass}`}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrer personer">
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  active ? "bg-indigo-600 text-white border-indigo-600" : inactiveChipClass
                }`}
              >
                {option.label} ({filterCount(option.id)})
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className={`${cardClass} p-8 text-center text-xs ${mutedClass}`}>
          Henter oppgaver og personer …
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className={`${cardClass} p-8 text-center space-y-1.5`}>
          <p className={`text-sm font-bold ${textClass}`}>Ingen personer passer søket eller filteret</p>
          <p className={`text-xs ${mutedClass}`}>Prøv å tømme søkefeltet eller velge «Alle».</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left column: Person list */}
          <section
            aria-label="Personliste"
            className={`${cardClass} lg:col-span-5 overflow-hidden`}
          >
            <div className={`px-4 py-3 flex items-center justify-between ${borderBClass}`}>
              <h2 className={`text-xs font-black uppercase tracking-wider ${mutedClass}`}>
                Personer ({filteredEntries.length})
              </h2>
              <span className={`text-[11px] ${mutedClass}`}>Velg for å se plan</span>
            </div>
            <ul className="max-h-[420px] lg:max-h-[680px] overflow-y-auto divide-y divide-slate-200/60">
              {filteredEntries.map((entry) => {
                const isSelected = selectedEntry?.personId === entry.personId;
                return (
                  <li key={entry.personId}>
                    <button
                      type="button"
                      onClick={() => setSelectedPersonId(entry.personId)}
                      aria-current={isSelected ? "true" : undefined}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                        isSelected
                          ? "bg-indigo-600 text-white"
                          : isStudio
                          ? "hover:bg-[var(--studio-hover)]"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <p className={`text-sm font-bold truncate ${isSelected ? "text-white" : textClass}`}>
                          {entry.name}
                        </p>
                        {entry.groupNames.length > 0 && (
                          <p className={`text-[11px] truncate ${isSelected ? "text-indigo-100" : mutedClass}`}>
                            {entry.groupNames.join(" · ")}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {entry.totalCount === 0 ? (
                            <span className={isSelected ? "text-indigo-100" : mutedClass}>
                              Ingen kommende oppgaver
                            </span>
                          ) : (
                            <>
                              {entry.confirmedCount > 0 && (
                                <span
                                  className={`px-1.5 py-0.5 rounded font-semibold ${
                                    isSelected
                                      ? "bg-white/20 text-white"
                                      : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  }`}
                                >
                                  {entry.confirmedCount} bekreftet
                                </span>
                              )}
                              {entry.pendingCount > 0 && (
                                <span
                                  className={`px-1.5 py-0.5 rounded font-semibold ${
                                    isSelected
                                      ? "bg-white/20 text-white"
                                      : "bg-amber-50 text-amber-800 border border-amber-200"
                                  }`}
                                >
                                  {entry.pendingCount} forespurt
                                </span>
                              )}
                            </>
                          )}
                          {entry.sameDayConflictDates.length > 0 && (
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-semibold ${
                                isSelected
                                  ? "bg-amber-400/25 text-white"
                                  : "bg-amber-100 text-amber-900 border border-amber-200"
                              }`}
                            >
                              <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              Flere samme dag
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`shrink-0 text-xs font-black tabular-nums px-2.5 py-1 rounded-full ${
                          isSelected
                            ? "bg-white text-indigo-700"
                            : entry.totalCount === 0
                            ? "bg-slate-100 text-slate-600"
                            : "bg-indigo-50 text-indigo-700"
                        }`}
                      >
                        {entry.totalCount}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Right column: Selected person's semester task plan */}
          <section
            aria-label={selectedEntry ? `Oppgaveplan for ${selectedEntry.name}` : "Oppgaveplan"}
            className={`${cardClass} lg:col-span-7 p-4 sm:p-5 space-y-4`}
          >
            {selectedEntry && (
              <>
                <div className={`flex flex-wrap items-start justify-between gap-3 pb-3 ${borderBClass}`}>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className={`text-lg font-black ${textClass}`}>{selectedEntry.name}</h2>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 tabular-nums">
                        {selectedEntry.totalCount} {selectedEntry.totalCount === 1 ? "kommende oppgave" : "kommende oppgaver"}
                      </span>
                    </div>
                    {selectedEntry.groupNames.length > 0 && (
                      <p className={`text-xs ${mutedClass}`}>
                        Grupper: {selectedEntry.groupNames.join(", ")}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-xs pt-0.5">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {selectedEntry.confirmedCount} bekreftet
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {selectedEntry.pendingCount} forespurt
                      </span>
                    </div>
                  </div>

                  {mode === "admin" && (
                    <Link
                      to={`/admin/person/${selectedEntry.personId}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors"
                    >
                      <span>Personkort</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {selectedEntry.sameDayConflictDates.length > 0 && (
                  <div
                    role="status"
                    className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-bold">Flere oppgaver på samme dato</p>
                      <p className="text-[11px] mt-0.5">
                        {selectedEntry.name} har flere oppgaver samme dag:{" "}
                        {selectedEntry.sameDayConflictDates.map((d) => formatBirthDate(d) || d).join(", ")}.
                      </p>
                    </div>
                  </div>
                )}

                {selectedEntry.tasks.length === 0 ? (
                  <div className={`${rowCardClass} p-6 text-center space-y-1`}>
                    <Calendar className={`w-7 h-7 mx-auto ${mutedClass}`} aria-hidden="true" />
                    <p className={`text-sm font-bold ${textClass}`}>Ingen kommende oppgaver</p>
                    <p className={`text-xs ${mutedClass}`}>
                      {selectedEntry.name} er ikke satt opp på noen kommende gudstjenester eller arrangementer.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {monthGroups.map((month) => (
                      <div key={month.monthKey} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className={`text-xs font-black uppercase tracking-wider ${mutedClass}`}>
                            {month.monthLabel}
                          </h3>
                          <span className={`text-[11px] font-semibold tabular-nums ${mutedClass}`}>
                            {month.tasks.length} {month.tasks.length === 1 ? "oppgave" : "oppgaver"}
                          </span>
                        </div>
                        <ul className="space-y-2">
                          {month.tasks.map((task) => {
                            const gatheringUrl =
                              mode === "admin"
                                ? `/admin/samling/${task.gatheringId}`
                                : task.canManage
                                ? `/leder/samling/${task.gatheringId}`
                                : `/samling/${task.gatheringId}`;

                            return (
                              <li
                                key={task.assignmentId}
                                className={`${rowCardClass} p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className={`text-sm font-bold ${textClass}`}>
                                      {task.roleName}
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                                        task.response === "confirmed"
                                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                          : "bg-amber-50 text-amber-800 border-amber-200"
                                      }`}
                                    >
                                      {task.response === "confirmed" ? (
                                        <>
                                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                          Bekreftet
                                        </>
                                      ) : (
                                        <>
                                          <Clock className="w-3 h-3" aria-hidden="true" />
                                          Forespurt
                                        </>
                                      )}
                                    </span>
                                    {task.hasSameDayConflict && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                                        {task.sameDayCount} denne dagen
                                      </span>
                                    )}
                                    {mode === "leader" && !task.canManage && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                        Kun innsyn
                                      </span>
                                    )}
                                  </div>

                                  <p className={`text-xs font-medium ${textClass}`}>
                                    {task.gatheringTitle}
                                  </p>
                                  <p className={`text-[11px] flex flex-wrap items-center gap-x-2 gap-y-0.5 ${mutedClass}`}>
                                    <span>{formatNorwegianDateTime(task.startsAt)}</span>
                                    {task.groupName && <span>· {task.groupName}</span>}
                                  </p>
                                </div>

                                <div className={`shrink-0 pt-2 sm:pt-0 sm:border-t-0 ${borderTClass} flex items-center justify-end`}>
                                  <Link
                                    to={gatheringUrl}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                                  >
                                    <span>
                                      {mode === "admin"
                                        ? "Åpne samling"
                                        : task.canManage
                                        ? "Administrer"
                                        : "Kjøreplan"}
                                    </span>
                                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  </Link>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
