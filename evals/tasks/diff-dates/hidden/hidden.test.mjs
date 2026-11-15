import test from "node:test";
import assert from "node:assert/strict";
import { diff } from "../src/diff.js";

const shape = changes => changes.map(change => [change.kind, change.path]);

test("reported case", () => {
  const before = { due: new Date("2026-01-01T00:00:00Z") };
  const after = { due: new Date("2026-02-01T00:00:00Z") };
  assert.deepEqual(diff(before, after), [{ path: ["due"], kind: "changed", before: before.due, after: after.due }]);
});
test("equal dates in different objects are not a change", () => {
  assert.deepEqual(diff({ due: new Date(1_000) }, { due: new Date(1_000) }), []);
});
test("NaN equals NaN and 0 equals -0", () => {
  assert.deepEqual(diff({ score: NaN, zero: 0 }, { score: NaN, zero: -0 }), []);
});
test("array paths use numeric indexes", () => {
  assert.deepEqual(diff({ tags: ["a", "b"] }, { tags: ["a", "c"] }), [{ path: ["tags", 1], kind: "changed", before: "b", after: "c" }]);
});
test("arrays that grow or shrink", () => {
  assert.deepEqual(shape(diff([1, 2], [1, 2, 3])), [["added", [2]]]);
  assert.deepEqual(shape(diff([1, 2, 3], [1])), [["removed", [1]], ["removed", [2]]]);
});
test("a key with the value undefined is not a missing key", () => {
  assert.deepEqual(shape(diff({ note: undefined }, {})), [["removed", ["note"]]]);
  assert.deepEqual(shape(diff({}, { note: undefined })), [["added", ["note"]]]);
  assert.deepEqual(shape(diff({ note: undefined }, { note: 1 })), [["changed", ["note"]]]);
  assert.deepEqual(diff({ note: undefined }, { note: undefined }), []);
});
test("null against a value is a change", () => {
  assert.deepEqual(diff({ owner: null }, { owner: { name: "Ana" } }), [{ path: ["owner"], kind: "changed", before: null, after: { name: "Ana" } }]);
});
test("an array against an object is one change", () => {
  assert.deepEqual(shape(diff({ items: ["a"] }, { items: { 0: "a" } })), [["changed", ["items"]]]);
  assert.deepEqual(shape(diff({ items: ["a"] }, { items: "a" })), [["changed", ["items"]]]);
});
test("order: keys of before, then keys only in after", () => {
  assert.deepEqual(shape(diff({ b: 1, a: 1, gone: 1 }, { z: 1, a: 2, b: 2 })), [["changed", ["b"]], ["changed", ["a"]], ["removed", ["gone"]], ["added", ["z"]]]);
});
test("the root itself", () => {
  assert.deepEqual(diff(1, 2), [{ path: [], kind: "changed", before: 1, after: 2 }]);
  assert.deepEqual(diff({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), []);
});
