import { describe, expect, test } from "vitest";
import { formatKroner, kronerInputValue, parseKroner } from "../src/utils/giving/money";

// Amounts of money in givertjeneste. Everything here is made up.

describe("Beløp som skrives inn", () => {
  test.each([
    ["1200", 120000],
    ["1 200", 120000],
    ["1 200", 120000],
    ["1200,50", 120050],
    ["1200,5", 120050],
    ["1200,05", 120005],
    ["1.200", 120000],
    ["1.200,50", 120050],
    ["1200,-", 120000],
    ["1.200,-", 120000],
    ["kr 1 200", 120000],
    ["1200 kr", 120000],
    ["  1 200  ", 120000],
    ["0,50", 50],
    ["1.200.000", 120000000],
  ])("«%s» leses som %i øre", (text, ore) => {
    expect(parseKroner(text)).toBe(ore);
  });

  test.each([
    ["tom tekst", ""],
    ["bare mellomrom", "   "],
    ["null", "0"],
    ["null med ,-", "0,-"],
    ["negativt tall", "-100"],
    ["bokstaver", "abc"],
    ["bare kr", "kr"],
    ["punktum som desimal", "12.50"],
    ["tre desimaler", "1200,123"],
    ["komma som tusenskille", "1,200"],
    ["komma uten desimal", "1200,"],
    ["over 100 000 000 kroner", "100000001"],
    ["tusenskille med feil antall siffer", "1 2000"],
  ])("avvises: %s", (_navn, text) => {
    expect(parseKroner(text)).toBeNull();
  });

  test("100 000 000 kroner er det største som godtas", () => {
    expect(parseKroner("100 000 000")).toBe(10_000_000_000);
    expect(parseKroner("100 000 001")).toBeNull();
  });

  test("ingen flyttallsfeil: øre settes sammen av sifrene", () => {
    expect(parseKroner("0,10")).toBe(10);
    expect(parseKroner("0,30")).toBe(30);
    expect(parseKroner("99 999 999,99")).toBe(9_999_999_999);
  });
});

describe("Beløp som vises", () => {
  test("hele kroner med tusenskille og mellomrom før kr", () => {
    expect(formatKroner(120000)).toBe("1 200 kr");
    expect(formatKroner(1_000_000_000)).toBe("10 000 000 kr");
  });

  test("med øre", () => {
    expect(formatKroner(120050)).toBe("1 200,50 kr");
    expect(formatKroner(50)).toBe("0,50 kr");
    expect(formatKroner(120005)).toBe("1 200,05 kr");
  });

  test("null", () => {
    expect(formatKroner(0)).toBe("0 kr");
  });
});

describe("Beløp i et felt", () => {
  test("hele kroner uten skille, og øre med komma", () => {
    expect(kronerInputValue(120000)).toBe("1200");
    expect(kronerInputValue(120050)).toBe("1200,50");
    expect(kronerInputValue(120005)).toBe("1200,05");
  });

  test("det som settes i feltet, leses tilbake til samme beløp", () => {
    for (const ore of [0, 50, 120000, 120050, 120005, 9_999_999_999]) {
      expect(parseKroner(kronerInputValue(ore))).toBe(ore === 0 ? null : ore);
    }
  });
});
