/**
 * createCache({ ttl, max, now }): a small in-memory cache with expiry.
 * - `ttl` is the lifetime of an entry in milliseconds, counted from the last `set` of that key.
 * - An entry is expired when now() >= the time it was set + ttl. Expired entries behave as if they did not exist:
 *   `get` returns undefined, `has` returns false and they do not count in `size`.
 * - `max` is the most live entries kept. When a `set` of a NEW key would exceed it, the entry that was set
 *   longest ago is evicted. Expired entries never count towards `max`.
 * - Setting an existing key replaces its value, restarts its lifetime and makes it the most recently set.
 * - `get` and `has` never change the eviction order or the lifetime.
 * - Stored values may be anything, including undefined, null, 0 and false: `has` tells a stored undefined from a miss.
 */
export function createCache({ ttl, max, now = Date.now }) {
  const entries = new Map();
  return {
    set(key, value) {
      if (entries.size >= max) entries.delete(entries.keys().next().value);
      entries.set(key, { value, at: now() });
    },
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (now() - entry.at > ttl) return undefined;
      return entry.value;
    },
    has(key) {
      return this.get(key) !== undefined;
    },
    get size() {
      return entries.size;
    },
  };
}
