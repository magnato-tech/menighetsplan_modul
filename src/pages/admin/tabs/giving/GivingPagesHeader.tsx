import React from "react";
import { Link } from "react-router-dom";
import { useFirebase } from "../../../../context/FirebaseDataContext";
import { useGivingAccess } from "../../../../hooks/useGivingAccess";
import { GIVING_PAGES, GIVING_PAGE_NAMES, givingPagesOf, type GivingPage } from "../../../../utils/giving/pages";
import { hasAnyRight } from "../../../../utils/giving/access";
import { isAdministrator } from "../../../../utils/session";
import { studioTabUrl } from "../../studio";

interface GivingPagesHeaderProps {
  /** The page shown under the header. */
  current: GivingPage;
}

/**
 * The heading «Gaver» and the sub-tabs of the three pages of givertjeneste: Givere, Gaveformål and Innstillinger. A sub-tab
 * is a link to the page's own address, so the address of a page stays the same. The sub-tabs are the pages the person sees
 * (see utils/giving/pages.ts). The page shown is listed as well, even when the person may not see it, so that its own
 * explanation has its place in the bar.
 */
export const GivingPagesHeader: React.FC<GivingPagesHeaderProps> = ({ current }) => {
  const { currentUser } = useFirebase();
  const giving = useGivingAccess();
  const seen = givingPagesOf({
    isAdministrator: isAdministrator(currentUser),
    individual: giving.access?.individual === true,
    giving: hasAnyRight(giving.access),
  });
  const listed = GIVING_PAGES.filter((page) => page === current || seen.includes(page));

  return (
    <header className="border-b border-[var(--studio-border)] pb-4 space-y-3">
      <h2 className="text-xl sm:text-2xl font-black text-[var(--studio-text)]">Gaver</h2>
      <nav aria-label="Gaver" className="flex flex-wrap gap-1.5">
        {listed.map((page) => {
          const open = page === current;
          return (
            <Link
              key={page}
              to={studioTabUrl(page)}
              aria-current={open ? "page" : undefined}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                open
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              {GIVING_PAGE_NAMES[page]}
            </Link>
          );
        })}
      </nav>
    </header>
  );
};
