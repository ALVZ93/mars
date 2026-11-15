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
const isPlain = value => value !== null && typeof value === "object" && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const same = (a, b) => a === b || Object.is(a, b) || (a instanceof Date && b instanceof Date && a.getTime() === b.getTime());

export function diff(before, after) {
  return walk(before, after, []);
}

function walk(before, after, path) {
  if (same(before, after)) return [];
  const changes = [];
  const child = (key, inBefore, inAfter) => {
    const next = [...path, key];
    if (!inBefore) changes.push({ path: next, kind: "added", after: after[key] });
    else if (!inAfter) changes.push({ path: next, kind: "removed", before: before[key] });
    else changes.push(...walk(before[key], after[key], next));
  };
  if (Array.isArray(before) && Array.isArray(after)) {
    for (let index = 0; index < Math.max(before.length, after.length); index++) child(index, index < before.length, index < after.length);
    return changes;
  }
  if (isPlain(before) && isPlain(after)) {
    for (const key of Object.keys(before)) child(key, true, Object.hasOwn(after, key));
    for (const key of Object.keys(after)) if (!Object.hasOwn(before, key)) child(key, false, true);
    return changes;
  }
  return [{ path, kind: "changed", before, after }];
}
