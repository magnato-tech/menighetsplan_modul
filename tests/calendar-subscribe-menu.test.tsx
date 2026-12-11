// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Person } from "../src/types";

// The small calendar mark at the top of Min side: it opens the ways to subscribe to the
// congregation's public calendar.

const { firebase } = vi.hoisted(() => ({ firebase: {} as Record<string, unknown> }));
vi.mock("../src/context/FirebaseDataContext", () => ({ useFirebase: () => firebase }));
vi.mock("../src/demo", () => ({ DEMO: null }));
vi.mock("../src/demoSite", () => ({ DEMO_SITE: null }));

import { CalendarSubscribeMenu } from "../src/components/CalendarSubscribeMenu";

const signedIn = () => {
  firebase.session = { status: "member", person: { id: "p1", name: "Anne Berg", globalRole: "member" } as Person };
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Kalendersymbolet på Min side", () => {
  test("åpner valgene for å abonnere, og lukkes med Escape", () => {
    signedIn();
    render(<CalendarSubscribeMenu />);
    const mark = screen.getByRole("button", { name: "Abonner på menighetens kalender" });
    expect(mark.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(mark);
    const box = screen.getByRole("dialog", { name: "Abonner på menighetens kalender" });
    expect(box.textContent).toContain("Få menighetens kalender i din egen kalender");
    expect(screen.getByRole("button", { name: /Legg til i Google Kalender/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Legg til på iPhone/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Kopier abonnementslenke/ })).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("Google Kalender åpnes med menighetens offentlige kalender", () => {
    signedIn();
    const open = vi.fn();
    vi.stubGlobal("open", open);
    render(<CalendarSubscribeMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Abonner på menighetens kalender" }));
    fireEvent.click(screen.getByRole("button", { name: /Legg til i Google Kalender/ }));

    const address = String(open.mock.calls[0][0]);
    expect(address).toMatch(/^https:\/\/calendar\.google\.com\//);
    expect(decodeURIComponent(address)).toContain("/api/offentlig/kalender.ics");
  });

  test("vises ikke for den som ikke er logget inn", () => {
    firebase.session = { status: "signedOut" };
    render(<CalendarSubscribeMenu />);
    expect(screen.queryByRole("button", { name: "Abonner på menighetens kalender" })).toBeNull();
  });
});
