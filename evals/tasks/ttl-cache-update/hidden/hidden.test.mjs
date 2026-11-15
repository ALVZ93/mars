import test from "node:test";
import assert from "node:assert/strict";
import { createCache } from "../src/cache.js";

function setup(options) {
  let time = 1_000;
  const cache = createCache({ ttl: 100, max: 2, ...options, now: () => time });
  return { cache, advance: ms => { time += ms; } };
}

test("reported case", () => {
  const { cache } = setup();
  cache.set("a", 1); cache.set("b", 2); cache.set("b", 3);
  assert.equal(cache.get("a"), 1);
  assert.equal(cache.get("b"), 3);
  assert.equal(cache.size, 2);
});
test("an entry expires exactly at set + ttl", () => {
  const { cache, advance } = setup();
  cache.set("a", 1);
  advance(99);
  assert.equal(cache.get("a"), 1);
  advance(1);
  assert.equal(cache.get("a"), undefined);
  assert.equal(cache.has("a"), false);
});
test("size does not count expired entries", () => {
  const { cache, advance } = setup({ max: 5 });
  cache.set("a", 1); advance(60); cache.set("b", 2); advance(60);
  assert.equal(cache.size, 1);
  advance(100);
  assert.equal(cache.size, 0);
});
test("has tells stored falsy values from a miss", () => {
  const { cache } = setup({ max: 5 });
  cache.set("u", undefined); cache.set("z", 0); cache.set("f", false); cache.set("n", null);
  for (const key of ["u", "z", "f", "n"]) assert.equal(cache.has(key), true, key);
  assert.equal(cache.has("other"), false);
  assert.equal(cache.get("z"), 0);
});
test("updating a key makes it the most recently set", () => {
  const { cache } = setup();
  cache.set("a", 1); cache.set("b", 2); cache.set("a", 10); cache.set("c", 3);
  assert.equal(cache.get("b"), undefined);
  assert.equal(cache.get("a"), 10);
  assert.equal(cache.get("c"), 3);
});
test("updating a key restarts its lifetime", () => {
  const { cache, advance } = setup();
  cache.set("a", 1); advance(80); cache.set("a", 2); advance(80);
  assert.equal(cache.get("a"), 2);
  advance(20);
  assert.equal(cache.get("a"), undefined);
});
test("expired entries do not count towards max", () => {
  const { cache, advance } = setup();
  cache.set("a", 1); advance(50); cache.set("b", 2); advance(50);
  cache.set("c", 3);
  assert.equal(cache.get("b"), 2);
  assert.equal(cache.get("c"), 3);
});
test("reading does not change the eviction order or the lifetime", () => {
  const { cache, advance } = setup();
  cache.set("a", 1); cache.set("b", 2);
  cache.get("a"); cache.has("a");
  cache.set("c", 3);
  assert.equal(cache.get("a"), undefined);
  assert.equal(cache.get("b"), 2);
  advance(99); cache.get("b"); advance(1);
  assert.equal(cache.get("b"), undefined);
});
