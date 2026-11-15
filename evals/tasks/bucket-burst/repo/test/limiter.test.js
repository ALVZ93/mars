import test from "node:test";
import assert from "node:assert/strict";
import { createBucket } from "../src/bucket.js";
import { createLimiter } from "../src/limiter.js";

function clock() {
  let time = 50_000;
  return { now: () => time, advance: ms => { time += ms; } };
}

test("a bucket starts full", () => {
  const bucket = createBucket({ capacity: 3, refillPerSecond: 1 });
  assert.deepEqual([bucket.tryTake(), bucket.tryTake(), bucket.tryTake(), bucket.tryTake()], [true, true, true, false]);
});
test("tokens come back with time", () => {
  const { now, advance } = clock();
  const bucket = createBucket({ capacity: 5, refillPerSecond: 1, now });
  for (let i = 0; i < 5; i++) bucket.tryTake();
  advance(3_000);
  assert.equal(bucket.available(), 3);
});
test("the limiter rejects requests over the limit", () => {
  const { now } = clock();
  const limiter = createLimiter({ limit: 2, perSeconds: 10, now });
  assert.deepEqual([limiter.checkRequest("a"), limiter.checkRequest("a"), limiter.checkRequest("a")], [true, true, false]);
});
