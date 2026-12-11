import React from "react";
import { Link, useLocation } from "react-router-dom";
import { AccountMenu } from "./AccountMenu";
import { CalendarSubscribeMenu } from "./CalendarSubscribeMenu";
import { ChurchSiteLink } from "./ChurchSiteLink";
import { useCms } from "../context/CmsContext";
import { useFirebase } from "../context/FirebaseDataContext";
import { Flag, PlayCircle, Shield, Users } from "lucide-react";
import { useMySemesterPlans } from "../hooks/useSemesterPlans";
import { useMinSideModules } from "../hooks/useMinSideModules";
import { logoOf } from "../utils/logo";
import { hasAnyRight } from "../utils/giving/access";
import { leadsAGroup, mayEnterAdmin } from "../utils/session";
import { useGivingAccess } from "../hooks/useGivingAccess";

export const Header: React.FC = () => {
  const { settings, surfaces } = useCms();
  const location = useLocation();
  const { currentUser, groups } = useFirebase();
  // Someone with a right in givertjeneste gets into the admin too (see SessionGate)
  const giving = useGivingAccess();

  const isAdmin = mayEnterAdmin(currentUser) || hasAnyRight(giving.access);
  const isGroupLeader = leadsAGroup(currentUser, groups);

  const isAdminPath = location.pathname.startsWith("/admin");
  const isLeaderOverviewPath = location.pathname.startsWith("/leder/personoversikt");
  const isMinSideItself = location.pathname === "/minside" || location.pathname === "/";
  // A semester plan waiting for the person: the flag by Min side stays until they have gone through it
  const { isOn } = useMinSideModules();
  const { mine: semesterPlans } = useMySemesterPlans(isOn("semesterplan"));
  const planWaits = semesterPlans.some((item) => item.waiting);
  // The congregation's logo stands alone, and its name is written out only when there is no logo
  const logo = logoOf(settings);
  // On Min side itself there is no button to Min side: it is the way back from the other pages
  const showMinSide = surfaces.minSide && !isMinSideItself;

  return (
    <header className="sticky top-[var(--demo-strip,0px)] z-40 bg-white border-b border-slate-200/80 shadow-xs">
      <div className="max-w-md sm:max-w-2xl lg:max-w-6xl mx-auto px-4 pt-3 pb-2">
        <div className="flex items-center justify-between gap-3">
          {/* The congregation's logo or name, which leads to its website. The name of the product is not written here. */}
          <ChurchSiteLink
            id="app-logo-link"
            title="Til nettsiden"
            textWithoutSite
            className="min-w-0 group transition-opacity hover:opacity-90"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {logo ? (
                <img src={logo} alt={settings.churchName || "Menighetens logo"} className="h-8 w-auto max-w-[9rem] object-contain shrink-0" />
              ) : (
                <p className="text-lg font-bold text-slate-800 tracking-tight leading-tight truncate group-hover:underline underline-offset-2">
                  {settings.churchName || "Menighetsplan"}
                </p>
              )}
            </div>
          </ChurchSiteLink>

          <div className="flex items-center gap-2 shrink-0">
            {/* The congregation's public calendar, to subscribe to in one's own calendar */}
            <CalendarSubscribeMenu />
            {/* Who is signed in, and the way out: behind the round mark with the initials */}
            <AccountMenu />
          </div>
        </div>

        {/* Navigation Tabs (Min side / Admin Studio). The groups are on Min side, under Mine grupper */}
        {(showMinSide || isAdmin || (surfaces.minSide && isGroupLeader)) && (
        <nav className="flex items-center gap-1.5 mt-3 pt-2 border-t border-slate-100/80 overflow-x-auto pb-0.5 scrollbar-none">
          {showMinSide && (
          <Link
            to="/minside"
            id="nav-tab-min-side"
            className="text-xs font-bold px-2.5 py-1.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          >
            <span>Min side</span>
            {planWaits && (
              <Flag
                className="w-3.5 h-3.5 text-amber-600"
                aria-label="Semesterplanen venter på deg"
              />
            )}
          </Link>
          )}

          {surfaces.minSide && isGroupLeader && (
            <>
              <Link
                to="/leder/personoversikt"
                id="nav-tab-leader-person-overview"
                className={`text-xs font-bold px-2.5 py-1.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                  isLeaderOverviewPath
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Personoversikt</span>
              </Link>
              <Link
                to="/minside?demo=gruppeleder"
                id="nav-tab-leader-demo"
                className="text-xs font-bold px-2.5 py-1.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer text-emerald-700 bg-emerald-50/80 hover:bg-emerald-100 border border-emerald-200/70"
              >
                <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Omvisning</span>
              </Link>
            </>
          )}

          {isAdmin && (
            <Link
              to="/admin"
              id="nav-tab-admin"
              className={`text-xs font-bold px-2.5 py-1.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                isAdminPath
                  ? "bg-indigo-700 text-white shadow-xs"
                  : "text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100 border border-indigo-200/60"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
          )}
        </nav>
        )}
      </div>
    </header>
  );
};
