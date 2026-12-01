import { describe, expect, test } from "vitest";
import { GIVING_PAGES, givingPagesOf, mayUseGivingPage, type GivingPageViewer } from "../src/utils/giving/pages";

// Which pages of givertjeneste a person sees, as one rule for the menu and the sub-tabs. Everything here is made up.

const NOBODY: GivingPageViewer = { isAdministrator: false, individual: false, giving: false };
const ADMIN: GivingPageViewer = { isAdministrator: true, individual: false, giving: false };
const ADMIN_WITH_GIVERE: GivingPageViewer = { isAdministrator: true, individual: true, giving: true };
const ADMIN_WITH_OTHER_RIGHT: GivingPageViewer = { isAdministrator: true, individual: false, giving: true };
const GIVING_ONLY: GivingPageViewer = { isAdministrator: false, individual: false, giving: true };
const GIVERE_ONLY: GivingPageViewer = { isAdministrator: false, individual: true, giving: true };
// A membership clerk or a web editor with a right is not an administrator, and sees the same pages as the others with it
const CLERK_WITH_RIGHT: GivingPageViewer = { isAdministrator: false, individual: false, giving: true };
const CLERK_WITH_GIVERE: GivingPageViewer = { isAdministrator: false, individual: true, giving: true };
const WEB_EDITOR_WITH_GIVERE: GivingPageViewer = { isAdministrator: false, individual: true, giving: true };

describe("Hvilke sider av givertjeneste en person ser", () => {
  test("den som ikke har noe ser ingen sider", () => {
    expect(givingPagesOf(NOBODY)).toEqual([]);
  });

  test("administrator med «Givere» ser alle tre, i rekkefølgen Givere, Gaveformål, Innstillinger", () => {
    expect(givingPagesOf(ADMIN_WITH_GIVERE)).toEqual(["giver-givere", "gaveformal", "giver-innstillinger"]);
  });

  test("administrator uten «Givere» ser Gaveformål og Innstillinger, ikke Givere", () => {
    expect(givingPagesOf(ADMIN)).toEqual(["gaveformal", "giver-innstillinger"]);
    expect(givingPagesOf(ADMIN_WITH_OTHER_RIGHT)).toEqual(["gaveformal", "giver-innstillinger"]);
  });

  test("den som bare har en rettighet, ser Innstillinger, og Givere bare med «Givere»", () => {
    expect(givingPagesOf(GIVING_ONLY)).toEqual(["giver-innstillinger"]);
    expect(givingPagesOf(GIVERE_ONLY)).toEqual(["giver-givere", "giver-innstillinger"]);
  });

  test("protokollansvarlig og nettredaktør med rettighet ser det samme som andre med den", () => {
    expect(givingPagesOf(CLERK_WITH_RIGHT)).toEqual(["giver-innstillinger"]);
    expect(givingPagesOf(CLERK_WITH_GIVERE)).toEqual(["giver-givere", "giver-innstillinger"]);
    expect(givingPagesOf(WEB_EDITOR_WITH_GIVERE)).toEqual(["giver-givere", "giver-innstillinger"]);
  });

  test("Gaveformål er aldri for den som ikke er administrator, selv med alle rettighetene", () => {
    expect(mayUseGivingPage("gaveformal", GIVERE_ONLY)).toBe(false);
    expect(mayUseGivingPage("gaveformal", CLERK_WITH_GIVERE)).toBe(false);
  });

  test("Givere krever rettigheten «Givere», også for administrator", () => {
    expect(mayUseGivingPage("giver-givere", ADMIN)).toBe(false);
    expect(mayUseGivingPage("giver-givere", ADMIN_WITH_OTHER_RIGHT)).toBe(false);
    expect(mayUseGivingPage("giver-givere", GIVING_ONLY)).toBe(false);
  });

  test("hver side er med i listen over sider, og ingen annen", () => {
    expect(GIVING_PAGES).toEqual(["giver-givere", "gaveformal", "giver-innstillinger"]);
  });
});
