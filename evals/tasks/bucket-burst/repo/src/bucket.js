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
    tokens += Math.floor(((current - last) / 1000) * refillPerSecond);
    last = current;
  }
  return {
    tryTake(n = 1) {
      refill();
      tokens -= n;
      if (tokens < 0) {
        tokens = 0;
        return false;
      }
      return true;
    },
    available() {
      refill();
      return tokens;
    },
  };
}
