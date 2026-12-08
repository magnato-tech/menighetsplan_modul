import { readFileSync } from "node:fs";
import { buildAssignment, buildAttendance, buildMemberProposal } from "../src/data/newDocuments";
import { documentFields, sanitizeForFirestore } from "../src/utils/firestoreData";
import {
  assignmentAccessPatches,
  gatheringReadersOf,
  groupDirectoryOf,
  groupLeaderEmailsOf,
  publicGroupCardsOf,
} from "../src/utils/groupAccess";
import { absenceFields } from "../src/utils/staffing";
import type { Assignment, Gathering, Group, Person, Task } from "../src/types";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import {
  FieldPath,
  arrayRemove,
  arrayUnion,
  deleteField,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from "firebase/firestore";

// The rules in ../firestore.rules, run against Firebase's local emulator: what each kind of
// visitor is let to read and write, asked the way the app asks (see src/services/).
//
//   npm test        (in this folder; starts the emulators, runs this, stops them)

let env: RulesTestEnvironment;

const signedIn = (email: string, verified = true): Firestore =>
  env.authenticatedContext(`uid-${email}`, { email, email_verified: verified }).firestore() as unknown as Firestore;

/** Someone who is not signed in */
const visitor = (): Firestore => env.unauthenticatedContext().firestore() as unknown as Firestore;
/** Signed in with a confirmed address that nobody in the register has */
const stranger = () => signedIn("fremmed@eksempel.no");
/** A member who leads nothing */
const hakon = () => signedIn("hakon@eksempel.no");
/** Leader of group-lyd */
const ola = () => signedIn("ola@eksempel.no");
/** Administrator */
const kari = () => signedIn("kari@menigheten.no");
/** Web editor (nettredaktør) */
const kristine = () => signedIn("kristine@eksempel.no");
/** Protokollansvarlig */
const protokoll = () => signedIn("protokoll@eksempel.no");

const TODAY = "2026-10-12";

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-menighetsplan-regler",
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore() as unknown as Firestore;
    const put = (path: string, data: object) => setDoc(doc(db, path), data);
    await Promise.all([
      put("persons/kari", { name: "Kari Nordmann", email: "kari@menigheten.no", phone: "99 00 11 22", globalRole: "admin" }),
      put("persons/ola", { name: "Ola Hansen", email: "ola@eksempel.no", globalRole: "member" }),
      put("persons/hakon", { name: "Håkon Tveit", email: "hakon@eksempel.no", globalRole: "member" }),
      put("persons/protokoll", {
        name: "Pia Protokoll",
        email: "protokoll@eksempel.no",
        globalRole: "member",
        membershipClerk: true,
      }),
      put("logins/protokoll@eksempel.no", { personId: "protokoll", role: "member" }),
      put("persons/liv", { name: "Liv Pastor", email: "liv.privat@eksempel.no", globalRole: "member", isPublicProfile: true }),
      put("logins/kari@menigheten.no", { personId: "kari", role: "admin" }),
      put("logins/ola@eksempel.no", { personId: "ola", role: "member", isGroupLeader: true }),
      put("logins/hakon@eksempel.no", { personId: "hakon", role: "member" }),
      put("persons/kristine", { name: "Kristine Vik", email: "kristine@eksempel.no", globalRole: "nettredaktor" }),
      put("logins/kristine@eksempel.no", { personId: "kristine", role: "nettredaktor" }),
      put("publicProfiles/liv", { name: "Liv Pastor", globalRole: "member", isPublicProfile: true, publicTitle: "Pastor" }),
      put("groups/group-lyd", { name: "Lyd og bilde", isPublic: true, leaderIds: ["ola"], memberIds: ["hakon"] }),
      put("groups/group-intern", { name: "Sjelesorg", isPublic: false, leaderIds: ["kari"], deputyLeaderIds: [], memberIds: [] }),
      put("groups/group-umerket", { name: "Gammel gruppe", leaderIds: [], memberIds: [] }),
      put("gatherings/g-apen", { groupId: "group-lyd", title: "Gudstjeneste", visibility: "offentlig", isPublic: true }),
      put("gatherings/g-intern", { groupId: "group-intern", title: "Ledermøte", visibility: "intern", isPublic: false }),
      put("tasks/task-1", { gatheringId: "g-apen", groupId: "group-lyd", title: "Lydtekniker", status: "open" }),
      put("tasks/task-2", { gatheringId: "g-intern", groupId: "group-intern", title: "Referent", status: "open" }),
      put("assignments/a1", {
        taskId: "task-1", personId: "hakon", response: "pending", personName: "Håkon Tveit",
        gatheringId: "g-apen", gatheringGroupId: "group-lyd", gatheringPublic: true,
      }),
      put("assignments/a-intern", {
        taskId: "task-2", personId: "kari", response: "pending", personName: "Kari Nordmann",
        gatheringId: "g-intern", gatheringGroupId: "group-intern", gatheringPublic: false,
      }),
      put("groupDirectory/group-lyd_hakon", { groupId: "group-lyd", personId: "hakon", name: "Håkon Tveit" }),
      put("groupDirectory/group-lyd_ola", { groupId: "group-lyd", personId: "ola", name: "Ola Hansen", phone: "22 00 00 00" }),
      put("groupLeaderEmails/group-lyd_hakon", { groupId: "group-lyd", personId: "hakon", email: "hakon@eksempel.no" }),
      put("groupLeaderEmails/group-lyd_ola", { groupId: "group-lyd", personId: "ola", email: "ola@eksempel.no" }),
      put("publicGroupCards/group-lyd", { name: "Lyd og bilde", isPublic: true, memberCount: 2, leaderIds: [], deputyLeaderIds: [], memberIds: [] }),
      put("gatheringReaders/g-apen_hakon", { gatheringId: "g-apen", personId: "hakon" }),
      put("gatheringReaders/g-apen_ola", { gatheringId: "g-apen", personId: "ola" }),
      put("groupMessages/m1", { groupId: "group-lyd", senderPersonId: "hakon", senderName: "Håkon Tveit", content: "Hei!" }),
      put("groupMessages/m2", { groupId: "group-intern", senderPersonId: "kari", senderName: "Kari Nordmann", content: "Møte" }),
      put("gatheringAttendances/att-g-apen-hakon", { gatheringId: "g-apen", personId: "hakon", status: "attending" }),
      put("cms_pages/p-pub", { title: "Om oss", isPublished: true }),
      put("cms_pages/p-kladd", { title: "Kladd", isPublished: false }),
      put("cms_news/n1", { title: "Nyhet" }),
      put("cms_sermons/s1", { title: "Tale" }),
      put("cms_staff/st1", { name: "Stab" }),
      put("cms_media/md1", { name: "Bilde" }),
      put("cms_settings/global", { siteName: "Fjordvik menighet" }),
      put("cms_settings/addons", { recordType: "addons", on: { visits: true } }),
      put("cms_settings/operating-mode", { recordType: "operatingMode", mode: "production" }),
      put("cms_settings/surfaces", { recordType: "surfaces", minSide: true, ownWebsite: true }),
      put("cms_settings/role-1", { recordType: "volunteerRole", name: "Møtevert" }),
      put("cms_settings/template-1", { recordType: "gatheringTemplate", name: "Gudstjeneste" }),
      put("cms_settings/headcount-g-apen", { recordType: "gatheringHeadcount", gatheringId: "g-apen", adults: 80, children: 20 }),
      put("cms_settings/traffic-2026-10-11", { recordType: "siteTraffic", date: "2026-10-11", visits: 12 }),
    ]);
  });
});

const all = (db: Firestore, name: string) => getDocs(collection(db, name));
const marked = (db: Firestore, mark: string) => getDocs(query(collection(db, "cms_settings"), where("recordType", "==", mark)));
/** The groups or events that are marked public: the question the website asks (subscribePublicPart) */
const publicPart = (db: Firestore, name: string) => getDocs(query(collection(db, name), where("isPublic", "==", true)));
/** One visit, counted the way src/services/siteTraffic.ts counts it */
const countVisit = (db: Firestore, date: string, more: object = {}) =>
  setDoc(
    doc(db, `cms_settings/traffic-${date}`),
    { recordType: "siteTraffic", date, views: { "/": increment(1) }, hours: { "10": increment(1) }, visits: increment(1), ...more },
    { merge: true }
  );

describe("En besøkende som ikke er logget inn", () => {
  test("leser nettsiden: innstillingene, publiserte sider, nyheter, taler, stab og bilder", async () => {
    const db = visitor();
    await assertSucceeds(getDoc(doc(db, "test/connection")));
    await assertSucceeds(getDoc(doc(db, "cms_settings/global")));
    await assertSucceeds(getDoc(doc(db, "cms_settings/addons")));
    await assertSucceeds(getDoc(doc(db, "cms_settings/operating-mode")));
    await assertSucceeds(getDoc(doc(db, "cms_settings/surfaces")));
    await assertSucceeds(getDocs(query(collection(db, "cms_pages"), where("isPublished", "==", true))));
    await assertSucceeds(getDoc(doc(db, "cms_pages/p-pub")));
    for (const name of ["cms_news", "cms_sermons", "cms_staff", "cms_media", "publicProfiles"]) await assertSucceeds(all(db, name));
  });

  test("leser de offentlige gruppekortene og arrangementene som er merket offentlige, og ikke gruppedokumentene", async () => {
    const db = visitor();
    await assertSucceeds(all(db, "publicGroupCards"));
    await assertSucceeds(getDoc(doc(db, "publicGroupCards/group-lyd")));
    await assertFails(publicPart(db, "groups"));
    await assertFails(getDoc(doc(db, "groups/group-lyd")));
    await assertSucceeds(publicPart(db, "gatherings"));
    await assertSucceeds(getDoc(doc(db, "gatherings/g-apen")));
    await assertFails(all(db, "groups"));
    await assertFails(all(db, "gatherings"));
    await assertFails(getDoc(doc(db, "groups/group-intern")));
    await assertFails(getDoc(doc(db, "groups/group-umerket")));
    await assertFails(getDoc(doc(db, "gatherings/g-intern")));
    await assertFails(getDocs(query(collection(db, "gatherings"), where("isPublic", "==", false))));
    await assertFails(all(db, "groupDirectory"));
    await assertFails(all(db, "groupLeaderEmails"));
  });

  test("leser ikke registeret, planleggingen, kladder eller innloggingene", async () => {
    const db = visitor();
    for (const name of ["persons", "tasks", "assignments", "groupMessages", "gatheringAttendances", "memberProposals", "logins", "cms_pages", "cms_settings"]) {
      await assertFails(all(db, name));
    }
    await assertFails(getDoc(doc(db, "persons/kari")));
    await assertFails(getDoc(doc(db, "persons/liv")));
    await assertFails(getDocs(query(collection(db, "persons"), where("isPublicProfile", "==", true))));
    await assertFails(getDoc(doc(db, "logins/kari@menigheten.no")));
    await assertFails(getDoc(doc(db, "cms_pages/p-kladd")));
    for (const id of ["role-1", "template-1", "headcount-g-apen", "traffic-2026-10-11"]) await assertFails(getDoc(doc(db, `cms_settings/${id}`)));
    for (const mark of ["volunteerRole", "gatheringHeadcount", "siteTraffic", "gatheringTemplate"]) await assertFails(marked(db, mark));
  });

  test("skriver ingenting", async () => {
    const db = visitor();
    const places = [
      "persons/ny", "persons/kari", "groups/ny", "groups/group-lyd", "gatherings/ny", "gatherings/g-apen", "tasks/ny", "tasks/task-1",
      "assignments/ny", "assignments/a1", "groupMessages/ny", "memberProposals/ny", "gatheringAttendances/ny", "gatheringHeadcounts/ny", "volunteer_roles/ny",
      "cms_pages/ny", "cms_pages/p-pub", "cms_news/ny", "cms_sermons/ny", "cms_staff/ny", "cms_media/ny",
      "cms_settings/global", "cms_settings/addons", "cms_settings/operating-mode", "cms_settings/surfaces", "cms_settings/role-1", "cms_settings/ny",
      "logins/fremmed@eksempel.no", "logins/kari@menigheten.no", "publicProfiles/liv", "test/connection", "annet/ny",
      "groupDirectory/group-lyd_hakon", "groupLeaderEmails/group-lyd_ola", "publicGroupCards/group-lyd", "gatheringReaders/g-apen_hakon",
    ];
    for (const place of places) {
      await assertFails(setDoc(doc(db, place), { name: "Innbrudd", role: "admin", personId: "kari", isPublic: true, isPublished: true }));
      await assertFails(deleteDoc(doc(db, place)));
    }
    await assertFails(updateDoc(doc(db, "persons/kari"), { globalRole: "member" }));
    await assertFails(updateDoc(doc(db, "tasks/task-1"), { status: "confirmed" }));
    await assertFails(setDoc(doc(db, "cms_settings/headcount-ny"), { recordType: "gatheringHeadcount", adults: 1, children: 1 }));
  });

  test("kan legge til i besøkstallene for en dag, og ikke noe annet der", async () => {
    const db = visitor();
    // A new day, and a day that has counts already
    await assertSucceeds(countVisit(db, TODAY));
    await assertSucceeds(countVisit(db, TODAY, { entries: { "/": increment(1) }, deepVisits: increment(1) }));
    await assertSucceeds(countVisit(db, "2026-10-11", { seconds: { "/": increment(30) }, missing: { "/x": increment(1) }, actions: { play: increment(1) }, sermons: { s1: increment(1) } }));

    await assertFails(countVisit(db, TODAY, { simulated: true }));
    await assertFails(countVisit(db, TODAY, { role: "admin" }));
    await assertFails(deleteDoc(doc(db, "cms_settings/traffic-2026-10-11")));
    await assertFails(getDoc(doc(db, `cms_settings/traffic-${TODAY}`)));
    // Not under another name, and not over a document that is something else
    await assertFails(setDoc(doc(db, "cms_settings/traffic-i-dag"), { recordType: "siteTraffic", date: TODAY, visits: increment(1) }, { merge: true }));
    await assertFails(setDoc(doc(db, "cms_settings/global"), { recordType: "siteTraffic", date: TODAY, visits: increment(1) }));
    await assertFails(setDoc(doc(db, "cms_settings/global"), { recordType: "siteTraffic", date: TODAY, visits: increment(1) }, { merge: true }));
    await assertFails(setDoc(doc(db, "cms_settings/role-1"), { recordType: "siteTraffic", date: TODAY }));
  });
});

describe("Den som logger inn uten å stå i registeret", () => {
  test("får vite at adressen ikke har noen innlogging, og får ikke mer enn en besøkende", async () => {
    const db = stranger();
    await assertSucceeds(getDoc(doc(db, "logins/fremmed@eksempel.no")));
    await assertFails(getDoc(doc(db, "logins/kari@menigheten.no")));
    await assertFails(all(db, "logins"));
    await assertFails(all(db, "persons"));
    await assertFails(getDoc(doc(db, "persons/kari")));
    await assertFails(all(db, "tasks"));
    await assertFails(all(db, "cms_pages"));
    await assertSucceeds(publicPart(db, "gatherings"));
  });

  test("kan ikke gi seg selv en innlogging", async () => {
    const db = stranger();
    await assertFails(setDoc(doc(db, "logins/fremmed@eksempel.no"), { personId: "kari", role: "admin" }));
    await assertFails(setDoc(doc(db, "logins/fremmed@eksempel.no"), { personId: "ny", role: "member" }));
    await assertFails(setDoc(doc(db, "persons/ny"), { name: "Fremmed", email: "fremmed@eksempel.no", globalRole: "admin" }));
    await assertFails(setDoc(doc(db, "persons/kari"), { name: "Kari", email: "fremmed@eksempel.no", globalRole: "admin" }));
  });

  test("en adresse som ikke er bekreftet, gir ingen adgang, selv om den står i registeret", async () => {
    const db = signedIn("kari@menigheten.no", false);
    await assertFails(all(db, "persons"));
    await assertFails(getDoc(doc(db, "logins/kari@menigheten.no")));
    await assertFails(setDoc(doc(db, "cms_news/ny"), { title: "Nyhet" }));
  });

  test("store og små bokstaver i kontoens adresse spiller ingen rolle", async () => {
    const db = signedIn("Ola@Eksempel.NO");
    await assertFails(all(db, "persons"));
    await assertSucceeds(getDoc(doc(db, "persons/ola")));
    await assertFails(getDoc(doc(db, "persons/kari")));
    await assertSucceeds(getDoc(doc(db, "logins/ola@eksempel.no")));
  });
});

describe("Protokollansvarlig", () => {
  test("leser og oppdaterer medlemskap i registeret, ikke navn", async () => {
    const db = protokoll();
    await assertSucceeds(getDocs(collection(db, "persons")));
    await assertSucceeds(getDoc(doc(db, "persons/hakon")));
    await assertSucceeds(
      updateDoc(doc(db, "persons/hakon"), {
        congregationMember: true,
        congregationJoinedAt: "2005-09-01",
      })
    );
    await assertFails(updateDoc(doc(db, "persons/hakon"), { name: "Nytt navn" }));
    await assertFails(setDoc(doc(db, "persons/ny"), { name: "Ny", email: "ny@eksempel.no", globalRole: "member" }));
  });
});

describe("Et medlem", () => {
  test("leser sitt eget kort, sin egen gruppe og den gruppens navn, og ikke registeret", async () => {
    const db = hakon();
    await assertFails(all(db, "persons"));
    await assertSucceeds(getDoc(doc(db, "persons/hakon")));
    await assertFails(getDoc(doc(db, "persons/kari")));
    await assertFails(getDoc(doc(db, "persons/ola")));
    await assertFails(all(db, "groups"));
    await assertSucceeds(getDoc(doc(db, "groups/group-lyd")));
    await assertFails(getDoc(doc(db, "groups/group-intern")));
    await assertSucceeds(getDocs(query(collection(db, "groups"), where("memberIds", "array-contains", "hakon"))));
    await assertSucceeds(getDocs(query(collection(db, "groupDirectory"), where("groupId", "==", "group-lyd"))));
    await assertFails(getDocs(query(collection(db, "groupDirectory"), where("groupId", "==", "group-intern"))));
    await assertFails(all(db, "groupDirectory"));
    await assertFails(getDoc(doc(db, "groupLeaderEmails/group-lyd_ola")));
    await assertFails(all(db, "groupLeaderEmails"));
    await assertSucceeds(getDocs(query(collection(db, "assignments"), where("personId", "==", "hakon"))));
    await assertSucceeds(getDocs(query(collection(db, "assignments"), where("gatheringGroupId", "==", "group-lyd"))));
    await assertFails(getDoc(doc(db, "assignments/a-intern")));
    await assertFails(all(db, "assignments"));
    await assertSucceeds(getDocs(query(collection(db, "groupMessages"), where("groupId", "==", "group-lyd"))));
    await assertFails(getDoc(doc(db, "groupMessages/m2")));
    await assertFails(all(db, "groupMessages"));
    for (const name of ["gatherings", "tasks", "cms_pages", "cms_settings"]) {
      await assertSucceeds(all(db, name));
    }
    await assertFails(all(db, "gatheringAttendances"));
    await assertSucceeds(getDocs(query(collection(db, "gatheringAttendances"), where("gatheringId", "==", "g-apen"))));
    await assertSucceeds(getDocs(query(collection(db, "gatheringAttendances"), where("personId", "==", "hakon"))));
    await assertFails(getDocs(query(collection(db, "gatheringAttendances"), where("gatheringId", "==", "g-intern"))));
    for (const mark of ["volunteerRole", "gatheringHeadcount"]) await assertSucceeds(marked(db, mark));
    await assertSucceeds(getDoc(doc(db, "logins/hakon@eksempel.no")));
    await assertFails(getDoc(doc(db, "logins/kari@menigheten.no")));
    await assertFails(all(db, "logins"));
    await assertFails(setDoc(doc(db, "groupDirectory/group-lyd_hakon"), { groupId: "group-lyd", personId: "hakon", name: "Håkon", birthDate: "1990-01-01" }));
  });

  test("en som er tatt ut av gruppen, leser ikke katalogen selv om kortet ligger igjen", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await updateDoc(doc(db, "groups/group-lyd"), { memberIds: [] });
    });
    const db = hakon();
    await assertFails(getDocs(query(collection(db, "groupDirectory"), where("groupId", "==", "group-lyd"))));
    await assertFails(getDoc(doc(db, "groupDirectory/group-lyd_ola")));
    await assertFails(getDocs(query(collection(db, "groupMessages"), where("groupId", "==", "group-lyd"))));
    await assertFails(getDocs(query(collection(db, "assignments"), where("gatheringGroupId", "==", "group-lyd"))));
    await assertSucceeds(getDocs(query(collection(db, "assignments"), where("personId", "==", "hakon"))));
  });

  test("leser navnene på et arrangement for menigheten i kjøreplanen, men bare når spørringen ber om de åpne", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await updateDoc(doc(db, "groups/group-lyd"), { memberIds: [] });
      await deleteDoc(doc(db, "gatheringReaders/g-apen_hakon"));
      await deleteDoc(doc(db, "assignments/a1"));
      await setDoc(doc(db, "assignments/a2"), {
        taskId: "task-1", personId: "ola", response: "confirmed", personName: "Ola Hansen",
        gatheringId: "g-apen", gatheringGroupId: "group-lyd", gatheringPublic: true,
      });
    });
    const db = hakon();
    await assertSucceeds(getDocs(query(collection(db, "assignments"), where("gatheringId", "==", "g-apen"), where("gatheringPublic", "==", true))));
    await assertFails(getDocs(query(collection(db, "assignments"), where("gatheringId", "==", "g-apen"))));
    await assertFails(getDocs(query(collection(db, "assignments"), where("gatheringId", "==", "g-intern"))));
  });

  test("svarer på en forespørsel, og oppgavens status skrives sammen med svaret", async () => {
    const db = hakon();
    const batch = writeBatch(db);
    batch.update(doc(db, "assignments/a1"), { response: "confirmed", respondedAt: "2026-10-12T10:00:00.000Z" });
    batch.update(doc(db, "tasks/task-1"), { status: "confirmed" });
    await assertSucceeds(batch.commit());
  });

  test("melder seg på en oppgave, og sier om de kommer", async () => {
    const db = hakon();
    const built = buildAssignment("task-2", "hakon", "confirmed", {
      personName: "Håkon Tveit",
      gatheringId: "g-intern",
      gatheringGroupId: "group-intern",
      gatheringPublic: false,
    });
    // The id is the document's place. Stored inside the document, the field list rejects the write.
    await assertFails(setDoc(doc(db, `assignments/${built.id}`), sanitizeForFirestore(built)));
    const batch = writeBatch(db);
    batch.set(doc(db, `assignments/${built.id}`), sanitizeForFirestore(documentFields(built)));
    batch.update(doc(db, "tasks/task-2"), { status: "confirmed" });
    await assertSucceeds(batch.commit());
    // The mark that lets him read the other names there, sent on its own
    await assertSucceeds(setDoc(doc(db, "gatheringReaders/g-intern_hakon"), { gatheringId: "g-intern", personId: "hakon" }));
    await assertSucceeds(setDoc(doc(db, "gatheringAttendances/att-g-intern-hakon"), { gatheringId: "g-intern", personId: "hakon", status: "declined" }));
    await assertSucceeds(setDoc(doc(db, "gatheringAttendances/att-g-apen-hakon"), { gatheringId: "g-apen", personId: "hakon", status: "declined" }));
    // Not for someone else
    await assertFails(setDoc(doc(db, "gatheringAttendances/att-g-apen-ola"), { gatheringId: "g-apen", personId: "ola", status: "attending" }));
    // And not by taking over someone else's answer
    await assertFails(setDoc(doc(ola(), "gatheringAttendances/att-g-apen-hakon"), { gatheringId: "g-apen", personId: "ola", status: "attending" }));
  });

  test("tar en oppgave til på et arrangement de alt står på, eller der gruppen deres har ansvaret", async () => {
    // The sending the app makes when a volunteer takes a task (saveAssignmentChange). The mark is
    // not in it: a mark that exists may only be written over by an administrator, and with the
    // mark in the sending, that refusal stopped the answer too (found at the first congregation
    // on 13 October 2026, when a volunteer could not take a task).
    const take = (db: Firestore, taskId: string, gatheringId: string, groupId: string, isPublic: boolean) => {
      const built = buildAssignment(taskId, "hakon", "confirmed", { personName: "Håkon Tveit", gatheringId, gatheringGroupId: groupId, gatheringPublic: isPublic });
      const batch = writeBatch(db);
      batch.set(doc(db, `assignments/${built.id}`), sanitizeForFirestore(documentFields(built)));
      batch.update(doc(db, `tasks/${taskId}`), { status: "confirmed" });
      return batch.commit();
    };
    const mark = (db: Firestore, gatheringId: string) => setDoc(doc(db, `gatheringReaders/${gatheringId}_hakon`), { gatheringId, personId: "hakon" });
    // A mark that is there, cannot be written again by the person. That is why it is sent alone.
    await assertFails(mark(hakon(), "g-apen"));
    // Håkon has a mark on g-apen already: he is in its group, and is asked for a task there
    await assertSucceeds(take(hakon(), "task-1", "g-apen", "group-lyd", true));
    // A gathering he has no mark on: the first task, and then one more
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await setDoc(doc(db, "tasks/task-3"), { gatheringId: "g-intern", groupId: "group-intern", title: "Kaffe", status: "open" });
    });
    await assertSucceeds(take(hakon(), "task-2", "g-intern", "group-intern", false));
    await assertSucceeds(mark(hakon(), "g-intern"));
    await assertSucceeds(take(hakon(), "task-3", "g-intern", "group-intern", false));
    await assertFails(mark(hakon(), "g-intern"));
  });

  test("skriver meldinger i eget navn, og sletter bare sine egne", async () => {
    const db = hakon();
    await assertSucceeds(setDoc(doc(db, "groupMessages/m-ny"), { groupId: "group-lyd", senderPersonId: "hakon", senderName: "Håkon Tveit", content: "Ok" }));
    await assertFails(setDoc(doc(db, "groupMessages/m-falsk"), { groupId: "group-lyd", senderPersonId: "kari", senderName: "Kari Nordmann", content: "Falsk" }));
    await assertFails(updateDoc(doc(db, "groupMessages/m2"), { content: "Endret" }));
    await assertFails(deleteDoc(doc(db, "groupMessages/m2")));
    await assertSucceeds(deleteDoc(doc(db, "groupMessages/m1")));
    // Not into a group he is not in
    await assertFails(setDoc(doc(db, "groupMessages/m-utenfor"), { groupId: "group-intern", senderPersonId: "hakon", senderName: "Håkon Tveit", content: "Hei" }));
    await assertFails(setDoc(doc(db, "assignments/a-falsk"), {
      taskId: "task-1", personId: "ola", personName: "Noen andre", response: "pending",
      gatheringId: "g-apen", gatheringGroupId: "group-lyd", gatheringPublic: true,
    }));
  });

  test("slår egne varsler fra en gruppe av og på, og endrer ellers ingenting i gruppen", async () => {
    const db = hakon();
    await assertSucceeds(updateDoc(doc(db, "groups/group-lyd"), new FieldPath("notificationPreferences", "hakon"), false));
    await assertSucceeds(updateDoc(doc(db, "groups/group-lyd"), new FieldPath("notificationPreferences", "hakon"), true));
    await assertFails(updateDoc(doc(db, "groups/group-lyd"), new FieldPath("notificationPreferences", "ola"), false));
    await assertFails(updateDoc(doc(db, "groups/group-lyd"), { leaderIds: arrayUnion("hakon") }));
    await assertFails(updateDoc(doc(db, "groups/group-lyd"), { name: "Nytt navn" }));
    await assertFails(updateDoc(doc(db, "groups/group-lyd"), { isPublic: false }));
    await assertFails(setDoc(doc(db, "groups/ny"), { name: "Ny", isPublic: true, leaderIds: ["hakon"], memberIds: [] }));
    await assertFails(deleteDoc(doc(db, "groups/group-lyd")));
  });

  test("kan ikke gjøre seg selv til administrator, eller endre registeret", async () => {
    const db = hakon();
    await assertFails(updateDoc(doc(db, "persons/hakon"), { globalRole: "admin" }));
    await assertFails(updateDoc(doc(db, "persons/hakon"), { email: "kari@menigheten.no" }));
    await assertFails(updateDoc(doc(db, "persons/hakon"), { isPublicProfile: true }));
    await assertFails(updateDoc(doc(db, "persons/kari"), { globalRole: "member" }));
    await assertFails(setDoc(doc(db, "persons/ny"), { name: "Ny", globalRole: "admin" }));
    await assertFails(deleteDoc(doc(db, "persons/ola")));
    await assertFails(setDoc(doc(db, "logins/hakon@eksempel.no"), { personId: "hakon", role: "admin" }));
    await assertFails(setDoc(doc(db, "logins/ny@eksempel.no"), { personId: "hakon", role: "admin" }));
    await assertFails(deleteDoc(doc(db, "logins/kari@menigheten.no")));
    await assertFails(setDoc(doc(db, "publicProfiles/hakon"), { name: "Håkon" }));
    // The layout of their own analysis board is theirs
    await assertSucceeds(updateDoc(doc(db, "persons/hakon"), "analyticsHiddenModules", arrayUnion("besok")));
    await assertFails(updateDoc(doc(db, "persons/ola"), "analyticsHiddenModules", arrayUnion("besok")));
    // And the key to their own calendar subscription
    await assertSucceeds(updateDoc(doc(db, "persons/hakon"), { calendarFeedToken: "kal-123" }));
    await assertFails(updateDoc(doc(db, "persons/ola"), { calendarFeedToken: "kal-123" }));
    await assertFails(updateDoc(doc(db, "persons/hakon"), { calendarFeedToken: "kal-456", globalRole: "admin" }));
  });

  test("endrer ikke arrangementer eller oppgaver ut over statusen, og ikke nettsiden", async () => {
    const db = hakon();
    await assertFails(setDoc(doc(db, "gatherings/ny"), { groupId: "group-lyd", title: "Ny", isPublic: true }));
    await assertFails(updateDoc(doc(db, "gatherings/g-apen"), { title: "Endret" }));
    await assertFails(deleteDoc(doc(db, "gatherings/g-apen")));
    await assertFails(setDoc(doc(db, "tasks/ny"), { gatheringId: "g-apen", groupId: "group-lyd", title: "Ny", status: "open" }));
    await assertFails(updateDoc(doc(db, "tasks/task-1"), { title: "Endret" }));
    await assertFails(updateDoc(doc(db, "tasks/task-1"), { status: "confirmed", neededCount: 5 }));
    await assertFails(deleteDoc(doc(db, "tasks/task-1")));
    for (const place of ["cms_pages/p-pub", "cms_news/n1", "cms_sermons/s1", "cms_staff/st1", "cms_media/md1", "cms_settings/global", "cms_settings/addons", "cms_settings/operating-mode", "cms_settings/surfaces", "cms_settings/role-1", "cms_settings/template-1"]) {
      await assertFails(setDoc(doc(db, place), { title: "Endret" }));
      await assertFails(deleteDoc(doc(db, place)));
    }
  });

  test("kan registrere oppmøtetall, men ikke skrive over noe annet med det", async () => {
    const db = hakon();
    await assertSucceeds(setDoc(doc(db, "cms_settings/headcount-g-intern"), { recordType: "gatheringHeadcount", gatheringId: "g-intern", adults: 9, children: 0 }));
    await assertSucceeds(setDoc(doc(db, "cms_settings/headcount-g-apen"), { recordType: "gatheringHeadcount", gatheringId: "g-apen", adults: 85, children: 22 }));
    await assertFails(setDoc(doc(db, "cms_settings/global"), { recordType: "gatheringHeadcount", gatheringId: "x", adults: 1, children: 1 }));
    await assertFails(setDoc(doc(db, "cms_settings/operating-mode"), { recordType: "gatheringHeadcount", adults: 1, children: 1 }));
    // Nor take a setting that is not there yet, such as the banner of the newsletter
    await assertFails(setDoc(doc(db, "cms_settings/newsletter-banner"), { recordType: "gatheringHeadcount", imageUrl: "https://eksempel.no/x.png" }));
    await assertFails(deleteDoc(doc(db, "cms_settings/headcount-g-apen")));
  });
});

describe("En gruppeleder", () => {
  test("endrer sin egen gruppe, og ingen andres", async () => {
    const db = ola();
    await assertSucceeds(updateDoc(doc(db, "groups/group-lyd"), { name: "Lyd, lys og bilde" }));
    // A leader cannot appoint a new deputy or leader. Someone from outside may not be added.
    await assertFails(updateDoc(doc(db, "groups/group-lyd"), { deputyLeaderIds: ["hakon"] }));
    await assertFails(updateDoc(doc(db, "groups/group-lyd"), { leaderIds: ["hakon"] }));
    await assertFails(updateDoc(doc(db, "groups/group-lyd"), "memberIds", arrayUnion("liv"), new FieldPath("memberJoinedAt", "liv"), "2026-10-12T10:00:00.000Z"));
    await assertSucceeds(updateDoc(doc(db, "groups/group-lyd"), { memberIds: arrayRemove("hakon") }));
    await assertFails(updateDoc(doc(db, "groups/group-intern"), { name: "Overtatt" }));
    await assertFails(updateDoc(doc(db, "groups/group-intern"), { leaderIds: arrayUnion("ola") }));
    await assertFails(setDoc(doc(db, "groups/ny"), { name: "Ny", isPublic: true, leaderIds: ["ola"], memberIds: [] }));
    await assertFails(deleteDoc(doc(db, "groups/group-lyd")));
  });

  test("lager og endrer arrangementer og oppgaver for sin egen gruppe", async () => {
    const db = ola();
    await assertSucceeds(setDoc(doc(db, "gatherings/g-ny"), { groupId: "group-lyd", title: "Øvelse", visibility: "intern", isPublic: false }));
    await assertSucceeds(updateDoc(doc(db, "gatherings/g-apen"), { title: "Gudstjeneste med dåp" }));
    await assertSucceeds(setDoc(doc(db, "tasks/t-ny"), { gatheringId: "g-apen", groupId: "group-lyd", title: "Lys", status: "open" }));
    await assertSucceeds(updateDoc(doc(db, "tasks/task-1"), { title: "Lyd", neededCount: 2 }));
    await assertSucceeds(deleteDoc(doc(db, "tasks/task-1")));
    await assertSucceeds(deleteDoc(doc(db, "groupMessages/m1")));
    await assertSucceeds(deleteDoc(doc(db, "gatherings/g-ny")));
    await assertSucceeds(getDoc(doc(db, "groupLeaderEmails/group-lyd_hakon")));
    await assertSucceeds(getDocs(query(collection(db, "groupLeaderEmails"), where("groupId", "==", "group-lyd"))));
    await assertFails(getDocs(query(collection(db, "groupLeaderEmails"), where("groupId", "==", "group-intern"))));
  });

  test("rører ikke arrangementer og oppgaver i grupper de ikke leder", async () => {
    const db = ola();
    await assertFails(setDoc(doc(db, "gatherings/g-ny"), { groupId: "group-intern", title: "Ny", isPublic: true }));
    await assertFails(updateDoc(doc(db, "gatherings/g-intern"), { title: "Endret" }));
    await assertFails(deleteDoc(doc(db, "gatherings/g-intern")));
    // Their own event cannot be moved to a group they do not lead
    await assertFails(updateDoc(doc(db, "gatherings/g-apen"), { groupId: "group-intern" }));
    await assertFails(setDoc(doc(db, "tasks/t-ny"), { gatheringId: "g-intern", groupId: "group-intern", title: "Ny", status: "open" }));
    await assertFails(updateDoc(doc(db, "tasks/task-2"), { title: "Endret" }));
    await assertFails(deleteDoc(doc(db, "tasks/task-2")));
    await assertFails(deleteDoc(doc(db, "groupMessages/m2")));
    await assertFails(updateDoc(doc(db, "persons/ola"), { globalRole: "admin" }));
  });
});

describe("En administrator", () => {
  test("leser og skriver registeret, innloggingene og de offentlige kopiene", async () => {
    const db = kari();
    await assertSucceeds(all(db, "logins"));
    await assertSucceeds(setDoc(doc(db, "persons/ny"), { name: "Ny Frivillig", email: "ny@eksempel.no", globalRole: "member" }));
    await assertSucceeds(setDoc(doc(db, "logins/ny@eksempel.no"), { personId: "ny", role: "member" }));
    await assertSucceeds(updateDoc(doc(db, "persons/ola"), { globalRole: "admin", isPublicProfile: true }));
    await assertSucceeds(setDoc(doc(db, "logins/ola@eksempel.no"), { personId: "ola", role: "admin" }));
    await assertSucceeds(setDoc(doc(db, "publicProfiles/ola"), { name: "Ola Hansen", globalRole: "member", isPublicProfile: true }));
    await assertSucceeds(deleteDoc(doc(db, "publicProfiles/liv")));
    await assertSucceeds(deleteDoc(doc(db, "persons/hakon")));
    await assertSucceeds(deleteDoc(doc(db, "logins/hakon@eksempel.no")));
  });

  test("den som nettopp har fått en innlogging, slipper inn, og den som har mistet den, slipper ikke inn", async () => {
    await assertSucceeds(setDoc(doc(kari(), "logins/fremmed@eksempel.no"), { personId: "ny", role: "member" }));
    await assertFails(all(stranger(), "persons"));
    await assertSucceeds(getDoc(doc(stranger(), "persons/ny")));
    await assertFails(getDoc(doc(stranger(), "persons/kari")));
    await assertSucceeds(deleteDoc(doc(kari(), "logins/hakon@eksempel.no")));
    await assertFails(all(hakon(), "persons"));
    await assertFails(getDoc(doc(hakon(), "persons/hakon")));
    // Made an administrator: the role in the login is what counts
    await assertFails(setDoc(doc(ola(), "cms_news/ny"), { title: "Nyhet" }));
    await assertSucceeds(setDoc(doc(kari(), "logins/ola@eksempel.no"), { personId: "ola", role: "admin" }));
    await assertSucceeds(setDoc(doc(ola(), "cms_news/ny"), { title: "Nyhet" }));
  });

  test("endrer planleggingen og nettsiden", async () => {
    const db = kari();
    await assertSucceeds(setDoc(doc(db, "groups/ny"), { name: "Ny gruppe", isPublic: true, leaderIds: [], memberIds: [] }));
    await assertSucceeds(deleteDoc(doc(db, "groups/group-umerket")));
    await assertSucceeds(setDoc(doc(db, "gatherings/g-ny"), { groupId: "group-lyd", title: "Julekonsert", visibility: "fremhevet", isPublic: true }));
    await assertSucceeds(updateDoc(doc(db, "gatherings/g-intern"), { groupId: "group-lyd" }));
    await assertSucceeds(setDoc(doc(db, "tasks/t-ny"), { gatheringId: "g-ny", title: "Vert", status: "open" }));
    await assertSucceeds(updateDoc(doc(db, "groupMessages/m1"), { content: "Rettet" }));
    await assertSucceeds(setDoc(doc(db, "gatheringAttendances/att-g-apen-ola"), { gatheringId: "g-apen", personId: "ola", status: "attending" }));
    for (const place of ["cms_pages/ny", "cms_news/ny", "cms_sermons/ny", "cms_staff/ny", "cms_media/ny", "cms_settings/global", "cms_settings/addons", "cms_settings/operating-mode", "cms_settings/surfaces", "cms_settings/role-ny", "cms_settings/template-ny"]) {
      await assertSucceeds(setDoc(doc(db, place), { title: "Endret", recordType: "volunteerRole" }));
    }
    await assertSucceeds(deleteDoc(doc(db, "cms_pages/p-kladd")));
    await assertSucceeds(deleteDoc(doc(db, "cms_settings/traffic-2026-10-11")));
    await assertSucceeds(deleteDoc(doc(db, "cms_settings/headcount-g-apen")));
  });

  test("sletter en person: ut av gruppen, av oppgaven som kommer, svaret på samlingen og personen, i én sending", async () => {
    // What the app sends (deletePersonWithTraces in src/services/personDeletion.ts)
    const sending = async (db: Firestore) => {
      const answers = await getDocs(query(collection(db, "gatheringAttendances"), where("personId", "==", "hakon")));
      const batch = writeBatch(db);
      for (const answer of answers.docs) batch.delete(answer.ref);
      batch.update(doc(db, "groups/group-lyd"), "memberIds", arrayRemove("hakon"), new FieldPath("notificationPreferences", "hakon"), deleteField(), new FieldPath("memberJoinedAt", "hakon"), deleteField());
      batch.delete(doc(db, "assignments/a1"));
      batch.update(doc(db, "tasks/task-1"), { status: "open" });
      batch.delete(doc(db, "persons/hakon"));
      return batch.commit();
    };
    // Not a leader of the group, and not the person themselves
    await assertFails(sending(ola()));
    await assertFails(sending(hakon()));
    await assertSucceeds(sending(kari()));

    const db = kari();
    expect((await getDoc(doc(db, "persons/hakon"))).exists()).toBe(false);
    expect((await getDoc(doc(db, "assignments/a1"))).exists()).toBe(false);
    expect((await getDoc(doc(db, "gatheringAttendances/att-g-apen-hakon"))).exists()).toBe(false);
    expect((await getDoc(doc(db, "groups/group-lyd"))).data()).toMatchObject({ memberIds: [], leaderIds: ["ola"] });
    // What he wrote in the chat, stands with his name
    expect((await getDoc(doc(db, "groupMessages/m1"))).data()).toMatchObject({ senderName: "Håkon Tveit" });
  });

  test("nullstiller gruppenes chat: leser alle meldingene og sletter dem; en frivillig får ikke lest dem alle", async () => {
    // What the app does (deleteGroupMessages in src/services/chatReset.ts)
    const reset = async (db: Firestore) => {
      const found = await getDocs(collection(db, "groupMessages"));
      const batch = writeBatch(db);
      for (const message of found.docs) batch.delete(message.ref);
      await batch.commit();
      return found.size;
    };
    await assertFails(reset(hakon()));
    expect(await reset(kari())).toBe(2);
    expect((await getDocs(collection(kari(), "groupMessages"))).size).toBe(0);
    // The groups and who is in them, stand
    expect((await getDoc(doc(kari(), "groups/group-lyd"))).data()).toMatchObject({ name: "Lyd og bilde", memberIds: ["hakon"] });
  });

  test("sletter en gruppe med meldingene, og tar den av rollen som pekte på den; det kan ikke gruppens leder", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await updateDoc(doc(db, "cms_settings/role-1"), { groupId: "group-lyd" });
      await setDoc(doc(db, "memberProposals/forslag-1"), { groupId: "group-lyd", name: "Ny Person", proposedBy: "ola", proposedAt: "2026-10-13T10:00:00.000Z", status: "pending" });
    });
    // The sending the app makes (deleteGroupWithTraces in src/services/groupDeletion.ts)
    const sending = async (db: Firestore) => {
      const found = await Promise.all(["groupMessages", "memberProposals"].map((name) => getDocs(query(collection(db, name), where("groupId", "==", "group-lyd")))));
      const batch = writeBatch(db);
      for (const snapshot of found) for (const document of snapshot.docs) batch.delete(document.ref);
      batch.update(doc(db, "cms_settings/role-1"), { groupId: deleteField(), updatedAt: "2026-10-13T10:00:00.000Z" });
      batch.delete(doc(db, "groups/group-lyd"));
      return batch.commit();
    };
    await assertFails(sending(ola()));
    await assertFails(sending(hakon()));
    await assertSucceeds(sending(kari()));

    const db = kari();
    expect((await getDoc(doc(db, "groups/group-lyd"))).exists()).toBe(false);
    expect((await getDoc(doc(db, "groupMessages/m1"))).exists()).toBe(false);
    expect((await getDoc(doc(db, "memberProposals/forslag-1"))).exists()).toBe(false);
    expect((await getDoc(doc(db, "cms_settings/role-1"))).data()).toMatchObject({ name: "Møtevert", recordType: "volunteerRole" });
    expect((await getDoc(doc(db, "cms_settings/role-1"))).data()).not.toHaveProperty("groupId");
    // The other group, its message and the persons stand
    expect((await getDoc(doc(db, "groupMessages/m2"))).exists()).toBe(true);
    expect((await getDoc(doc(db, "persons/hakon"))).exists()).toBe(true);
  });

  test("sletter et arrangement med oppgavene og alle som står på dem i én sending, og det kan ingen frivillig", async () => {
    // The sending the app makes (deleteGatheringAndStaffing in src/services/firestore.ts)
    const sending = (db: Firestore) => {
      const batch = writeBatch(db);
      batch.delete(doc(db, "assignments/a1"));
      batch.delete(doc(db, "tasks/task-1"));
      batch.delete(doc(db, "gatherings/g-apen"));
      return batch.commit();
    };
    await assertFails(sending(hakon()));
    await assertSucceeds(sending(kari()));

    const db = kari();
    expect((await getDoc(doc(db, "gatherings/g-apen"))).exists()).toBe(false);
    expect((await getDoc(doc(db, "tasks/task-1"))).exists()).toBe(false);
    expect((await getDoc(doc(db, "assignments/a1"))).exists()).toBe(false);
    // The other event stands, with its task and the one asked
    expect((await getDoc(doc(db, "assignments/a-intern"))).exists()).toBe(true);
    expect((await getDoc(doc(db, "tasks/task-2"))).exists()).toBe(true);
  });

  test("kan skrive mange dokumenter i én sending: et helt register, og alle innloggingene", async () => {
    const db = kari();
    // The size the app sends in one go (BATCH_SIZE in src/services/)
    const persons = writeBatch(db);
    for (let n = 0; n < 400; n += 1) persons.set(doc(db, `persons/p-${n}`), { name: `Person ${n}`, email: `p${n}@eksempel.no`, globalRole: "member" });
    await assertSucceeds(persons.commit());

    const logins = writeBatch(db);
    for (let n = 0; n < 400; n += 1) logins.set(doc(db, `logins/p${n}@eksempel.no`), { personId: `p-${n}`, role: "member" });
    await assertSucceeds(logins.commit());

    // A series: events and tasks together
    const series = writeBatch(db);
    for (let n = 0; n < 60; n += 1) {
      series.set(doc(db, `gatherings/serie-${n}`), { groupId: "group-lyd", title: "Gudstjeneste", visibility: "offentlig", isPublic: true, seriesId: "serie" });
      for (let t = 0; t < 5; t += 1) series.set(doc(db, `tasks/serie-${n}-${t}`), { gatheringId: `serie-${n}`, title: "Oppgave", status: "open" });
    }
    await assertSucceeds(series.commit());
  });
});

// What the administrator's browser writes the first time the mirror runs (registerMirror.store and
// patchAssignmentAccess): the id is the document's place, and the fields are what the app builds.
const mirrorPersons: Person[] = [
  { id: "kari", name: "Kari Nordmann", email: "kari@menigheten.no", globalRole: "admin" },
  { id: "ola", name: "Ola Hansen", email: "ola@eksempel.no", phone: "22 00 00 00", globalRole: "member" },
  { id: "hakon", name: "Håkon Tveit", email: "hakon@eksempel.no", globalRole: "member" },
  { id: "liv", name: "Liv Pastor", email: "liv.privat@eksempel.no", globalRole: "member", isPublicProfile: true },
];
const mirrorGroups: Group[] = [
  { id: "group-lyd", name: "Lyd og bilde", isPublic: true, leaderIds: ["ola"], memberIds: ["hakon"] },
  { id: "group-intern", name: "Sjelesorg", isPublic: false, leaderIds: ["kari"], memberIds: [] },
];
const mirrorGatherings: Pick<Gathering, "id" | "groupId" | "isPublic">[] = [
  { id: "g-apen", groupId: "group-lyd", isPublic: true },
  { id: "g-intern", groupId: "group-intern", isPublic: false },
];
const mirrorTasks: Task[] = [
  { id: "task-1", gatheringId: "g-apen", groupId: "group-lyd", title: "Lydtekniker", status: "open" },
  { id: "task-2", gatheringId: "g-intern", groupId: "group-intern", title: "Referent", status: "open" },
];
const mirrorAssignments: Assignment[] = [
  { id: "a1", taskId: "task-1", personId: "hakon", response: "pending", personName: "Håkon Tveit", gatheringId: "g-apen", gatheringGroupId: "group-lyd", gatheringPublic: true },
  { id: "a-intern", taskId: "task-2", personId: "kari", response: "pending", personName: "Kari Nordmann", gatheringId: "g-intern", gatheringGroupId: "group-intern", gatheringPublic: false },
];

/** The same body registerMirror.store sends: id only in the path, undefined fields gone. */
function storedBody<T extends { id: string }>(item: T): object {
  return sanitizeForFirestore(documentFields(item));
}

function writeMirror<T extends { id: string }>(db: Firestore, name: string, items: readonly T[]) {
  const batch = writeBatch(db);
  for (const item of items) batch.set(doc(db, name, item.id), storedBody(item));
  return batch.commit();
}

describe("Den første speilingen", () => {
  const clearDerived = async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      const paths = [
        "groupDirectory/group-lyd_hakon", "groupDirectory/group-lyd_ola",
        "groupLeaderEmails/group-lyd_hakon", "groupLeaderEmails/group-lyd_ola",
        "publicGroupCards/group-lyd",
        "gatheringReaders/g-apen_hakon", "gatheringReaders/g-apen_ola",
      ];
      await Promise.all(paths.map((path) => deleteDoc(doc(db, path))));
    });
  };

  test("administrator skriver katalogen, e-postkortene, gruppekortene og lesemerkene, og kan skrive dem om igjen", async () => {
    await clearDerived();
    const directory = groupDirectoryOf(mirrorPersons, mirrorGroups);
    const emails = groupLeaderEmailsOf(mirrorPersons, mirrorGroups);
    const cards = publicGroupCardsOf(mirrorGroups, mirrorPersons);
    const readers = gatheringReadersOf(mirrorGatherings, mirrorGroups, mirrorTasks, mirrorAssignments);
    expect(directory.map((card) => card.id).sort()).toEqual(["group-intern_kari", "group-lyd_hakon", "group-lyd_ola"]);
    expect(storedBody(directory.find((card) => card.id === "group-lyd_ola")!)).toEqual({
      groupId: "group-lyd", personId: "ola", name: "Ola Hansen", phone: "22 00 00 00",
    });
    expect(cards.map((card) => card.id)).toEqual(["group-lyd"]);
    expect(readers.map((mark) => mark.id).sort()).toEqual(["g-apen_hakon", "g-apen_ola", "g-intern_kari"]);

    const db = kari();
    // The id belongs in the path. Stored in the document, the field list rejects the write.
    const olaCard = directory.find((card) => card.id === "group-lyd_ola")!;
    await assertFails(setDoc(doc(db, `groupDirectory/${olaCard.id}`), sanitizeForFirestore(olaCard)));

    await assertSucceeds(writeMirror(db, "groupDirectory", directory));
    await assertSucceeds(writeMirror(db, "groupLeaderEmails", emails));
    await assertSucceeds(writeMirror(db, "publicGroupCards", cards));
    await assertSucceeds(writeMirror(db, "gatheringReaders", readers));

    const renamed = mirrorPersons.map((person) => (person.id === "ola" ? { ...person, phone: "11 22 33 44" } : person));
    const again = groupDirectoryOf(renamed, mirrorGroups);
    await assertSucceeds(writeMirror(db, "groupDirectory", again));
    await assertSucceeds(writeMirror(db, "groupLeaderEmails", emails));
    await assertSucceeds(writeMirror(db, "publicGroupCards", [{ ...cards[0], name: "Lyd" }]));
    await assertSucceeds(writeMirror(db, "gatheringReaders", readers));

    await assertSucceeds(deleteDoc(doc(db, "groupDirectory/group-lyd_hakon")));
    await assertSucceeds(deleteDoc(doc(db, "groupLeaderEmails/group-lyd_hakon")));
    await assertSucceeds(deleteDoc(doc(db, "publicGroupCards/group-lyd")));
    await assertSucceeds(deleteDoc(doc(db, "gatheringReaders/g-apen_hakon")));

    await assertFails(writeMirror(hakon(), "groupDirectory", directory));
    await assertFails(writeMirror(hakon(), "groupLeaderEmails", emails));
    await assertFails(writeMirror(hakon(), "publicGroupCards", cards));
    await assertFails(setDoc(doc(hakon(), "gatheringReaders/g-intern_kari"), { gatheringId: "g-intern", personId: "kari" }));
  });

  test("oppdaterer en gammel tildeling som mangler navn, også når id ligger lagret i dokumentet", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await setDoc(doc(db, "assignments/a-gammel"), {
        id: "a-gammel",
        taskId: "task-1",
        personId: "ola",
        response: "pending",
      });
    });
    const old: Assignment = { id: "a-gammel", taskId: "task-1", personId: "ola", response: "pending" };
    const patches = assignmentAccessPatches([old], mirrorTasks, mirrorGatherings, mirrorPersons);
    expect(patches).toEqual([
      { id: "a-gammel", personName: "Ola Hansen", gatheringId: "g-apen", gatheringGroupId: "group-lyd", gatheringPublic: true },
    ]);

    const db = kari();
    const batch = writeBatch(db);
    for (const patch of patches) {
      const { id, ...fields } = patch;
      batch.update(doc(db, "assignments", id), fields);
    }
    await assertSucceeds(batch.commit());

    const stored = (await getDoc(doc(db, "assignments/a-gammel"))).data();
    expect(stored).toMatchObject({
      id: "a-gammel",
      personName: "Ola Hansen",
      gatheringId: "g-apen",
      gatheringGroupId: "group-lyd",
      gatheringPublic: true,
      response: "pending",
    });

    await assertFails(updateDoc(doc(hakon(), "assignments/a-gammel"), {
      personName: "Noen andre", gatheringId: "g-apen", gatheringGroupId: "group-lyd", gatheringPublic: true,
    }));
  });
});

describe("Forslag om nye medlemmer", () => {
  const storedProposal = (groupId: string, proposedBy: string, name: string) => {
    const built = buildMemberProposal({ groupId, proposedBy, name });
    if (!built) throw new Error("navnet kan ikke lagres");
    return { built, fields: sanitizeForFirestore(documentFields(built)) };
  };

  test("leder og nestleder sender et navn, og bare administrator behandler det", async () => {
    const db = ola();
    const { built, fields } = storedProposal("group-lyd", "ola", "  Anne  Berg ");
    expect(fields).not.toHaveProperty("id");
    expect(Object.keys(fields).sort()).toEqual(["groupId", "name", "proposedAt", "proposedBy", "status"]);
    expect(fields).toMatchObject({ groupId: "group-lyd", name: "Anne Berg", proposedBy: "ola", status: "pending" });

    await assertFails(setDoc(doc(db, `memberProposals/${built.id}`), sanitizeForFirestore(built)));
    await assertFails(setDoc(doc(db, `memberProposals/${built.id}`), { ...fields, phone: "99000000" }));
    await assertFails(setDoc(doc(db, "memberProposals/annens"), { ...fields, proposedBy: "hakon" }));
    await assertSucceeds(setDoc(doc(db, `memberProposals/${built.id}`), fields));

    await assertFails(getDocs(query(collection(hakon(), "memberProposals"), where("groupId", "==", "group-lyd"))));
    await assertFails(getDoc(doc(hakon(), `memberProposals/${built.id}`)));
    await assertFails(all(hakon(), "memberProposals"));
    await assertSucceeds(getDocs(query(collection(db, "memberProposals"), where("groupId", "==", "group-lyd"))));
    await assertFails(all(db, "memberProposals"));
    await assertFails(setDoc(doc(db, "memberProposals/intern"), { ...fields, groupId: "group-intern" }));

    await assertSucceeds(getDocs(query(collection(kari(), "memberProposals"), where("status", "==", "pending"))));
    await assertFails(updateDoc(doc(db, `memberProposals/${built.id}`), { status: "added" }));
    await assertFails(updateDoc(doc(kari(), `memberProposals/${built.id}`), { status: "added" }));
    await assertSucceeds(updateDoc(doc(kari(), `memberProposals/${built.id}`), { status: "added", decidedAt: "2026-10-12T12:00:00.000Z" }));
    await assertFails(updateDoc(doc(kari(), `memberProposals/${built.id}`), { status: "dismissed" }));
    await assertFails(deleteDoc(doc(db, `memberProposals/${built.id}`)));

    const second = storedProposal("group-lyd", "ola", "Per");
    await assertSucceeds(setDoc(doc(db, `memberProposals/${second.built.id}`), second.fields));
    await assertFails(deleteDoc(doc(hakon(), `memberProposals/${second.built.id}`)));
    await assertSucceeds(deleteDoc(doc(db, `memberProposals/${second.built.id}`)));

    await env.withSecurityRulesDisabled(async (context) => {
      const open = context.firestore() as unknown as Firestore;
      await updateDoc(doc(open, "groups/group-lyd"), { deputyLeaderIds: ["hakon"] });
    });
    const asDeputy = storedProposal("group-lyd", "hakon", "Liv");
    await assertSucceeds(setDoc(doc(hakon(), `memberProposals/${asDeputy.built.id}`), asDeputy.fields));
    await assertSucceeds(getDocs(query(collection(hakon(), "memberProposals"), where("groupId", "==", "group-lyd"), where("status", "==", "pending"))));
  });
});

describe("Svar på tildelinger", () => {
  test("forfall skrives som flere svar i én sending, uten grunn", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await setDoc(doc(db, "assignments/a-extra"), {
        taskId: "task-1", personId: "hakon", response: "pending", personName: "Håkon Tveit",
        gatheringId: "g-apen", gatheringGroupId: "group-lyd", gatheringPublic: true,
      });
    });
    const at = "2026-10-12T12:00:00.000Z";
    const db = hakon();
    const batch = writeBatch(db);
    batch.update(doc(db, "assignments/a1"), absenceFields("confirmed", at));
    batch.update(doc(db, "assignments/a-extra"), absenceFields("pending", at));
    batch.update(doc(db, "tasks/task-1"), { status: "open" });
    await assertSucceeds(batch.commit());

    await assertFails(updateDoc(doc(hakon(), "assignments/a-intern"), { response: "declined", respondedAt: at }));
    await assertFails(deleteDoc(doc(hakon(), "assignments/a1")));
    await assertSucceeds(updateDoc(doc(ola(), "assignments/a1"), absenceFields("withdrawn", at)));
    await assertSucceeds(deleteDoc(doc(ola(), "assignments/a-extra")));
    await assertFails(updateDoc(doc(ola(), "assignments/a-intern"), { response: "declined", respondedAt: at }));
  });

  test("en tildeling kan ikke lagres med withdrawalReason", async () => {
    const built = buildAssignment("task-1", "hakon", "pending", {
      personName: "Håkon Tveit",
      gatheringId: "g-apen",
      gatheringGroupId: "group-lyd",
      gatheringPublic: true,
    });
    const fields = sanitizeForFirestore(documentFields(built));
    await assertFails(setDoc(doc(hakon(), `assignments/${built.id}`), { ...fields, withdrawalReason: "Syk" }));
    await assertFails(setDoc(doc(kari(), "assignments/med-grunn"), { ...fields, withdrawalReason: "Syk" }));
    await assertFails(updateDoc(doc(hakon(), "assignments/a1"), { response: "withdrawn", respondedAt: "2026-10-12T12:00:00.000Z", withdrawalReason: "Syk" }));
    await assertFails(updateDoc(doc(kari(), "assignments/a1"), { withdrawalReason: "Syk" }));
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await updateDoc(doc(db, "assignments/a1"), { withdrawalReason: "Syk" });
    });
    await assertSucceeds(updateDoc(doc(kari(), "assignments/a1"), { withdrawalReason: deleteField() }));
  });

  test("en frivillig kan ikke avlyse en oppgave", async () => {
    await assertFails(updateDoc(doc(hakon(), "tasks/task-1"), { status: "cancelled" }));
    await assertSucceeds(updateDoc(doc(ola(), "tasks/task-1"), { status: "cancelled" }));
    await assertFails(updateDoc(doc(hakon(), "tasks/task-1"), { status: "open" }));
    await assertSucceeds(updateDoc(doc(kari(), "tasks/task-1"), { status: "open" }));
  });

  test("hvem som kommer, spørres for arrangementet, ikke for hele samlingen", async () => {
    const coming = buildAttendance("g-apen", "ola", "attending");
    await assertSucceeds(setDoc(doc(ola(), `gatheringAttendances/${coming.id}`), sanitizeForFirestore(coming)));
    const db = hakon();
    await assertSucceeds(getDocs(query(collection(db, "gatheringAttendances"), where("gatheringId", "==", "g-apen"))));
    await assertFails(all(db, "gatheringAttendances"));
    await assertFails(getDocs(query(collection(db, "gatheringAttendances"), where("gatheringId", "==", "g-intern"))));
    await assertSucceeds(getDocs(query(collection(db, "gatheringAttendances"), where("personId", "==", "hakon"))));
  });
});

describe("Nyhetsbrevet", () => {
  const KEY = "abcdefghijklmnopqrstuvwxyz012345";

  test("den som har lenken, melder seg av uten å logge inn, og ser at det er gjort, men kan ikke liste eller angre", async () => {
    await assertSucceeds(setDoc(doc(visitor(), "newsletterOptOuts", KEY), { at: "2026-10-15T10:00:00.000Z" }));
    expect((await getDoc(doc(visitor(), "newsletterOptOuts", KEY))).exists()).toBe(true);
    // Twice is not allowed: the page asks first
    await assertFails(setDoc(doc(visitor(), "newsletterOptOuts", KEY), { at: "2026-10-15T11:00:00.000Z" }));
    await assertFails(getDocs(collection(visitor(), "newsletterOptOuts")));
    await assertFails(getDocs(collection(hakon(), "newsletterOptOuts")));
    await assertFails(deleteDoc(doc(visitor(), "newsletterOptOuts", KEY)));
    await assertFails(deleteDoc(doc(hakon(), "newsletterOptOuts", KEY)));
  });

  test("et merke som ikke er en nøkkel, eller som holder noe annet enn når, avvises", async () => {
    await assertFails(setDoc(doc(visitor(), "newsletterOptOuts", "prove"), { at: "2026-10-15T10:00:00.000Z" }));
    await assertFails(setDoc(doc(visitor(), "newsletterOptOuts", KEY), { at: "2026-10-15T10:00:00.000Z", personId: "ola" }));
    await assertFails(setDoc(doc(visitor(), "newsletterOptOuts", KEY), { at: 7 }));
  });

  test("administrator ser hvem som har meldt seg av, melder dem på igjen, og gir personene nøkler", async () => {
    await setDoc(doc(visitor(), "newsletterOptOuts", KEY), { at: "2026-10-15T10:00:00.000Z" });
    expect((await assertSucceeds(getDocs(collection(kari(), "newsletterOptOuts")))).size).toBe(1);
    await assertSucceeds(deleteDoc(doc(kari(), "newsletterOptOuts", KEY)));
    await assertSucceeds(updateDoc(doc(kari(), "persons", "ola"), { newsletterToken: KEY }));
    // A member cannot give themselves another key
    await assertFails(updateDoc(doc(hakon(), "persons", "hakon"), { newsletterToken: KEY }));
  });

  test("toppbildet leses av alle, og skrives bare av administrator", async () => {
    await assertSucceeds(setDoc(doc(kari(), "cms_settings", "newsletter-banner"), { recordType: "newsletterBanner", imageUrl: "/bildebibliotek/a.jpg", updatedAt: "1" }));
    await assertSucceeds(getDoc(doc(visitor(), "cms_settings", "newsletter-banner")));
    await assertFails(setDoc(doc(visitor(), "cms_settings", "newsletter-banner"), { recordType: "newsletterBanner", imageUrl: "/x.jpg" }));
    await assertFails(setDoc(doc(hakon(), "cms_settings", "newsletter-banner"), { recordType: "newsletterBanner", imageUrl: "/x.jpg" }));
    // The page's own record, with the log, is still closed to visitors
    await assertFails(getDoc(doc(visitor(), "cms_settings", "email")));
  });
});

describe("Møteleder og gudstjenesteleder endrer programmet", () => {
  // The programme of one gathering, written from Min side (src/utils/programEditor.ts)
  const PROGRAM = [{ id: "p1", time: "10:00", title: "Velkomst" }];
  const writeProgram = (db: Firestore, gatheringId: string, assignmentId: string, personId: string, personName: string) =>
    updateDoc(doc(db, `gatherings/${gatheringId}`), {
      programSchedule: PROGRAM,
      programEditedBy: { assignmentId, personId, personName },
      programEditedAt: "2026-10-26T10:00:00.000Z",
    });
  const mette = () => signedIn("mette@eksempel.no");
  const per = () => signedIn("per@eksempel.no");

  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      const put = (path: string, data: object) => setDoc(doc(db, path), data);
      await Promise.all([
        put("persons/mette", { name: "Mette Berg", email: "mette@eksempel.no", globalRole: "member" }),
        put("persons/per", { name: "Per Lund", email: "per@eksempel.no", globalRole: "member" }),
        put("logins/mette@eksempel.no", { personId: "mette", role: "member" }),
        put("logins/per@eksempel.no", { personId: "per", role: "member" }),
        put("cms_settings/role-moteleder", { recordType: "volunteerRole", name: "Møteleder" }),
        put("cms_settings/role-lyd", { recordType: "volunteerRole", name: "Lyd" }),
        put("gatherings/g-prog-1", { groupId: "group-lyd", title: "Møte", visibility: "offentlig", isPublic: true, programSchedule: [] }),
        put("gatherings/g-prog-2", { groupId: "group-intern", title: "Annet møte", visibility: "intern", isPublic: false, programSchedule: [] }),
        put("tasks/t-moteleder-1", { gatheringId: "g-prog-1", groupId: "group-lyd", volunteerRoleId: "role-moteleder", title: "Møteleder", status: "open" }),
        put("tasks/t-lyd-1", { gatheringId: "g-prog-1", groupId: "group-lyd", volunteerRoleId: "role-lyd", title: "Lyd", status: "open" }),
        put("tasks/t-gudstjeneste-1", { gatheringId: "g-prog-1", groupId: "group-lyd", title: "Gudstjenesteleder", status: "open" }),
        put("tasks/t-moteleder-avlyst", { gatheringId: "g-prog-1", groupId: "group-lyd", volunteerRoleId: "role-moteleder", title: "Møteleder", status: "cancelled" }),
        put("tasks/t-moteleder-2", { gatheringId: "g-prog-2", groupId: "group-intern", volunteerRoleId: "role-moteleder", title: "Møteleder", status: "open" }),
        put("assignments/am-mette", { taskId: "t-moteleder-1", personId: "mette", personName: "Mette Berg", response: "confirmed", gatheringId: "g-prog-1", gatheringGroupId: "group-lyd", gatheringPublic: true }),
        put("assignments/am-per-pending", { taskId: "t-moteleder-1", personId: "per", personName: "Per Lund", response: "pending", gatheringId: "g-prog-1", gatheringGroupId: "group-lyd", gatheringPublic: true }),
        put("assignments/am-mette-lyd", { taskId: "t-lyd-1", personId: "mette", personName: "Mette Berg", response: "confirmed", gatheringId: "g-prog-1", gatheringGroupId: "group-lyd", gatheringPublic: true }),
        put("assignments/am-per-gud", { taskId: "t-gudstjeneste-1", personId: "per", personName: "Per Lund", response: "confirmed", gatheringId: "g-prog-1", gatheringGroupId: "group-lyd", gatheringPublic: true }),
        put("assignments/am-mette-avlyst", { taskId: "t-moteleder-avlyst", personId: "mette", personName: "Mette Berg", response: "confirmed", gatheringId: "g-prog-1", gatheringGroupId: "group-lyd", gatheringPublic: true }),
      ]);
    });
  });

  test("den som har sagt ja til å lede, endrer programmet til det arrangementet, og bare det", async () => {
    await assertSucceeds(writeProgram(mette(), "g-prog-1", "am-mette", "mette", "Mette Berg"));
    expect((await getDoc(doc(kari(), "gatherings/g-prog-1"))).data()).toMatchObject({
      programEditedBy: { assignmentId: "am-mette", personId: "mette", personName: "Mette Berg" },
      programEditedAt: "2026-10-26T10:00:00.000Z",
    });
  });

  test("den som ikke har svart ja ennå, endrer ikke programmet", async () => {
    await assertFails(writeProgram(per(), "g-prog-1", "am-per-pending", "per", "Per Lund"));
  });

  test("en leder kan ikke endre programmet til et annet arrangement", async () => {
    await assertFails(writeProgram(mette(), "g-prog-2", "am-mette", "mette", "Mette Berg"));
  });

  test("tittel og tid kan ikke endres sammen med programmet", async () => {
    await assertFails(updateDoc(doc(mette(), "gatherings/g-prog-1"), {
      programSchedule: PROGRAM,
      programEditedBy: { assignmentId: "am-mette", personId: "mette", personName: "Mette Berg" },
      programEditedAt: "2026-10-26T10:00:00.000Z",
      title: "Endret",
    }));
    await assertFails(updateDoc(doc(mette(), "gatherings/g-prog-1"), {
      programSchedule: PROGRAM,
      programEditedBy: { assignmentId: "am-mette", personId: "mette", personName: "Mette Berg" },
      programEditedAt: "2026-10-26T10:00:00.000Z",
      startsAt: "2026-11-01T10:00:00.000Z",
    }));
  });

  test("oppgaven må være en som leder: en med rollen Lyd gir ingen rett", async () => {
    await assertFails(writeProgram(mette(), "g-prog-1", "am-mette-lyd", "mette", "Mette Berg"));
  });

  test("man kan ikke oppgi en annens bekreftede oppgave som sin egen", async () => {
    // Per's confirmed leading assignment, named by Mette
    await assertFails(writeProgram(mette(), "g-prog-1", "am-per-gud", "mette", "Mette Berg"));
    // Mette's assignment, named as Per's
    await assertFails(writeProgram(mette(), "g-prog-1", "am-mette", "per", "Per Lund"));
  });

  test("en oppgave som heter Gudstjenesteleder uten rolle-id, gir rett", async () => {
    await assertSucceeds(writeProgram(per(), "g-prog-1", "am-per-gud", "per", "Per Lund"));
  });

  test("en avlyst oppgave gir ingen rett", async () => {
    await assertFails(writeProgram(mette(), "g-prog-1", "am-mette-avlyst", "mette", "Mette Berg"));
  });

  test("gruppeleder og administrator endrer fortsatt arrangementet som før", async () => {
    await assertSucceeds(updateDoc(doc(ola(), "gatherings/g-prog-1"), { title: "Møte med gjest" }));
    await assertSucceeds(updateDoc(doc(kari(), "gatherings/g-prog-1"), { title: "Møte" }));
  });
});

describe("En nettredaktør", () => {
  test("skriver nettsiden: sider, nyheter, taler, bilder, innstillingene og versjonene i historikken", async () => {
    const db = kristine();
    await assertSucceeds(setDoc(doc(db, "cms_pages/p-ny"), { title: "Ny side", isPublished: false }));
    await assertSucceeds(updateDoc(doc(db, "cms_pages/p-pub"), { title: "Om menigheten" }));
    await assertSucceeds(setDoc(doc(db, "cms_news/n2"), { title: "Nyhet" }));
    await assertSucceeds(updateDoc(doc(db, "cms_sermons/s1"), { title: "Tale" }));
    await assertSucceeds(setDoc(doc(db, "cms_media/md2"), { name: "Bilde" }));
    await assertSucceeds(updateDoc(doc(db, "cms_settings/global"), { siteName: "Fjordvik" }));
    await assertSucceeds(setDoc(doc(db, "cms_settings/version-1"), { recordType: "contentVersion", targetId: "p-pub" }));
    await assertSucceeds(deleteDoc(doc(db, "cms_settings/version-1")));
  });

  test("gir et arrangement bilde, tekst og synlighet, men endrer ikke tid, tittel eller gruppe", async () => {
    const db = kristine();
    await assertSucceeds(updateDoc(doc(db, "gatherings/g-apen"), { imageUrl: "/bilde.jpg", summary: "Velkommen", visibility: "fremhevet", isPublic: true }));
    await assertFails(updateDoc(doc(db, "gatherings/g-apen"), { title: "Noe annet" }));
    await assertFails(updateDoc(doc(db, "gatherings/g-apen"), { groupId: "group-intern" }));
    await assertFails(deleteDoc(doc(db, "gatherings/g-apen")));
  });

  test("rører ikke registeret, gruppene, planleggingen, innloggingene eller oppsettet", async () => {
    const db = kristine();
    await assertFails(getDoc(doc(db, "persons/kari")));
    await assertFails(getDocs(collection(db, "persons")));
    await assertFails(updateDoc(doc(db, "persons/kristine"), { globalRole: "admin" }));
    await assertFails(setDoc(doc(db, "logins/kristine@eksempel.no"), { personId: "kristine", role: "admin" }));
    await assertFails(updateDoc(doc(db, "groups/group-lyd"), { name: "Ny" }));
    await assertFails(updateDoc(doc(db, "tasks/task-1"), { title: "Ny" }));
    await assertFails(updateDoc(doc(db, "cms_settings/addons"), { on: { visits: false } }));
    await assertFails(updateDoc(doc(db, "cms_settings/operating-mode"), { mode: "demo" }));
    await assertFails(updateDoc(doc(db, "cms_settings/role-1"), { name: "Ny" }));
    await assertFails(updateDoc(doc(db, "cms_staff/st1"), { name: "Ny" }));
    await assertFails(updateDoc(doc(db, "publicProfiles/liv"), { publicTitle: "Ny" }));
  });

  test("et vanlig medlem skriver fortsatt ikke nettsiden", async () => {
    await assertFails(updateDoc(doc(hakon(), "cms_pages/p-pub"), { title: "Ny" }));
    await assertFails(updateDoc(doc(hakon(), "gatherings/g-apen"), { summary: "Ny" }));
  });
});

describe("Semesterplanen", () => {
  const plan = { recordType: "semesterPlan", name: "Våren", firstDay: "2027-01-01", lastDay: "2027-06-01", answerBy: "2026-12-01", opensAt: "2026-10-27T17:00:00.000Z", createdAt: "2026-10-27T10:00:00.000Z" };
  const answerOf = (personId: string) => ({ recordType: "semesterAnswer", planId: "semester-1", personId, passed: ["g-apen"], declined: [], round: plan.opensAt, updatedAt: "2026-10-27T18:00:00.000Z" });

  test("bare administrator frigir en plan, og et medlem leser den", async () => {
    await assertFails(setDoc(doc(hakon(), "cms_settings/semester-1"), plan));
    await assertSucceeds(setDoc(doc(kari(), "cms_settings/semester-1"), plan));
    await assertSucceeds(getDocs(query(collection(hakon(), "cms_settings"), where("recordType", "==", "semesterPlan"))));
    await assertFails(getDocs(query(collection(visitor(), "cms_settings"), where("recordType", "==", "semesterPlan"))));
  });

  test("et medlem skriver sitt eget svar, steg for steg, og ingen andres", async () => {
    const db = hakon();
    await assertSucceeds(setDoc(doc(db, "cms_settings/semester-answer-semester-1-hakon"), answerOf("hakon"), { merge: true }));
    await assertSucceeds(
      setDoc(doc(db, "cms_settings/semester-answer-semester-1-hakon"), { recordType: "semesterAnswer", planId: "semester-1", personId: "hakon", declined: arrayUnion("g-intern"), finishedAt: "2026-10-27T18:05:00.000Z" }, { merge: true })
    );
    await assertSucceeds(
      setDoc(doc(db, "cms_settings/semester-answer-semester-1-hakon"), { recordType: "semesterAnswer", planId: "semester-1", personId: "hakon", passed: [], finishedAt: deleteField() }, { merge: true })
    );
    // Someone else's answer, under their id or under one's own
    await assertFails(setDoc(doc(db, "cms_settings/semester-answer-semester-1-ola"), answerOf("ola")));
    await assertFails(setDoc(doc(db, "cms_settings/semester-answer-semester-1-hakon"), answerOf("ola")));
    // Under another id, or with more in it
    await assertFails(setDoc(doc(db, "cms_settings/svar-hakon"), answerOf("hakon")));
    await assertFails(setDoc(doc(db, "cms_settings/semester-answer-semester-1-hakon"), { ...answerOf("hakon"), role: "admin" }));
    // Not a way to change other marked documents
    await assertFails(setDoc(doc(db, "cms_settings/role-1"), answerOf("hakon")));
  });

  test("et medlem kan ikke ta over et svar som er en annens", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore() as unknown as Firestore, "cms_settings/semester-answer-semester-1-ola"), answerOf("ola"));
    });
    await assertFails(setDoc(doc(hakon(), "cms_settings/semester-answer-semester-1-ola"), { passed: arrayUnion("g-intern") }, { merge: true }));
    await assertSucceeds(setDoc(doc(ola(), "cms_settings/semester-answer-semester-1-ola"), { passed: arrayUnion("g-intern") }, { merge: true }));
    await assertFails(deleteDoc(doc(ola(), "cms_settings/semester-answer-semester-1-ola")));
    await assertSucceeds(deleteDoc(doc(kari(), "cms_settings/semester-answer-semester-1-ola")));
  });
});

describe("Loggen over forespørsler om innloggingslenke", () => {
  test("bare en administrator leser den, og ingen skriver i den", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore() as unknown as Firestore, "loginRequests/r1"), { email: "ola@eksempel.no", at: "2026-11-20T10:00:00.000Z", inRegister: true, result: "sent" });
    });
    await assertSucceeds(getDocs(collection(kari(), "loginRequests")));
    await assertFails(getDocs(collection(hakon(), "loginRequests")));
    await assertFails(getDocs(collection(visitor(), "loginRequests")));
    await assertFails(setDoc(doc(kari(), "loginRequests/ny"), { email: "fremmed@eksempel.no", at: "2026-11-21T10:00:00.000Z", inRegister: false, result: "sent" }));
    await assertFails(deleteDoc(doc(kari(), "loginRequests/r1")));
  });
});

describe("Listene over personer", () => {
  test("bare en administrator leser og skriver dem, også den som er lagt inn av en annen", async () => {
    const list = { id: "liste-1", name: "Husgrupper", kind: "filter", filter: { roles: ["leader"], categories: ["husgruppe"] }, createdAt: "2026-11-24T10:00:00.000Z", updatedAt: "2026-11-24T10:00:00.000Z", createdBy: "kari" };
    await assertSucceeds(setDoc(doc(kari(), "emailLists/liste-1"), list));
    await assertSucceeds(getDocs(collection(kari(), "emailLists")));
    await assertSucceeds(updateDoc(doc(kari(), "emailLists/liste-1"), { name: "Husgruppeledere" }));
    await assertSucceeds(deleteDoc(doc(kari(), "emailLists/liste-1")));
  });

  test("et medlem, en gruppeleder og en besøkende ser ikke listene og kan ikke lagre dem", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore() as unknown as Firestore, "emailLists/liste-2"), { name: "Styret", kind: "fixed", personIds: ["ola"], createdBy: "kari" });
    });
    await assertFails(getDocs(collection(ola(), "emailLists")));
    await assertFails(getDoc(doc(hakon(), "emailLists/liste-2")));
    await assertFails(getDoc(doc(visitor(), "emailLists/liste-2")));
    await assertFails(setDoc(doc(hakon(), "emailLists/liste-3"), { name: "Min", kind: "fixed", personIds: [], createdBy: "hakon" }));
    await assertFails(deleteDoc(doc(ola(), "emailLists/liste-2")));
  });
});

describe("Personoversikt for gruppeledere", () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await Promise.all([
        setDoc(doc(db, "groupDirectory/group-intern_kari"), {
          groupId: "group-intern",
          personId: "kari",
          name: "Kari Nordmann",
          phone: "99 00 11 22",
        }),
        setDoc(doc(db, "groupLeaderEmails/group-intern_kari"), {
          groupId: "group-intern",
          personId: "kari",
          email: "kari@menigheten.no",
        }),
      ]);
    });
  });

  test("når leaderPersonOverviewScope mangler eller er 'own_group', leser gruppeleder ikke andre grupper, deres katalog eller deres tildelinger", async () => {
    // Default seed omits leaderPersonOverviewScope
    await assertFails(getDoc(doc(ola(), "groups/group-intern")));
    await assertFails(all(ola(), "groups"));
    await assertFails(getDoc(doc(ola(), "groupDirectory/group-intern_kari")));
    await assertFails(getDocs(query(collection(ola(), "groupDirectory"), where("groupId", "==", "group-intern"))));
    await assertFails(all(ola(), "groupDirectory"));
    await assertFails(getDoc(doc(ola(), "assignments/a-intern")));
    await assertFails(getDocs(query(collection(ola(), "assignments"), where("gatheringGroupId", "==", "group-intern"))));
    await assertFails(all(ola(), "assignments"));

    // Explicit 'own_group' behaves identically
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await updateDoc(doc(db, "cms_settings/addons"), { leaderPersonOverviewScope: "own_group" });
    });

    await assertFails(getDoc(doc(ola(), "groups/group-intern")));
    await assertFails(getDoc(doc(ola(), "groupDirectory/group-intern_kari")));
    await assertFails(getDocs(query(collection(ola(), "groupDirectory"), where("groupId", "==", "group-intern"))));
    await assertFails(getDoc(doc(ola(), "assignments/a-intern")));
  });

  test("når leaderPersonOverviewScope er 'all_groups', leser gruppeleder alle grupper, katalogen og tildelinger, men ikke personregisteret, leder-e-post eller skrive andre grupper", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await updateDoc(doc(db, "cms_settings/addons"), { leaderPersonOverviewScope: "all_groups" });
    });

    // Ola (isGroupLeader: true) can read all groups, groupDirectory, and assignments
    await assertSucceeds(getDoc(doc(ola(), "groups/group-intern")));
    await assertSucceeds(all(ola(), "groups"));
    await assertSucceeds(getDoc(doc(ola(), "groupDirectory/group-intern_kari")));
    await assertSucceeds(getDocs(query(collection(ola(), "groupDirectory"), where("groupId", "==", "group-intern"))));
    await assertSucceeds(all(ola(), "groupDirectory"));
    await assertSucceeds(getDoc(doc(ola(), "assignments/a-intern")));
    await assertSucceeds(getDocs(query(collection(ola(), "assignments"), where("gatheringGroupId", "==", "group-intern"))));
    await assertSucceeds(all(ola(), "assignments"));

    // Ola STILL cannot read persons or groupLeaderEmails for group-intern
    await assertFails(getDoc(doc(ola(), "persons/kari")));
    await assertFails(all(ola(), "persons"));
    await assertFails(getDoc(doc(ola(), "groupLeaderEmails/group-intern_kari")));
    await assertFails(getDocs(query(collection(ola(), "groupLeaderEmails"), where("groupId", "==", "group-intern"))));
    await assertFails(all(ola(), "groupLeaderEmails"));
    await assertFails(getDoc(doc(ola(), "groupMessages/m2")));
    await assertFails(all(ola(), "groupMessages"));

    // Ola STILL cannot create, update, or delete other groups, tasks, or assignments
    await assertFails(setDoc(doc(ola(), "groups/group-ny"), { name: "Ny", isPublic: false, leaderIds: ["ola"], memberIds: [] }));
    await assertFails(updateDoc(doc(ola(), "groups/group-intern"), { name: "Endret" }));
    await assertFails(deleteDoc(doc(ola(), "groups/group-intern")));

    await assertFails(setDoc(doc(ola(), "tasks/task-intern-ny"), { gatheringId: "g-intern", groupId: "group-intern", title: "Ny", status: "open" }));
    await assertFails(updateDoc(doc(ola(), "tasks/task-2"), { title: "Endret" }));
    await assertFails(deleteDoc(doc(ola(), "tasks/task-2")));

    await assertFails(setDoc(doc(ola(), "assignments/a-intern-ny"), {
      taskId: "task-2", personId: "kari", personName: "Kari Nordmann", response: "pending",
      gatheringId: "g-intern", gatheringGroupId: "group-intern", gatheringPublic: false,
      nameGroupId: "group-intern", assignedAt: "2026-10-12T10:00:00.000Z",
    }));
    await assertFails(updateDoc(doc(ola(), "assignments/a-intern"), { response: "confirmed", respondedAt: "2026-10-12T10:00:00.000Z" }));
    await assertFails(deleteDoc(doc(ola(), "assignments/a-intern")));

    // Plain member Håkon (without isGroupLeader: true) STILL cannot read other groups, directory, or assignments
    await assertFails(getDoc(doc(hakon(), "groups/group-intern")));
    await assertFails(all(hakon(), "groups"));
    await assertFails(getDoc(doc(hakon(), "groupDirectory/group-intern_kari")));
    await assertFails(getDocs(query(collection(hakon(), "groupDirectory"), where("groupId", "==", "group-intern"))));
    await assertFails(all(hakon(), "groupDirectory"));
    await assertFails(getDoc(doc(hakon(), "assignments/a-intern")));
    await assertFails(all(hakon(), "assignments"));
  });

  test("gruppeleder leser tildeling for oppgave som tilhører egen gruppe på intern samling, og oppgaver kan opprettes med taskGroupId", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await Promise.all([
        setDoc(doc(db, "tasks/task-lyd-intern"), { gatheringId: "g-intern", groupId: "group-lyd", title: "Lyd på ledermøte", status: "open" }),
        setDoc(doc(db, "assignments/a-lyd-intern"), {
          taskId: "task-lyd-intern", personId: "kari", personName: "Kari Nordmann", response: "pending",
          gatheringId: "g-intern", gatheringGroupId: "group-intern", gatheringPublic: false,
          taskGroupId: "group-lyd",
        }),
      ]);
    });

    // Even with 'own_group' (default), Ola reads assignment whose taskGroupId is group-lyd
    await assertSucceeds(getDoc(doc(ola(), "assignments/a-lyd-intern")));
    // Håkon (plain member of group-lyd, not leader) cannot read it
    await assertFails(getDoc(doc(hakon(), "assignments/a-lyd-intern")));

    // Member self-claim with optional taskGroupId succeeds
    const selfClaim = buildAssignment("task-1", "hakon", "confirmed", {
      personName: "Håkon Tveit",
      gatheringId: "g-apen",
      gatheringGroupId: "group-lyd",
      taskGroupId: "group-lyd",
      gatheringPublic: true,
    });
    await assertSucceeds(setDoc(doc(hakon(), `assignments/${selfClaim.id}`), sanitizeForFirestore(documentFields(selfClaim))));

    // Group leader assignment with optional taskGroupId succeeds
    const leaderAssign = buildAssignment("task-lyd-intern", "hakon", "pending", {
      personName: "Håkon Tveit",
      gatheringId: "g-intern",
      gatheringGroupId: "group-intern",
      taskGroupId: "group-lyd",
      gatheringPublic: false,
      nameGroupId: "group-lyd",
    });
    await assertSucceeds(setDoc(doc(ola(), `assignments/${leaderAssign.id}`), sanitizeForFirestore(documentFields(leaderAssign))));
  });
});

describe("Navneliste og vikar-tildeling (memberNames)", () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await Promise.all([
        setDoc(doc(db, "memberNames/liv"), { personId: "liv", name: "Liv Pastor" }),
        setDoc(doc(db, "memberNames/kari"), { personId: "kari", name: "Kari Nordmann" }),
        setDoc(doc(db, "tasks/task-lyd-intern"), {
          gatheringId: "g-intern",
          groupId: "group-lyd",
          title: "Lyd på ledermøte",
          status: "open",
        }),
      ]);
    });
  });

  test("administrator leser og skriver memberNames, gruppeleder bare leser, vanlig medlem og besøkende avvises", async () => {
    // Admin reads, creates, updates, deletes valid documents
    await assertSucceeds(getDoc(doc(kari(), "memberNames/liv")));
    await assertSucceeds(all(kari(), "memberNames"));
    await assertSucceeds(setDoc(doc(kari(), "memberNames/hakon"), { personId: "hakon", name: "Håkon Tveit" }));
    await assertSucceeds(updateDoc(doc(kari(), "memberNames/hakon"), { name: "Håkon Ny" }));
    await assertSucceeds(deleteDoc(doc(kari(), "memberNames/hakon")));

    // Extra fields, missing/empty name, or mismatched personId are rejected even for admin
    await assertFails(setDoc(doc(kari(), "memberNames/hakon"), { personId: "hakon", name: "Håkon Tveit", email: "hakon@eksempel.no" }));
    await assertFails(setDoc(doc(kari(), "memberNames/hakon"), { personId: "hakon", name: "" }));
    await assertFails(setDoc(doc(kari(), "memberNames/hakon"), { personId: "ola", name: "Håkon Tveit" }));
    await assertFails(setDoc(doc(kari(), "memberNames/hakon"), { personId: "hakon" }));

    // Group leader (isGroupLeader: true) can get and list memberNames, but cannot write
    await assertSucceeds(getDoc(doc(ola(), "memberNames/liv")));
    await assertSucceeds(all(ola(), "memberNames"));
    await assertFails(setDoc(doc(ola(), "memberNames/hakon"), { personId: "hakon", name: "Håkon Tveit" }));
    await assertFails(updateDoc(doc(ola(), "memberNames/liv"), { name: "Endret" }));
    await assertFails(deleteDoc(doc(ola(), "memberNames/liv")));

    // Plain member and unauthenticated visitor cannot read or write memberNames
    for (const db of [hakon(), visitor()]) {
      await assertFails(getDoc(doc(db, "memberNames/liv")));
      await assertFails(all(db, "memberNames"));
      await assertFails(setDoc(doc(db, "memberNames/ny"), { personId: "ny", name: "Ny" }));
      await assertFails(deleteDoc(doc(db, "memberNames/liv")));
    }
  });

  test("gruppeleder kan sette vikar fra memberNames på oppgave i egen gruppe, og kan ikke omgå gruppe eller navn", async () => {
    // Liv is NOT in group-lyd, so Ola assigns her as a substitute via memberNames + taskGroupId
    const sub = buildAssignment("task-lyd-intern", "liv", "pending", {
      personName: "Liv Pastor",
      gatheringId: "g-intern",
      gatheringGroupId: "group-intern",
      taskGroupId: "group-lyd",
      gatheringPublic: false,
    });
    const subFields = sanitizeForFirestore(documentFields(sub));
    await assertSucceeds(setDoc(doc(ola(), `assignments/${sub.id}`), subFields));

    // tendsAssignment() still lets Ola update response or delete the substitute assignment via tasks/{taskId}.groupId
    await assertSucceeds(updateDoc(doc(ola(), `assignments/${sub.id}`), { response: "confirmed", respondedAt: "2026-10-12T10:00:00.000Z" }));
    await assertSucceeds(deleteDoc(doc(ola(), `assignments/${sub.id}`)));

    // Fails when taskGroupId does not match the task's actual groupId (task-2 belongs to group-intern)
    const wrongTaskGroup = buildAssignment("task-2", "liv", "pending", {
      personName: "Liv Pastor",
      gatheringId: "g-intern",
      gatheringGroupId: "group-intern",
      taskGroupId: "group-lyd",
      gatheringPublic: false,
    });
    await assertFails(setDoc(doc(ola(), `assignments/${wrongTaskGroup.id}`), sanitizeForFirestore(documentFields(wrongTaskGroup))));

    // Fails when caller does not lead the task's group (group-intern is led by Kari, not Ola)
    const unledGroup = buildAssignment("task-2", "liv", "pending", {
      personName: "Liv Pastor",
      gatheringId: "g-intern",
      gatheringGroupId: "group-intern",
      taskGroupId: "group-intern",
      gatheringPublic: false,
    });
    await assertFails(setDoc(doc(ola(), `assignments/${unledGroup.id}`), sanitizeForFirestore(documentFields(unledGroup))));

    // Fails when a plain member (Håkon, not a leader of group-lyd) attempts substitute assignment
    const memberAttempt = buildAssignment("task-1", "liv", "pending", {
      personName: "Liv Pastor",
      gatheringId: "g-apen",
      gatheringGroupId: "group-lyd",
      taskGroupId: "group-lyd",
      gatheringPublic: true,
    });
    await assertFails(setDoc(doc(hakon(), `assignments/${memberAttempt.id}`), sanitizeForFirestore(documentFields(memberAttempt))));

    // Fails when personName does not match memberNames/{personId}.name
    const wrongName = buildAssignment("task-lyd-intern", "liv", "pending", {
      personName: "Falskt Navn",
      gatheringId: "g-intern",
      gatheringGroupId: "group-intern",
      taskGroupId: "group-lyd",
      gatheringPublic: false,
    });
    await assertFails(setDoc(doc(ola(), `assignments/${wrongName.id}`), sanitizeForFirestore(documentFields(wrongName))));

    // Fails when extra fields are included
    await assertFails(setDoc(doc(ola(), `assignments/${sub.id}-extra`), { ...subFields, withdrawalReason: "Syk" }));
  });
});
