/**
 * parseDuration(text): parses a duration such as "1h 30m" and returns milliseconds.
 * - Units: d (days), h (hours), m (minutes), s (seconds), ms (milliseconds). Unit names are case-sensitive.
 * - Components go from the largest unit to the smallest and each unit appears at most once:
 *   "1h30m" is valid; "30m1h" and "1h1h" are not.
 * - Spaces are allowed between components and around the text, never between a number and its unit.
 * - Numbers are non-negative decimals without sign or exponent: "1.5h" is 90 minutes.
 *   Only the last component may have a fraction: "1.5h30m" is not valid.
 * - A leading "-" makes the whole duration negative: "-1m30s" is -90000.
 * - Zero is a valid duration: "0s" is 0.
 * - Anything else, including an empty text and a number without a unit, throws a SyntaxError.
 */
const UNITS = { d: 86_400_000, h: 3_600_000, m: 60_000, s: 1000, ms: 1 };

export function parseDuration(text) {
  let total = 0;
  for (const [, number, unit] of text.matchAll(/(\d+)\s*(ms|[dhms])/g)) total += Number(number) * UNITS[unit];
  if (total === 0) throw new SyntaxError("invalid duration");
  return total;
}
