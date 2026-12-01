// Givertjeneste: amounts of money. Amounts are kept as whole øre (1 kr = 100 øre), so no figure is a floating point
// number. Pure functions, with no Firebase and no React. Norwegian text in, Norwegian text out.

const NBSP = " ";

/** The largest amount that can be entered, in kroner. */
export const GIVING_MAX_KRONER = 100_000_000;

/**
 * The digits of an amount, with the thousands separators allowed: "1200", "1 200" (a space or a non-breaking space)
 * and "1.200" (a dot followed by exactly three digits). A decimal part is a comma and one or two digits.
 */
const AMOUNT = /^(\d+|\d{1,3}(?:[   ]\d{3})+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/;

/**
 * Reads an amount typed by a person, and returns it in whole øre. "1200", "1 200", "1 200", "1200,50", "1200,5",
 * "1.200", "1.200,50", "1200,-", "1.200,-", "kr 1 200" and "1200 kr" are read. Null for zero, negative numbers, empty
 * text, letters, "12.50" (a dot is a thousands separator only before three digits), more than two decimals, and more
 * than 100 000 000 kroner.
 */
export function parseKroner(text: string): number | null {
  let value = text.trim().toLowerCase();
  value = value.replace(/^kr\.?\s*/, "").replace(/\s*kr\.?$/, "").trim();
  value = value.replace(/,\s*-$/, "");

  const match = AMOUNT.exec(value);
  if (!match) return null;

  const kroner = Number(match[1].replace(/[   .]/g, ""));
  if (kroner > GIVING_MAX_KRONER) return null;
  const ore = match[2] ? Number(match[2].padEnd(2, "0")) : 0;

  const total = kroner * 100 + ore;
  return total > 0 ? total : null;
}

/** The thousands separated and the kroner, the way it is read on a screen: "1 200 kr" and "1 200,50 kr". */
export function formatKroner(ore: number): string {
  const sign = ore < 0 ? "-" : "";
  const whole = Math.round(Math.abs(ore));
  const kroner = Math.floor(whole / 100);
  const rest = whole % 100;
  const grouped = String(kroner).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  const decimals = rest === 0 ? "" : `,${String(rest).padStart(2, "0")}`;
  return `${sign}${grouped}${decimals}${NBSP}kr`;
}

/** The amount as it is put into a field to be changed: "1200", or "1200,50" when there are øre. */
export function kronerInputValue(ore: number): string {
  const sign = ore < 0 ? "-" : "";
  const whole = Math.round(Math.abs(ore));
  const kroner = Math.floor(whole / 100);
  const rest = whole % 100;
  return `${sign}${kroner}${rest === 0 ? "" : `,${String(rest).padStart(2, "0")}`}`;
}
