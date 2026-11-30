import { beforeEach, describe, expect, test, vi } from "vitest";
import { GIVING_AGREEMENTS_COLLECTION, GIVING_EVENTS_COLLECTION, GIVING_GIVERS_COLLECTION, GIVING_LOG_COLLECTION } from "../src/data/collections";
import { withNewAmount, type Agreement } from "../src/utils/giving/agreements";
import type { Giver } from "../src/utils/giving/givers";

// What the givers and agreements service writes: the documents and their history, in one batch, with Firestore mocked.
// Everything here is made up.

const firestore = vi.hoisted(() => ({
  batches: [] as { set: ReturnType<typeof vi.fn>; commit: ReturnType<typeof vi.fn> }[],
  setDocs: [] as { ref: { collection: string; id: string }; data: unknown }[],
}));

vi.mock("../src/firebase", () => ({ db: { name: "test-db" } }));
vi.mock("firebase/firestore", () => ({
  collection: (_db: unknown, name: string) => ({ collection: name }),
  doc: (_db: unknown, collection: string, id: string) => ({ collection, id }),
  serverTimestamp: () => "SERVER_TIME",
  writeBatch: () => {
    const batch = { set: vi.fn(), commit: vi.fn(async () => undefined) };
    firestore.batches.push(batch);
    return batch;
  },
  setDoc: vi.fn(async (ref: { collection: string; id: string }, data: unknown) => {
    firestore.setDocs.push({ ref, data });
  }),
  onSnapshot: vi.fn(),
}));

import { logGiverOpened, saveAgreements, saveGiver } from "../src/services/giving/givers";

const STAMP = {
  createdAt: "2026-01-05T08:00:00.000Z",
  createdBy: "kari",
  updatedAt: "2026-01-05T08:00:00.000Z",
  updatedBy: "kari",
};

const ola: Giver = { id: "giver-1", name: "Ola Utenfor", email: "ola@eksempel.example", active: true, version: 2, ...STAMP };

const gammel: Agreement = {
  id: "avtale-1",
  giverId: "giver-1",
  purposeId: "purpose-barn",
  amountOre: 15000,
  frequency: "maned",
  startDate: "2025-02-01",
  method: "bank",
  status: "aktiv",
  version: 1,
  ...STAMP,
};

beforeEach(() => {
  firestore.batches = [];
  firestore.setDocs = [];
});

describe("Lagring av en giver", () => {
  test("dokumentet og historikken skrives i én batch, med det samme dokumentet", async () => {
    await saveGiver(ola, "kari");

    expect(firestore.batches).toHaveLength(1);
    const [batch] = firestore.batches;
    expect(batch.commit).toHaveBeenCalledTimes(1);
    const [[documentRef, document], [entryRef, entry]] = batch.set.mock.calls;

    expect(documentRef).toEqual({ collection: GIVING_GIVERS_COLLECTION, id: "giver-1" });
    expect(document).toEqual({
      name: "Ola Utenfor",
      email: "ola@eksempel.example",
      active: true,
      version: 2,
      ...STAMP,
    });
    expect("id" in document).toBe(false);

    expect(entryRef).toEqual({ collection: GIVING_EVENTS_COLLECTION, id: "giver_giver-1_2" });
    expect(entry).toEqual({ kind: "giver", docId: "giver-1", version: 2, at: "SERVER_TIME", by: "kari", data: document });
  });

  test("en giver i registeret lagres uten e-post og telefon", async () => {
    await saveGiver({ id: "person-4", personId: "person-4", name: "Mona", email: "mona@eksempel.no", active: true, version: 1, ...STAMP }, "kari");
    const [[, document]] = firestore.batches[0].set.mock.calls;
    expect(document).toMatchObject({ personId: "person-4", name: "Mona" });
    expect("email" in document).toBe(false);
  });
});

describe("Lagring av avtaler", () => {
  test("et nytt beløp: den gamle og den nye i én batch, med hver sin historikk", async () => {
    const { ended, created } = withNewAmount(gammel, 25000, "2026-07-01", "avtale-2", "kari", new Date("2026-11-26T10:00:00.000Z"));
    await saveAgreements([ended, created], "kari");

    expect(firestore.batches).toHaveLength(1);
    const calls = firestore.batches[0].set.mock.calls;
    expect(calls.map(([ref]) => ref)).toEqual([
      { collection: GIVING_AGREEMENTS_COLLECTION, id: "avtale-1" },
      { collection: GIVING_EVENTS_COLLECTION, id: "agreement_avtale-1_2" },
      { collection: GIVING_AGREEMENTS_COLLECTION, id: "avtale-2" },
      { collection: GIVING_EVENTS_COLLECTION, id: "agreement_avtale-2_1" },
    ]);

    const [endedDoc, endedEntry] = [calls[0][1], calls[1][1]];
    expect(endedDoc).toMatchObject({ status: "avsluttet", endDate: "2026-06-30", version: 2 });
    expect(endedEntry).toEqual({ kind: "agreement", docId: "avtale-1", version: 2, at: "SERVER_TIME", by: "kari", data: endedDoc });

    const [createdDoc, createdEntry] = [calls[2][1], calls[3][1]];
    expect(createdDoc).toMatchObject({ status: "aktiv", startDate: "2026-07-01", amountOre: 25000, version: 1 });
    expect("id" in createdDoc).toBe(false);
    expect(createdEntry).toEqual({ kind: "agreement", docId: "avtale-2", version: 1, at: "SERVER_TIME", by: "kari", data: createdDoc });
  });

  test("ingen avtaler gir ingen skriving", async () => {
    await saveAgreements([], "kari");
    expect(firestore.batches).toHaveLength(0);
  });
});

describe("Logg over åpnede giverkort", () => {
  test("skrives med id som begynner med open_, og bare hvem, hvilken giver og når", async () => {
    await logGiverOpened("giver-1", "kari");

    expect(firestore.setDocs).toHaveLength(1);
    const [{ ref, data }] = firestore.setDocs;
    expect(ref.collection).toBe(GIVING_LOG_COLLECTION);
    expect(ref.id).toMatch(/^open_giver-1_o-/);
    expect(data).toEqual({ action: "openGiver", target: "giver-1", at: "SERVER_TIME", by: "kari" });
  });
});
