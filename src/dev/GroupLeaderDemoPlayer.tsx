import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useFirebase } from "../context/FirebaseDataContext";
import { DEMO } from "../demo";
import type { Gathering, Group, Person, Task } from "../types";
import { demoDoors } from "../utils/demoDoor";
import { leadsGroup } from "../utils/groups";
import { upcomingProgramme } from "../utils/worshipPlan";
import { isWorshipService } from "../utils/gatherings";

export const DEMO_SESSION_KEY = "mp_demo_gruppeleder";
const STEP_STORAGE_KEY = "mp_demo_step";
const TOTAL_SECTIONS = 9;
const SPOTLIGHT_DURATION_MS = 3000;

interface DemoSection {
  step: number;
  shortTitle: string;
  title: string;
  sentence: string;
  callout: string;
}

const SECTIONS: readonly DemoSection[] = [
  {
    step: 1,
    shortTitle: "Oppgaver",
    title: "Forsiden – Mine oppgaver",
    sentence: "Som gruppeleder starter du på Mine oppgaver, med forespørsler, forfall og det du selv skal gjøre framover.",
    callout: "Dine kommende oppgaver",
  },
  {
    step: 2,
    shortTitle: "Oversikt",
    title: "Program – Oversikt",
    sentence: "Gudstjenestene og de andre arrangementene for menigheten starter sammenslått i én rolig oversikt før du åpner det du vil se.",
    callout: "Programmet framover",
  },
  {
    step: 3,
    shortTitle: "Kjøreplan",
    title: "Program – Kjøreplan",
    sentence: "Arrangementet åpner rett på kjøreplanen i samme vindu – og du kan skrive ut eller lagre PDF derfra.",
    callout: "Kjøreplan rett i vinduet",
  },
  {
    step: 4,
    shortTitle: "Bemanning",
    title: "Program – Bemanning & vikar",
    sentence: "Under Bemanning ser du hele oppsettet. Dine egne grupper redigeres direkte med hurtigsøk (også vikar utenfor gruppen).",
    callout: "Rediger dine grupper direkte",
  },
  {
    step: 5,
    shortTitle: "Grupper",
    title: "Mine grupper – Gruppe & deltakere",
    sentence: "I grupperommet har du full oversikt over alle deltakerne i gruppen din og ledige oppgaver.",
    callout: "Deltakere i gruppen",
  },
  {
    step: 6,
    shortTitle: "Semester",
    title: "Semesteroversikt – Mangler / Venter / Alle",
    sentence: "Bruk filtrene Mangler, Venter og Alle for å styre hele semesterplanen fra én samlet liste.",
    callout: "Filtre for semesterplanen",
  },
  {
    step: 7,
    shortTitle: "Nedtrekk",
    title: "Nedtrekksliste – Tildel, Spør og Vikar",
    sentence: "Klikk + på en oppgave for å åpne nedtrekkslisten: egne gruppemedlemmer står øverst, og søk finner vikarer i hele menigheten.",
    callout: "Søk og sett inn folk",
  },
  {
    step: 8,
    shortTitle: "Foreslå",
    title: "Foreslå ny fast deltaker",
    sentence: "Når noen skal inn som fast medlem i gruppen, sender du et forslag til administrator for godkjenning.",
    callout: "Foreslå nytt medlem",
  },
  {
    step: 9,
    shortTitle: "Personer",
    title: "Personoversikt – Kun egen gruppe",
    sentence: "Til slutt: i Personoversikt ser du belastningen per person gjennom hele semesteret – avgrenset til dine egne grupper.",
    callout: "Semesterplan per person",
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function isVisibleEl(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  return el.offsetParent !== null && !el.hidden;
}

function readStoredStep(): number {
  if (typeof window === "undefined") return 0;
  const raw = Number(sessionStorage.getItem(STEP_STORAGE_KEY));
  if (Number.isInteger(raw) && raw >= 0 && raw <= TOTAL_SECTIONS + 1) return raw;
  return 0;
}

function saveStoredStep(step: number) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(STEP_STORAGE_KEY, String(step));
}

function setNativeInputValue(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function clickTabByText(text: string): boolean {
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('button[role="tab"]'));
  const target = tabs.find((el) => isVisibleEl(el) && el.textContent?.includes(text));
  if (!target) return false;
  target.click();
  return true;
}

function resolveLeaderContext(fb: {
  session: { status: string };
  currentUser: Person;
  groups: Group[];
  allPersons: Person[];
}): { leader: Person | undefined; ledGroup: Group | undefined } {
  const pickPrimaryGroupFor = (personId: string): Group | undefined =>
    fb.groups.find((g) => (g.category ?? "tjenestegruppe") === "tjenestegruppe" && leadsGroup(g, personId)) ??
    fb.groups.find((g) => leadsGroup(g, personId));

  if (fb.session.status === "member" && fb.groups.some((g) => leadsGroup(g, fb.currentUser.id))) {
    return {
      leader: fb.currentUser,
      ledGroup: pickPrimaryGroupFor(fb.currentUser.id),
    };
  }

  const demoLeader = demoDoors(fb.allPersons, fb.groups).find((d) => d.way === "tjenestegruppeleder")?.person;
  if (demoLeader) {
    return {
      leader: demoLeader,
      ledGroup: pickPrimaryGroupFor(demoLeader.id),
    };
  }

  const fallbackGroup =
    fb.groups.find((g) => (g.category ?? "tjenestegruppe") === "tjenestegruppe" && g.leaderIds.length > 0) ??
    fb.groups.find((g) => g.leaderIds.length > 0);
  const fallbackLeader = fallbackGroup
    ? fb.allPersons.find((p) => leadsGroup(fallbackGroup, p.id))
    : undefined;
  return { leader: fallbackLeader, ledGroup: fallbackGroup };
}

function pickDemoWorshipService(
  gatherings: readonly Gathering[],
  tasks: readonly Task[],
  ledGroupIds: ReadonlySet<string>
): Gathering | undefined {
  const worshipList = upcomingProgramme(gatherings, Date.now(), Number.MAX_SAFE_INTEGER).filter(isWorshipService).slice(0, 6);
  const hasProgram = (g: Gathering) => (g.programSchedule?.length ?? 0) > 0;
  const hasLedTask = (g: Gathering) =>
    tasks.some((t) => t.gatheringId === g.id && t.status !== "cancelled" && t.groupId && ledGroupIds.has(t.groupId));
  const hasAnyTask = (g: Gathering) =>
    tasks.some((t) => t.gatheringId === g.id && t.status !== "cancelled");

  return (
    worshipList.find((g) => hasProgram(g) && hasLedTask(g)) ??
    worshipList.find((g) => hasProgram(g) && hasAnyTask(g)) ??
    worshipList.find((g) => hasProgram(g)) ??
    worshipList.find((g) => hasLedTask(g)) ??
    worshipList[0]
  );
}

export const GroupLeaderDemoPlayer: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const firebase = useFirebase();
  const firebaseRef = useRef(firebase);
  firebaseRef.current = firebase;
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const pathRef = useRef(location.pathname);
  pathRef.current = location.pathname;

  const [step, setStep] = useState<number>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("autoplay") === "1") return 1;
    return readStoredStep();
  });
  const [hidden, setHidden] = useState(false);
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);
  const [spotlightVisible, setSpotlightVisible] = useState(false);
  const [activeCallout, setActiveCallout] = useState("");

  const spotlightTargetRef = useRef<HTMLElement | null>(null);
  const spotlightTimerRef = useRef<number | null>(null);
  const setupSeqRef = useRef(0);
  const prevDemoParamRef = useRef(new URLSearchParams(location.search).get("demo") === "gruppeleder");

  const clearSpotlight = useCallback(() => {
    if (spotlightTimerRef.current !== null) {
      window.clearTimeout(spotlightTimerRef.current);
      spotlightTimerRef.current = null;
    }
    spotlightTargetRef.current = null;
    setSpotlightVisible(false);
    setSpotlightRect(null);
    setActiveCallout("");
  }, []);

  const syncSpotlightRect = useCallback(() => {
    const el = spotlightTargetRef.current;
    if (!el || !el.isConnected || !isVisibleEl(el)) {
      setSpotlightRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      setSpotlightRect(null);
      return;
    }
    setSpotlightRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, []);

  const showSpotlightOn = useCallback(
    (el: HTMLElement | null, callout: string) => {
      clearSpotlight();
      if (!el || !isVisibleEl(el)) return;
      spotlightTargetRef.current = el;
      setActiveCallout(callout);
      setSpotlightVisible(true);
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      syncSpotlightRect();
      spotlightTimerRef.current = window.setTimeout(() => {
        spotlightTargetRef.current = null;
        setSpotlightVisible(false);
        setSpotlightRect(null);
      }, SPOTLIGHT_DURATION_MS);
    },
    [clearSpotlight, syncSpotlightRect]
  );

  useEffect(() => {
    if (!spotlightVisible) return;
    let rafId = 0;
    const tick = () => {
      syncSpotlightRect();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    window.addEventListener("scroll", syncSpotlightRect, true);
    window.addEventListener("resize", syncSpotlightRect);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", syncSpotlightRect, true);
      window.removeEventListener("resize", syncSpotlightRect);
    };
  }, [spotlightVisible, syncSpotlightRect]);

  const goToStep = useCallback(
    (nextStep: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_SECTIONS + 1, nextStep));
      setHidden(false);
      clearSpotlight();
      saveStoredStep(clamped);
      setStep(clamped);
    },
    [clearSpotlight]
  );

  // Cleanly open welcome card when a link explicitly navigates to ?demo=gruppeleder
  useEffect(() => {
    const hasDemoParam = new URLSearchParams(location.search).get("demo") === "gruppeleder";
    const justRequested = hasDemoParam && !prevDemoParamRef.current;
    prevDemoParamRef.current = hasDemoParam;
    if (justRequested && (hidden || step === TOTAL_SECTIONS + 1)) {
      clearSpotlight();
      saveStoredStep(0);
      setStep(0);
      setHidden(false);
    }
  }, [location.search, hidden, step, clearSpotlight]);

  useEffect(() => {
    if (step < 1 || step > TOTAL_SECTIONS || hidden) {
      clearSpotlight();
      return;
    }

    const mySeq = ++setupSeqRef.current;
    const section = SECTIONS[step - 1];

    const sleepTick = (ms = 90) => new Promise<void>((r) => window.setTimeout(r, ms));
    const isStale = () => setupSeqRef.current !== mySeq;

    const pollForVisible = async (
      finder: string | (() => Element | null),
      maxMs = 4500
    ): Promise<HTMLElement | null> => {
      const deadline = Date.now() + maxMs;
      while (Date.now() < deadline) {
        if (isStale()) return null;
        const candidate = typeof finder === "string" ? document.querySelector(finder) : finder();
        if (isVisibleEl(candidate)) return candidate;
        await sleepTick(90);
      }
      return null;
    };

    const ensureLeaderSignedIn = async (): Promise<{ leaderId?: string; ledGroup?: Group }> => {
      const fb = firebaseRef.current;
      const { leader, ledGroup } = resolveLeaderContext(fb);
      if (fb.session.status === "member" && fb.groups.some((g) => leadsGroup(g, fb.currentUser.id))) {
        return { leaderId: fb.currentUser.id, ledGroup };
      }
      if (leader && fb.standInAs) {
        fb.standInAs(leader.id);
        await sleepTick(160);
      }
      return { leaderId: leader?.id, ledGroup };
    };

    const prepareSection = async () => {
      const { leaderId, ledGroup } = await ensureLeaderSignedIn();
      if (isStale()) return;
      const fb = firebaseRef.current;
      const ledGroupIds = new Set(
        leaderId ? fb.groups.filter((g) => leadsGroup(g, leaderId)).map((g) => g.id) : []
      );

      if (step === 1) {
        if (pathRef.current !== "/minside") navigateRef.current("/minside");
        const tab = await pollForVisible(() => {
          const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('button[role="tab"]'));
          return tabs.find((el) => isVisibleEl(el) && el.textContent?.includes("Mine oppgaver")) ?? null;
        });
        if (isStale()) return;
        tab?.click();
        const target =
          (await pollForVisible("#section-mine-oppgaver", 2200)) ??
          (await pollForVisible("#my-page-heading", 1200));
        if (!isStale()) showSpotlightOn(target, section.callout);
        return;
      }

      if (step === 2 || step === 3 || step === 4) {
        if (pathRef.current !== "/minside") navigateRef.current("/minside");
        await pollForVisible(() => {
          const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('button[role="tab"]'));
          return tabs.find((el) => isVisibleEl(el) && el.textContent?.includes("Program")) ?? null;
        });
        if (isStale()) return;
        clickTabByText("Program");

        const listEl = await pollForVisible("#worship-plan-list");
        if (isStale()) return;

        if (step === 2) {
          listEl?.querySelectorAll<HTMLButtonElement>('button[aria-expanded="true"]').forEach((btn) => btn.click());
          await sleepTick(120);
          if (!isStale()) showSpotlightOn(listEl, section.callout);
          return;
        }

        const chosenService = pickDemoWorshipService(fb.gatherings, fb.tasks, ledGroupIds);
        const chosenSelector = chosenService
          ? `button[aria-controls="gudstjeneste-${chosenService.id}"]`
          : 'button[aria-controls^="gudstjeneste-"]';
        const serviceBtn =
          (await pollForVisible(chosenSelector, 2000)) ??
          (await pollForVisible('button[aria-controls^="gudstjeneste-"]', 1500));
        if (isStale()) return;
        listEl?.querySelectorAll<HTMLButtonElement>('button[aria-expanded="true"]').forEach((btn) => {
          if (btn !== serviceBtn) btn.click();
        });
        if (serviceBtn && serviceBtn.getAttribute("aria-expanded") !== "true") {
          serviceBtn.click();
          await sleepTick(120);
        }

        const serviceIdAttr = serviceBtn?.getAttribute("aria-controls")?.replace(/^gudstjeneste-/, "");
        const kjoreplanSelector = serviceIdAttr ? `#inline-kjoreplan-${serviceIdAttr}` : '[id^="inline-kjoreplan-"]';
        const staffingSelector = serviceIdAttr ? `#inline-staffing-${serviceIdAttr}` : '[id^="inline-staffing-"]';

        if (step === 3) {
          const kjoreplanBtn = await pollForVisible("#btn-worship-view-kjoreplan", 2500);
          if (isStale()) return;
          kjoreplanBtn?.click();
          const kjoreplanEl = await pollForVisible(kjoreplanSelector, 2500);
          if (!isStale()) showSpotlightOn(kjoreplanEl, section.callout);
          return;
        }

        const bemanningBtn = await pollForVisible("#btn-worship-view-bemanning", 2500);
        if (isStale()) return;
        bemanningBtn?.click();
        const staffingEl = await pollForVisible(staffingSelector, 2500);
        if (!isStale()) showSpotlightOn(staffingEl, section.callout);
        return;
      }

      if (step === 5 || step === 6 || step === 7 || step === 8) {
        const targetGroupPath = ledGroup ? `/gruppe/${ledGroup.id}` : "/minside?view=grupper";
        if (pathRef.current !== targetGroupPath) {
          navigateRef.current(targetGroupPath);
        }
        await pollForVisible(() => {
          const el =
            document.querySelector("#tab-btn-group-aktiviteter") ??
            document.querySelector("#btn-group-filter-mangler") ??
            document.querySelector("#section-group-members");
          return isVisibleEl(el) ? el : null;
        });
        if (isStale()) return;

        if (step === 5 || step === 8) {
          const membersTab = document.querySelector<HTMLButtonElement>("#tab-btn-group-medlemmer");
          if (isVisibleEl(membersTab)) {
            membersTab.click();
            await sleepTick(140);
          }
          if (step === 5) {
            const membersEl = await pollForVisible("#section-group-members", 2500);
            if (!isStale()) showSpotlightOn(membersEl, section.callout);
            return;
          }
          const proposeInput = await pollForVisible("#input-propose-member", 2500);
          if (!isStale()) showSpotlightOn(proposeInput, section.callout);
          return;
        }

        const aktTab = document.querySelector<HTMLButtonElement>("#tab-btn-group-aktiviteter");
        if (isVisibleEl(aktTab)) {
          aktTab.click();
          await sleepTick(140);
        }

        const manglerBtn = await pollForVisible("#btn-group-filter-mangler", 2500);
        if (isStale()) return;
        if (step === 6) {
          manglerBtn?.click();
          const barEl = manglerBtn?.parentElement ?? manglerBtn;
          if (!isStale()) showSpotlightOn(barEl, section.callout);
          return;
        }

        // Step 7: open quick-assign picker on first visible task
        let openInput = document.querySelector<HTMLElement>('[id^="input-quick-assign-"]');
        if (!isVisibleEl(openInput)) {
          let plusBtn = await pollForVisible('[id^="btn-quick-assign-"]', 1200);
          if (!plusBtn && !isStale()) {
            const toggleBtn = document.querySelector<HTMLElement>('[id^="btn-toggle-tasks-"]');
            if (isVisibleEl(toggleBtn)) toggleBtn.click();
            plusBtn = await pollForVisible('[id^="btn-quick-assign-"]', 1500);
          }
          if (isStale()) return;
          plusBtn?.click();
          openInput = await pollForVisible('[id^="input-quick-assign-"]', 2000);
        }
        if (isStale()) return;
        const pickerCard = (openInput?.closest('[role="listbox"]') as HTMLElement | null) ?? openInput;
        showSpotlightOn(pickerCard, section.callout);
        return;
      }

      if (step === 9) {
        if (pathRef.current !== "/leder/personoversikt") {
          navigateRef.current("/leder/personoversikt");
        }
        const overviewEl =
          (await pollForVisible('[aria-label^="Oppgaveplan for "]', 3500)) ??
          (await pollForVisible("#nav-tab-leader-person-overview", 1200));
        if (!isStale()) showSpotlightOn(overviewEl, section.callout);
      }
    };

    void prepareSection();

    return () => {
      setupSeqRef.current += 1;
      clearSpotlight();
    };
  }, [step, hidden, clearSpotlight, showSpotlightOn]);

  // ArrowRight hotkey outside form controls
  useEffect(() => {
    if (hidden || step < 1 || step > TOTAL_SECTIONS) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goToStep(step + 1);
      } else if (e.key === "ArrowLeft" && step > 1) {
        e.preventDefault();
        goToStep(step - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hidden, step, goToStep]);

  const { leader: resolvedLeader, ledGroup: resolvedLedGroup } = resolveLeaderContext(firebase);

  const triggerSubstitutePreview = () => {
    const { gatherings, tasks, groups, allPersons, congregationNames } = firebaseRef.current;
    const leaderId = resolvedLeader?.id ?? firebaseRef.current.currentUser.id;
    const ledGroupIds = new Set(groups.filter((g) => leadsGroup(g, leaderId)).map((g) => g.id));
    const service = pickDemoWorshipService(gatherings, tasks, ledGroupIds);
    const targetTask = service
      ? tasks.find(
          (t) => t.gatheringId === service.id && t.status !== "cancelled" && resolvedLedGroup && t.groupId === resolvedLedGroup.id
        ) ??
        tasks.find((t) => t.gatheringId === service.id && t.status !== "cancelled" && t.groupId && ledGroupIds.has(t.groupId))
      : undefined;

    const input =
      (targetTask && document.querySelector<HTMLInputElement>(`#input-staffing-person-${targetTask.id}`)) ??
      document.querySelector<HTMLInputElement>('[id^="input-staffing-person-"]');
    if (!input) return;

    const taskGroup = targetTask ? groups.find((g) => g.id === targetTask.groupId) : undefined;
    const groupIds = new Set(
      taskGroup ? [...taskGroup.memberIds, ...taskGroup.leaderIds, ...(taskGroup.deputyLeaderIds ?? [])] : []
    );
    const pool =
      congregationNames && congregationNames.length > 0
        ? congregationNames.map((c) => ({ id: c.personId, name: c.name }))
        : allPersons;
    const substitute = pool.find((p) => !groupIds.has(p.id) && p.name.trim() !== "") ?? pool[0];
    input.focus();
    if (substitute) setNativeInputValue(input, substitute.name);
  };

  const triggerProposalPreview = () => {
    const input = document.querySelector<HTMLInputElement>("#input-propose-member");
    if (!input) return;
    input.focus();
    setNativeInputValue(input, "Trine Solbakken");
  };

  const handleClose = () => {
    clearSpotlight();
    setupSeqRef.current += 1;
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    sessionStorage.removeItem(STEP_STORAGE_KEY);
    sessionStorage.removeItem("mp_demo_fast");
    sessionStorage.removeItem("mp_demo_record");
    setHidden(true);
    setStep(0);
    const next = new URLSearchParams(location.search);
    next.delete("demo");
    next.delete("fast");
    next.delete("autoplay");
    next.delete("record");
    const q = next.toString();
    navigateRef.current(q ? `${location.pathname}?${q}` : location.pathname, { replace: true });
  };

  const cardStyle: React.CSSProperties = {
    position: "fixed",
    bottom: "20px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: 99999,
    width: "min(680px, calc(100vw - 24px))",
    background: "rgba(15, 23, 42, 0.96)",
    color: "#f8fafc",
    border: "2px solid #10b981",
    borderRadius: "18px",
    padding: "18px 22px",
    boxShadow: "0 24px 48px rgba(0, 0, 0, 0.45)",
    backdropFilter: "blur(8px)",
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  };

  const primaryBtnStyle: React.CSSProperties = {
    background: "#10b981",
    color: "#022c22",
    border: "none",
    borderRadius: "12px",
    padding: "11px 22px",
    fontSize: "15px",
    fontWeight: 800,
    cursor: "pointer",
  };

  const secondaryBtnStyle: React.CSSProperties = {
    background: "rgba(255,255,255,0.1)",
    color: "#f8fafc",
    border: "1px solid rgba(255,255,255,0.22)",
    borderRadius: "10px",
    padding: "8px 13px",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
  };

  // In real congregations, keep the walkthrough hidden until sign-in completes
  if (!firebase.standInAs && firebase.session.status !== "member") {
    return null;
  }

  if (hidden) {
    return (
      <button
        type="button"
        id="btn-demo-reopen"
        onClick={() => {
          setHidden(false);
          goToStep(0);
        }}
        style={{
          position: "fixed",
          bottom: "20px",
          right: "20px",
          zIndex: 99999,
          ...primaryBtnStyle,
          boxShadow: "0 12px 32px rgba(0,0,0,0.3)",
        }}
      >
        Start gruppeleder-demo
      </button>
    );
  }

  const activeSection = step >= 1 && step <= TOTAL_SECTIONS ? SECTIONS[step - 1] : null;
  const showSpotlight = Boolean(activeSection) && spotlightVisible && Boolean(spotlightRect);
  const viewportH = typeof window !== "undefined" ? window.innerHeight : 800;
  const viewportW = typeof window !== "undefined" ? window.innerWidth : 1280;
  const targetIsLow =
    showSpotlight && spotlightRect ? spotlightRect.top + spotlightRect.height / 2 > viewportH * 0.56 : false;
  const calloutAbove = spotlightRect ? spotlightRect.top > 84 : true;
  const calloutLeft = spotlightRect ? Math.max(12, Math.min(viewportW - 290, spotlightRect.left)) : 16;

  return (
    <>
      {showSpotlight && spotlightRect && (
        <div
          id="demo-spotlight"
          aria-hidden="true"
          style={{
            position: "fixed",
            top: `${Math.max(4, spotlightRect.top - 6)}px`,
            left: `${Math.max(4, spotlightRect.left - 6)}px`,
            width: `${spotlightRect.width + 12}px`,
            height: `${spotlightRect.height + 12}px`,
            border: "3px solid #f59e0b",
            borderRadius: "12px",
            boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.42), 0 0 24px rgba(245, 158, 11, 0.65)",
            pointerEvents: "none",
            zIndex: 99990,
            transition: "all 0.2s ease",
          }}
        />
      )}

      {showSpotlight && spotlightRect && activeCallout && (
        <div
          id="demo-callout"
          aria-hidden="true"
          style={{
            position: "fixed",
            left: `${calloutLeft}px`,
            ...(calloutAbove
              ? { top: `${Math.max(12, spotlightRect.top - 48)}px` }
              : { top: `${Math.min(viewportH - 54, spotlightRect.top + spotlightRect.height + 14)}px` }),
            zIndex: 99995,
            pointerEvents: "none",
            background: "#f59e0b",
            color: "#1e293b",
            padding: "6px 12px",
            borderRadius: "999px",
            fontSize: "13px",
            fontWeight: 800,
            boxShadow: "0 10px 24px rgba(0, 0, 0, 0.35)",
            whiteSpace: "nowrap",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          {calloutAbove ? `▼ ${activeCallout}` : `▲ ${activeCallout}`}
        </div>
      )}

      {step === 0 && (
        <div id="demo-welcome-card" role="dialog" aria-label="Interaktiv opplæringsdemo for gruppeledere" style={cardStyle}>
          <span
            style={{
              display: "block",
              fontSize: "11px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#34d399",
              marginBottom: "6px",
            }}
          >
            INTERAKTIV OMVISNING • GRUPPELEDER{resolvedLeader ? ` (${resolvedLeader.name.toUpperCase()})` : ""}
          </span>
          <h2 style={{ margin: "0 0 8px 0", fontSize: "18px", fontWeight: 800, color: "#ffffff" }}>
            Slik planlegger du semesteret som gruppeleder
          </h2>
          <p style={{ margin: "0 0 16px 0", fontSize: "14px", lineHeight: 1.5, color: "#cbd5e1" }}>
            9 korte seksjoner der du selv styrer farten med <strong>Neste →</strong>, eller hopper rett dit du vil se.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
            <button
              type="button"
              id="btn-demo-start-sections"
              style={{ ...primaryBtnStyle, padding: "13px 22px", fontSize: "16px" }}
              onClick={() => goToStep(1)}
            >
              Start fra Seksjon 1
            </button>
            <button
              type="button"
              id="btn-demo-jump-groups"
              style={secondaryBtnStyle}
              onClick={() => goToStep(5)}
            >
              Hopp rett til Seksjon 5 (Mine grupper)
            </button>
            <button type="button" id="btn-demo-close" style={secondaryBtnStyle} onClick={handleClose}>
              Lukk
            </button>
          </div>
        </div>
      )}

      {activeSection && (
        <div
          id="demo-subtitle-bar"
          role="region"
          aria-label={`Seksjon ${activeSection.step} av ${TOTAL_SECTIONS}`}
          style={{
            position: "fixed",
            left: "50%",
            transform: "translateX(-50%)",
            ...(targetIsLow ? { top: "14px" } : { bottom: "16px" }),
            zIndex: 99998,
            width: "min(720px, calc(100vw - 24px))",
            background: "rgba(15, 23, 42, 0.96)",
            color: "#f8fafc",
            border: "2px solid #f59e0b",
            borderRadius: "16px",
            padding: "12px 16px",
            boxShadow: "0 20px 44px rgba(0, 0, 0, 0.45)",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "8px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px" }}>
              {SECTIONS.map((s) => {
                const isCurrent = s.step === step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    id={`btn-demo-step-${s.step}`}
                    title={`${s.step}. ${s.title}`}
                    onClick={() => goToStep(s.step)}
                    style={{
                      padding: "3px 8px",
                      borderRadius: "999px",
                      fontSize: "11px",
                      fontWeight: 800,
                      border: isCurrent ? "1px solid #f59e0b" : "1px solid rgba(255,255,255,0.18)",
                      background: isCurrent ? "#f59e0b" : "rgba(255,255,255,0.08)",
                      color: isCurrent ? "#1e293b" : "#cbd5e1",
                      cursor: "pointer",
                    }}
                  >
                    {s.step}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              id="btn-demo-close"
              onClick={handleClose}
              style={{ ...secondaryBtnStyle, padding: "4px 10px", fontSize: "11px" }}
            >
              Lukk
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div style={{ minWidth: "220px", flex: 1 }}>
              <span style={{ display: "block", fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#fbbf24", marginBottom: "3px" }}>
                SEKSJON {activeSection.step} AV {TOTAL_SECTIONS} • {activeSection.title}
              </span>
              <p style={{ margin: 0, fontSize: "14.5px", lineHeight: 1.45, fontWeight: 600, color: "#ffffff" }}>
                {activeSection.sentence}
              </p>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", flexShrink: 0 }}>
              {step === 4 && (
                <button
                  type="button"
                  id="btn-demo-preview-sub"
                  onClick={triggerSubstitutePreview}
                  style={{ ...secondaryBtnStyle, borderColor: "rgba(251, 191, 36, 0.6)", color: "#fde68a" }}
                >
                  Vis vikar-søk
                </button>
              )}
              {(Boolean(DEMO) || import.meta.env.DEV) && step === 8 && (
                <button
                  type="button"
                  id="btn-demo-preview-proposal"
                  onClick={triggerProposalPreview}
                  style={{ ...secondaryBtnStyle, borderColor: "rgba(251, 191, 36, 0.6)", color: "#fde68a" }}
                >
                  Fyll inn eksempel
                </button>
              )}
              {step > 1 && (
                <button
                  type="button"
                  id="btn-demo-subtitle-prev"
                  onClick={() => goToStep(step - 1)}
                  style={secondaryBtnStyle}
                >
                  ← Forrige
                </button>
              )}
              <button
                type="button"
                id="btn-demo-subtitle-next"
                onClick={() => goToStep(step + 1)}
                style={{
                  ...primaryBtnStyle,
                  padding: "11px 22px",
                  fontSize: "16px",
                  boxShadow: "0 6px 20px rgba(16,185,129,0.4)",
                }}
              >
                {step === TOTAL_SECTIONS ? "Fullfør ✓" : "Neste →"}
              </button>
            </div>
          </div>
        </div>
      )}

      {step === TOTAL_SECTIONS + 1 && (
        <div id="demo-complete-card" role="dialog" aria-label="Demo fullført" style={cardStyle}>
          <span
            style={{
              display: "block",
              fontSize: "11px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#34d399",
              marginBottom: "6px",
            }}
          >
            OMVISNING FULLFØRT
          </span>
          <p style={{ margin: "0 0 16px 0", fontSize: "15px", lineHeight: 1.55, fontWeight: 600, color: "#ffffff" }}>
            Du har nå vært gjennom hele arbeidsflyten for gruppeledere: Mine oppgaver, Program (Kjøreplan, Bemanning og PDF), Mine grupper (Deltakere, Semesteroversikt, Nedtrekksliste og Foreslå deltaker) og Personoversikt.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <button type="button" id="btn-demo-restart" style={primaryBtnStyle} onClick={() => goToStep(1)}>
              Start på nytt (Seksjon 1)
            </button>
            <button type="button" id="btn-demo-jump-groups-done" style={secondaryBtnStyle} onClick={() => goToStep(5)}>
              Se Mine grupper (Seksjon 5)
            </button>
            <button type="button" id="btn-demo-done-close" style={secondaryBtnStyle} onClick={handleClose}>
              Lukk
            </button>
          </div>
        </div>
      )}
    </>
  );
};
