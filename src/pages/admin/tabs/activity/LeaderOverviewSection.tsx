import React, { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import type { Assignment, Gathering, Group, Person, Task } from "../../../../types";
import type { AccountRow } from "../../../../utils/accountOverview";
import {
  categoryOf,
  groupsOfCategory,
  isActiveLeader,
  type CategoryFilter,
  leaderOverviewOf,
  sectionsOf,
  sortGroupRows,
  type ActiveSection,
  type LeaderAccess,
  type LeaderGroupRow,
  type LeaderRow,
  type LeaderSort,
} from "../../../../utils/leaderOverview";
import { formatNorwegianDateTime } from "../../../../utils/dates";
import { studioCardPadded, studioMuted } from "../../studioTheme";

interface LeaderOverviewSectionProps {
  persons: Person[];
  groups: Group[];
  /** The sign-in accounts. Null while they are loading or not available: then nothing is said about sign-ins. */
  accounts: AccountRow[] | null;
  gatherings: Gathering[];
  tasks: Task[];
  assignments: Assignment[];
  /** The moment the accounts were read, in milliseconds. */
  now: number;
  /** The chosen time (ISO), or null when none is chosen. The date and time are chosen on the page. */
  since: string | null;
}

type Grouping = "none" | "active";

/** The kinds of group, in the order and with the names the page of groups uses. */
const CATEGORIES: readonly { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "Alle" },
  { value: "ledergruppe", label: "Ledergrupper" },
  { value: "strategigruppe", label: "Strategigrupper" },
  { value: "tjenestegruppe", label: "Tjenestegrupper" },
  { value: "husgruppe", label: "Husgrupper" },
  { value: "interessegruppe", label: "Interessegrupper" },
];

const WEEKS: readonly { value: number; label: string }[] = [
  { value: 4, label: "4 uker" },
  { value: 8, label: "8 uker" },
  { value: 13, label: "13 uker" },
];
const DEFAULT_WEEKS = 8;

const SECTION_LABEL: Record<ActiveSection, string> = {
  both: "Både leder og nestleder har vært inne",
  one: "Bare én av dem har vært inne",
  none: "Ingen av dem har vært inne",
  noDeputy: "Uten nestleder",
  noLeader: "Uten leder",
};

const pillClass = (pressed: boolean): string =>
  `px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
    pressed ? "bg-indigo-600 text-white" : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] border border-[var(--studio-border)]"
  }`;

interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

const ChoiceGroup = <T extends string>({
  label,
  ariaLabel,
  options,
  value,
  onChange,
}: {
  label: string;
  ariaLabel: string;
  options: readonly ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) => (
  <div className="flex flex-wrap items-center gap-2">
    <span className={`text-xs font-bold ${studioMuted}`}>{label}</span>
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          disabled={option.disabled}
          aria-pressed={value === option.value}
          className={pillClass(value === option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

const accessText = (access: LeaderAccess, lastActiveAt: string | null): string => {
  if (access === "never") return "aldri logget inn";
  if (access === "cannot") return "kan ikke logge inn";
  return lastActiveAt ? `sist brukt ${formatNorwegianDateTime(lastActiveAt)}` : "sist brukt: ukjent";
};

const markLabel = (active: boolean, checked: boolean): string => {
  if (checked) return active ? "Har vært inne etter datoen" : "Ikke vært inne etter datoen";
  return active ? "Har logget inn" : "Har ikke logget inn";
};

/** A check mark when the person counts as active, else a cross. The name is said out loud and shown as a tooltip. */
const ActiveMark: React.FC<{ active: boolean; checked: boolean }> = ({ active, checked }) => {
  const label = markLabel(active, checked);
  return (
    <span role="img" aria-label={label} title={label} className="shrink-0 mt-0.5 inline-flex">
      {active ? <Check className="w-4 h-4 text-emerald-500" aria-hidden="true" /> : <X className="w-4 h-4 text-amber-500" aria-hidden="true" />}
    </span>
  );
};

const LeaderLine: React.FC<{ leader: LeaderRow; known: boolean; checked: boolean }> = ({ leader, known, checked }) => (
  <div className="flex items-start gap-2 py-0.5">
    {known && <ActiveMark active={isActiveLeader(leader)} checked={checked} />}
    <div className="min-w-0">
      <div className="text-xs font-bold text-[var(--studio-text)]">{leader.person.name}</div>
      <div className={`text-[11px] ${studioMuted}`}>{known ? accessText(leader.access, leader.lastActiveAt) : "sist brukt ikke tilgjengelig"}</div>
    </div>
  </div>
);

const NUMBER_HEADINGS = ["Ledig", "Spurt", "Svart ja", "Satt opp", "Nei/forfall", "Personer"] as const;

const GroupTableRow: React.FC<{ row: LeaderGroupRow; known: boolean; since: string | null }> = ({ row, known, since }) => {
  const { staffing } = row;
  const leaders = row.leaders.filter((leader) => !leader.deputy);
  const deputies = row.leaders.filter((leader) => leader.deputy);
  const checked = since !== null;
  return (
    <tr className="align-top">
      <td className="py-2.5 pr-3 font-bold text-[var(--studio-text)]">{row.group.name}</td>
      <td className="py-2.5 pr-3">
        {leaders.length === 0 ? (
          <span className={studioMuted}>Ingen leder</span>
        ) : (
          leaders.map((leader) => <LeaderLine key={leader.person.id} leader={leader} known={known} checked={checked} />)
        )}
      </td>
      <td className="py-2.5 pr-3">
        {deputies.length === 0 ? (
          <span className={studioMuted}>–</span>
        ) : (
          deputies.map((leader) => <LeaderLine key={leader.person.id} leader={leader} known={known} checked={checked} />)
        )}
      </td>
      {staffing.tasks === 0 ? (
        <td colSpan={NUMBER_HEADINGS.length} className={`py-2.5 pr-3 text-right ${studioMuted}`}>
          Ingen oppgaver i perioden
        </td>
      ) : (
        <>
          <td className={`py-2.5 pr-3 text-right tabular-nums ${staffing.free > 0 ? "text-red-400 font-bold" : "text-[var(--studio-text)]"}`}>{staffing.free}</td>
          <td className="py-2.5 pr-3 text-right tabular-nums text-[var(--studio-text)]">{staffing.asked}</td>
          <td className="py-2.5 pr-3 text-right tabular-nums text-[var(--studio-text)]">{staffing.saidYes}</td>
          <td className="py-2.5 pr-3 text-right tabular-nums text-[var(--studio-text)]">{staffing.placed}</td>
          <td className="py-2.5 pr-3 text-right tabular-nums text-[var(--studio-text)]">{staffing.refused}</td>
          <td className="py-2.5 pr-3 text-right tabular-nums text-[var(--studio-text)]">{staffing.persons}</td>
        </>
      )}
      {since !== null && (
        <td className={`py-2.5 pr-3 whitespace-nowrap ${studioMuted}`}>
          {row.news === null || row.news.asked + row.news.yes + row.news.refused === 0
            ? "Ingenting nytt"
            : `${row.news.asked} spurt · ${row.news.yes} ja eller satt opp · ${row.news.refused} nei`}
        </td>
      )}
    </tr>
  );
};

/** The leaders of the groups and how their groups are staffed. Date and time are chosen on the page and handed in. */
export const LeaderOverviewSection: React.FC<LeaderOverviewSectionProps> = ({ persons, groups, accounts, gatherings, tasks, assignments, now, since }) => {
  const [weeks, setWeeks] = useState(DEFAULT_WEEKS);
  const [sort, setSort] = useState<LeaderSort>("group");
  const [grouping, setGrouping] = useState<Grouping>("none");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const known = accounts !== null;
  // Grouping needs the accounts: without them it is not applied, even if it was chosen before
  const grouped = known && grouping === "active";
  const checked = since !== null;

  // All the listed groups, for the numbers on the choices of kind
  const everything = useMemo(
    () => leaderOverviewOf({ persons, groups, accounts: accounts ?? [], gatherings, tasks, assignments, now, weeks, since }),
    [persons, groups, accounts, gatherings, tasks, assignments, now, weeks, since]
  );
  // The chosen kind: the table and the count of leaders follow it
  const overview = useMemo(
    () =>
      category === "all"
        ? everything
        : leaderOverviewOf({ persons, groups: groupsOfCategory(groups, category), accounts: accounts ?? [], gatherings, tasks, assignments, now, weeks, since }),
    [category, everything, persons, groups, accounts, gatherings, tasks, assignments, now, weeks, since]
  );
  const categoryOptions = CATEGORIES.map(({ value, label }) => ({
    value,
    label: `${label} (${everything.groups.filter((row) => value === "all" || categoryOf(row.group) === value).length})`,
  }));

  // Each block is one section when grouped, or all the rows in one block when not
  const blocks: { section: ActiveSection | null; rows: LeaderGroupRow[] }[] = grouped
    ? sectionsOf(overview.groups).map(({ section, rows }) => ({ section, rows: sortGroupRows(rows, sort) }))
    : [{ section: null, rows: sortGroupRows(overview.groups, sort) }];
  const columnCount = 3 + NUMBER_HEADINGS.length + (checked ? 1 : 0);

  const leaderWord = overview.leaderCount === 1 ? "gruppeleder" : "gruppeledere";
  // Without the accounts, no count of who has been in is made
  const summary =
    !known || since === null
      ? `${overview.leaderCount} ${leaderWord}.`
      : `${overview.leadersUsedSince ?? 0} av ${overview.leaderCount} ${leaderWord} har vært inne etter ${formatNorwegianDateTime(since)}.`;
  const legend = checked ? "Haken betyr at personen har vært inne etter datoen." : "Haken betyr at personen har logget inn minst én gang.";

  return (
    <section className={studioCardPadded}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-[var(--studio-text)]">{`Gruppenes oppgaver de neste ${weeks} ukene`}</h3>
          <p className={`text-xs mt-1 ${studioMuted}`}>{summary}</p>
          {known && <p className={`text-[11px] mt-1 ${studioMuted}`}>{legend}</p>}
        </div>
        <div role="group" aria-label="Hvor langt fram" className="flex flex-wrap gap-2">
          {WEEKS.map(({ value, label }) => (
            <button key={value} type="button" onClick={() => setWeeks(value)} aria-pressed={weeks === value} className={pillClass(weeks === value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <ChoiceGroup<CategoryFilter> label="Vis:" ariaLabel="Gruppetype" value={category} onChange={setCategory} options={categoryOptions} />
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 mt-2">
        <ChoiceGroup<LeaderSort>
          label="Sorter etter:"
          ariaLabel="Sorter etter"
          value={sort}
          onChange={setSort}
          options={[
            { value: "group", label: "Gruppe" },
            { value: "leader", label: "Leder" },
          ]}
        />
        <ChoiceGroup<Grouping>
          label="Del inn:"
          ariaLabel="Del inn"
          value={grouped ? "active" : "none"}
          onChange={setGrouping}
          options={[
            { value: "none", label: "Ingen" },
            { value: "active", label: "Hvem har vært inne", disabled: !known },
          ]}
        />
      </div>

      {overview.groups.length === 0 ? (
        <p className={`text-xs mt-3 ${studioMuted}`}>{category === "all" ? "Ingen grupper med leder eller oppgaver." : "Ingen grupper av denne typen."}</p>
      ) : (
        <div className="overflow-x-auto mt-3">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--studio-border)] text-[var(--studio-muted)]">
                <th className="py-2 pr-3 font-bold">Gruppe</th>
                <th className="py-2 pr-3 font-bold">Leder</th>
                <th className="py-2 pr-3 font-bold">Nestleder</th>
                {NUMBER_HEADINGS.map((heading) => (
                  <th key={heading} className="py-2 pr-3 font-bold text-right whitespace-nowrap">
                    {heading}
                  </th>
                ))}
                {checked && <th className="py-2 pr-3 font-bold whitespace-nowrap">Nytt siden datoen</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--studio-border)]">
              {blocks.map((block) => (
                <React.Fragment key={block.section ?? "all"}>
                  {block.section !== null && (
                    <tr>
                      <th scope="colgroup" colSpan={columnCount} className="pt-4 pb-1 pr-3 text-left text-xs font-black text-[var(--studio-text)]">
                        {`${SECTION_LABEL[block.section]} (${block.rows.length})`}
                      </th>
                    </tr>
                  )}
                  {block.rows.map((row) => (
                    <GroupTableRow key={row.group.id} row={row} known={known} since={since} />
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className={`text-[11px] mt-4 ${studioMuted}`}>
        Tallene gjelder gruppens oppgaver, ikke den enkelte lederen: appen lagrer ikke hvem som satte opp noen. «Svart ja» er plasser der et svar er registrert. «Satt opp» er tildelt av en leder eller administrator, eller tatt av personen selv. Fjernede tildelinger vises ikke, og et nytt svar erstatter det gamle. «Sist brukt» kan være opptil omtrent en time unøyaktig, og en fane som har stått åpen, teller også. Har en gruppe flere ledere eller nestledere, holder det at én av dem har vært inne.
      </p>
    </section>
  );
};
