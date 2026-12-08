import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { CMS_COLLECTIONS } from "../data/collections";
import { ADDONS_DOC_ID, ADDONS_RECORD, parseAddonChoices, type AddonChoices, type AddonId } from "../utils/addons";
import { parseHiddenMenu, type HideableMenuTab } from "../utils/adminMenu";
import { parseMinSideModules, type GroupAudience, type MinSideModuleChoices, type MinSideModuleId, type MinSideTabId } from "../utils/minSideModules";
import { DEFAULT_LEADER_PERSON_OVERVIEW_SCOPE, parseLeaderPersonOverviewScope, type LeaderPersonOverviewScope } from "../utils/personOverviewScope";

/**
 * Where it is stored which add-ons are on (see utils/addons.ts): one marked document in
 * cms_settings, like the operating mode (see operatingMode.ts). The rules deployed on a project
 * accept that collection, and the public website may read it, which it has to: an add-on can
 * decide what the website does, as the visit counting shows.
 *
 * A database without the document has every add-on off.
 */
const addonsRef = () => doc(db, CMS_COLLECTIONS.SETTINGS, ADDONS_DOC_ID);

/**
 * Follows the choices as they change. Nothing is reported until it is known: without a
 * connection a missing document is merely not fetched yet, and only the server can say that no
 * add-on has ever been chosen. Returns the function that stops following.
 */
export function subscribeAddons(onChange: (choices: AddonChoices) => void, onError: (error: Error) => void): () => void {
  return onSnapshot(
    addonsRef(),
    (snapshot) => {
      if (!snapshot.exists() && snapshot.metadata.fromCache) return;
      onChange(parseAddonChoices(snapshot.data()));
    },
    onError
  );
}

/**
 * Turns one add-on on or off. Only that add-on is written, so two people who each choose at the
 * same time do not undo each other.
 */
export async function saveAddonChoice(id: AddonId, on: boolean): Promise<void> {
  await setDoc(addonsRef(), { recordType: ADDONS_RECORD, on: { [id]: on } }, { merge: true });
}

/**
 * Follows which Min side modules are switched off (see utils/minSideModules.ts). They are kept in
 * the add-ons' document, so this listens to the same document and reads only its own field.
 */
export function subscribeMinSideModules(
  onChange: (choices: MinSideModuleChoices) => void,
  onError: (error: Error) => void
): () => void {
  return onSnapshot(
    addonsRef(),
    (snapshot) => {
      if (!snapshot.exists() && snapshot.metadata.fromCache) return;
      onChange(parseMinSideModules(snapshot.data()));
    },
    onError
  );
}

/** Turns one Min side module on or off. Only that module's field is written. */
export async function saveMinSideModule(id: MinSideModuleId, on: boolean): Promise<void> {
  await setDoc(addonsRef(), { recordType: ADDONS_RECORD, minSide: { [id]: on } }, { merge: true });
}

/**
 * Chooses who the groups are shown to. «Ingen» is written as the module being off, as before, so
 * a browser that still runs older code reads the same choice; «ledere» is the extra field.
 */
export async function saveGroupAudience(audience: GroupAudience): Promise<void> {
  await setDoc(
    addonsRef(),
    { recordType: ADDONS_RECORD, minSide: { grupper: audience !== "ingen" }, groupAudience: audience },
    { merge: true }
  );
}

/** Chooses the order of Min side's menu. The first part that is shown is where everyone comes in. */
export async function saveMinSideTabOrder(order: MinSideTabId[]): Promise<void> {
  await setDoc(addonsRef(), { recordType: ADDONS_RECORD, minSideTabOrder: order }, { merge: true });
}

/**
 * Follows which entries of the admin menu are hidden (see utils/adminMenu.ts). They are kept in
 * the add-ons' document, so this listens to the same document and reads only its own field.
 */
export function subscribeAdminMenu(onChange: (hidden: HideableMenuTab[]) => void, onError: (error: Error) => void): () => void {
  return onSnapshot(
    addonsRef(),
    // Without this, a document that is not there is never confirmed: when the first answer comes
    // from the cache, the server's «not there» changes only the metadata, and is not told
    { includeMetadataChanges: true },
    (snapshot) => {
      if (!snapshot.exists() && snapshot.metadata.fromCache) return;
      onChange(parseHiddenMenu(snapshot.data(), ADDONS_RECORD));
    },
    onError
  );
}

/** Shows or hides one entry of the admin menu. Only that entry's field is written, so the other choices stand. */
export async function saveAdminMenuEntry(tab: HideableMenuTab, shown: boolean): Promise<void> {
  await setDoc(addonsRef(), { recordType: ADDONS_RECORD, adminMenu: { [tab]: shown } }, { merge: true });
}

/** Follows how much of Personoversikt group leaders may see ("own_group" or "all_groups"). */
export function subscribeLeaderPersonOverviewScope(
  onChange: (scope: LeaderPersonOverviewScope) => void,
  onError: (error: Error) => void
): () => void {
  return onSnapshot(
    addonsRef(),
    (snapshot) => {
      if (!snapshot.exists() && snapshot.metadata.fromCache) return;
      onChange(snapshot.exists() ? parseLeaderPersonOverviewScope(snapshot.data()) : DEFAULT_LEADER_PERSON_OVERVIEW_SCOPE);
    },
    onError
  );
}

/** Stores the administrator's choice of group leader access in Personoversikt ("own_group" or "all_groups"). */
export async function saveLeaderPersonOverviewScope(scope: LeaderPersonOverviewScope): Promise<void> {
  await setDoc(addonsRef(), { recordType: ADDONS_RECORD, leaderPersonOverviewScope: scope }, { merge: true });
}
