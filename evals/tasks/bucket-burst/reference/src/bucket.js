/**
 * createBucket({ capacity, refillPerSecond, now }): a token bucket.
 * - It starts full, with `capacity` tokens, and never holds more than `capacity`.
 * - Tokens are added continuously at `refillPerSecond`. Fractions accumulate: at 0.5 tokens per second a token
 *   becomes available every 2 seconds, however often the bucket is asked in between.
 * - tryTake(n = 1) takes n tokens and returns true, or takes nothing and returns false when fewer than n are available.
 * - n must be a positive integer no greater than `capacity`; otherwise a RangeError is thrown.
 * - If the clock goes backwards, that step adds and removes nothing, and time is counted again from the new reading.
 * - available() returns the whole tokens available now, without taking any.
 */
export function createBucket({ capacity, refillPerSecond, now = Date.now }) {
  let tokens = capacity;
  let last = now();
  function refill() {
    const current = now();
    if (current > last) tokens = Math.min(capacity, tokens + ((current - last) / 1000) * refillPerSecond);
    last = current;
  }
  return {
    tryTake(n = 1) {
      if (!Number.isInteger(n) || n < 1 || n > capacity) throw new RangeError("n must be a positive integer no greater than the capacity");
      refill();
      if (tokens < n) return false;
      tokens -= n;
      return true;
    },
    available() {
      refill();
      return Math.floor(tokens);
    },
  };
}
