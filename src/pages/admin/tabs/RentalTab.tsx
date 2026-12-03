import React from "react";
import { studioCard, studioMuted } from "../studioTheme";

/** What the module is for and what is coming, in the order it is built. Nothing here is stored or counted. */
const COMING: { title: string; text: string }[] = [
  { title: "Huset og leietakerne", text: "Dere legger inn huset og en liste over dem som leier." },
  { title: "Bookinger og kalender", text: "Hver utleie får tid, leietaker og status. Kalenderen viser hvilke dager som er ledige, og varsler om huset også brukes til et av menighetens egne arrangementer." },
  { title: "Pris og betaling", text: "Pris per booking, og en oversikt over hva som er fakturert og betalt. Fakturaen lages i regnskapsprogrammet deres." },
];

/**
 * Utleie: the page of the module while it is being built. It says what the module is for and what is coming, and holds no
 * function and no data yet.
 */
export const RentalTab: React.FC = () => (
  <div className="max-w-3xl mx-auto space-y-6">
    <header className="border-b border-[var(--studio-border)] pb-4 space-y-2">
      <h2 className="text-xl sm:text-2xl font-black text-[var(--studio-text)]">Utleie</h2>
      <p className={`text-xs ${studioMuted}`}>
        Utleie gir menigheten oversikt over utleien av huset: hvem som har leid, når huset er utleid og ledig, hva det koster og om det er betalt.
      </p>
    </header>

    <section className={`${studioCard} p-5 space-y-3`} aria-labelledby="utleie-kommer">
      <h3 id="utleie-kommer" className="text-sm font-black text-[var(--studio-text)]">
        Dette kommer
      </h3>
      <p className={`text-xs ${studioMuted}`}>Utleie er under arbeid. Det er ikke noe å fylle ut her ennå.</p>
      <ol className="space-y-3">
        {COMING.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="shrink-0 w-6 h-6 rounded-full bg-[var(--studio-row)] border border-[var(--studio-border)] text-[11px] font-black text-[var(--studio-muted)] flex items-center justify-center"
            >
              {index + 1}
            </span>
            <div>
              <p className="text-xs font-bold text-[var(--studio-text)]">{step.title}</p>
              <p className={`text-xs ${studioMuted}`}>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>

    <p className={`text-xs ${studioMuted}`}>
      Bare administratorer ser Utleie. Opplysninger om dem som leier, er personopplysninger, og lagres adskilt fra personregisteret i menigheten.
    </p>
  </div>
);
