import { createBucket } from "./bucket.js";

/**
 * createLimiter({ limit, perSeconds, now }): allows each client `limit` requests every `perSeconds` seconds on
 * average, with bursts of at most `limit` requests. Clients are independent of each other.
 * checkRequest(clientId) returns true when the request is allowed and false when it must be rejected.
 */
export function createLimiter({ limit, perSeconds, now = Date.now }) {
  const buckets = new Map();
  return {
    checkRequest(clientId) {
      let bucket = buckets.get(clientId);
      if (!bucket) {
        bucket = createBucket({ capacity: limit, refillPerSecond: limit / perSeconds, now });
        buckets.set(clientId, bucket);
      }
      return bucket.tryTake();
    },
  };
}
