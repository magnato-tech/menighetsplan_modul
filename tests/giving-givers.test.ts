import { describe, expect, test } from "vitest";
import {
  changedGiver,
  displayNameOf,
  externalGiverFormError,
  filterGivers,
  giverOfPerson,
  sameNameGivers,
  storedGiverFields,
  type Giver,
} from "../src/utils/giving/givers";
import { buildGiver } from "../src/data/newDocuments";

// Givers in givertjeneste. Everything here is made up.

const NOW = new Date("2026-11-26T10:00:00.000Z");
const LATER = new Date("2026-11-27T09:00:00.000Z");

const stamp = {
  version: 1,
  createdAt: "2026-01-05T08:00:00.000Z",
  createdBy: "kari",
  updatedAt: "2026-01-05T08:00:00.000Z",
  updatedBy: "kari",
};

const MONA: Giver = { id: "person-4", personId: "person-4", name: "Mona Medlem", active: true, ...stamp };
const EKSTERN: Giver = { id: "giver-1", name: "Ola Utenfor", email: "ola@eksempel.example", phone: "900 00 000", active: true, ...stamp };
const INAKTIV: Giver = { id: "giver-2", name: "Åse Tidligere", active: false, ...stamp };

describe("Navnet som vises for en giver", () => {
  test("en giver i registeret viser navnet i registeret", () => {
    expect(displayNameOf({ ...MONA, name: "Gammelt navn" }, [{ id: "person-4", name: "Mona Medlem" }])).toEqual({
      name: "Mona Medlem",
      missingFromRegister: false,
    });
  });

  test("slettes personen fra registeret, står giveren med navnet den hadde", () => {
    expect(displayNameOf(MONA, [])).toEqual({ name: "Mona Medlem", missingFromRegister: true });
  });

  test("en ekstern giver viser det lagrede navnet, og ikke noe om registeret", () => {
    expect(displayNameOf(EKSTERN, [{ id: "person-4", name: "Mona Medlem" }])).toEqual({
      name: "Ola Utenfor",
      missingFromRegister: false,
    });
  });
});

describe("Giveren til en person", () => {
  test("finnes på personId, eller på id-en som er personens id", () => {
    const ekstern: Giver = { ...EKSTERN, id: "person-9", personId: undefined };
    expect(giverOfPerson([EKSTERN, MONA], "person-4")).toBe(MONA);
    expect(giverOfPerson([ekstern], "person-9")).toBe(ekstern);
  });

  test("en person som ikke er giver, gir ingenting", () => {
    expect(giverOfPerson([EKSTERN, INAKTIV], "person-4")).toBeUndefined();
  });
});

describe("Samme navn", () => {
  test("ignorerer store og små bokstaver, og ekstra mellomrom", () => {
    const list = [EKSTERN, { ...INAKTIV, name: "  ola   UTENFOR " }];
    expect(sameNameGivers(list, "Ola Utenfor").map((g) => g.id)).toEqual(["giver-1", "giver-2"]);
  });

  test("gir ikke den som redigeres", () => {
    expect(sameNameGivers([EKSTERN], "Ola Utenfor", "giver-1")).toEqual([]);
  });

  test("ulike navn er ikke like", () => {
    expect(sameNameGivers([EKSTERN], "Ola Utenfors")).toEqual([]);
  });

  test("norske bokstaver ignorerer store og små", () => {
    expect(sameNameGivers([INAKTIV], "åse tidligere").map((g) => g.id)).toEqual(["giver-2"]);
  });
});

describe("Skjemaet for en ekstern giver", () => {
  test("navnet må skrives", () => {
    expect(externalGiverFormError({ name: "   ", email: "", phone: "" })).toBe("Skriv et navn.");
  });

  test("navnet kan ha høyst 120 tegn", () => {
    expect(externalGiverFormError({ name: "a".repeat(120) })).toBeNull();
    expect(externalGiverFormError({ name: "a".repeat(121) })).toBe("Navnet kan ha høyst 120 tegn.");
  });

  test("e-posten sjekkes bare når den er fylt ut", () => {
    expect(externalGiverFormError({ name: "Ola", email: "" })).toBeNull();
    expect(externalGiverFormError({ name: "Ola", email: "ola@" })).toBe("E-postadressen ser ikke riktig ut.");
    expect(externalGiverFormError({ name: "Ola", email: "ola@eksempel.no" })).toBeNull();
  });

  test("telefonen sjekkes ikke", () => {
    expect(externalGiverFormError({ name: "Ola", phone: "ikke et nummer" })).toBeNull();
  });
});

describe("Listen over givere", () => {
  const rows = [
    { name: "Zacharias", active: true },
    { name: "Åse Tidligere", active: false },
    { name: "Anna", active: true },
    { name: "Øyvind", active: true },
  ];

  test("ikke-aktive skjules, til det velges å vise dem", () => {
    expect(filterGivers(rows, "", false).map((r) => r.name)).toEqual(["Anna", "Zacharias", "Øyvind"]);
    expect(filterGivers(rows, "", true).map((r) => r.name)).toEqual(["Anna", "Zacharias", "Øyvind", "Åse Tidligere"]);
  });

  test("sortert på navn i norsk rekkefølge, der Ø og Å kommer etter Z", () => {
    expect(filterGivers(rows, "", true).map((r) => r.name)).toEqual(["Anna", "Zacharias", "Øyvind", "Åse Tidligere"]);
  });

  test("søk på navn, uten store og små bokstaver", () => {
    expect(filterGivers(rows, "  ANNA ", true).map((r) => r.name)).toEqual(["Anna"]);
    expect(filterGivers(rows, "tidligere", false).map((r) => r.name)).toEqual([]);
    expect(filterGivers(rows, "tidligere", true).map((r) => r.name)).toEqual(["Åse Tidligere"]);
  });

  test("gir en ny liste, og endrer ikke den som er gitt", () => {
    const copy = [...rows];
    filterGivers(rows, "", true);
    expect(rows).toEqual(copy);
  });
});

describe("Det som lagres for en giver", () => {
  test("en giver i registeret lagres uten e-post og telefon, også når de står på giveren", () => {
    const stored = storedGiverFields({ ...MONA, email: "mona@eksempel.no", phone: "900 00 000" });
    expect(Object.keys(stored).sort()).toEqual(["active", "createdAt", "createdBy", "name", "personId", "updatedAt", "updatedBy", "version"]);
    expect("email" in stored).toBe(false);
    expect("phone" in stored).toBe(false);
  });

  test("en ekstern giver lagres med e-post og telefon", () => {
    expect(storedGiverFields(EKSTERN)).toEqual({
      name: "Ola Utenfor",
      email: "ola@eksempel.example",
      phone: "900 00 000",
      active: true,
      ...stamp,
    });
  });

  test("tomme felt, og id-en, lagres ikke", () => {
    const stored = storedGiverFields({ ...EKSTERN, email: "  ", phone: "", id: "giver-1" });
    expect("email" in stored).toBe(false);
    expect("phone" in stored).toBe(false);
    expect("id" in stored).toBe(false);
  });
});

describe("Endring av en giver", () => {
  test("versjonen går opp, og opprettelsen står", () => {
    const next = changedGiver(EKSTERN, { name: "Ola Nordmann" }, "mona", LATER);
    expect(next).toMatchObject({
      name: "Ola Nordmann",
      version: 2,
      createdAt: stamp.createdAt,
      createdBy: "kari",
      updatedAt: LATER.toISOString(),
      updatedBy: "mona",
    });
  });

  test("status settes, og e-post og telefon fjernes med tomt felt", () => {
    const next = changedGiver(EKSTERN, { active: false, email: "", phone: " " }, "kari", NOW);
    expect(next.active).toBe(false);
    expect("email" in next).toBe(false);
    expect("phone" in next).toBe(false);
  });

  test("en person kan settes på en ekstern giver, og da fjernes e-post og telefon", () => {
    const next = changedGiver(EKSTERN, { personId: "person-7" }, "kari", NOW);
    expect(next.personId).toBe("person-7");
    expect("email" in next).toBe(false);
    expect("phone" in next).toBe(false);
    expect(storedGiverFields(next)).not.toHaveProperty("email");
  });

  test("personen kan ikke endres eller fjernes når den først er satt", () => {
    const next = changedGiver(MONA, { personId: "person-8" }, "kari", NOW);
    expect(next.personId).toBe("person-4");
    expect(next.version).toBe(2);
  });

  test("en giver som har en person, får ikke e-post eller telefon", () => {
    const next = changedGiver(MONA, { email: "mona@eksempel.no" }, "kari", NOW);
    expect("email" in next).toBe(false);
  });
});

describe("Ny giver", () => {
  test("en person i registeret får personens id, og ingen e-post eller telefon", () => {
    const giver = buildGiver({ personId: "person-4", name: "Mona Medlem", email: "mona@eksempel.no", phone: "900" }, "kari", NOW);
    expect(giver).toMatchObject({ id: "person-4", personId: "person-4", name: "Mona Medlem", active: true, version: 1 });
    expect("email" in giver).toBe(false);
    expect("phone" in giver).toBe(false);
  });

  test("en ekstern giver får et nytt id, og beholder e-post og telefon", () => {
    const giver = buildGiver({ name: "  Ola Utenfor ", email: "ola@eksempel.example", phone: "" }, "kari", NOW);
    expect(giver.id.startsWith("giver-")).toBe(true);
    expect(giver).toMatchObject({ name: "Ola Utenfor", email: "ola@eksempel.example", active: true, version: 1, createdBy: "kari" });
    expect("phone" in giver).toBe(false);
    expect("personId" in giver).toBe(false);
  });
});
