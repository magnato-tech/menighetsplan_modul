import React, { useState } from "react";
import type { Person } from "../../../../../types";
import { todayInNorway } from "../../../../../utils/birthDate";
import { agreedPerMonthOre, type Agreement } from "../../../../../utils/giving/agreements";
import { displayNameOf, filterGivers, type Giver } from "../../../../../utils/giving/givers";
import { formatKroner } from "../../../../../utils/giving/money";
import { studioCard, studioMuted, studioPrimaryButton } from "../../../studioTheme";
import { NewGiverForm } from "./NewGiverForm";

interface GiverListProps {
  givers: Giver[];
  agreements: Agreement[];
  persons: Person[];
  /** The person using the page: who a new giver is recorded as created by. */
  byPersonId: string;
  /** Opens a giver's card, with a message to show on it when there is one. */
  onOpen: (giverId: string, message?: string) => void;
}

/** One row of the table: what the list shows about a giver, worked out once. */
interface GiverRow {
  id: string;
  name: string;
  active: boolean;
  external: boolean;
  monthlyOre: number;
}

const cellClass = "px-3 py-2 align-top text-xs text-[var(--studio-text)]";

/**
 * The givers, sorted by the name shown for them, with search, a choice to show the inactive ones, and what they have agreed
 * per month. Opening «Ny giver» shows the form for a new one, and a new giver opens at once.
 */
export const GiverList: React.FC<GiverListProps> = ({ givers, agreements, persons, byPersonId, onOpen }) => {
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);

  const today = todayInNorway();
  const rows: GiverRow[] = givers.map((giver) => ({
    id: giver.id,
    name: displayNameOf(giver, persons).name,
    active: giver.active,
    external: !giver.personId,
    monthlyOre: agreedPerMonthOre(
      agreements.filter((agreement) => agreement.giverId === giver.id),
      today
    ),
  }));
  const visible = filterGivers(rows, search, showInactive);
  const totalOre = rows.filter((row) => row.active).reduce((sum, row) => sum + row.monthlyOre, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-[var(--studio-text)]">Liste over givere</h3>
        {!creating && (
          <button type="button" onClick={() => setCreating(true)} className={`${studioPrimaryButton} px-4 py-2 text-xs`}>
            Ny giver
          </button>
        )}
      </div>

      {creating && (
        <NewGiverForm
          givers={givers}
          persons={persons}
          byPersonId={byPersonId}
          onOpen={(id, message) => {
            setCreating(false);
            onOpen(id, message);
          }}
          onCancel={() => setCreating(false)}
        />
      )}

      <div className="flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[12rem]">
          <label htmlFor="giver-search" className="block text-xs font-bold text-[var(--studio-text)] mb-1.5">
            Søk etter navn
          </label>
          <input
            id="giver-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--studio-input)] border border-[var(--studio-border)] text-[var(--studio-input-text)] focus:outline-none focus:border-indigo-500"
          />
        </div>
        <label className="flex items-center gap-2 pb-2 text-xs text-[var(--studio-text)]">
          <input type="checkbox" checked={showInactive} onChange={(event) => setShowInactive(event.target.checked)} />
          Vis ikke aktive
        </label>
      </div>

      {givers.length === 0 ? (
        <p className={`text-xs ${studioMuted}`}>Ingen givere ennå.</p>
      ) : visible.length === 0 ? (
        <p className={`text-xs ${studioMuted}`}>Ingen treff.</p>
      ) : (
        <div className={`${studioCard} overflow-x-auto`}>
          <table className="min-w-full divide-y divide-[var(--studio-border)]">
            <thead>
              <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-[var(--studio-muted)]">
                <th className="px-3 py-2">Navn</th>
                <th className="px-3 py-2">Avtalt per måned</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--studio-border)]">
              {visible.map((row) => (
                <tr key={row.id}>
                  <td className={cellClass}>
                    <button type="button" onClick={() => onOpen(row.id)} className="text-left font-bold text-indigo-500 hover:text-indigo-600">
                      {row.name}
                    </button>
                    {row.external && <span className={`ml-2 ${studioMuted}`}>Ekstern</span>}
                  </td>
                  <td className={cellClass}>{row.monthlyOre === 0 ? "–" : formatKroner(row.monthlyOre)}</td>
                  <td className={cellClass}>{row.active ? "Aktiv" : "Ikke aktiv"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs font-bold text-[var(--studio-text)]">Avtalt per måned til sammen: {formatKroner(totalOre)}</p>
    </div>
  );
};
