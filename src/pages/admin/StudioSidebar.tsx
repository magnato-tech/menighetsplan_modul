import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCms } from "../../context/CmsContext";
import { ChurchSiteLink } from "../../components/ChurchSiteLink";
import { useStockImageCount } from "../../hooks/useStockImageCount";
import {
  Calendar,
  FileText,
  ExternalLink,
  Star,
  Shield,
  Users,
  FolderKanban,
  ListTodo,
  Menu,
  X,
  LayoutDashboard,
  Newspaper,
  Sliders,
  Headphones,
  User,
  Palette,
  Database,
  Badge,
  LayoutTemplate,
  CalendarRange,
  Mail,
  Images,
  CircleHelp,
  Puzzle,
  LogOut,
  ClipboardList,
  KeyRound,
  Activity,
} from "lucide-react";
import { countAddonsOn, isAddonOn } from "../../utils/addons";
import { isAdministrator } from "../../utils/session";
import { isTabInDemo } from "./demoTabs";
import { hasPlanner } from "../../utils/level";
import { useLevel } from "../../hooks/useLevel";
import { DEMO } from "../../demo";
import { webEditorMayOpen } from "./webEditor";
import { SlidersHorizontal, Trash2 } from "lucide-react";
import { useDemoOwner } from "../../hooks/useDemoOwner";
import { STUDIO_ADDONS, addonMenuSections, type AddonMenuEntry } from "./addons";
import { StudioData, StudioTab, NEAR_WEEKS, isUrgentTask, withinWeeks } from "./studio";
import { prefetchStudioTab } from "./studioTabLoaders";
import { STUDIO_AREAS, STUDIO_AREA_NAMES, areaOfTab, type StudioArea } from "./studioAreas";
import { usePendingProposalCounts } from "../../hooks/useMemberProposals";
import { canManageMembershipApplications } from "./membershipClerk";
import { openBoardCount } from "../../utils/membershipClerkTasks";
import { useMembershipClerkTasks } from "../../hooks/useMembershipClerkTasks";
import { useMembershipApplications } from "../../hooks/useMembershipApplications";
import { useExternalCalendarPending } from "../../hooks/useExternalCalendarQueue";
import { useStudioAppearance } from "./studioAppearance";
import { StudioThemeIconButton, StudioThemeToggle } from "./StudioThemeToggle";
import { useAdminMenu } from "../../hooks/useAdminMenu";
import { isInMenu } from "../../utils/adminMenu";

function tabPrefetchHandlers(tab: StudioTab) {
  return {
    onMouseEnter: () => prefetchStudioTab(tab),
    onFocus: () => prefetchStudioTab(tab),
    onTouchStart: () => prefetchStudioTab(tab),
  };
}

interface StudioSidebarProps {
  studio: StudioData;
  activeTab: StudioTab;
  onTabChange: (tab: StudioTab) => void;
  /** The part of the admin the menu shows, and how to choose the other (see studioAreas.ts). */
  area: StudioArea;
  onAreaChange: (area: StudioArea) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  /** The tabs whose editor holds changes not saved; each is marked «Ikke lagret». */
  unsavedTabs?: string[];
  /** Leaving the studio (Min Side, Logg ut) goes through here, so changes not saved are asked about first. */
  onLeaveStudio?: (action: () => void) => void;
  /** A web editor: the website part only, without the choice of part, Lederskap & Stab or the system tabs. */
  webEditor?: boolean;
  /** Protokollansvarlig: only Personer and help, not the rest of admin. */
  membershipClerkOnly?: boolean;
  /** Someone whose only way into the admin is a right in givertjeneste: the menu is only the page for the rights, and help. */
  givingOnly?: boolean;
  /** Holds a right in givertjeneste: the page for the rights is in the menu. */
  givingRight?: boolean;
  /** Holds the right «Givere»: the givers page is in the menu, and nobody else's (see tabAccess.ts). */
  givingIndividual?: boolean;
  /** The menu folds to icons on a larger screen (while a page is edited). The names stay for screen readers. */
  compact?: boolean;
  /** Shows the button that folds the menu and opens it again. Only on a larger screen. */
  onToggleCompact?: () => void;
  /** Shown in the phone top bar, just left of the menu button (the week bell). */
  topBarExtra?: React.ReactNode;
}

/**
 * The count beside a tab, or «Ikke lagret» in its place while the tab's editor holds changes not saved.
 * Folded to icons, the count is gone and the unsaved changes show as a dot on the icon (the button is `relative`).
 */
const CountOrUnsaved: React.FC<{ count: number; unsaved: boolean }> = ({ count, unsaved }) =>
  unsaved ? (
    <>
      <span className="sidebar-hide shrink-0 inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800" title="Endringene er ikke lagret">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        <span className="sidebar-text">Ikke lagret</span>
      </span>
      <span className="sidebar-folded hidden absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500" title="Endringene er ikke lagret" aria-hidden="true" />
    </>
  ) : (
    <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-[var(--studio-surface)] text-[var(--studio-muted)]">{count}</span>
  );

export const StudioSidebar: React.FC<StudioSidebarProps> = ({
  studio,
  activeTab,
  onTabChange,
  area,
  onAreaChange,
  sidebarOpen,
  onToggleSidebar,
  unsavedTabs = [],
  onLeaveStudio = (action) => action(),
  webEditor = false,
  membershipClerkOnly = false,
  givingOnly = false,
  givingRight = false,
  givingIndividual = false,
  compact = false,
  onToggleCompact,
  topBarExtra,
}) => {
  const navigate = useNavigate();
  const { currentUser, adminPersons, adminGroups, adminGatherings, adminTasks } = studio;
  const { pages, media, news, sermons, staff, settings, addons, surfaces } = useCms();
  // What must be ordered in the nearest weeks; further out, an empty slot is planning, not an emergency
  const urgentTasksCount = withinWeeks(adminTasks, NEAR_WEEKS).filter(isUrgentTask).length;
  // The planner beyond the calendar is only in the menu at the level that has it (see levelTabs.ts)
  const level = useLevel();
  // The demo is without the database tools and the add-on modules (see demoTabs.ts)
  const inDemo = DEMO !== null;
  // The setup of the demo is in the menu only for its owner (see utils/demoOwner.ts)
  const demoOwner = useDemoOwner();
  const { sidebarTheme, toggleSidebarTheme, contentTheme, toggleContentTheme } = useStudioAppearance();
  const contentThemeButton = (
    <StudioThemeIconButton theme={contentTheme} onToggle={toggleContentTheme} darkLabel="Mørkt innhold" lightLabel="Lyst innhold" />
  );
  // The media library shows the images that come with the app next to the uploaded ones
  const mediaCount = media.filter((item) => item.status === "ready").length + useStockImageCount();
  // The add-ons that are on, each in the part its tab belongs to
  // The page for the rights is not in its part: it is in the menu for everyone with a right (see below). The gift
  // purposes are for the administrator alone. In the demo, only the add-ons the demo has (see demoTabs.ts).
  const addonEntries = addonMenuSections(addons)
    .flatMap((section) => section.entries)
    .filter((entry) => entry.tab !== "giver-innstillinger")
    .filter((entry) => entry.tab !== "giver-givere" || (givingIndividual && isAdministrator(currentUser)))
    .filter((entry) => entry.tab !== "gaveformal" || isAdministrator(currentUser))
    .filter((entry) => !inDemo || isTabInDemo(entry.tab))
    .filter((entry) => areaOfTab(entry.tab) === area && (!webEditor || webEditorMayOpen(entry.tab)));
  // The givers page is for the right «Givere» alone (see tabAccess.ts). An administrator has it in the planning part,
  // with the other gift pages. Anyone else with the right has no such part in the menu (see above), so it is shown in
  // the menu below, with the page for the rights.
  const givereEntry = addonMenuSections(addons)
    .flatMap((section) => section.entries)
    .find((entry) => entry.tab === "giver-givere");
  const givereShown = givereEntry !== undefined && givingIndividual && !isAdministrator(currentUser) && isAddonOn(addons, "givertjeneste");
  // The page for the rights: for everyone with a right in givertjeneste, in every part of the menu
  const giverEntry = addonMenuSections(addons)
    .flatMap((section) => section.entries)
    .find((entry) => entry.tab === "giver-innstillinger");
  const giverShown = giverEntry !== undefined && givingRight && isAddonOn(addons, "givertjeneste");
  const waitingProposals = [...usePendingProposalCounts(hasPlanner(level)).values()].reduce((sum, count) => sum + count, 0);
  const manageMembership = canManageMembershipApplications(currentUser);
  // The board counts its open tasks, and the open applications that have no task of their own
  const membershipOpenCount = openBoardCount(useMembershipClerkTasks(manageMembership), useMembershipApplications(manageMembership));
  const importPending = useExternalCalendarPending();
  // The entries the congregation has hidden (see utils/adminMenu.ts). Only the menu leaves them out.
  const { hidden } = useAdminMenu();
  const shown = (tab: string) => isInMenu(hidden, tab);

  // A page of givertjeneste in the menu, looking like the other entries
  const givingMenuButton = (entry: AddonMenuEntry) => (
    <button
      key={entry.tab}
      type="button"
      title={entry.label}
      {...tabPrefetchHandlers(entry.tab)}
      onClick={() => onTabChange(entry.tab)}
      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
        activeTab === entry.tab
          ? "bg-indigo-600 text-white shadow-sm"
          : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
      }`}
    >
      <entry.icon className="w-4 h-4 text-[var(--studio-icon)]" />
      <span className="sidebar-text">{entry.label}</span>
    </button>
  );

  // The add-ons that are on (see addons.ts), at the end of the part they belong to
  const addonButtons = (
    <>
      {addonEntries.map((entry) => (
        <button
          key={entry.tab}
          type="button"
          title={entry.label}
          {...tabPrefetchHandlers(entry.tab)}
          onClick={() => onTabChange(entry.tab)}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
            activeTab === entry.tab
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
          }`}
        >
          <entry.icon className="w-4 h-4 text-[var(--studio-icon)]" />
          <span className="sidebar-text">{entry.label}</span>
        </button>
      ))}
    </>
  );

  return (
    <>
      {/* Mobile Topbar */}
      <div
        data-studio-theme={sidebarTheme}
        className="md:hidden flex items-center justify-between px-4 py-3 bg-[var(--studio-panel-bg)] border-b border-[var(--studio-border)] text-[var(--studio-text)]"
      >
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[var(--studio-icon)]" />
          <span className="font-black text-sm">Admin</span>
        </div>
        <div className="flex items-center gap-2">
          {topBarExtra}
          <button
            type="button"
            onClick={() => onToggleSidebar()}
            className="p-2 rounded-lg bg-[var(--studio-surface)] text-[var(--studio-muted)] hover:text-[var(--studio-text)]"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* SIDEBAR NAVIGATION (FULLSKJERMS ARBEIDSFLATE)            */}
      {/* ========================================================= */}
      {/* On a phone it slides in over the page. On a larger screen it stands fixed beside the content while the window scrolls, and scrolls on its own if it is taller than the screen */}
      <aside
        data-studio-theme={sidebarTheme}
        data-compact={compact ? "true" : undefined}
        className={`fixed md:sticky md:self-start md:h-[calc(100vh-var(--demo-strip,0px))] md:shrink-0 top-[var(--demo-strip,0px)] bottom-0 left-0 z-40 w-64 ${compact ? "md:w-14" : ""} bg-[var(--studio-panel-bg)] border-r border-[var(--studio-border)] text-[var(--studio-text)] flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="sidebar-scroll p-5 space-y-6 overflow-y-auto">
          {/* Folds the menu to icons, or opens it again. Only on a larger screen. */}
          {onToggleCompact && (
            <div className="hidden md:flex justify-end">
              <button
                type="button"
                onClick={() => onToggleCompact()}
                aria-label={compact ? "Vis hele menyen" : "Brett sammen menyen"}
                title={compact ? "Vis hele menyen" : "Brett sammen menyen"}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-[var(--studio-surface)] text-[var(--studio-muted)] hover:text-[var(--studio-text)] text-xs font-black cursor-pointer"
              >
                {compact ? "››" : "‹‹"}
              </button>
            </div>
          )}
          {/* Header Brand */}
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 shrink-0 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm">
                <Shield className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h2 className="sidebar-text text-sm font-black text-[var(--studio-text)] tracking-tight">Admin</h2>
                <div className="sidebar-hide flex items-center gap-1.5 text-[10px] text-emerald-400 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Oppdateres i sanntid</span>
                </div>
              </div>
              <div className="sidebar-hide ml-auto">{contentThemeButton}</div>
            </div>
            <p className="sidebar-hide text-[11px] text-[var(--studio-muted)] pt-1">
              Fullskjerms administrasjon for {settings.churchName}
            </p>
          </div>

          {/* The two parts of the admin. Only this menu and the overview follow the choice. */}
          {!webEditor && !membershipClerkOnly && !givingOnly && surfaces.ownWebsite && (
          <div role="tablist" aria-label="Del av admin" className="sidebar-hide grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--studio-surface)]">
            {STUDIO_AREAS.map((choice) => (
              <button
                key={choice}
                type="button"
                role="tab"
                aria-selected={area === choice}
                onClick={() => onAreaChange(choice)}
                className={`px-2 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  area === choice
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-[var(--studio-muted)] hover:text-[var(--studio-text)]"
                }`}
              >
                {STUDIO_AREA_NAMES[choice]}
              </button>
            ))}
          </div>
          )}

          {givingOnly ? null : membershipClerkOnly ? (
            <div className="space-y-1">
                <button
                  type="button"
                  title="Oversikt"
                  {...tabPrefetchHandlers("dashboard")}
                  onClick={() => onTabChange("dashboard")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                    activeTab === "dashboard"
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span className="sidebar-text">Oversikt</span>
                </button>
                {shown("planlegger-medlemskap") && (
                <button
                  type="button"
                  title="Oppgaver for protokollansvarlig og administrator"
                  {...tabPrefetchHandlers("planlegger-medlemskap")}
                  onClick={() => onTabChange("planlegger-medlemskap")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                    activeTab === "planlegger-medlemskap"
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ClipboardList className="w-4 h-4" />
                    <span className="sidebar-text">Oppgaver</span>
                  </div>
                  {membershipOpenCount > 0 && (
                    <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-950">
                      {membershipOpenCount}
                    </span>
                  )}
                </button>
                )}
                {shown("planlegger-personer") && (
                <button
                  type="button"
                  title="Personer"
                  {...tabPrefetchHandlers("planlegger-personer")}
                  onClick={() => onTabChange("planlegger-personer")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                    activeTab === "planlegger-personer"
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4" />
                    <span className="sidebar-text">Personer</span>
                  </div>
                  <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-[var(--studio-surface)] text-[var(--studio-muted)]">
                    {adminPersons.length}
                  </span>
                </button>
                )}
            </div>
          ) : (
            <>
          <div className="space-y-1">
            <button
              type="button"
              title="Oversikt"
              {...tabPrefetchHandlers("dashboard")}
              onClick={() => onTabChange("dashboard")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="sidebar-text">Oversikt</span>
            </button>

            {/* The two ways out of the studio. Each is listed here only. */}
            <div className="pt-2 pb-1 space-y-1.5 border-t border-[var(--studio-border)]">
              {surfaces.minSide && (
              <Link
                to="/minside"
                title="Gå til Min Side"
                onClick={(event) => {
                  event.preventDefault();
                  onLeaveStudio(() => navigate("/minside"));
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-[var(--studio-icon)]" />
                  <span className="sidebar-text">Gå til Min Side</span>
                </div>
                <span className="sidebar-hide text-[10px] text-[var(--studio-muted)]">Min profil</span>
              </Link>
              )}

              <ChurchSiteLink
                newTab
                title="Åpne offentlig nettside"
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="sidebar-text">{surfaces.ownWebsite ? "Åpne offentlig nettside" : "Åpne menighetens nettside"}</span>
                </div>
                <span className="sidebar-hide text-[10px] text-[var(--studio-muted)]">Forside ↗</span>
              </ChurchSiteLink>
            </div>
          </div>

          {/* The website */}
          {area === "nettside" && (
          <div className="space-y-1">

            {shown("cms-sider") && (
            <button
              type="button"
              title="Sider & Innhold"
              {...tabPrefetchHandlers("cms-sider")}
              onClick={() => onTabChange("cms-sider")}
              className={`relative w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "cms-sider"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4" />
                <span className="sidebar-text">Sider & Innhold</span>
              </div>
              <CountOrUnsaved count={pages.length} unsaved={unsavedTabs.includes("cms-sider")} />
            </button>
            )}

            {shown("cms-nyheter") && (
            <button
              type="button"
              title="Aktuelt & Nyheter"
              {...tabPrefetchHandlers("cms-nyheter")}
              onClick={() => onTabChange("cms-nyheter")}
              className={`relative w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "cms-nyheter"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Newspaper className="w-4 h-4" />
                <span className="sidebar-text">Aktuelt & Nyheter</span>
              </div>
              <CountOrUnsaved count={news.length} unsaved={unsavedTabs.includes("cms-nyheter")} />
            </button>
            )}

            {shown("cms-taler") && (
            <button
              type="button"
              title="Taler & Prekener"
              {...tabPrefetchHandlers("cms-taler")}
              onClick={() => onTabChange("cms-taler")}
              className={`relative w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "cms-taler"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Headphones className="w-4 h-4 text-amber-300" />
                <span className="sidebar-text">Taler & Prekener</span>
              </div>
              <CountOrUnsaved count={sermons.length} unsaved={unsavedTabs.includes("cms-taler")} />
            </button>
            )}

            {!webEditor && (
            shown("cms-stab") && (
            <button
              type="button"
              title="Lederskap & Stab"
              {...tabPrefetchHandlers("cms-stab")}
              onClick={() => onTabChange("cms-stab")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "cms-stab"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-emerald-400" />
                <span className="sidebar-text">Lederskap & Stab</span>
              </div>
              <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-[var(--studio-surface)] text-[var(--studio-muted)]">
                {staff.length}
              </span>
            </button>
            )
            )}

            {shown("cms-medier") && (
            <button
              type="button"
              title="Mediebibliotek"
              {...tabPrefetchHandlers("cms-medier")}
              onClick={() => onTabChange("cms-medier")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "cms-medier"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Images className="w-4 h-4" />
                <span className="sidebar-text">Mediebibliotek</span>
              </div>
              <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-[var(--studio-surface)] text-[var(--studio-muted)]">
                {mediaCount}
              </span>
            </button>
            )}

            {shown("cms-design") && (
            <button
              type="button"
              title="Tema & Designsystem"
              {...tabPrefetchHandlers("cms-design")}
              onClick={() => onTabChange("cms-design")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "cms-design"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Palette className="w-4 h-4 text-pink-400" />
                <span className="sidebar-text">Tema & Designsystem</span>
              </div>
            </button>
            )}

            {shown("cms-innstillinger") && (
            <button
              type="button"
              title="Nettside-innstillinger"
              {...tabPrefetchHandlers("cms-innstillinger")}
              onClick={() => onTabChange("cms-innstillinger")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "cms-innstillinger"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span className="sidebar-text">Nettside-innstillinger</span>
            </button>
            )}

            {shown("cms-overstyringer") && (
            <button
              type="button"
              title="Arrangementer på nettsiden"
              {...tabPrefetchHandlers("cms-overstyringer")}
              onClick={() => onTabChange("cms-overstyringer")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "cms-overstyringer"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <Star className="w-4 h-4 text-amber-400" />
              <span className="sidebar-text">Arrangementer på nettsiden</span>
            </button>
            )}
            {addonButtons}

            {shown("cms-papirkurv") && (
            <button
              type="button"
              title="Papirkurv"
              {...tabPrefetchHandlers("cms-papirkurv")}
              onClick={() => onTabChange("cms-papirkurv")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "cms-papirkurv"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <Trash2 className="w-4 h-4" />
              <span className="sidebar-text">Papirkurv</span>
            </button>
            )}
          </div>
          )}

          {/* The planning. The planner beyond the calendar only at the level that has it. */}
          {area === "planlegging" && (
          <div className="space-y-1">

            {shown("planlegger-samlinger") && (
            <button
              type="button"
              title="Kalender"
              {...tabPrefetchHandlers("planlegger-samlinger")}
              onClick={() => onTabChange("planlegger-samlinger")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                // The semester plan is opened from the calendar, and belongs to it
                activeTab === "planlegger-samlinger" || activeTab === "planlegger-semesterplan"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[var(--studio-icon)]" />
                <span className="sidebar-text">Kalender</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-[var(--studio-surface)] text-[var(--studio-muted)]">
                  {adminGatherings.length}
                </span>
                {importPending > 0 && (
                  <span className="sidebar-hide text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-900/60 text-red-300" title="Fra kirkens kalender">
                    {importPending} må ordnes
                  </span>
                )}
              </div>
            </button>
            )}

            {hasPlanner(level) && (
            shown("planlegger-oppgaver") && (
            <button
              type="button"
              title="Trenger oppfølging"
              {...tabPrefetchHandlers("planlegger-oppgaver")}
              onClick={() => onTabChange("planlegger-oppgaver")}
              className={`relative w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "planlegger-oppgaver"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ListTodo className="w-4 h-4 text-amber-400" />
                <span className="sidebar-text">Trenger oppfølging</span>
              </div>
              {urgentTasksCount > 0 ? (
                <>
                  <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-red-900/60 border border-red-700 text-red-300 font-bold">
                    {urgentTasksCount} må ordnes
                  </span>
                  <span className="sidebar-folded hidden absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" title={`${urgentTasksCount} må ordnes`} aria-hidden="true" />
                </>
              ) : null}
            </button>
            )
            )}

            {hasPlanner(level) && (
            shown("planlegger-grupper") && (
            <button
              type="button"
              title="Grupper & Husfellesskap"
              {...tabPrefetchHandlers("planlegger-grupper")}
              onClick={() => onTabChange("planlegger-grupper")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "planlegger-grupper"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FolderKanban className="w-4 h-4" />
                <span className="sidebar-text">Grupper & Husfellesskap</span>
              </div>
              <span className="sidebar-hide flex items-center gap-1">
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--studio-surface)] text-[var(--studio-muted)]">
                  {adminGroups.length}
                </span>
                {waitingProposals > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-950" title="Venter på godkjenning">
                    {waitingProposals}
                  </span>
                )}
              </span>
            </button>
            )
            )}

            {shown("planlegger-personer") && (
            <button
              type="button"
              title="Personer"
              {...tabPrefetchHandlers("planlegger-personer")}
              onClick={() => onTabChange("planlegger-personer")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "planlegger-personer"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4" />
                <span className="sidebar-text">Personer</span>
              </div>
              <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-[var(--studio-surface)] text-[var(--studio-muted)]">
                {adminPersons.length}
              </span>
            </button>
            )}

            {/* The sign-ins are the administrator's alone */}
            {currentUser.globalRole === "admin" && (
            shown("innlogging") && (
            <button
              type="button"
              title="Innlogging"
              {...tabPrefetchHandlers("innlogging")}
              onClick={() => onTabChange("innlogging")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "innlogging"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span className="sidebar-text">Innlogging</span>
            </button>
            )
            )}

            {/* The activity is the administrator's alone, like the sign-ins */}
            {currentUser.globalRole === "admin" && (
            shown("aktivitet") && (
            <button
              type="button"
              title="Aktivitet"
              {...tabPrefetchHandlers("aktivitet")}
              onClick={() => onTabChange("aktivitet")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "aktivitet"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <Activity className="w-4 h-4" />
              <span className="sidebar-text">Aktivitet</span>
            </button>
            )
            )}

            {manageMembership && (
              shown("planlegger-medlemskap") && (
              <button
                type="button"
                title="Oppgaver for protokollansvarlig og administrator"
                {...tabPrefetchHandlers("planlegger-medlemskap")}
                onClick={() => onTabChange("planlegger-medlemskap")}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                  activeTab === "planlegger-medlemskap"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <ClipboardList className="w-4 h-4" />
                  <span className="sidebar-text">Oppgaver</span>
                </div>
                {membershipOpenCount > 0 && (
                  <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-950">
                    {membershipOpenCount}
                  </span>
                )}
              </button>
              )
            )}

            {/* Templates are for both levels: an event is repeated with or without the planner */}
            {shown("planlegger-maler") && (
            <button
              type="button"
              title="Maler"
              {...tabPrefetchHandlers("planlegger-maler")}
              onClick={() => onTabChange("planlegger-maler")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "planlegger-maler"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <LayoutTemplate className="w-4 h-4" />
              <span className="sidebar-text">Maler</span>
            </button>
            )}

            {/* The annual wheel is a page of information for the administration, on both levels */}
            {shown("arshjul") && (
            <button
              type="button"
              title="Årshjul"
              {...tabPrefetchHandlers("arshjul")}
              onClick={() => onTabChange("arshjul")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "arshjul"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <CalendarRange className="w-4 h-4" />
              <span className="sidebar-text">Årshjul</span>
            </button>
            )}

            {/* E-mail goes to the people in the groups, so it is part of the planner */}
            {hasPlanner(level) && (
            shown("epost") && (
            <button
              type="button"
              title="Send e-post"
              {...tabPrefetchHandlers("epost")}
              onClick={() => onTabChange("epost")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "epost"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <Mail className="w-4 h-4" />
              <span className="sidebar-text">Send e-post</span>
            </button>
            )
            )}

            {hasPlanner(level) && (
            shown("planlegger-roller") && (
            <button
              type="button"
              title="Roller"
              {...tabPrefetchHandlers("planlegger-roller")}
              onClick={() => onTabChange("planlegger-roller")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "planlegger-roller"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Badge className="w-4 h-4" />
                <span className="sidebar-text">Roller</span>
              </div>
              <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-[var(--studio-surface)] text-[var(--studio-muted)]">
                {studio.adminVolunteerRoles.length}
              </span>
            </button>
            )
            )}
            {addonButtons}
          </div>
          )}
            </>
          )}

          {/* In both parts */}
          <div className="space-y-1 pt-2 border-t border-[var(--studio-border)]">
            {givereShown && givereEntry && givingMenuButton(givereEntry)}
            {giverShown && giverEntry && givingMenuButton(giverEntry)}
            <button
              type="button"
              title="Hjelp"
              {...tabPrefetchHandlers("cms-hjelp")}
              onClick={() => onTabChange("cms-hjelp")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "cms-hjelp"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <CircleHelp className="w-4 h-4" />
              <span className="sidebar-text">Hjelp</span>
            </button>
          </div>

          {/* Nav Section: System & Database. Not for a web editor */}
          {!inDemo && !webEditor && !membershipClerkOnly && !givingOnly && (
          <div className="space-y-1">
            <div className="sidebar-hide text-[10px] font-black uppercase tracking-wider text-[var(--studio-muted)] px-3 py-1">
              System & Database
            </div>

            <button
              type="button"
              title="Database og Testdata"
              {...tabPrefetchHandlers("database-admin")}
              onClick={() => onTabChange("database-admin")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "database-admin"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Database className="w-4 h-4 text-[var(--studio-icon)]" />
                <span className="sidebar-text">Database og Testdata</span>
              </div>
              <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-[var(--studio-surface)] text-[var(--studio-muted)]">
                Firestore
              </span>
            </button>

            <button
              type="button"
              title="Moduler"
              {...tabPrefetchHandlers("moduler")}
              onClick={() => onTabChange("moduler")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "moduler"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Puzzle className="w-4 h-4 text-[var(--studio-icon)]" />
                <span className="sidebar-text">Moduler</span>
              </div>
              <span className="sidebar-hide text-[10px] px-1.5 py-0.5 rounded bg-[var(--studio-surface)] text-[var(--studio-muted)]">
                {countAddonsOn(addons)} av {STUDIO_ADDONS.length} på
              </span>
            </button>
          </div>
          )}

          {/* Nav Section: the demo's own setup, for its owner */}
          {inDemo && demoOwner === "owner" && (
          <div className="space-y-1">
            <div className="sidebar-hide text-[10px] font-black uppercase tracking-wider text-[var(--studio-muted)] px-3 py-1">
              Demoen
            </div>

            <button
              type="button"
              title="Demo-oppsett"
              {...tabPrefetchHandlers("demo-oppsett")}
              onClick={() => onTabChange("demo-oppsett")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeTab === "demo-oppsett"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 text-[var(--studio-icon)]" />
              <span className="sidebar-text">Demo-oppsett</span>
            </button>
          </div>
          )}

        </div>

        {/* Sidebar Footer: the look of the menu, and who is signed in */}
        <div className="sidebar-foot p-4 border-t border-[var(--studio-border)] bg-[var(--studio-panel-bg)] space-y-2 text-xs">
          <StudioThemeToggle
            theme={sidebarTheme}
            onToggle={toggleSidebarTheme}
            darkLabel="Mørk meny"
            lightLabel="Lys meny"
            className="sidebar-hide"
          />
          {/* Folded to icons, the same switch is a sun or a moon */}
          <StudioThemeIconButton
            theme={sidebarTheme}
            onToggle={toggleSidebarTheme}
            darkLabel="Mørk meny"
            lightLabel="Lys meny"
            className="sidebar-folded hidden w-full justify-center"
          />

          <div className="sidebar-hide pt-2 border-t border-[var(--studio-border)] text-[11px] text-[var(--studio-muted)] flex items-center justify-between">
            <span>Innlogget som:</span>
            <strong className="text-[var(--studio-text)] truncate max-w-[120px]">{currentUser.name}</strong>
          </div>

          <button
            type="button"
            onClick={() => onLeaveStudio(() => void studio.signOut())}
            title="Logg ut"
            aria-label="Logg ut"
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--studio-border)] text-[11px] font-bold text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="sidebar-text">Logg ut</span>
          </button>
        </div>
      </aside>
    </>
  );
};
