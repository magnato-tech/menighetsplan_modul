import { useCallback, useSyncExternalStore } from "react";
import { MIN_SIDE_THEME_KEY, parseMinSideTheme, type MinSideTheme } from "../utils/minSideTheme";

// The stored choice, read through one small store so the switch in the account menu and the page
// that wears the theme always agree, and so a second tab follows (the «storage» event).

const listeners = new Set<() => void>();

function readStored(): MinSideTheme {
  try {
    return parseMinSideTheme(window.localStorage.getItem(MIN_SIDE_THEME_KEY));
  } catch {
    // Storage is blocked: Min side stays light
    return "light";
  }
}

function writeStored(theme: MinSideTheme) {
  try {
    window.localStorage.setItem(MIN_SIDE_THEME_KEY, theme);
  } catch {
    // Storage is blocked: the choice holds until the page is closed, through the listeners below
    memory = theme;
  }
  listeners.forEach((listener) => listener());
}

// Only used when storage is blocked
let memory: MinSideTheme | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === MIN_SIDE_THEME_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const snapshot = (): MinSideTheme => memory ?? readStored();

/** The theme this browser has chosen for Min side, and the way to change it. */
export function useStoredMinSideTheme(): { stored: MinSideTheme; setStored: (theme: MinSideTheme) => void } {
  const stored = useSyncExternalStore(subscribe, snapshot, () => "light" as MinSideTheme);
  const setStored = useCallback((theme: MinSideTheme) => writeStored(theme), []);
  return { stored, setStored };
}
