import React, { useState } from "react";
import type { Person } from "../../../../../types";
import { studioInputFull, studioMuted } from "../../../studioTheme";

/** At most this many matches are shown, so the list stays short and the search is what narrows it. */
export const PERSON_MATCHES_MAX = 10;

interface PersonSearchProps {
  id: string;
  /** The persons to search among: the register, or only those who can be chosen. */
  persons: readonly Person[];
  /** Called with the person whose button is pressed. */
  onPick: (person: Person) => void;
}

/** A search field over the persons by name. Nothing is shown until something is typed, and then at most ten matches as buttons. */
export const PersonSearch: React.FC<PersonSearchProps> = ({ id, persons, onPick }) => {
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLocaleLowerCase("nb");
  const matches = wanted === "" ? [] : persons.filter((person) => person.name.toLocaleLowerCase("nb").includes(wanted));
  const shown = [...matches].sort((a, b) => a.name.localeCompare(b.name, "nb")).slice(0, PERSON_MATCHES_MAX);

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-xs font-bold text-[var(--studio-text)]">
        Søk etter person
      </label>
      <input id={id} type="search" value={query} onChange={(event) => setQuery(event.target.value)} className={studioInputFull} />
      {wanted !== "" && shown.length === 0 && <p className={`text-xs ${studioMuted}`}>Ingen treff.</p>}
      {shown.length > 0 && (
        <ul className="space-y-1">
          {shown.map((person) => (
            <li key={person.id}>
              <button
                type="button"
                onClick={() => onPick(person)}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold bg-[var(--studio-row)] border border-[var(--studio-border)] text-[var(--studio-text)] hover:bg-[var(--studio-hover)]"
              >
                {person.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
