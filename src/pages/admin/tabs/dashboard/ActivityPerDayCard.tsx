import React, { useEffect, useMemo, useState } from "react";
import { useFirebase } from "../../../../context/FirebaseDataContext";
import { useAllMemberProposals } from "../../../../hooks/useMemberProposals";
import { useLoginCounts } from "../../../../hooks/useLoginCounts";
import { activityFeedOf } from "../../../../utils/activityFeed";
import { activityPerDay, type ActivityDay } from "../../../../utils/activityPerDay";
import { combineDateAndTimeToIso } from "../../../../utils/dates";
import { formatLongDayLabel } from "../../../../utils/loginCounts";
import { addDays, osloDayAndHour } from "../../../../utils/siteTraffic";
import { DEMO } from "../../../../demo";
import { exampleMinSideCounts } from "../../../../data/exampleDayCounts";
import { withExampleStamps } from "../../../../data/exampleStamps";
import { studioCardPadded, studioMuted, studioSecondaryButton } from "../../studioTheme";
import type { StudioData, StudioTab } from "../../studio";

/** The periods the card can show, in days. */
const PERIODS = [14, 30, 90] as const;
type Period = (typeof PERIODS)[number];
const PERIOD_LABEL: Record<Period, string> = { 14: "14 dager", 30: "30 dager", 90: "90 dager" };
const DEFAULT_PERIOD: Period = 30;
/** How often the card looks at the clock, so that a new day gets its own bar. */
const CLOCK_MS = 60_000;

const PLOT_HEIGHT_CLASS = "h-24";
const NO_VALUE = "–";

interface ActivityPerDayCardProps {
  studio: Pick<StudioData, "adminPersons" | "adminGroups">;
  onTabChange: (tab: StudioTab) => void;
}

interface DayBarsProps {
  days: ActivityDay[];
  /** The number of a day, or null while it is not known yet (then the day has no bar). */
  valueOf: (day: ActivityDay) => number | null;
  /** The bars of this colour class, e.g. "bg-[var(--viz-1)]". */
  barClass: string;
  /** The text for one day: the same as its button's label and title. */
  describe: (day: ActivityDay) => string;
  selected: string | null;
  onSelect: (date: string) => void;
}

/** One bar per day, scaled to the highest day in this chart. A day with nothing is an empty button. */
const DayBars: React.FC<DayBarsProps> = ({ days, valueOf, barClass, describe, selected, onSelect }) => {
  const top = Math.max(1, ...days.map((day) => valueOf(day) ?? 0));
  return (
    <div className={`flex items-end gap-px ${PLOT_HEIGHT_CLASS}`}>
      {days.map((day) => {
        const value = valueOf(day);
        const label = describe(day);
        const isSelected = selected === day.date;
        return (
          <button
            key={day.date}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={isSelected}
            onClick={() => onSelect(day.date)}
            className={`flex-1 min-w-0 h-full flex items-end p-0 border-0 cursor-pointer rounded-sm transition-colors ${
              isSelected ? "bg-[var(--studio-hover)]" : "bg-transparent hover:bg-[var(--studio-hover)]/50"
            }`}
          >
            {value !== null && value > 0 && (
              <span
                aria-hidden="true"
                className={`block w-full max-w-[24px] mx-auto rounded-t-[4px] ${barClass}`}
                style={{ height: `${(value / top) * 100}%` }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
};

/**
 * «Aktivitet per dag» on the admin overview: how many opened Min side each day, and how many things
 * were done in the solution. Administrators only, and only when the planner is in the level. Sums
 * and counts only, no names.
 */
export const ActivityPerDayCard: React.FC<ActivityPerDayCardProps> = ({ studio, onTabChange }) => {
  const { gatherings, tasks, assignments: storedAssignments, volunteerRoles, groupMessages } = useFirebase();
  const proposals = useAllMemberProposals(true);
  // A row without its person or group is left out, as the overview does elsewhere
  const persons = useMemo(() => studio.adminPersons.flatMap((row) => (row.person ? [row.person] : [])), [studio.adminPersons]);
  const groups = useMemo(() => studio.adminGroups.flatMap((row) => (row.group ? [row.group] : [])), [studio.adminGroups]);
  // The moment the card was opened: the demo's made-up times are set from it, so that they stay put
  const [openedAt] = useState(() => Date.now());
  // The clock, a minute at a time: the overview can stay open past midnight
  const [now, setNow] = useState(openedAt);
  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), CLOCK_MS);
    return () => window.clearInterval(clock);
  }, []);
  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const [selected, setSelected] = useState<string | null>(null);

  const to = osloDayAndHour(new Date(now)).date;
  const from = addDays(to, -(period - 1));
  // The demo has no visitors and no real planning: made-up counts and times stand in. Null outside the demo.
  const isExample = DEMO !== null;
  const { summary, error } = useLoginCounts(period, !isExample);
  const exampleCounts = useMemo(() => (isExample ? exampleMinSideCounts(from, to) : null), [isExample, from, to]);
  const counts = useMemo(
    () => exampleCounts ?? summary?.days.map((day) => ({ date: day.date, minSide: day.minSide })) ?? null,
    [exampleCounts, summary]
  );
  const loaded = counts !== null;

  // The demo's example assignments have no times: made-up ones, so that there are events to count
  const assignments = useMemo(
    () => (isExample ? withExampleStamps(storedAssignments, tasks, gatherings, openedAt) : storedAssignments),
    [isExample, storedAssignments, tasks, gatherings, openedAt]
  );

  const days = useMemo(() => {
    const events = activityFeedOf({
      persons,
      groups,
      gatherings,
      tasks,
      assignments,
      volunteerRoles,
      messages: groupMessages,
      proposals,
      since: combineDateAndTimeToIso(from, "00:00"),
      // The time of this count, not of the last tick: what has just been done is counted at once
      now: Math.max(now, Date.now()),
    });
    return activityPerDay({ from, to, counts: counts ?? [], events });
  }, [persons, groups, gatherings, tasks, assignments, volunteerRoles, groupMessages, proposals, from, to, now, counts]);

  const today = days[days.length - 1];
  const openedTotal = days.reduce((sum, day) => sum + day.opened, 0);
  const countingSince = isExample ? (days.find((day) => day.opened > 0)?.date ?? null) : (summary?.countingSince ?? null);
  const firstDay = days[0];
  const lastDay = today;
  const openedShown = (day: ActivityDay) => (loaded ? String(day.opened) : NO_VALUE);
  const describe = (day: ActivityDay) => `${formatLongDayLabel(day.date)}: ${openedShown(day)} åpnet Min side, ${day.done} ting gjort`;
  const selectedDay = days.find((day) => day.date === selected) ?? null;
  const highestOpened = loaded ? Math.max(0, ...days.map((day) => day.opened)) : NO_VALUE;
  const highestDone = Math.max(0, ...days.map((day) => day.done));

  const choosePeriod = (next: Period) => {
    setPeriod(next);
    setSelected(null);
  };
  const toggleDay = (date: string) => setSelected((current) => (current === date ? null : date));

  return (
    <section className={`${studioCardPadded} space-y-4`} aria-labelledby="activity-per-day-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="activity-per-day-heading" className="text-sm font-black text-[var(--studio-text)]">
            Aktivitet per dag
          </h2>
          <p className="text-xs mt-1 text-[var(--studio-text)]">
            {`I dag: ${loaded ? String(today?.opened ?? 0) : NO_VALUE} åpnet Min side, ${today?.done ?? 0} ting gjort.`}
          </p>
        </div>
        <div role="group" aria-label="Periode" className="flex gap-1 p-1 rounded-xl bg-[var(--studio-bg)]">
          {PERIODS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={period === option}
              onClick={() => choosePeriod(option)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                period === option ? "bg-indigo-600 text-white shadow-sm" : "text-[var(--studio-muted)] hover:text-[var(--studio-text)]"
              }`}
            >
              {PERIOD_LABEL[option]}
            </button>
          ))}
        </div>
      </div>

      {isExample && (
        <p role="status" className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-[var(--studio-text)]">
          Eksempler i demoen: tallene er funnet på.
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-xs font-bold text-[var(--studio-text)]">Åpnet Min side</h3>
            <span className={`text-[11px] tabular-nums ${studioMuted}`}>{`Høyeste dag: ${highestOpened}`}</span>
          </div>
          <div className="mt-3">
            {error && (
              <p role="alert" className={`text-xs mb-2 ${studioMuted}`}>
                Tallene kunne ikke hentes akkurat nå.
              </p>
            )}
            {!loaded && !error && <p className={`text-xs mb-2 ${studioMuted}`}>Henter tallene …</p>}
            {loaded && (
              <DayBars
                days={days}
                valueOf={(day) => day.opened}
                barClass="bg-[var(--viz-1)]"
                describe={describe}
                selected={selected}
                onSelect={toggleDay}
              />
            )}
            {!loaded && <div className={`${PLOT_HEIGHT_CLASS} border-b border-[var(--studio-border)]`} aria-hidden="true" />}
          </div>
          <div className={`flex justify-between mt-1 text-[10px] tabular-nums ${studioMuted}`} aria-hidden="true">
            <span>{firstDay ? formatLongDayLabel(firstDay.date) : ""}</span>
            <span>{lastDay ? formatLongDayLabel(lastDay.date) : ""}</span>
          </div>
          {loaded && countingSince !== null && firstDay && countingSince > firstDay.date && (
            <p className={`text-[11px] mt-2 ${studioMuted}`}>{`Min side telles fra og med ${formatLongDayLabel(countingSince).replace(/\.$/, "")}.`}</p>
          )}
          {loaded && openedTotal === 0 && !error && <p className={`text-[11px] mt-2 ${studioMuted}`}>Ingen åpninger telt i perioden.</p>}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-xs font-bold text-[var(--studio-text)]">
              Gjort i løsningen <span className={`font-normal ${studioMuted}`}>(spurt, satt opp, svar, meldinger, forslag, endrede programmer)</span>
            </h3>
            <span className={`text-[11px] tabular-nums ${studioMuted}`}>{`Høyeste dag: ${highestDone}`}</span>
          </div>
          <div className="mt-3">
            <DayBars
              days={days}
              valueOf={(day) => day.done}
              barClass="bg-[var(--viz-2)]"
              describe={describe}
              selected={selected}
              onSelect={toggleDay}
            />
          </div>
          <div className={`flex justify-between mt-1 text-[10px] tabular-nums ${studioMuted}`} aria-hidden="true">
            <span>{firstDay ? formatLongDayLabel(firstDay.date) : ""}</span>
            <span>{lastDay ? formatLongDayLabel(lastDay.date) : ""}</span>
          </div>
        </div>
      </div>

      {selectedDay && (
        <p role="status" className="text-xs font-bold text-[var(--studio-text)]">
          {describe(selectedDay)}
        </p>
      )}

      <p className={`text-[11px] ${studioMuted}`}>
        Min side telles høyst én gang per nettleser per dag, uten navn. «Gjort» bygger på det som lagres i dag: bare siste endring på en oppgave huskes, så eldre dager kan vise for lite.
      </p>

      <div>
        <button type="button" onClick={() => onTabChange("aktivitet")} className={studioSecondaryButton}>
          Se detaljene i Aktivitet
        </button>
      </div>
    </section>
  );
};
