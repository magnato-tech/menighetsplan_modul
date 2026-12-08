import React, { Suspense, lazy, useEffect, useMemo } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { FirebaseDataProvider } from "./context/FirebaseDataContext";
import { CmsProvider, useCms } from "./context/CmsContext";
import { SITE_THEME_CLASS, getThemeCssVariables } from "./utils/themeUtils";
import { isAdminStudioPath, isInfoScreenPath, isLoginLinkPath, isMinSidePath, isPublicPath, isSignInPath, isUnsubscribePath } from "./utils/routes";
import { decidePublicEntry } from "./utils/surfaces";
import { MinSideUnavailablePage } from "./pages/MinSideUnavailablePage";
import { PreviewQueryPersist } from "./components/public/PreviewQueryPersist";
import { useSiteTraffic } from "./hooks/useSiteTraffic";
import { EmbeddedPreviewGuard } from "./components/public/EmbeddedPreviewGuard";
import { PreviewBridgeNotifier } from "./components/public/PreviewBridgeNotifier";
import { PreviewSelectBridge } from "./components/public/PreviewSelectBridge";
import { IframeInternalRouteBlock } from "./components/public/IframeInternalRouteBlock";
import { injectPageSeo } from "./utils/seoUtils";
import { seoForPath } from "./utils/siteSeo";
import { Header } from "./components/Header";
import { WriteErrorBanner } from "./components/WriteErrorBanner";
import { PublicNavbar } from "./components/public/PublicNavbar";
import { PublicFooter } from "./components/public/PublicFooter";
import { PublicHashScroll } from "./components/public/PublicHashScroll";
import { ChunkErrorBoundary } from "./components/ChunkErrorBoundary";
import { SessionGate } from "./components/SessionGate";
import { DemoFrame } from "./components/DemoStrip";
import { ConfirmProvider } from "./components/ConfirmProvider";

// Public pages stay static so they never suspend on first paint.
import { PublicHomePage } from "./pages/public/PublicHomePage";
import { PublicGroupsPage } from "./pages/public/PublicGroupsPage";
import { PublicStaticPage } from "./pages/public/PublicStaticPage";
import { PublicArticlePage } from "./pages/public/PublicArticlePage";
import { PublicSermonsPage } from "./pages/public/PublicSermonsPage";
import { PublicLeadershipPage } from "./pages/public/PublicLeadershipPage";
import { PublicEventPage } from "./pages/public/PublicEventPage";
import { useFirebase } from "./context/FirebaseDataContext";
import { useStoredMinSideTheme } from "./hooks/useMinSideTheme";
import { MIN_SIDE_THEME_ATTR } from "./utils/minSideTheme";
import { useMinSideModules } from "./hooks/useMinSideModules";
import { useGroupAccess } from "./hooks/useGroupAccess";
import { useMinSideOpenCount } from "./hooks/useMinSideOpenCount";
import { GROUP_LEADER_GUIDE_PATH, GroupLeaderGuidePage } from "./pages/myPage/GroupLeaderGuidePage";

const AdminStudio = lazy(() =>
  import("./pages/admin/AdminStudio").then((m) => ({ default: m.AdminStudio }))
);
const MyPage = lazy(() => import("./pages/MyPage").then((m) => ({ default: m.MyPage })));
const SemesterPlanPage = lazy(() => import("./pages/SemesterPlanPage").then((m) => ({ default: m.SemesterPlanPage })));
const MyMembershipPage = lazy(() =>
  import("./pages/myPage/MyMembershipPage").then((m) => ({ default: m.MyMembershipPage }))
);
const CongregationMembershipApplyPage = lazy(() =>
  import("./pages/myPage/membership/CongregationMembershipApplyPage").then((m) => ({
    default: m.CongregationMembershipApplyPage,
  }))
);
const DenominationAdultEnrollPage = lazy(() =>
  import("./pages/myPage/membership/DenominationAdultEnrollPage").then((m) => ({
    default: m.DenominationAdultEnrollPage,
  }))
);
const DenominationChildEnrollPage = lazy(() =>
  import("./pages/myPage/membership/DenominationChildEnrollPage").then((m) => ({
    default: m.DenominationChildEnrollPage,
  }))
);
const DenominationGToAPage = lazy(() =>
  import("./pages/myPage/membership/DenominationGToAPage").then((m) => ({ default: m.DenominationGToAPage }))
);
const TaskDetailPage = lazy(() =>
  import("./pages/TaskDetailPage").then((m) => ({ default: m.TaskDetailPage }))
);
const LeaderGroupDetailPage = lazy(() =>
  import("./pages/LeaderGroupDetailPage").then((m) => ({ default: m.LeaderGroupDetailPage }))
);
const LeaderGatheringDetailPage = lazy(() =>
  import("./pages/LeaderGatheringDetailPage").then((m) => ({ default: m.LeaderGatheringDetailPage }))
);
const LeaderPersonOverviewPage = lazy(() =>
  import("./pages/LeaderPersonOverviewPage").then((m) => ({ default: m.LeaderPersonOverviewPage }))
);
const GatheringRunSheetPage = lazy(() =>
  import("./pages/GatheringRunSheetPage").then((m) => ({ default: m.GatheringRunSheetPage }))
);
const HusfellesskapPage = lazy(() =>
  import("./pages/HusfellesskapPage").then((m) => ({ default: m.HusfellesskapPage }))
);
const SignInPage = lazy(() => import("./pages/SignInPage").then((m) => ({ default: m.SignInPage })));
const UnsubscribePage = lazy(() => import("./pages/UnsubscribePage").then((m) => ({ default: m.UnsubscribePage })));
const LoginLinkPage = lazy(() => import("./pages/LoginLinkPage").then((m) => ({ default: m.LoginLinkPage })));
const InfoScreenPage = lazy(() => import("./pages/InfoScreenPage"));
const GroupLeaderDemoPlayer = lazy(() =>
  import("./dev/GroupLeaderDemoPlayer").then((m) => ({ default: m.GroupLeaderDemoPlayer }))
);

function DevDemoMount() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const requested = params.get("demo") === "gruppeleder";
  if (requested) {
    sessionStorage.setItem("mp_demo_gruppeleder", "1");
  }
  const active = requested || sessionStorage.getItem("mp_demo_gruppeleder") === "1";
  if (!active) return null;
  return (
    <Suspense fallback={null}>
      <GroupLeaderDemoPlayer />
    </Suspense>
  );
}
function LazyRouteFallback() {
  return <p className="p-6 text-sm text-slate-500">Laster…</p>;
}

/**
 * Puts Min side in dark when the person has chosen it (see utils/minSideTheme.ts). The
 * attribute is on the page itself, and is taken off again when Min side is left. Renders nothing.
 */
function MinSideTheme() {
  const { stored: theme } = useStoredMinSideTheme();
  useEffect(() => {
    const page = document.documentElement;
    if (theme === "dark") page.setAttribute(MIN_SIDE_THEME_ATTR, "dark");
    else page.removeAttribute(MIN_SIDE_THEME_ATTR);
    return () => page.removeAttribute(MIN_SIDE_THEME_ATTR);
  }, [theme]);
  return null;
}

/** Counts an opening of Min side (see hooks/useMinSideOpenCount.ts). Renders nothing. */
function MinSideOpenCount() {
  useMinSideOpenCount();
  return null;
}

/**
 * The page of one group. Who may open it is the administrator's choice on «Moduler» (see utils/minSideModules.ts):
 * everyone in the group, only its leader and deputy, or nobody. Anyone else is sent to Min side.
 */
function GroupPageRoute({ children }: { children: (groupId: string) => React.ReactNode }) {
  const { groupId = "" } = useParams<{ groupId: string }>();
  const { getGroupById } = useFirebase();
  const { audience, mayOpen } = useGroupAccess();
  const group = getGroupById(groupId);
  if (audience === "ingen" || (group && !mayOpen(group))) return <Navigate to="/minside" replace />;
  return <>{children(groupId)}</>;
}

/** A house group's page: the house group view while Husfellesskap is on, else the group's page. */
function HusfellesskapGroupRoute() {
  const { groupId } = useParams<{ groupId: string }>();
  const { isOn } = useMinSideModules();
  if (isOn("husfellesskap")) {
    return <GroupPageRoute>{() => <HusfellesskapPage />}</GroupPageRoute>;
  }
  return <Navigate to={isOn("grupper") ? `/gruppe/${groupId}` : "/minside"} replace />;
}

/** The old address of a group's page. It now lives at /gruppe/:groupId, and the query (?tab=) comes along. */
function OldLeaderGroupRoute() {
  const { groupId } = useParams<{ groupId: string }>();
  const { search } = useLocation();
  const { isOn } = useMinSideModules();
  return <Navigate to={isOn("grupper") ? `/gruppe/${groupId}${search}` : "/minside"} replace />;
}

/**
 * When our website is off, public addresses go into the app: to Min side, or to admin when Min side is off.
 * Sign-in in front of them is SessionGate's job (see decidePublicEntry in utils/surfaces.ts).
 */
function PublicSurfaceGate({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { surfaces, surfacesState } = useCms();

  const entry = decidePublicEntry(surfaces, location.pathname);
  if (entry === "render") return <>{children}</>;
  if (surfacesState === "loading") return <LazyRouteFallback />;
  return <Navigate to={entry === "admin" ? "/admin" : "/minside"} replace />;
}

/**
 * Keeps the tab title, the description and the share card in step with the page being shown.
 * The server writes the same into the HTML it sends (server.ts), from the same rules.
 */
function useSiteSeo(pathname: string) {
  const { pages, news, media, settings } = useCms();
  const { gatherings } = useFirebase();

  useEffect(() => {
    const config = seoForPath(pathname, { pages, news, media, settings, gatherings });
    if (config) return injectPageSeo(config, media);
    document.title = settings.appName;
    return undefined;
  }, [pathname, pages, news, settings, media, gatherings]);
}

function AppContent() {
  const location = useLocation();
  const { settings, surfaces, surfacesState } = useCms();
  const { session, currentUser } = useFirebase();
  // Parts of Min side that an admin can switch off (see utils/minSideModules.ts). Off, their addresses go to Min side.
  const { isOn } = useMinSideModules();
  const { audience } = useGroupAccess();
  const themeVariables = useMemo(() => getThemeCssVariables(settings?.theme), [settings?.theme]);
  useSiteSeo(location.pathname);
  // Visits to the public website are counted, anonymously. Min side and admin are not counted.
  useSiteTraffic(location.pathname);

  const isAdminStudio = isAdminStudioPath(location.pathname);
  const isMinSideRoute = isMinSidePath(location.pathname);
  const inIframe = typeof window !== "undefined" && window.parent !== window;

  if (inIframe && !isPublicPath(location.pathname) && !isInfoScreenPath(location.pathname)) {
    return <IframeInternalRouteBlock />;
  }

  if (isSignInPath(location.pathname)) {
    return (
      <ChunkErrorBoundary>
        <Suspense fallback={<LazyRouteFallback />}>
          <SignInPage />
        </Suspense>
      </ChunkErrorBoundary>
    );
  }

  if (isInfoScreenPath(location.pathname)) {
    return (
      <div style={themeVariables}>
        <ChunkErrorBoundary>
          <Suspense fallback={<LazyRouteFallback />}>
            <InfoScreenPage />
          </Suspense>
        </ChunkErrorBoundary>
      </div>
    );
  }

  if (isUnsubscribePath(location.pathname)) {
    return (
      <ChunkErrorBoundary>
        <Suspense fallback={<LazyRouteFallback />}>
          <Routes>
            <Route path="/avmelding/:key" element={<UnsubscribePage />} />
            <Route path="*" element={<UnsubscribePage />} />
          </Routes>
        </Suspense>
      </ChunkErrorBoundary>
    );
  }

  // The link from an e-mail signs one in. Not behind sign-in: the token in the link is the proof.
  if (isLoginLinkPath(location.pathname)) {
    return (
      <ChunkErrorBoundary>
        <Suspense fallback={<LazyRouteFallback />}>
          <LoginLinkPage />
        </Suspense>
      </ChunkErrorBoundary>
    );
  }

  // The admin is for administrators, and Min side for everyone in the register. Nobody else gets past the gate.
  if (isAdminStudio) {
    return (
      <SessionGate requireAdmin>
        <ChunkErrorBoundary>
          <Suspense fallback={<LazyRouteFallback />}>
            <Routes>
              <Route path="/admin/*" element={<AdminStudio />} />
            </Routes>
          </Suspense>
        </ChunkErrorBoundary>
      </SessionGate>
    );
  }
  if (isMinSideRoute) {
    if (!surfaces.minSide && surfacesState === "ready") {
      if (session.status === "member" && currentUser.globalRole === "admin") {
        return <Navigate to="/admin" replace />;
      }
      return <MinSideUnavailablePage />;
    }
    if (!surfaces.minSide && surfacesState === "loading") {
      return <LazyRouteFallback />;
    }
    return (
      <SessionGate>
      <MinSideOpenCount />
      <MinSideTheme />
      {/* The website's theme colours (primary-*, accent-*), without its fonts and page background */}
      <div style={themeVariables} className="minside-page min-h-[calc(100vh-var(--demo-strip,0px))] flex flex-col bg-slate-100 text-slate-800">
        <Header />
        <main className="flex-1 sm:pb-12">
          <ChunkErrorBoundary>
            <Suspense fallback={<LazyRouteFallback />}>
              <Routes>
                <Route path="/minside" element={<MyPage />} />
                <Route path="/minside/medlemskap" element={<MyMembershipPage />} />
                <Route path={GROUP_LEADER_GUIDE_PATH} element={<GroupLeaderGuidePage />} />
                <Route path="/minside/medlemskap/soknad-menighet" element={<CongregationMembershipApplyPage />} />
                <Route path="/minside/medlemskap/innmelding-kirkesamfunn" element={<DenominationAdultEnrollPage />} />
                <Route path="/minside/medlemskap/innmelding-kirkesamfunn/barn" element={<DenominationChildEnrollPage />} />
                <Route path="/minside/medlemskap/bekreft-voksen" element={<DenominationGToAPage />} />
                <Route path="/minside/semesterplan/:planId" element={isOn("semesterplan") ? <SemesterPlanPage /> : <Navigate to="/minside" replace />} />
                {/* The old Gruppeleder page is gone: its addresses go on to the groups on Min side */}
                <Route path="/leder" element={<Navigate to={isOn("grupper") ? "/minside?view=grupper" : "/minside"} replace />} />
                <Route path="/leder/gruppe/:groupId" element={<OldLeaderGroupRoute />} />
                <Route path="/leder/samling/:gatheringId" element={<LeaderGatheringDetailPage />} />
                <Route path="/leder/personoversikt" element={<LeaderPersonOverviewPage />} />
                <Route path="/oppgave/:taskId" element={isOn("tjeneste") ? <TaskDetailPage /> : <Navigate to="/minside" replace />} />
                <Route path="/gruppe/:groupId" element={<GroupPageRoute>{() => <LeaderGroupDetailPage />}</GroupPageRoute>} />
                <Route path="/samling/:gatheringId" element={<GatheringRunSheetPage />} />
                {/* Without a group, the house groups are in the groups tab */}
                <Route
                  path="/husfellesskap"
                  element={isOn("husfellesskap") && audience === "alle" ? <HusfellesskapPage /> : <Navigate to="/minside?view=grupper" replace />}
                />
                <Route path="/husfellesskap/:groupId" element={<HusfellesskapGroupRoute />} />
                {/* The address stays in Min side: the messages it used to show are in the groups */}
                <Route path="/meldinger" element={<Navigate to="/minside" replace />} />
                <Route path="*" element={<Navigate to="/minside" replace />} />
              </Routes>
            </Suspense>
          </ChunkErrorBoundary>
        </main>
        <footer className="hidden sm:block py-6 border-t border-slate-200/60 bg-white/70 text-center text-xs text-slate-500">
          <div className="max-w-md sm:max-w-2xl lg:max-w-6xl mx-auto px-4 space-y-1">
            <p className="font-semibold text-slate-700">Menighetsplan Min Side</p>
            <p className="text-[11px] text-slate-400">
              Planlegging, gudstjenestelister og frivilligtjeneste
            </p>
          </div>
        </footer>
      </div>
      </SessionGate>
    );
  }

  return (
    <PublicSurfaceGate>
    <div style={themeVariables} className={`${SITE_THEME_CLASS} min-h-[calc(100vh-var(--demo-strip,0px))] flex flex-col bg-page text-stone-900`}>
      <PreviewQueryPersist />
      <EmbeddedPreviewGuard />
      <PreviewBridgeNotifier />
      <PreviewSelectBridge />
      <PublicHashScroll />
      <PublicNavbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<PublicHomePage />} />
          <Route path="/kalender" element={<Navigate to="/hva-skjer" replace />} />
          <Route path="/taler" element={<PublicSermonsPage />} />
          <Route path="/fellesskap" element={<PublicGroupsPage />} />
          <Route path="/grupper" element={<PublicGroupsPage />} />
          <Route path="/om-oss" element={<PublicStaticPage forcedSlug="om-oss" />} />
          <Route
            path="/stab"
            element={<PublicStaticPage forcedSlug="stab" fallbackComponent={<PublicLeadershipPage />} />}
          />
          <Route
            path="/lederskap"
            element={<PublicStaticPage forcedSlug="lederskap" fallbackComponent={<PublicLeadershipPage />} />}
          />
          <Route path="/kontakt" element={<PublicStaticPage forcedSlug="kontakt" />} />
          <Route path="/side/:slug" element={<PublicStaticPage />} />
          <Route path="/:slug" element={<PublicStaticPage />} />
          <Route path="/artikkel/:id" element={<PublicArticlePage />} />
          <Route path="/arrangement/:id" element={<PublicEventPage />} />
          <Route path="/nettside" element={<Navigate to="/" replace />} />
          <Route path="/nettside/:slug" element={<PublicStaticPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <PublicFooter />
    </div>
    </PublicSurfaceGate>
  );
}

/**
 * The website's content. The pages that are not published are asked for only behind sign-in, by
 * someone who is in the register: a closed database gives them to nobody else, and a question it
 * has turned away is not asked again.
 */
function WebsiteContent({ onPublicPath, children }: { onPublicPath: boolean; children: React.ReactNode }) {
  const { session, currentUser } = useFirebase();
  // Who saves a page or article is the person logged in; nobody (no id) when no one is
  return (
    <CmsProvider publicPagesOnly={onPublicPath || session.status !== "member"} editorId={currentUser.id || undefined}>
      {children}
    </CmsProvider>
  );
}

function DataProviders({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const internal = isAdminStudioPath(pathname) || isMinSidePath(pathname);

  return (
    <FirebaseDataProvider internal={internal}>
      <WebsiteContent onPublicPath={isPublicPath(pathname)}>{children}</WebsiteContent>
    </FirebaseDataProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      {/* The questions the app asks before it deletes or sends (see components/ConfirmProvider.tsx) */}
      <ConfirmProvider>
        <DataProviders>
          {/* In the demo installation a strip stands above everything. Elsewhere this adds nothing. */}
          <DemoFrame>
            <AppContent />
          </DemoFrame>
          <WriteErrorBanner />
          <DevDemoMount />
        </DataProviders>
      </ConfirmProvider>
    </BrowserRouter>
  );
}
