import { useEffect, useState } from "react";
import { COLLECTIONS } from "../data/collections";
import type { Person } from "../types";
import { subscribeCollection } from "../services/firestore";
import { subscribeAgreements, subscribeGivers } from "../services/giving/givers";
import type { Agreement } from "../utils/giving/agreements";
import type { Giver } from "../utils/giving/givers";

// The data of the givers page: the givers, their agreements and the persons of the register, followed live while the page
// is in use. Nothing is followed while `enabled` is false. The rules decide who may read (firestore.rules, «Givertjeneste»).

export type GivingProblem = "denied" | "failed";

export interface GivingDataState {
  givers: Giver[];
  agreements: Agreement[];
  persons: Person[];
  /** True until the first answer has come for each of the three. */
  loading: boolean;
  /** Why the givers or the agreements cannot be read: the rules are not published again yet, or something else went wrong. */
  problem: GivingProblem | null;
}

type Source = "givers" | "agreements";

/** The code of a failure, and nothing else of it: the message of a database error can hold names or addresses. */
const codeOf = (failure: unknown): string =>
  typeof failure === "object" && failure !== null && "code" in failure ? String((failure as { code: unknown }).code) : "ukjent";

/** Follows the givers, the agreements and the persons, when `enabled` is true. */
export function useGivingData(enabled: boolean): GivingDataState {
  const [givers, setGivers] = useState<Giver[] | null>(null);
  const [agreements, setAgreements] = useState<Agreement[] | null>(null);
  const [persons, setPersons] = useState<Person[] | null>(null);
  const [problems, setProblems] = useState<Partial<Record<Source, GivingProblem>>>({});

  useEffect(() => {
    if (!enabled) return undefined;
    const fail = (source: Source) => (failure: unknown) => {
      const problem: GivingProblem = codeOf(failure) === "permission-denied" ? "denied" : "failed";
      console.error("Givertjenesten kunne ikke leses. Feilkode:", codeOf(failure));
      setProblems((previous) => ({ ...previous, [source]: problem }));
    };
    const stopGivers = subscribeGivers((list) => {
      setGivers(list);
      setProblems((previous) => ({ ...previous, givers: undefined }));
    }, fail("givers"));
    const stopAgreements = subscribeAgreements((list) => {
      setAgreements(list);
      setProblems((previous) => ({ ...previous, agreements: undefined }));
    }, fail("agreements"));
    const stopPersons = subscribeCollection<Person>(COLLECTIONS.PERSONS, setPersons);
    return () => {
      stopGivers();
      stopAgreements();
      stopPersons();
    };
  }, [enabled]);

  const problem: GivingProblem | null = problems.givers === "denied" || problems.agreements === "denied"
    ? "denied"
    : problems.givers ?? problems.agreements ?? null;

  return {
    givers: givers ?? [],
    agreements: agreements ?? [],
    persons: persons ?? [],
    loading: enabled && problem === null && (givers === null || agreements === null || persons === null),
    problem,
  };
}
