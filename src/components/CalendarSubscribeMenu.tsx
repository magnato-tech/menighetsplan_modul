import React, { useEffect, useRef, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { useFirebase } from "../context/FirebaseDataContext";
import { congregationFeedUrl } from "../utils/congregationFeed";
import { CalendarSubscribeButtons } from "./public/CalendarSubscribeButtons";

/**
 * A small calendar mark at the top of Min side, beside the account: it opens the ways to subscribe to
 * the congregation's public calendar (Google, iPhone, or the address to copy). The same buttons stand
 * under Kalender on Min side; this way they are one press away, also when Kalender is switched off.
 */
export const CalendarSubscribeMenu: React.FC = () => {
  const { session } = useFirebase();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      if (menu.current && !menu.current.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  if (session.status !== "member") return null;

  return (
    <div ref={menu} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Abonner på menighetens kalender"
        title="Abonner på menighetens kalender"
        className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-700 flex items-center justify-center cursor-pointer hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
      >
        <CalendarPlus className="w-4 h-4" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Abonner på menighetens kalender"
          className="absolute right-0 top-full mt-2 z-50 w-72 rounded-2xl border border-slate-200 bg-white shadow-lg p-3 space-y-2"
        >
          <p className="text-sm font-bold text-slate-900">Få menighetens kalender i din egen kalender</p>
          <p className="text-xs text-slate-500">
            Gudstjenester og andre åpne arrangementer. Kalenderen din oppdaterer seg selv når noe endres, men hos Google kan det ta noen timer.
          </p>
          <CalendarSubscribeButtons tone="emerald" compact resolveFeedUrl={congregationFeedUrl} />
        </div>
      )}
    </div>
  );
};
