import { useCallback, useEffect, useState } from "react";
import { DEMO } from "../demo";
import { subscribeAdminMenu, saveAdminMenuEntry } from "../services/addons";
import { subscribeDemoAdminMenu, saveDemoAdminMenuEntry } from "../services/demoAdminMenu";
import { reportWriteError } from "../services/writeErrors";
import type { HideableMenuTab } from "../utils/adminMenu";

interface AdminMenuState {
  /** The entries the menu leaves out. Nothing is hidden until the database has answered. */
  hidden: HideableMenuTab[];
  /** Whether the database has answered, so that `hidden` is what is stored. */
  ready: boolean;
}

/**
 * The admin menu's choice of which entries to show (see utils/adminMenu.ts): the congregation's
 * choice in an installation, and the owner's choice in the demo. It listens only while a
 * component that uses it is mounted, so the public website reads nothing of it.
 */
export function useAdminMenu(): AdminMenuState & { setShown: (tab: HideableMenuTab, shown: boolean) => Promise<boolean> } {
  const [state, setState] = useState<AdminMenuState>({ hidden: [], ready: false });

  useEffect(() => {
    const onChange = (hidden: HideableMenuTab[]) => setState({ hidden, ready: true });
    // A refused read hides nothing; the console says why
    const onError = (error: Error) => {
      console.error("Menyvalget i admin kunne ikke leses:", error);
      setState({ hidden: [], ready: false });
    };
    return DEMO ? subscribeDemoAdminMenu(onChange, onError) : subscribeAdminMenu(onChange, onError);
  }, []);

  const setShown = useCallback(async (tab: HideableMenuTab, shown: boolean): Promise<boolean> => {
    try {
      // The listener shows the change once it is stored, so nothing is changed here
      if (DEMO) await saveDemoAdminMenuEntry(tab, shown);
      else await saveAdminMenuEntry(tab, shown);
      return true;
    } catch (error) {
      reportWriteError("lagre menyvalget", error);
      return false;
    }
  }, []);

  return { ...state, setShown };
}
