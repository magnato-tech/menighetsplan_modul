import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, test } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc, type Firestore } from "firebase/firestore";

// The rules for Utleie (rentalObjects, rentalTenants, rentalBookings) in ../firestore.rules, run against Firebase's local
// emulator. Everyone here is made up.
//
//   npm test        (in this folder; starts the emulators, runs this, stops them)

let env: RulesTestEnvironment;

const signedIn = (email: string, verified = true): Firestore =>
  env.authenticatedContext(`uid-${email}`, { email, email_verified: verified }).firestore() as unknown as Firestore;

const visitor = (): Firestore => env.unauthenticatedContext().firestore() as unknown as Firestore;
const stranger = (): Firestore => signedIn("fremmed@eksempel.no");
const unconfirmedAdmin = (): Firestore => signedIn("anna@menigheten.no", false);
const admin = (): Firestore => signedIn("anna@menigheten.no");
const member = (): Firestore => signedIn("mona@eksempel.no");
const leader = (): Firestore => signedIn("lars@eksempel.no");
const editor = (): Firestore => signedIn("rolf@eksempel.no");
const clerk = (): Firestore => signedIn("kari@eksempel.no");

const NOW = "2026-12-03T10:00:00.000Z";
const LATER = "2026-12-03T12:00:00.000Z";

const OBJECT = { name: "Kirkehuset", active: true };
const TENANT = { name: "Ola Leietaker", type: "privat" };
const booking = (status: string) => ({ objectId: "objekt-1", tenantId: "leietaker-1", startsAt: NOW, endsAt: LATER, status });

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
      put("persons/anna", { name: "Anna Administrator", email: "anna@menigheten.no", globalRole: "admin" }),
      put("logins/anna@menigheten.no", { personId: "anna", role: "admin" }),
      put("persons/mona", { name: "Mona Medlem", email: "mona@eksempel.no", globalRole: "member" }),
      put("logins/mona@eksempel.no", { personId: "mona", role: "member" }),
      put("persons/lars", { name: "Lars Leder", email: "lars@eksempel.no", globalRole: "member" }),
      put("logins/lars@eksempel.no", { personId: "lars", role: "member" }),
      put("groups/gruppe-lyd", { name: "Lyd og bilde", isPublic: true, leaderIds: ["lars"], memberIds: ["mona"] }),
      put("persons/rolf", { name: "Rolf Redaktør", email: "rolf@eksempel.no", globalRole: "nettredaktor" }),
      put("logins/rolf@eksempel.no", { personId: "rolf", role: "nettredaktor" }),
      put("persons/kari", { name: "Kari Kasserer", email: "kari@eksempel.no", globalRole: "member", membershipClerk: true }),
      put("logins/kari@eksempel.no", { personId: "kari", role: "member" }),
      put("rentalObjects/objekt-1", OBJECT),
      put("rentalTenants/leietaker-1", TENANT),
      put("rentalBookings/booking-forespurt", booking("forespurt")),
      put("rentalBookings/booking-bekreftet", booking("bekreftet")),
      put("rentalBookings/booking-avslatt", booking("avslatt")),
    ]);
  });
});

const PATHS = ["rentalObjects/objekt-1", "rentalTenants/leietaker-1", "rentalBookings/booking-bekreftet"];
const COLLECTIONS = ["rentalObjects", "rentalTenants", "rentalBookings"];

describe("Utleie: den som ikke er administrator", () => {
  test("en besøkende, en ukjent innlogget og en administrator med ubekreftet e-post kommer ingen vei", async () => {
    for (const db of [visitor(), stranger(), unconfirmedAdmin()]) {
      for (const path of PATHS) {
        await assertFails(getDoc(doc(db, path)));
        await assertFails(setDoc(doc(db, path), { name: "Nytt" }));
        await assertFails(deleteDoc(doc(db, path)));
      }
      for (const name of COLLECTIONS) await assertFails(getDocs(collection(db, name)));
    }
  });

  test("et vanlig medlem, en gruppeleder, en nettredaktør og en medlemsansvarlig kommer ingen vei", async () => {
    for (const db of [member(), leader(), editor(), clerk()]) {
      for (const path of PATHS) {
        await assertFails(getDoc(doc(db, path)));
        await assertFails(setDoc(doc(db, path), { name: "Nytt" }));
        await assertFails(updateDoc(doc(db, path), { name: "Annet" }));
        await assertFails(deleteDoc(doc(db, path)));
      }
      for (const name of COLLECTIONS) await assertFails(getDocs(collection(db, name)));
    }
  });
});

describe("Utleie: utleieobjekter", () => {
  test("administratoren leser, oppretter og endrer, men kan ikke slette", async () => {
    await assertSucceeds(getDoc(doc(admin(), "rentalObjects/objekt-1")));
    await assertSucceeds(getDocs(collection(admin(), "rentalObjects")));
    await assertSucceeds(setDoc(doc(admin(), "rentalObjects/objekt-2"), { name: "Menighetssalen" }));
    await assertSucceeds(updateDoc(doc(admin(), "rentalObjects/objekt-1"), { active: false }));
    await assertFails(deleteDoc(doc(admin(), "rentalObjects/objekt-1")));
  });

  test("et navn er påkrevd og har høyst 80 tegn", async () => {
    await assertSucceeds(setDoc(doc(admin(), "rentalObjects/objekt-3"), { name: "B".repeat(80) }));
    await assertFails(setDoc(doc(admin(), "rentalObjects/objekt-4"), { name: "B".repeat(81) }));
    await assertFails(setDoc(doc(admin(), "rentalObjects/objekt-5"), { name: "" }));
    await assertFails(setDoc(doc(admin(), "rentalObjects/objekt-6"), { active: true }));
    await assertFails(setDoc(doc(admin(), "rentalObjects/objekt-7"), { name: 5 }));
  });
});

describe("Utleie: leietakere", () => {
  test("administratoren leser, oppretter, endrer og sletter", async () => {
    await assertSucceeds(getDoc(doc(admin(), "rentalTenants/leietaker-1")));
    await assertSucceeds(getDocs(collection(admin(), "rentalTenants")));
    await assertSucceeds(setDoc(doc(admin(), "rentalTenants/leietaker-2"), { name: "Idrettslaget" }));
    await assertSucceeds(updateDoc(doc(admin(), "rentalTenants/leietaker-1"), { phone: "99999999" }));
    await assertSucceeds(deleteDoc(doc(admin(), "rentalTenants/leietaker-1")));
  });

  test("et navn er påkrevd og har høyst 120 tegn", async () => {
    await assertSucceeds(setDoc(doc(admin(), "rentalTenants/leietaker-3"), { name: "B".repeat(120) }));
    await assertFails(setDoc(doc(admin(), "rentalTenants/leietaker-4"), { name: "B".repeat(121) }));
    await assertFails(setDoc(doc(admin(), "rentalTenants/leietaker-5"), { email: "a@eksempel.no" }));
  });
});

describe("Utleie: bookinger", () => {
  test("administratoren leser, oppretter og endrer en booking med gyldig status", async () => {
    await assertSucceeds(getDoc(doc(admin(), "rentalBookings/booking-bekreftet")));
    await assertSucceeds(getDocs(collection(admin(), "rentalBookings")));
    for (const status of ["forespurt", "bekreftet", "avslatt", "avlyst"]) {
      await assertSucceeds(setDoc(doc(admin(), `rentalBookings/ny-${status}`), booking(status)));
    }
    await assertSucceeds(updateDoc(doc(admin(), "rentalBookings/booking-bekreftet"), { status: "avlyst" }));
  });

  test("en booking uten hus, leietaker eller tid, eller med en ukjent status, avvises", async () => {
    await assertFails(setDoc(doc(admin(), "rentalBookings/x1"), booking("gjennomfort")));
    await assertFails(setDoc(doc(admin(), "rentalBookings/x2"), { ...booking("bekreftet"), objectId: "" }));
    await assertFails(setDoc(doc(admin(), "rentalBookings/x3"), { objectId: "objekt-1", startsAt: NOW, endsAt: LATER, status: "bekreftet" }));
    await assertFails(setDoc(doc(admin(), "rentalBookings/x4"), { objectId: "objekt-1", tenantId: "leietaker-1", status: "bekreftet" }));
    await assertFails(updateDoc(doc(admin(), "rentalBookings/booking-bekreftet"), { status: "ferdig" }));
  });

  test("en booking som har vært bekreftet, slettes ikke. Den avlyses", async () => {
    await assertFails(deleteDoc(doc(admin(), "rentalBookings/booking-bekreftet")));
  });

  test("en forespørsel og en avslått booking kan slettes", async () => {
    await assertSucceeds(deleteDoc(doc(admin(), "rentalBookings/booking-forespurt")));
    await assertSucceeds(deleteDoc(doc(admin(), "rentalBookings/booking-avslatt")));
  });
});
