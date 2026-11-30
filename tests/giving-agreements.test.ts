import { describe, expect, test } from "vitest";
import {
  agreedPerMonthOre,
  agreementFormError,
  changedAgreement,
  countsOn,
  dayBefore,
  endDateError,
  monthlyOre,
  newAmountError,
  sortAgreements,
  statusText,
  storedAgreementFields,
  withNewAmount,
  type Agreement,
  type AgreementFormValues,
} from "../src/utils/giving/agreements";
import { buildAgreement } from "../src/data/newDocuments";

// Fixed agreements in givertjeneste. Everything here is made up.

const TODAY = "2026-11-26";
const NOW = new Date("2026-11-26T10:00:00.000Z");
const LATER = new Date("2026-11-27T09:00:00.000Z");

const stamp = {
  version: 1,
  createdAt: "2026-01-05T08:00:00.000Z",
  createdBy: "kari",
  updatedAt: "2026-01-05T08:00:00.000Z",
  updatedBy: "kari",
};

/** An agreement with the fields that matter here; the rest is the same for all of them. */
function avtale(over: Partial<Agreement> = {}): Agreement {
  return {
    id: "avtale-x",
    giverId: "person-4",
    purposeId: "purpose-drift",
    amountOre: 50000,
    frequency: "maned",
    startDate: "2026-01-01",
    method: "vipps",
    status: "aktiv",
    ...stamp,
    ...over,
  };
}

const FORM: AgreementFormValues = {
  purposeId: "purpose-drift",
  amountText: "1200",
  frequency: "maned",
  startDate: "2026-01-01",
  endDate: "",
  method: "vipps",
  externalRef: "",
};

describe("Avtalt per måned: regneregler", () => {
  test("måned, kvartal og år gir det som er avtalt, delt på 1, 3 og 12", () => {
    expect(monthlyOre(avtale({ amountOre: 50000, frequency: "maned" }))).toBe(50000);
    expect(monthlyOre(avtale({ amountOre: 120000, frequency: "kvartal" }))).toBe(40000);
    expect(monthlyOre(avtale({ amountOre: 600000, frequency: "ar" }))).toBe(50000);
  });

  test("avrundes til hele øre", () => {
    expect(monthlyOre(avtale({ amountOre: 100000, frequency: "kvartal" }))).toBe(33333);
    expect(monthlyOre(avtale({ amountOre: 100000, frequency: "ar" }))).toBe(8333);
  });

  test("fasit: måned, kvartal, år, pause, avsluttet, og sluttdato og startdato i framtiden", () => {
    const agreements: Agreement[] = [
      avtale({ id: "a", amountOre: 50000, frequency: "maned", startDate: "2026-01-01" }),
      avtale({ id: "b", amountOre: 120000, frequency: "kvartal", startDate: "2026-01-01" }),
      avtale({ id: "c", amountOre: 600000, frequency: "ar", startDate: "2026-01-01" }),
      avtale({ id: "d", amountOre: 30000, frequency: "maned", status: "pause", startDate: "2026-01-01" }),
      avtale({ id: "e", amountOre: 20000, frequency: "maned", status: "avsluttet", startDate: "2025-01-01", endDate: "2026-06-30" }),
      avtale({ id: "f", amountOre: 10000, frequency: "maned", startDate: "2026-12-01" }),
      avtale({ id: "g", amountOre: 15000, frequency: "maned", status: "avsluttet", startDate: "2025-01-01" }),
      avtale({ id: "h", amountOre: 7000, frequency: "maned", status: "avsluttet", startDate: "2026-01-01", endDate: "2026-12-31" }),
    ];
    // a 50 000 + b 40 000 + c 50 000 + h 7 000 (ended, but its end day is still to come). d, e, f and g do not count.
    expect(agreedPerMonthOre(agreements, TODAY)).toBe(147000);
  });

  test("ingen avtaler gir null", () => {
    expect(agreedPerMonthOre([], TODAY)).toBe(0);
  });
});

describe("Når en avtale teller", () => {
  test("den teller fra og med startdagen, og til og med sluttdagen", () => {
    const a = avtale({ startDate: "2026-11-26", endDate: "2026-11-26" });
    expect(countsOn(a, "2026-11-26")).toBe(true);
    expect(countsOn(a, "2026-11-25")).toBe(false);
    expect(countsOn(a, "2026-11-27")).toBe(false);
  });

  test("en pauset avtale teller ikke", () => {
    expect(countsOn(avtale({ status: "pause" }), TODAY)).toBe(false);
  });

  test("en avsluttet avtale uten sluttdato teller ikke", () => {
    expect(countsOn(avtale({ status: "avsluttet" }), TODAY)).toBe(false);
  });
});

describe("Teksten om status", () => {
  test("på pause", () => {
    expect(statusText(avtale({ status: "pause" }), TODAY)).toBe("På pause");
  });

  test("avsluttes med en sluttdato i framtiden, og er avsluttet når den er passert", () => {
    expect(statusText(avtale({ status: "avsluttet", endDate: "2026-12-31" }), TODAY)).toBe("Avsluttes 31.12.2026");
    expect(statusText(avtale({ status: "avsluttet", endDate: "2026-06-30" }), TODAY)).toBe("Avsluttet");
    expect(statusText(avtale({ status: "avsluttet" }), TODAY)).toBe("Avsluttet");
  });

  test("starter når startdagen er fram i tid", () => {
    expect(statusText(avtale({ startDate: "2026-12-01" }), TODAY)).toBe("Starter 01.12.2026");
  });

  test("ellers aktiv", () => {
    expect(statusText(avtale({ startDate: "2026-01-01" }), TODAY)).toBe("Aktiv");
  });
});

describe("Rekkefølgen på avtalene", () => {
  test("de som ikke er avsluttet først, så nyeste startdato først", () => {
    const list = [
      avtale({ id: "gammel", startDate: "2024-01-01" }),
      avtale({ id: "avsluttet", status: "avsluttet", startDate: "2026-02-01" }),
      avtale({ id: "ny", startDate: "2026-03-01" }),
      avtale({ id: "pause", status: "pause", startDate: "2025-01-01" }),
    ];
    expect(sortAgreements(list, TODAY).map((a) => a.id)).toEqual(["ny", "pause", "gammel", "avsluttet"]);
  });

  test("en avtale med sluttdato som er passert, regnes som avsluttet", () => {
    const list = [avtale({ id: "utgått", startDate: "2026-03-01", endDate: "2026-06-30" }), avtale({ id: "gjelder", startDate: "2025-01-01" })];
    expect(sortAgreements(list, TODAY).map((a) => a.id)).toEqual(["gjelder", "utgått"]);
  });

  test("gir en ny liste", () => {
    const list = [avtale({ id: "a" })];
    expect(sortAgreements(list, TODAY)).not.toBe(list);
  });
});

describe("Skjemaet for en avtale", () => {
  test("ingenting er valgt: gaveformål først", () => {
    expect(agreementFormError({ ...FORM, purposeId: "", amountText: "", frequency: "", method: "" })).toBe("Velg gaveformål.");
  });

  test("beløpet må være et beløp", () => {
    expect(agreementFormError({ ...FORM, amountText: "tolv" })).toBe("Skriv beløpet, for eksempel 1200.");
    expect(agreementFormError({ ...FORM, amountText: "12.50" })).toBe("Skriv beløpet, for eksempel 1200.");
  });

  test("hvor ofte, startdato, sluttdato og betalingsmåte, i den rekkefølgen", () => {
    expect(agreementFormError({ ...FORM, frequency: "" })).toBe("Velg hvor ofte.");
    expect(agreementFormError({ ...FORM, startDate: "" })).toBe("Skriv startdatoen.");
    expect(agreementFormError({ ...FORM, endDate: "" }, { endDateRequired: true })).toBe("Skriv sluttdatoen.");
    expect(agreementFormError({ ...FORM, endDate: "2025-12-31" })).toBe("Sluttdatoen kan ikke være før startdatoen.");
    expect(agreementFormError({ ...FORM, method: "" })).toBe("Velg betalingsmåte.");
  });

  test("en sluttdato er ikke påkrevd, med mindre den skal være det", () => {
    expect(agreementFormError({ ...FORM, endDate: "" })).toBeNull();
  });

  test("et utfylt skjema er uten feil", () => {
    expect(agreementFormError(FORM)).toBeNull();
    expect(agreementFormError({ ...FORM, endDate: "2026-12-31" }, { endDateRequired: true })).toBeNull();
  });
});

describe("Nytt beløp", () => {
  const old = { status: "aktiv" as const, startDate: "2026-01-01", endDate: "2026-12-31" };

  test("bare en aktiv avtale", () => {
    expect(newAmountError({ ...old, status: "pause" }, "1200", "2026-06-01", TODAY)).toBe("Bare en aktiv avtale kan få nytt beløp.");
  });

  test("beløpet og datoen må være skrevet", () => {
    expect(newAmountError(old, "", "2026-06-01", TODAY)).toBe("Skriv beløpet, for eksempel 1200.");
    expect(newAmountError(old, "1200", "", TODAY)).toBe("Skriv fra hvilken dato.");
  });

  test("datoen må være etter at avtalen startet", () => {
    expect(newAmountError(old, "1200", "2026-01-01", TODAY)).toBe(
      "Velg en dato etter at avtalen startet. Er beløpet skrevet feil, bruk Rett opplysninger."
    );
  });

  test("datoen kan ikke være etter at avtalen er slutt", () => {
    expect(newAmountError(old, "1200", "2027-01-01", TODAY)).toBe("Avtalen er slutt før denne datoen.");
  });

  test("ellers ingen feil", () => {
    expect(newAmountError(old, "1200", "2026-06-01", TODAY)).toBeNull();
    expect(newAmountError({ ...old, endDate: undefined }, "1200", "2027-06-01", TODAY)).toBeNull();
  });
});

describe("Dagen før, og sluttdatoen", () => {
  test("dagen før, også over årsskiftet, i skuddår og i en måned med 30 dager", () => {
    expect(dayBefore("2027-01-01")).toBe("2026-12-31");
    expect(dayBefore("2024-03-01")).toBe("2024-02-29");
    expect(dayBefore("2026-05-01")).toBe("2026-04-30");
  });

  test("sluttdatoen kan ikke være tom, eller før startdatoen", () => {
    const a = avtale({ startDate: "2026-03-01" });
    expect(endDateError(a, "")).toBe("Skriv sluttdatoen.");
    expect(endDateError(a, "2026-02-28")).toBe("Sluttdatoen kan ikke være før startdatoen.");
    expect(endDateError(a, "2026-03-01")).toBeNull();
  });
});

describe("Det som lagres for en avtale", () => {
  test("nøyaktig feltene reglene tillater, og endDate og externalRef står ikke når de er tomme", () => {
    const stored = storedAgreementFields(avtale());
    expect(Object.keys(stored).sort()).toEqual(
      ["amountOre", "createdAt", "createdBy", "frequency", "giverId", "method", "purposeId", "startDate", "status", "updatedAt", "updatedBy", "version"].sort()
    );
  });

  test("med sluttdato og referanse, og uten id", () => {
    const stored = storedAgreementFields(avtale({ id: "avtale-1", endDate: "2026-12-31", externalRef: "VIPPS-1" }));
    expect(stored.endDate).toBe("2026-12-31");
    expect(stored.externalRef).toBe("VIPPS-1");
    expect("id" in stored).toBe(false);
  });
});

describe("Endring av en avtale", () => {
  test("versjonen går opp, og giveren og opprettelsen står", () => {
    const next = changedAgreement(avtale({ id: "a" }), { status: "pause" }, "kari", LATER);
    expect(next).toMatchObject({ status: "pause", giverId: "person-4", version: 2, createdAt: stamp.createdAt, createdBy: "kari", updatedBy: "kari" });
  });

  test("en tom sluttdato tar sluttdatoen bort", () => {
    const next = changedAgreement(avtale({ endDate: "2026-12-31" }), { endDate: "" }, "kari", NOW);
    expect("endDate" in next).toBe(false);
  });

  test("en ny sluttdato settes", () => {
    const next = changedAgreement(avtale(), { endDate: "2026-12-31" }, "kari", NOW);
    expect(next.endDate).toBe("2026-12-31");
  });
});

describe("Nytt beløp fra en dato", () => {
  test("den gamle avsluttes dagen før, og den nye starter den dagen, i ett sett", () => {
    const old = avtale({ id: "gammel", amountOre: 50000, startDate: "2026-01-01", version: 3 });
    const { ended, created } = withNewAmount(old, 60000, "2026-12-01", "ny-1", "kari", NOW);

    expect(ended).toMatchObject({ id: "gammel", status: "avsluttet", endDate: "2026-11-30", version: 4, amountOre: 50000 });
    expect(created).toMatchObject({
      id: "ny-1",
      giverId: "person-4",
      purposeId: "purpose-drift",
      amountOre: 60000,
      frequency: "maned",
      startDate: "2026-12-01",
      method: "vipps",
      status: "aktiv",
      version: 1,
      createdBy: "kari",
    });
    expect("endDate" in created).toBe(false);
  });

  test("den nye får den gamle sluttdatoen, når den hadde en", () => {
    const old = avtale({ endDate: "2027-06-30" });
    const { created } = withNewAmount(old, 60000, "2026-12-01", "ny-1", "kari", NOW);
    expect(created.endDate).toBe("2027-06-30");
  });

  test("etter et nytt beløp teller bare den nye, fra fra-datoen", () => {
    const old = avtale({ amountOre: 50000, startDate: "2026-01-01" });
    const { ended, created } = withNewAmount(old, 60000, "2026-12-01", "ny-1", "kari", NOW);
    expect(agreedPerMonthOre([ended, created], "2026-11-26")).toBe(50000);
    expect(agreedPerMonthOre([ended, created], "2026-12-01")).toBe(60000);
  });

  test("en ny avtale fra skjemaet får status aktiv og versjon 1", () => {
    const made = buildAgreement(
      { giverId: "person-4", purposeId: "purpose-drift", amountOre: 50000, frequency: "maned", startDate: "2026-01-01", method: "bank", externalRef: " " },
      "kari",
      NOW
    );
    expect(made.id.startsWith("agreement-")).toBe(true);
    expect(made).toMatchObject({ status: "aktiv", version: 1, createdBy: "kari" });
    expect("externalRef" in made).toBe(false);
  });
});
