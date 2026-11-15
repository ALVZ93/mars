import test from "node:test";
import assert from "node:assert/strict";
import { createBucket } from "../src/bucket.js";
import { createLimiter } from "../src/limiter.js";

function clock() {
  let time = 50_000;
  return { now: () => time, advance: ms => { time += ms; } };
}
const count = (times, fn) => Array.from({ length: times }, fn).filter(Boolean).length;

test("reported case", () => {
  const { now, advance } = clock();
  const limiter = createLimiter({ limit: 10, perSeconds: 20, now });
  assert.equal(count(10, () => limiter.checkRequest("client")), 10);
  advance(8 * 3_600_000);
  assert.equal(count(300, () => limiter.checkRequest("client")), 10);
});
test("a bucket never holds more than its capacity", () => {
  const { now, advance } = clock();
  const bucket = createBucket({ capacity: 4, refillPerSecond: 2, now });
  advance(60_000);
  assert.equal(bucket.available(), 4);
  bucket.tryTake(3);
  advance(60_000);
  assert.equal(bucket.available(), 4);
});
test("fractions of a token accumulate between calls", () => {
  const { now, advance } = clock();
  const bucket = createBucket({ capacity: 1, refillPerSecond: 0.5, now });
  assert.equal(bucket.tryTake(), true);
  const results = [];
  for (let i = 0; i < 4; i++) { advance(500); results.push(bucket.tryTake()); }
  assert.deepEqual(results, [false, false, false, true]);
});
test("the limiter refills for a client that keeps asking", () => {
  const { now, advance } = clock();
  const limiter = createLimiter({ limit: 10, perSeconds: 20, now });
  assert.equal(count(10, () => limiter.checkRequest("c")), 10);
  let allowed = 0;
  for (let i = 0; i < 40; i++) { advance(500); if (limiter.checkRequest("c")) allowed++; }
  assert.equal(allowed, 10);
});
test("a failed take takes nothing", () => {
  const bucket = createBucket({ capacity: 5, refillPerSecond: 0, now: () => 0 });
  assert.equal(bucket.tryTake(3), true);
  assert.equal(bucket.tryTake(3), false);
  assert.equal(bucket.available(), 2);
  assert.equal(bucket.tryTake(2), true);
});
test("invalid amounts throw a RangeError", () => {
  const bucket = createBucket({ capacity: 5, refillPerSecond: 1, now: () => 0 });
  for (const n of [0, -1, 1.5, 6, NaN]) assert.throws(() => bucket.tryTake(n), RangeError, String(n));
  assert.equal(bucket.available(), 5);
});
test("a clock that goes backwards adds and removes nothing", () => {
  const { now, advance } = clock();
  const bucket = createBucket({ capacity: 3, refillPerSecond: 1, now });
  bucket.tryTake(3);
  advance(-5_000);
  assert.equal(bucket.available(), 0);
  advance(1_000);
  assert.equal(bucket.available(), 1);
});
test("clients are independent", () => {
  const { now } = clock();
  const limiter = createLimiter({ limit: 2, perSeconds: 10, now });
  assert.equal(count(3, () => limiter.checkRequest("a")), 2);
  assert.equal(count(3, () => limiter.checkRequest("b")), 2);
});
