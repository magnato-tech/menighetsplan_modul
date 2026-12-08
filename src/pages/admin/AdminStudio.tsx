import React, { Suspense, useState, useEffect, lazy } from "react";

import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import { CheckCircle2 } from "lucide-react";

import { useAdminDashboard } from "../../hooks/useAppHooks";
import { useCms } from "../../context/CmsContext";

import { StudioTab, ShowFeedback, studioTabUrl, toStudioTab } from "./studio";

import { areaOfTab, areaToShow, readStoredArea, storeArea, type StudioArea } from "./studioAreas";

import { useLevel } from "../../hooks/useLevel";

import { useTimedMessage } from "../../hooks/useTimedMessage";

import { StudioSidebar } from "./StudioSidebar";
import { WeekBell } from "./WeekBell";
import { useStudioMenuFold } from "./studioMenuFold";
import { UnsavedChangesContext, useUnsavedRegistry } from "../../hooks/useUnsavedChanges";
import { UnsavedChangesDialog } from "./tabs/pages/UnsavedChangesDialog";
import { helpArticleIdForTab } from "./help/articles";
import { clerkOnlyInAdmin, isAdministrator, isWebEditor } from "../../utils/session";
import { hasAnyRight } from "../../utils/giving/access";
import { useGivingAccess } from "../../hooks/useGivingAccess";
import { mayOpenTab, type TabWho } from "./tabAccess";

import { AddonGate } from "./AddonGate";
import { MinSideModuleGate } from "./MinSideModuleGate";

import { OwnWebsiteGate } from "./OwnWebsiteGate";

import { LevelGate } from "./LevelGate";

import { DemoGate } from "./DemoGate";

import { StudioTabErrorBoundary } from "../../components/StudioTabErrorBoundary";

import { parseAdminDetailRoute } from "../../utils/adminStudioRoutes";

import { StudioAppearanceProvider, useStudioAppearance } from "./studioAppearance";


import { studioBg } from "./studioTheme";

import {

  LazyAdminCmsPanel,

  LazyAddonsTab,

  LazyAnalyticsTab,
  LazySiteTrafficTab,
  LazyGivingPurposesTab,
  LazyGiversTab,
  LazyGivingSettingsTab,
  LazyRentalTab,
  LazyTrashTab,

  LazyDemoSetupTab,

  LazyDashboardTab,

  LazyDatabaseTab,

  LazyGatheringsTab,

  LazyGroupsTab,

  LazyHelpTab,

  LazyMediaTab,

  LazyNewsTab,

  LazyPersonsTab,
  LazyPersonOverviewTab,
  LazyMembershipApplicationsTab,

  LazyRolesTab,

  LazyTemplatesTab,
  LazySemesterPlanTab,

  LazyYearWheelTab,
  LazyEmailTab,
  LazyAccountsTab,
  LazyActivityTab,

  LazySermonsTab,

  LazySiteSettingsTab,

  LazyStaffTab,

  LazyTasksTab,

  LazyThemeTab,

  LazyVisibilityTab,

  prefetchStudioTab,

} from "./studioTabLoaders";



const LazyAdminPersonDetailPage = lazy(() =>

  import("../AdminPersonDetailPage").then((m) => ({ default: m.AdminPersonDetailPage }))

);

const LazyAdminGroupDetailPage = lazy(() =>

  import("../AdminGroupDetailPage").then((m) => ({ default: m.AdminGroupDetailPage }))

);

const LazyAdminTaskDetailPage = lazy(() =>

  import("../AdminTaskDetailPage").then((m) => ({ default: m.AdminTaskDetailPage }))

);

const LazyAdminGatheringDetailPage = lazy(() =>

  import("../AdminGatheringDetailPage").then((m) => ({ default: m.AdminGatheringDetailPage }))

);

const LazyMembershipApplicationArchivePage = lazy(() =>

  import("./MembershipApplicationArchivePage").then((m) => ({ default: m.MembershipApplicationArchivePage }))

);



function TabLoadingPlaceholder() {

  return <p className="text-sm text-[var(--studio-muted)] p-2">Laster fane…</p>;

}



interface StudioTabPanelProps {

  tab: StudioTab;

  activeTab: StudioTab;

  visited: boolean;

  children: React.ReactNode;

}



function StudioTabPanel({ tab, activeTab, visited, children }: StudioTabPanelProps) {

  if (!visited) return null;

  return (

    <div hidden={activeTab !== tab}>

      <StudioTabErrorBoundary>

        <Suspense fallback={<TabLoadingPlaceholder />}>

          {/* A tab is only drawn when the demo and the level have it, and one that belongs to an add-on only while the add-on is on */}

          <DemoGate tab={tab}>

            <LevelGate tab={tab}>

              <AddonGate tab={tab}>

                <MinSideModuleGate tab={tab}>

                  <OwnWebsiteGate tab={tab}>{children}</OwnWebsiteGate>

                </MinSideModuleGate>

              </AddonGate>

            </LevelGate>

          </DemoGate>

        </Suspense>

      </StudioTabErrorBoundary>

    </div>

  );

}



function AdminStudioDetail({ kind, id }: { kind: "person" | "group" | "gathering" | "task" | "membershipApplication"; id: string }) {

  return (

    <StudioTabErrorBoundary>

      <Suspense fallback={<TabLoadingPlaceholder />}>

        {kind === "person" && <LazyAdminPersonDetailPage />}

        {kind === "group" && <LazyAdminGroupDetailPage />}

        {kind === "gathering" && <LazyAdminGatheringDetailPage />}

        {kind === "task" && <LazyAdminTaskDetailPage />}

        {kind === "membershipApplication" && <LazyMembershipApplicationArchivePage applicationId={id} />}

      </Suspense>

    </StudioTabErrorBoundary>

  );

}



function AdminStudioContent() {

  const location = useLocation();

  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const { contentTheme } = useStudioAppearance();



  if (location.pathname === "/admin/settings") {

    return <Navigate to={studioTabUrl("moduler")} replace />;

  }



  const detailRoute = parseAdminDetailRoute(location.pathname);



  const studio = useAdminDashboard();

  // A web editor has the website part of the admin only (see webEditor.ts)
  const webEditor = isWebEditor(studio.currentUser);
  const membershipClerkOnly = clerkOnlyInAdmin(studio.currentUser);
  // Someone with a right in givertjeneste is let in even without being an administrator, web editor or clerk
  // (see SessionGate). With nothing else of the admin, that person has only the page for the rights (see tabAccess.ts).
  const admin = isAdministrator(studio.currentUser);
  const giving = useGivingAccess();
  const givingRight = hasAnyRight(giving.access);
  const givingOnly = !admin && !webEditor && !membershipClerkOnly && givingRight;
  const givingLoading = !admin && !webEditor && !membershipClerkOnly && giving.loading;
  // The right «Givere» alone decides the givers page (see tabAccess.ts). Someone with only a right in givertjeneste lands
  // on the givers page when they have it, and otherwise on the page for the rights.
  const givingIndividual = giving.access?.individual === true;
  const givingLanding: StudioTab = givingIndividual ? "giver-givere" : "giver-innstillinger";
  const who: TabWho = { isAdmin: admin, webEditor, clerk: membershipClerkOnly, giving: givingRight, individual: givingIndividual };



  const tabParam = searchParams.has("tab") ? toStudioTab(searchParams.get("tab")) : givingOnly ? givingLanding : "dashboard";

  const [activeTab, setActiveTab] = useState<StudioTab>(tabParam);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [visitedTabs, setVisitedTabs] = useState<StudioTab[]>([tabParam]);

  const [createRequest, setCreateRequest] = useState<StudioTab | null>(null);
  const [frontPageRequest, setFrontPageRequest] = useState(false);

  // While a page is edited, the side menu folds to icons so the editor gets room (see useStudioMenuFold)
  const [pageEditorOpen, setPageEditorOpen] = useState(false);
  // Which tabs each person may open (see tabAccess.ts). Nothing is shown while the rights of someone who is not an
  // administrator, web editor or clerk are not known yet.
  const mayShow = (tab: StudioTab) => visitedTabs.includes(tab) && !givingLoading && mayOpenTab(tab, who);



  useEffect(() => {

    prefetchStudioTab("dashboard");

    prefetchStudioTab(tabParam);

  }, [tabParam]);



  const openTab = (tab: StudioTab) => {

    setActiveTab(tab);

    setVisitedTabs((prev) => (prev.includes(tab) ? prev : [...prev, tab]));

  };



  useEffect(() => {

    if (searchParams.has("tab")) openTab(tabParam);

  }, [searchParams, tabParam]);



  // Presses on «Sider & Innhold» in the menu: each one shows Sidestruktur (not when a new page is asked for)
  const [pagesMenuPresses, setPagesMenuPresses] = useState(0);

  const handleTabChange = (tab: StudioTab, forNewPage = false) => {

    if (tab === "cms-sider" && !forNewPage) setPagesMenuPresses((n) => n + 1);

    openTab(tab);

    // Help opens on the article for the tab one came from
    navigate(tab === "cms-hjelp" ? `${studioTabUrl(tab)}#${helpArticleIdForTab(activeTab, area)}` : studioTabUrl(tab));

    setSidebarOpen(false);

  };



  const handleCreateIn = (tab: StudioTab) => {

    setCreateRequest(tab);

    handleTabChange(tab, true);

  };

  const clearCreateRequest = () => setCreateRequest(null);

  // The button «Åpne Forsiden i Sider & Innhold» on the settings tab. Not through handleTabChange,
  // which would show Sidestruktur instead of the front page.
  const openFrontPageInEditor = () => {
    setFrontPageRequest(true);
    openTab("cms-sider");
    navigate(studioTabUrl("cms-sider"));
    setSidebarOpen(false);
  };

  // The part of the admin the menu shows (see studioAreas.ts): the part of the open tab, or the one last chosen

  const level = useLevel();
  const { surfaces } = useCms();

  const [chosenArea, setChosenArea] = useState<StudioArea | null>(readStoredArea);

  const [lastTabIn, setLastTabIn] = useState<Partial<Record<StudioArea, StudioTab>>>({});

  const shownTab = detailRoute?.backTab ?? activeTab;
  // The pages panel stays mounted on other tabs, so only fold the menu while it is the tab shown
  const editingPageShown = pageEditorOpen && shownTab === "cms-sider";
  const { folded: menuFolded, toggle: toggleMenu } = useStudioMenuFold(editingPageShown);

  const area: StudioArea = membershipClerkOnly || givingOnly
    ? "planlegging"
    : webEditor && surfaces.ownWebsite
      ? "nettside"
      : surfaces.ownWebsite
        ? areaToShow(shownTab, chosenArea, level)
        : "planlegging";

  // A page of a person in the register is for administrators, and for a membership clerk the page of a person or an
  // application. Anything else sends a web editor or a clerk to the overview, and someone with a giving right alone to
  // the page for the rights.
  const detailShown =
    detailRoute !== null &&
    !webEditor &&
    !givingOnly &&
    (!membershipClerkOnly || detailRoute.kind === "person" || detailRoute.kind === "membershipApplication");
  const outsideTabs = !givingLoading && (!mayOpenTab(activeTab, who) || (detailRoute !== null && !detailShown));
  useEffect(() => {
    if (outsideTabs) navigate(studioTabUrl(givingOnly ? givingLanding : "dashboard"), { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outsideTabs]);

  useEffect(() => {

    if (area !== chosenArea) {

      setChosenArea(area);

      storeArea(area);

    }

    if (areaOfTab(shownTab)) setLastTabIn((prev) => ({ ...prev, [area]: shownTab }));

    // eslint-disable-next-line react-hooks/exhaustive-deps

  }, [area, shownTab]);

  const handleAreaChange = (next: StudioArea) => {

    setChosenArea(next);

    storeArea(next);

    handleTabChange(lastTabIn[next] ?? "dashboard");

  };



  const [feedback, setFeedback] = useTimedMessage<{ text: string; type: "success" | "error" }>();

  const showFeedback: ShowFeedback = (text, type = "success") => setFeedback({ text, type });

  // A message a page left behind before it sent the editor here, such as «Arrangementet ble slettet»
  const handedFeedback = (location.state as { feedback?: string } | null)?.feedback;
  useEffect(() => {
    if (!handedFeedback) return;
    setFeedback({ text: handedFeedback, type: "success" });
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    // Only the message that came with this arrival is shown
  }, [handedFeedback, location.key]);

  // Editors with changes not saved: marked in the side menu, and asked about before one leaves the studio
  const { entries: unsavedEntries, registry: unsavedRegistry } = useUnsavedRegistry();
  const [pendingExit, setPendingExit] = useState<(() => void) | null>(null);
  const leaveStudio = (action: () => void) => {
    if (Object.keys(unsavedEntries).length > 0) setPendingExit(() => action);
    else action();
  };
  const unsavedList = Object.entries(unsavedEntries);
  const exitWhat = unsavedList.length > 1 ? "flere ting" : ({ "cms-nyheter": "artikkelen", "cms-taler": "talen" } as Record<string, string>)[unsavedList[0]?.[0] ?? ""] ?? "siden";
  const saveAllAndExit = async () => {
    const action = pendingExit;
    setPendingExit(null);
    for (const [, entry] of unsavedList) {
      if (!(await entry.save())) return;
    }
    action?.();
  };



  return (

    <UnsavedChangesContext.Provider value={unsavedRegistry}>

    <div
      data-studio-theme={contentTheme}
      style={{ colorScheme: contentTheme }}
      className={`min-h-[calc(100vh-var(--demo-strip,0px))] flex flex-col md:flex-row font-sans ${studioBg}`}
    >

      {feedback && (

        <div

          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-bold transition-all ${

            feedback.type === "success"

              ? "bg-emerald-600 text-white"

              : "bg-rose-600 text-white"

          }`}

        >

          <CheckCircle2 className="w-4 h-4" />

          <span>{feedback.text}</span>

        </div>

      )}



      <StudioSidebar

        studio={studio}

        compact={menuFolded}

        onToggleCompact={toggleMenu}

        activeTab={shownTab}

        area={area}

        onAreaChange={handleAreaChange}

        onTabChange={handleTabChange}

        sidebarOpen={sidebarOpen}

        unsavedTabs={Object.keys(unsavedEntries)}

        onLeaveStudio={leaveStudio}

        webEditor={webEditor}
        membershipClerkOnly={membershipClerkOnly}

        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        givingOnly={givingOnly}
        givingRight={givingRight}
        givingIndividual={givingIndividual}
        topBarExtra={givingOnly ? undefined : <WeekBell studio={studio} onTabChange={handleTabChange} />}

      />



      {/* The window scrolls, not this area: an area that only looked like it scrolled held on to everything
          meant to stay at the top while scrolling (the menu bar in Sider, the line with Lagre in the editor) */}
      <main

        data-studio-theme={contentTheme}

        className={`flex-1 min-w-0 p-4 sm:p-6 lg:p-8 ${studioBg}`}

      >



        {givingLoading && <p className="text-sm text-[var(--studio-muted)] p-2">Laster …</p>}

        {detailShown && detailRoute ? (

          <LevelGate tab={detailRoute.backTab}>

            <AdminStudioDetail kind={detailRoute.kind} id={detailRoute.id} />

          </LevelGate>

        ) : (

          <>

        <StudioTabPanel tab="dashboard" activeTab={activeTab} visited={mayShow("dashboard")}>

          <LazyDashboardTab
            studio={studio}
            area={area}
            webEditor={webEditor}
            onTabChange={handleTabChange}
            onAreaChange={handleAreaChange}
            onCreateIn={handleCreateIn}
          />

        </StudioTabPanel>



        <StudioTabPanel tab="cms-sider" activeTab={activeTab} visited={mayShow("cms-sider")}>

          <LazyAdminCmsPanel

            showFeedback={showFeedback}

            createRequested={createRequest === "cms-sider"}

            onCreateHandled={clearCreateRequest}

            onEditorOpenChange={setPageEditorOpen}

            showTreeRequest={pagesMenuPresses}
            editFrontPageRequested={frontPageRequest}
            onFrontPageEditHandled={() => setFrontPageRequest(false)}

          />

        </StudioTabPanel>



        <StudioTabPanel tab="cms-medier" activeTab={activeTab} visited={mayShow("cms-medier")}>

          <LazyMediaTab showFeedback={showFeedback} />

        </StudioTabPanel>



        <StudioTabPanel tab="cms-nyheter" activeTab={activeTab} visited={mayShow("cms-nyheter")}>

          <LazyNewsTab

            studio={studio}

            showFeedback={showFeedback}

            createRequested={createRequest === "cms-nyheter"}

            onCreateHandled={clearCreateRequest}

          />

        </StudioTabPanel>



        <StudioTabPanel tab="cms-taler" activeTab={activeTab} visited={mayShow("cms-taler")}>

          <LazySermonsTab studio={studio} showFeedback={showFeedback} />

        </StudioTabPanel>



        <StudioTabPanel tab="cms-stab" activeTab={activeTab} visited={mayShow("cms-stab")}>

          <LazyStaffTab showFeedback={showFeedback} />

        </StudioTabPanel>



        <StudioTabPanel tab="cms-design" activeTab={activeTab} visited={mayShow("cms-design")}>

          <LazyThemeTab showFeedback={showFeedback} />

        </StudioTabPanel>



        <StudioTabPanel tab="cms-innstillinger" activeTab={activeTab} visited={mayShow("cms-innstillinger")}>

          <LazySiteSettingsTab onOpenFrontPage={openFrontPageInEditor} />

        </StudioTabPanel>



        <StudioTabPanel tab="cms-overstyringer" activeTab={activeTab} visited={mayShow("cms-overstyringer")}>

          <LazyVisibilityTab studio={studio} showFeedback={showFeedback} />

        </StudioTabPanel>



        <StudioTabPanel tab="cms-hjelp" activeTab={activeTab} visited={mayShow("cms-hjelp")}>

          <LazyHelpTab area={area} webEditor={webEditor} />

        </StudioTabPanel>



        <StudioTabPanel tab="planlegger-samlinger" activeTab={activeTab} visited={mayShow("planlegger-samlinger")}>

          <LazyGatheringsTab
            studio={studio}
            showFeedback={showFeedback}
            createRequested={createRequest === "planlegger-samlinger"}
            onCreateHandled={clearCreateRequest}
          />

        </StudioTabPanel>



        <StudioTabPanel tab="planlegger-oppgaver" activeTab={activeTab} visited={mayShow("planlegger-oppgaver")}>

          <LazyTasksTab studio={studio} showFeedback={showFeedback} />

        </StudioTabPanel>



        <StudioTabPanel tab="planlegger-grupper" activeTab={activeTab} visited={mayShow("planlegger-grupper")}>

          <LazyGroupsTab studio={studio} showFeedback={showFeedback} />

        </StudioTabPanel>



        <StudioTabPanel tab="planlegger-personer" activeTab={activeTab} visited={mayShow("planlegger-personer")}>

          <LazyPersonsTab studio={studio} showFeedback={showFeedback} />

        </StudioTabPanel>

        <StudioTabPanel tab="personoversikt" activeTab={activeTab} visited={mayShow("personoversikt")}>
          <LazyPersonOverviewTab showFeedback={showFeedback} />
        </StudioTabPanel>



        <StudioTabPanel tab="planlegger-medlemskap" activeTab={activeTab} visited={mayShow("planlegger-medlemskap")}>

          <LazyMembershipApplicationsTab showFeedback={showFeedback} />

        </StudioTabPanel>



        <StudioTabPanel tab="planlegger-roller" activeTab={activeTab} visited={mayShow("planlegger-roller")}>

          <LazyRolesTab studio={studio} showFeedback={showFeedback} />

        </StudioTabPanel>



        <StudioTabPanel tab="planlegger-maler" activeTab={activeTab} visited={mayShow("planlegger-maler")}>

          <LazyTemplatesTab studio={studio} showFeedback={showFeedback} />

        </StudioTabPanel>

        <StudioTabPanel tab="planlegger-semesterplan" activeTab={activeTab} visited={mayShow("planlegger-semesterplan")}>
          <LazySemesterPlanTab studio={studio} showFeedback={showFeedback} />
        </StudioTabPanel>

        <StudioTabPanel tab="arshjul" activeTab={activeTab} visited={mayShow("arshjul")}>
          <LazyYearWheelTab showFeedback={showFeedback} />
        </StudioTabPanel>

        <StudioTabPanel tab="epost" activeTab={activeTab} visited={mayShow("epost")}>
          <LazyEmailTab studio={studio} showFeedback={showFeedback} />
        </StudioTabPanel>

        <StudioTabPanel tab="innlogging" activeTab={activeTab} visited={mayShow("innlogging")}>
          <LazyAccountsTab studio={studio} />
        </StudioTabPanel>



        <StudioTabPanel tab="aktivitet" activeTab={activeTab} visited={mayShow("aktivitet")}>
          <LazyActivityTab studio={studio} />
        </StudioTabPanel>

        <StudioTabPanel tab="database-admin" activeTab={activeTab} visited={mayShow("database-admin")}>

          <LazyDatabaseTab studio={studio} showFeedback={showFeedback} />

        </StudioTabPanel>



        <StudioTabPanel tab="moduler" activeTab={activeTab} visited={mayShow("moduler")}>

          <LazyAddonsTab showFeedback={showFeedback} onTabChange={handleTabChange} />

        </StudioTabPanel>

        <StudioTabPanel tab="analyse" activeTab={activeTab} visited={mayShow("analyse")}>

          <LazyAnalyticsTab showFeedback={showFeedback} onTabChange={handleTabChange} />

        </StudioTabPanel>

        <StudioTabPanel tab="nettsidebesok" activeTab={activeTab} visited={mayShow("nettsidebesok")}>

          <LazySiteTrafficTab showFeedback={showFeedback} />

        </StudioTabPanel>

        <StudioTabPanel tab="gaveformal" activeTab={activeTab} visited={mayShow("gaveformal")}>
          <LazyGivingPurposesTab showFeedback={showFeedback} />
        </StudioTabPanel>

        <StudioTabPanel tab="giver-givere" activeTab={activeTab} visited={mayShow("giver-givere")}>
          <LazyGiversTab showFeedback={showFeedback} />
        </StudioTabPanel>

        <StudioTabPanel tab="giver-innstillinger" activeTab={activeTab} visited={mayShow("giver-innstillinger")}>
          <LazyGivingSettingsTab showFeedback={showFeedback} />
        </StudioTabPanel>

        <StudioTabPanel tab="utleie" activeTab={activeTab} visited={mayShow("utleie")}>
          <LazyRentalTab />
        </StudioTabPanel>

        <StudioTabPanel tab="cms-papirkurv" activeTab={activeTab} visited={mayShow("cms-papirkurv")}>

          <LazyTrashTab studio={studio} showFeedback={showFeedback} />

        </StudioTabPanel>

        {/* Only for the owner of the demo (see utils/demoOwner.ts). The tab itself asks who is looking. */}

        <StudioTabPanel tab="demo-oppsett" activeTab={activeTab} visited={mayShow("demo-oppsett")}>

          <LazyDemoSetupTab showFeedback={showFeedback} />

        </StudioTabPanel>

          </>

        )}

      </main>

      <UnsavedChangesDialog
        open={pendingExit !== null}
        pageTitle={unsavedList.length === 1 ? unsavedList[0][1].title : undefined}
        what={exitWhat}
        onSave={saveAllAndExit}
        onDiscard={() => {
          const action = pendingExit;
          setPendingExit(null);
          action?.();
        }}
        onStay={() => setPendingExit(null)}
      />

    </div>

    </UnsavedChangesContext.Provider>

  );

}



export const AdminStudio: React.FC = () => (

  <StudioAppearanceProvider>

    <AdminStudioContent />

  </StudioAppearanceProvider>

);


