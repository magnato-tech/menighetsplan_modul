import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { requestAccountList } from "../../../services/accountList";
import type { AccountListAnswer } from "../../../utils/accountOverview";
import { combineDateAndTimeToIso, formatNorwegianDateTime } from "../../../utils/dates";
import { activityFeedOf } from "../../../utils/activityFeed";
import { useFirebase } from "../../../context/FirebaseDataContext";
import { useAllMemberProposals } from "../../../hooks/useMemberProposals";
import { studioCardPadded, studioMuted, studioSecondaryButton } from "../studioTheme";
import { type StudioData } from "../studio";
import { DEMO } from "../../../demo";
import { exampleAccounts } from "../../../data/exampleAccounts";
import { withExampleStamps } from "../../../data/exampleStamps";
import { LeaderOverviewSection } from "./activity/LeaderOverviewSection";

interface ActivityTabProps {
  studio: Pick<StudioData, "adminPersons" | "adminGroups">;
}

/** How many events are shown at first, and how many more each «Vis flere» adds. */
const PAGE_SIZE = 50;

/** What happens in the solution: who has been in, and what has been done. Administrators only. Nothing is stored here. */
export const ActivityTab: React.FC<ActivityTabProps> = ({ studio }) => {
  const { gatherings, tasks, assignments: storedAssignments, volunteerRoles, groupMessages } = useFirebase();
  const persons = useMemo(() => studio.adminPersons.map((row) => row.person), [studio.adminPersons]);
  const groups = useMemo(() => studio.adminGroups.map((row) => row.group), [studio.adminGroups]);
  const proposals = useAllMemberProposals(true);
  // The demo has no real sign-ins: made-up accounts stand in for them. Null outside the demo.
  const exampleAnswer = useMemo<AccountListAnswer | null>(
    () => (DEMO !== null ? { ok: true, accounts: exampleAccounts(persons, new Date()), fetchedAt: new Date().toISOString() } : null),
    [persons]
  );
  // undefined while the accounts are being fetched
  const [answer, setAnswer] = useState<AccountListAnswer | undefined>(undefined);
  // The moment the accounts answered (or «Oppdater» was pressed), so the sign-in times are compared with a fixed moment
  const [now, setNow] = useState(() => Date.now());
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [shown, setShown] = useState(PAGE_SIZE);

  const load = useCallback(() => {
    setAnswer(undefined);
    if (exampleAnswer) {
      setNow(Date.now());
      setAnswer(exampleAnswer);
      return;
    }
    requestAccountList().then((next) => {
      setNow(Date.now());
      setAnswer(next);
    });
  }, [exampleAnswer]);
  useEffect(() => load(), [load]);

  const accounts = answer && answer.ok ? answer.accounts : null;
  const failure = answer && !answer.ok ? answer.message : null;
  const since = date ? combineDateAndTimeToIso(date, time || "00:00") : null;
  // The demo's example assignments have no times: made-up ones, so that there are events to show
  const assignments = useMemo(
    () => (DEMO !== null ? withExampleStamps(storedAssignments, tasks, gatherings, now) : storedAssignments),
    [storedAssignments, tasks, gatherings, now]
  );

  const events = useMemo(
    () => activityFeedOf({ persons, groups, gatherings, tasks, assignments, volunteerRoles, messages: groupMessages, proposals, since, now }),
    [persons, groups, gatherings, tasks, assignments, volunteerRoles, groupMessages, proposals, since, now]
  );

  const chooseDate = (value: string) => {
    setDate(value);
    setShown(PAGE_SIZE);
  };
  const clearDate = () => {
    setDate("");
    setTime("");
    setShown(PAGE_SIZE);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[var(--studio-text)]">Aktivitet</h2>
          <p className={`text-xs mt-1 ${studioMuted}`}>Hva som skjer i løsningen: hvem som har vært inne, og hva som er gjort.</p>
        </div>
        <div className="flex items-center gap-3">
          {accounts && answer && answer.ok && <span className={`text-xs ${studioMuted}`}>Hentet {formatNorwegianDateTime(answer.fetchedAt)}</span>}
          <button type="button" onClick={load} disabled={answer === undefined} className={studioSecondaryButton}>
            <RefreshCw className="w-3.5 h-3.5 inline mr-1.5" aria-hidden="true" />
            Oppdater
          </button>
        </div>
      </div>

      {exampleAnswer && (
        <p role="status" className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-[var(--studio-text)]">
          Eksempler i demoen: tidspunktene for innlogging og for oppgavene er funnet på.
        </p>
      )}

      <section className={studioCardPadded}>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-bold text-[var(--studio-text)]">
            <span>Vis siden</span>
            <input
              type="date"
              value={date}
              onChange={(event) => chooseDate(event.target.value)}
              className="px-2 py-1.5 rounded-lg text-xs bg-[var(--studio-surface)] text-[var(--studio-text)] border border-[var(--studio-border)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold text-[var(--studio-text)]">
            <span>Klokkeslett (valgfritt)</span>
            <input
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className="px-2 py-1.5 rounded-lg text-xs bg-[var(--studio-surface)] text-[var(--studio-text)] border border-[var(--studio-border)]"
            />
          </label>
          {date && (
            <button type="button" onClick={clearDate} className={studioSecondaryButton}>
              Tøm
            </button>
          )}
        </div>
      </section>

      {answer === undefined && <p className={`text-xs ${studioMuted}`}>Henter kontoene fra Firebase …</p>}
      {failure && (
        <p role="status" className="p-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] text-xs text-[var(--studio-text)]">
          {failure}
        </p>
      )}

      <LeaderOverviewSection
        persons={persons}
        groups={groups}
        accounts={accounts}
        gatherings={gatherings}
        tasks={tasks}
        assignments={assignments}
        now={now}
        since={since}
      />

      <section className={studioCardPadded}>
        <h3 className="text-sm font-black text-[var(--studio-text)]">Siste hendelser</h3>
        {since !== null && <p className={`text-xs mt-1 ${studioMuted}`}>{`Hendelser siden ${formatNorwegianDateTime(since)}`}</p>}
        {events.length === 0 ? (
          <p className={`text-xs mt-3 ${studioMuted}`}>Ingen hendelser.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--studio-border)]">
            {events.slice(0, shown).map((event) => (
              <li key={event.id} className="py-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className={`text-[11px] tabular-nums whitespace-nowrap ${studioMuted}`}>{formatNorwegianDateTime(event.at)}</span>
                <span className="text-xs text-[var(--studio-text)]">{event.text}</span>
              </li>
            ))}
          </ul>
        )}
        {events.length > shown && (
          <button type="button" onClick={() => setShown((count) => count + PAGE_SIZE)} className={`${studioSecondaryButton} mt-3`}>
            Vis flere
          </button>
        )}
        <p className={`text-[11px] mt-4 ${studioMuted}`}>
          Listen bygger på det som lagres i dag. Den viser som regel ikke hvem som satte opp noen, det som er fjernet eller endret etterpå vises ikke, og et ja kan være registrert av en leder eller administrator. Teksten i meldinger vises ikke.
        </p>
      </section>
    </div>
  );
};
