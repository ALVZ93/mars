import test from "node:test";
import assert from "node:assert/strict";
import { mergeIntervals } from "../src/intervals.js";

test("merges overlapping intervals", () => {
  assert.deepEqual(mergeIntervals([[1, 4], [2, 6], [8, 9]]), [[1, 6], [8, 9]]);
});
test("rejects an interval that ends before it starts", () => {
  assert.throws(() => mergeIntervals([[3, 1]]), RangeError);
});
