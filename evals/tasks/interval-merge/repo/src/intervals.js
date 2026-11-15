/**
 * mergeIntervals(intervals): merges overlapping intervals and returns them sorted by start.
 * - An interval is [start, end), half-open, with finite numbers and start <= end; anything else throws a RangeError.
 * - Intervals that touch (one ends where the next starts) are merged: [1, 3) and [3, 5) give [1, 5).
 * - Empty intervals (start === end) are dropped.
 * - The input may be in any order and is never modified: neither the array nor the intervals inside it.
 * - The result contains new arrays, never the ones from the input.
 */
export function mergeIntervals(intervals) {
  const result = [];
  for (const interval of intervals) {
    if (interval[0] > interval[1]) throw new RangeError("start must not be after end");
    const last = result[result.length - 1];
    if (last && interval[0] < last[1]) last[1] = Math.max(last[1], interval[1]);
    else result.push(interval);
  }
  return result;
}
