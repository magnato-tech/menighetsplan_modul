import { collection, doc, onSnapshot, serverTimestamp, setDoc, writeBatch } from "firebase/firestore";
import {
  GIVING_AGREEMENTS_COLLECTION,
  GIVING_EVENTS_COLLECTION,
  GIVING_GIVERS_COLLECTION,
  GIVING_LOG_COLLECTION,
} from "../../data/collections";
import { db } from "../../firebase";
import { storedAgreementFields, type Agreement } from "../../utils/giving/agreements";
import { storedGiverFields, type Giver } from "../../utils/giving/givers";
import { newId } from "../../utils/id";

// Givers and fixed agreements (utils/giving/givers.ts, utils/giving/agreements.ts). Only the rules decide who may read or
// write (firestore.rules, «Givertjeneste»). Every change is written together with its history entry (givingEvents), in one
// sending, and the history entry holds exactly the document as it became.

/** Follows every giver, for someone with «Givere». Each id is the document's id. */
export function subscribeGivers(onChange: (givers: Giver[]) => void, onError: (error: unknown) => void): () => void {
  return onSnapshot(
    collection(db, GIVING_GIVERS_COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((one) => ({ id: one.id, ...one.data() }) as Giver)),
    onError
  );
}

/** Follows every fixed agreement, for someone with «Givere». Each id is the document's id. */
export function subscribeAgreements(onChange: (agreements: Agreement[]) => void, onError: (error: unknown) => void): () => void {
  return onSnapshot(
    collection(db, GIVING_AGREEMENTS_COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((one) => ({ id: one.id, ...one.data() }) as Agreement)),
    onError
  );
}

/**
 * Stores a giver, and its history entry for this version, in one sending. The document is set as a whole, without the
 * id inside it.
 */
export async function saveGiver(giver: Giver, byPersonId: string): Promise<void> {
  const stored = storedGiverFields(giver);
  const batch = writeBatch(db);
  batch.set(doc(db, GIVING_GIVERS_COLLECTION, giver.id), stored);
  batch.set(doc(db, GIVING_EVENTS_COLLECTION, `giver_${giver.id}_${giver.version}`), {
    kind: "giver",
    docId: giver.id,
    version: giver.version,
    at: serverTimestamp(),
    by: byPersonId,
    data: stored,
  });
  await batch.commit();
}

/**
 * Stores agreements, each with its history entry, in one sending. Several agreements change together when a new amount
 * ends one and starts another (utils/giving/agreements.ts, withNewAmount).
 */
export async function saveAgreements(list: readonly Agreement[], byPersonId: string): Promise<void> {
  if (list.length === 0) return;
  const batch = writeBatch(db);
  for (const agreement of list) {
    const stored = storedAgreementFields(agreement);
    batch.set(doc(db, GIVING_AGREEMENTS_COLLECTION, agreement.id), stored);
    batch.set(doc(db, GIVING_EVENTS_COLLECTION, `agreement_${agreement.id}_${agreement.version}`), {
      kind: "agreement",
      docId: agreement.id,
      version: agreement.version,
      at: serverTimestamp(),
      by: byPersonId,
      data: stored,
    });
  }
  await batch.commit();
}

/**
 * Logs that someone with «Givere» opened a giver's card: who, which giver and when, and nothing else. The id begins with
 * «open_», which the rules require, so it cannot take the place of an entry about a right.
 */
export function logGiverOpened(giverId: string, byPersonId: string): Promise<void> {
  return setDoc(doc(db, GIVING_LOG_COLLECTION, `open_${giverId}_${newId("o")}`), {
    action: "openGiver",
    target: giverId,
    at: serverTimestamp(),
    by: byPersonId,
  });
}
