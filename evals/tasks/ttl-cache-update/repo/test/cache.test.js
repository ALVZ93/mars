import test from "node:test";
import assert from "node:assert/strict";
import { createCache } from "../src/cache.js";

function clock() {
  let time = 1_000;
  return { now: () => time, advance: ms => { time += ms; } };
}

test("stores and reads values", () => {
  const cache = createCache({ ttl: 100, max: 3 });
  cache.set("a", 1);
  assert.equal(cache.get("a"), 1);
  assert.equal(cache.has("a"), true);
  assert.equal(cache.get("missing"), undefined);
});
test("entries expire", () => {
  const { now, advance } = clock();
  const cache = createCache({ ttl: 100, max: 3, now });
  cache.set("a", 1);
  advance(150);
  assert.equal(cache.get("a"), undefined);
});
test("the oldest entry is evicted when a new key does not fit", () => {
  const cache = createCache({ ttl: 100, max: 2 });
  cache.set("a", 1); cache.set("b", 2); cache.set("c", 3);
  assert.equal(cache.get("a"), undefined);
  assert.equal(cache.get("c"), 3);
});
