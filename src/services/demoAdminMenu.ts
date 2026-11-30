import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { settingsCollectionOf } from "../data/collections";
import { parseHiddenMenu, type HideableMenuTab } from "../utils/adminMenu";
import { DEMO_SETUP_DOC_ID, DEMO_SETUP_RECORD } from "../utils/demoSite";

// The menu choice of the demo is kept in the owner's setup document, beside the list of
// congregations (see services/demoSiteList.ts). It is the one part of the demo that the nightly
// reset leaves alone, so the choice stands for every visitor from one night to the next.

const setupRef = () => doc(db, settingsCollectionOf(null), DEMO_SETUP_DOC_ID);

/**
 * Follows which entries of the admin menu the demo hides, for every visitor. Nothing is reported
 * until the database has answered. Returns the function that stops following.
 */
export function subscribeDemoAdminMenu(onChange: (hidden: HideableMenuTab[]) => void, onError: (error: Error) => void): () => void {
  return onSnapshot(
    setupRef(),
    // Without this, a document that is not there is never confirmed: when the first answer comes
    // from the cache, the server's «not there» changes only the metadata, and is not told
    { includeMetadataChanges: true },
    (snapshot) => {
      if (!snapshot.exists() && snapshot.metadata.fromCache) return;
      onChange(parseHiddenMenu(snapshot.data(), DEMO_SETUP_RECORD));
    },
    onError
  );
}

/** Shows or hides one entry of the admin menu in the demo. Written with the list of congregations, which stands. */
export async function saveDemoAdminMenuEntry(tab: HideableMenuTab, shown: boolean): Promise<void> {
  await setDoc(setupRef(), { recordType: DEMO_SETUP_RECORD, adminMenu: { [tab]: shown } }, { merge: true });
}
