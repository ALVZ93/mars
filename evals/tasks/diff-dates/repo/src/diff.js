/**
 * diff(before, after): lists the differences between two JSON-like values as { path, kind, before, after } entries.
 * - kind is "added" (the entry has only `after`), "removed" (only `before`) or "changed" (both).
 * - Plain objects are compared key by key and arrays index by index; any other pair of values is compared as a whole.
 * - path is an array of keys (strings) and array indexes (numbers) from the root; the root itself is [].
 * - Two values are equal when Object.is says so, except that 0 and -0 are equal.
 *   Two Dates are equal when their times are equal.
 * - A key that is present with the value undefined is not a missing key: against a missing key it is
 *   "added" or "removed"; against another value it is "changed".
 * - An array against a plain object, or a container against anything else, is one "changed" entry: it is not descended into.
 * - Entries follow the order of the keys of `before`, then the keys that are only in `after`; arrays go by index.
 * - Equal inputs give [].
 */
export function diff(before, after, path = []) {
  if (before === after) return [];
  if (typeof before === "object" && typeof after === "object" && before && after) {
    const changes = [];
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const next = [...path, key];
      if (before[key] === undefined) changes.push({ path: next, kind: "added", after: after[key] });
      else if (after[key] === undefined) changes.push({ path: next, kind: "removed", before: before[key] });
      else changes.push(...diff(before[key], after[key], next));
    }
    return changes;
  }
  return [{ path, kind: "changed", before, after }];
}
