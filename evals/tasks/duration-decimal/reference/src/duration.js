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
const ORDER = ["d", "h", "m", "s", "ms"];

export function parseDuration(text) {
  const fail = () => { throw new SyntaxError(`invalid duration: ${text}`); };
  if (typeof text !== "string") fail();
  let rest = text.trim();
  const negative = rest.startsWith("-");
  if (negative) rest = rest.slice(1);
  if (!rest) fail();
  let total = 0;
  let position = -1;
  let fraction = false;
  while (rest) {
    const match = rest.match(/^(\d+)(\.\d+)?(ms|[dhms])\s*/);
    // A fraction is only allowed in the last component, so nothing may follow one.
    if (!match || fraction) fail();
    const index = ORDER.indexOf(match[3]);
    if (index <= position) fail();
    position = index;
    fraction = match[2] !== undefined;
    total += Number(match[1] + (match[2] ?? "")) * UNITS[match[3]];
    rest = rest.slice(match[0].length);
  }
  return negative && total !== 0 ? -total : total;
}
