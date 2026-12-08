/** Dates are stored as typed; these helpers read them for display, sorting and checks. */

const MONTH_NAMES = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];
const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const PRESENT = /^(present|current|now|ongoing|today)$/i;

export type ParsedDate = { kind: "date"; year: number; month?: number } | { kind: "present" };
export type DateStyle = "iso" | "numeric" | "month-name" | "year" | "present" | "other" | "empty";

export function isPresent(s: string): boolean {
  return PRESENT.test(s.trim());
}

export function parseDate(input: string): ParsedDate | null {
  const s = input.trim();
  if (!s) return null;
  if (PRESENT.test(s)) return { kind: "present" };
  let m = /^(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?$/.exec(s); // 2021-03, 2021-03-15
  if (m) return valid(+m[1], +m[2]);
  m = /^(\d{1,2})[-/.](\d{4})$/.exec(s); // 03/2021
  if (m) return valid(+m[2], +m[1]);
  m = /^([A-Za-z]{3,9})\.?,?\s+(\d{4})$/.exec(s); // Mar 2021, March 2021
  if (m) {
    // "Mar", "March", "Sept" are months; "Junior" or "Market" are not.
    const word = m[1].toLowerCase();
    const idx = MONTH_NAMES.findIndex((name) => name.startsWith(word));
    if (idx >= 0) return valid(+m[2], idx + 1);
    return null;
  }
  m = /^(\d{4})$/.exec(s);
  if (m) return valid(+m[1]);
  return null;
}

function valid(year: number, month?: number): ParsedDate | null {
  if (year < 1900 || year > 2200) return null;
  if (month !== undefined && (month < 1 || month > 12)) return null;
  return month === undefined ? { kind: "date", year } : { kind: "date", year, month };
}

export function dateStyle(input: string): DateStyle {
  const s = input.trim();
  if (!s) return "empty";
  if (PRESENT.test(s)) return "present";
  if (/^\d{4}[-/.]\d{1,2}([-/.]\d{1,2})?$/.test(s)) return "iso";
  if (/^\d{1,2}[-/.]\d{4}$/.test(s)) return "numeric";
  if (/^[A-Za-z]{3,9}\.?,?\s+\d{4}$/.test(s) && parseDate(s)) return "month-name";
  if (/^\d{4}$/.test(s)) return "year";
  return "other";
}

/**
 * Sortable number; "present" sorts after everything. Unparseable → null.
 * A year on its own counts as January when it starts a range and December when it ends one,
 * so "May 2021 – 2021" is not "before" its start.
 */
export function sortKey(input: string, edge: "start" | "end" = "start"): number | null {
  const d = parseDate(input);
  if (!d) return null;
  if (d.kind === "present") return Number.MAX_SAFE_INTEGER;
  return d.year * 100 + (d.month ?? (edge === "end" ? 12 : 0));
}

/** "2021-03" → "Mar 2021"; unknown formats are shown exactly as typed. */
export function formatDate(input: string): string {
  const d = parseDate(input);
  if (!d) return input.trim();
  if (d.kind === "present") return "Present";
  return d.month ? `${MONTH_LABELS[d.month - 1]} ${d.year}` : String(d.year);
}

export function formatRange(start: string, end: string): string {
  const a = formatDate(start);
  const b = formatDate(end);
  if (a && b) return a === b ? a : `${a} – ${b}`;
  return a || b;
}
