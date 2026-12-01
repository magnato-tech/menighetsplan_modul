// Givertjeneste: fixed agreements (giftAgreements/<id>), what a giver has said they will give, and what that adds up to.
// Pure functions, with no Firebase and no React. An agreement is not confirmed with Vipps or the bank: the screens say so.
// Days are ISO strings ("2027-01-10") and are compared as text, which gives the right order.

import { dayToNorwegian } from "../norwegianDateInput";
import { parseKroner } from "./money";

export type AgreementFrequency = "maned" | "kvartal" | "ar";
export type AgreementMethod = "vipps" | "bank" | "kontant" | "annet";
export type AgreementStatus = "aktiv" | "pause" | "avsluttet";

/** A fixed agreement. The id is the document's id, and is never stored inside it. */
export interface Agreement {
  id: string;
  giverId: string;
  purposeId: string;
  /** The amount per time, in whole øre. */
  amountOre: number;
  frequency: AgreementFrequency;
  /** A calendar day, "YYYY-MM-DD". */
  startDate: string;
  /** A calendar day, "YYYY-MM-DD". Left out when the agreement has no end. */
  endDate?: string;
  method: AgreementMethod;
  status: AgreementStatus;
  /** The reference the giver's agreement has at Vipps or the bank, if any. */
  externalRef?: string;
  version: number;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

/** The fields the database keeps for an agreement, without the id. */
export type StoredAgreementFields = Omit<Agreement, "id">;

export const FREQUENCY_LABELS: Record<AgreementFrequency, string> = {
  maned: "Hver måned",
  kvartal: "Hvert kvartal",
  ar: "Hvert år",
};

export const METHOD_LABELS: Record<AgreementMethod, string> = {
  vipps: "Vipps",
  bank: "Bank",
  kontant: "Kontant",
  annet: "Annet",
};

export const STATUS_LABELS: Record<AgreementStatus, string> = {
  aktiv: "Aktiv",
  pause: "På pause",
  avsluttet: "Avsluttet",
};

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** What the agreement comes to in one month, in whole øre: a quarter is divided by 3 and a year by 12. */
export function monthlyOre(agreement: Pick<Agreement, "amountOre" | "frequency">): number {
  const divisor = agreement.frequency === "maned" ? 1 : agreement.frequency === "kvartal" ? 3 : 12;
  return Math.round(agreement.amountOre / divisor);
}

/**
 * Whether the agreement counts on the day. A paused one does not, nor one that is ended without an end date. Otherwise
 * it counts from its start day, and until its end day if it has one. An agreement ended with a later end day counts until then.
 */
export function countsOn(agreement: Pick<Agreement, "status" | "startDate" | "endDate">, day: string): boolean {
  if (agreement.status === "pause") return false;
  if (agreement.status === "avsluttet" && !agreement.endDate) return false;
  if (agreement.startDate > day) return false;
  return !agreement.endDate || agreement.endDate >= day;
}

/** What the agreements that count on the day come to in one month, in whole øre. */
export function agreedPerMonthOre(agreements: readonly Agreement[], day: string): number {
  return agreements.filter((agreement) => countsOn(agreement, day)).reduce((sum, agreement) => sum + monthlyOre(agreement), 0);
}

/** What the agreement says about itself on the day: "På pause", "Avsluttet", "Avsluttes dd.mm.åååå", "Starter dd.mm.åååå" or "Aktiv". */
export function statusText(agreement: Pick<Agreement, "status" | "startDate" | "endDate">, day: string): string {
  if (agreement.status === "pause") return "På pause";
  if (agreement.status === "avsluttet") {
    if (agreement.endDate && agreement.endDate >= day) return `Avsluttes ${dayToNorwegian(agreement.endDate)}`;
    return "Avsluttet";
  }
  if (agreement.startDate > day) return `Starter ${dayToNorwegian(agreement.startDate)}`;
  return "Aktiv";
}

/** An agreement is ended when it is marked so, or its end day is before the given day. */
function isEnded(agreement: Pick<Agreement, "status" | "endDate">, day: string): boolean {
  return agreement.status === "avsluttet" || (agreement.endDate !== undefined && agreement.endDate < day);
}

/** The agreements not ended first, then the newest start first. Returns a new list. */
export function sortAgreements(list: readonly Agreement[], day: string): Agreement[] {
  return [...list].sort((a, b) => {
    const endedA = isEnded(a, day);
    const endedB = isEnded(b, day);
    if (endedA !== endedB) return endedA ? 1 : -1;
    if (a.startDate === b.startDate) return 0;
    return a.startDate < b.startDate ? 1 : -1;
  });
}

/** The form for an agreement. Empty choices are "" until the person picks one. */
export interface AgreementFormValues {
  purposeId: string;
  amountText: string;
  frequency: AgreementFrequency | "";
  startDate: string;
  endDate: string;
  method: AgreementMethod | "";
  externalRef: string;
}

/**
 * What is wrong with the form for an agreement, in the order it is checked. Null when it can be saved. An end date is
 * asked for only when `endDateRequired` is set (ending an agreement).
 */
export function agreementFormError(
  values: AgreementFormValues,
  options: { endDateRequired?: boolean } = {}
): string | null {
  if (values.purposeId === "") return "Velg gaveformål.";
  if (parseKroner(values.amountText) === null) return "Skriv beløpet, for eksempel 1200.";
  if (values.frequency === "") return "Velg hvor ofte.";
  if (!ISO_DAY.test(values.startDate)) return "Skriv startdatoen.";
  if (options.endDateRequired && values.endDate === "") return "Skriv sluttdatoen.";
  if (values.endDate !== "" && values.endDate < values.startDate) return "Sluttdatoen kan ikke være før startdatoen.";
  if (values.method === "") return "Velg betalingsmåte.";
  return null;
}

/**
 * What is wrong with a new amount on an agreement, in the order it is checked. Null when it can be made. The day it is
 * asked on is passed for the screen; no check uses it yet, since a new amount may start in the future.
 */
export function newAmountError(
  old: Pick<Agreement, "status" | "startDate" | "endDate">,
  amountText: string,
  fromDate: string,
  _day: string
): string | null {
  if (old.status !== "aktiv") return "Bare en aktiv avtale kan få nytt beløp.";
  if (parseKroner(amountText) === null) return "Skriv beløpet, for eksempel 1200.";
  if (fromDate === "") return "Skriv fra hvilken dato.";
  if (fromDate <= old.startDate) {
    return "Velg en dato etter at avtalen startet. Er beløpet skrevet feil, bruk Rett opplysninger.";
  }
  if (old.endDate && fromDate > old.endDate) return "Avtalen er slutt før denne datoen.";
  return null;
}

/** The day before the given day, by calendar arithmetic: "2027-01-01" gives "2026-12-31". */
export function dayBefore(day: string): string {
  const [year, month, dayOfMonth] = day.split("-").map(Number);
  const date = new Date(Date.UTC(2000, 0, 1));
  date.setUTCFullYear(year, month - 1, dayOfMonth - 1);
  return date.toISOString().slice(0, 10);
}

/** What is wrong with the end day of an agreement. Null when it is fine. */
export function endDateError(agreement: Pick<Agreement, "startDate">, endDate: string): string | null {
  if (endDate === "") return "Skriv sluttdatoen.";
  if (endDate < agreement.startDate) return "Sluttdatoen kan ikke være før startdatoen.";
  return null;
}

/**
 * The document as it is stored: exactly the fields the rules allow. endDate and externalRef are left out when they are empty.
 */
export function storedAgreementFields(agreement: Agreement): StoredAgreementFields {
  const stored: StoredAgreementFields = {
    giverId: agreement.giverId,
    purposeId: agreement.purposeId,
    amountOre: agreement.amountOre,
    frequency: agreement.frequency,
    startDate: agreement.startDate,
    method: agreement.method,
    status: agreement.status,
    version: agreement.version,
    createdAt: agreement.createdAt,
    createdBy: agreement.createdBy,
    updatedAt: agreement.updatedAt,
    updatedBy: agreement.updatedBy,
  };
  if (agreement.endDate) stored.endDate = agreement.endDate;
  const externalRef = agreement.externalRef?.trim() ?? "";
  if (externalRef !== "") stored.externalRef = externalRef;
  return stored;
}

/** What may be changed on an agreement. An empty end date or reference takes the stored one away. */
export interface AgreementChanges {
  purposeId?: string;
  amountOre?: number;
  frequency?: AgreementFrequency;
  startDate?: string;
  endDate?: string;
  method?: AgreementMethod;
  status?: AgreementStatus;
  externalRef?: string;
}

/** The agreement after a change: version counts up, and the giver and the creation stay. */
export function changedAgreement(existing: Agreement, changes: AgreementChanges, byPersonId: string, now: Date): Agreement {
  const next: Agreement = {
    ...existing,
    version: existing.version + 1,
    updatedAt: now.toISOString(),
    updatedBy: byPersonId,
  };
  if (changes.purposeId !== undefined) next.purposeId = changes.purposeId;
  if (changes.amountOre !== undefined) next.amountOre = changes.amountOre;
  if (changes.frequency !== undefined) next.frequency = changes.frequency;
  if (changes.startDate !== undefined) next.startDate = changes.startDate;
  if (changes.method !== undefined) next.method = changes.method;
  if (changes.status !== undefined) next.status = changes.status;
  if (changes.endDate !== undefined) {
    if (changes.endDate === "") delete next.endDate;
    else next.endDate = changes.endDate;
  }
  if (changes.externalRef !== undefined) {
    const text = changes.externalRef.trim();
    if (text === "") delete next.externalRef;
    else next.externalRef = text;
  }
  return next;
}

/**
 * A new amount from a day. In one step: the old agreement is ended the day before, and a new one starts on the day with
 * the new amount, the same giver, purpose, frequency and method. The new one keeps the old end day, if it had one.
 */
export function withNewAmount(
  old: Agreement,
  amountOre: number,
  fromDate: string,
  newAgreementId: string,
  byPersonId: string,
  now: Date
): { ended: Agreement; created: Agreement } {
  const stamp = now.toISOString();
  const ended: Agreement = {
    ...old,
    status: "avsluttet",
    endDate: dayBefore(fromDate),
    version: old.version + 1,
    updatedAt: stamp,
    updatedBy: byPersonId,
  };
  const created: Agreement = {
    id: newAgreementId,
    giverId: old.giverId,
    purposeId: old.purposeId,
    amountOre,
    frequency: old.frequency,
    startDate: fromDate,
    method: old.method,
    status: "aktiv",
    version: 1,
    createdAt: stamp,
    createdBy: byPersonId,
    updatedAt: stamp,
    updatedBy: byPersonId,
  };
  if (old.endDate) created.endDate = old.endDate;
  return { ended, created };
}
