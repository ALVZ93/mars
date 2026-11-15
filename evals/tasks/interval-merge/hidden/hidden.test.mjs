import test from "node:test";
import assert from "node:assert/strict";
import { mergeIntervals } from "../src/intervals.js";

test("reported case", () => {
  assert.deepEqual(mergeIntervals([[5, 8], [1, 3], [2, 4]]), [[1, 4], [5, 8]]);
});
test("touching intervals merge", () => {
  assert.deepEqual(mergeIntervals([[1, 3], [3, 5], [7, 9]]), [[1, 5], [7, 9]]);
});
test("an interval inside another", () => {
  assert.deepEqual(mergeIntervals([[1, 10], [2, 3], [4, 12]]), [[1, 12]]);
});
test("empty intervals are dropped", () => {
  assert.deepEqual(mergeIntervals([[4, 4], [1, 2], [9, 9]]), [[1, 2]]);
  assert.deepEqual(mergeIntervals([[2, 2]]), []);
});
test("the input is not modified", () => {
  const input = [[6, 9], [1, 4], [3, 7]];
  const copy = structuredClone(input);
  mergeIntervals(input);
  assert.deepEqual(input, copy);
});
test("frozen input works", () => {
  const input = Object.freeze([Object.freeze([3, 6]), Object.freeze([1, 4])]);
  assert.deepEqual(mergeIntervals(input), [[1, 6]]);
});
test("the result has new arrays", () => {
  const input = [[1, 2], [5, 6]];
  const result = mergeIntervals(input);
  assert.deepEqual(result, [[1, 2], [5, 6]]);
  assert.ok(result.every(interval => !input.includes(interval)));
});
test("invalid intervals throw a RangeError", () => {
  assert.throws(() => mergeIntervals([[1, 2], [5, 3]]), RangeError);
  assert.throws(() => mergeIntervals([[NaN, 2]]), RangeError);
  assert.throws(() => mergeIntervals([[0, Infinity]]), RangeError);
  assert.throws(() => mergeIntervals([["1", 2]]), RangeError);
});
test("empty list", () => assert.deepEqual(mergeIntervals([]), []));
